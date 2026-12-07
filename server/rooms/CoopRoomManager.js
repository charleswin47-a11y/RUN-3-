'use strict';

const crypto = require('node:crypto');
const GameConfig = require('../../public/js/shared/GameConfig');

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

class CoopRoomManager {
  constructor(options = {}) {
    this.rooms = new Map();
    this.playerToRoom = new Map();
    this.roomExpireMs = Number(options.roomExpireMs || process.env.ROOM_EXPIRE_MS || 300000);
    this.reconnectGraceMs = Number(options.reconnectGraceMs || process.env.RECONNECT_GRACE_MS || 30000);
  }

  generateRoomCode() {
    for (let attempt = 0; attempt < 20; attempt++) {
      let code = '';
      for (let i = 0; i < 5; i++) {
        code += CODE_ALPHABET[crypto.randomInt(0, CODE_ALPHABET.length)];
      }
      if (!this.rooms.has(code)) return code;
    }
    return crypto.randomBytes(3).toString('hex').toUpperCase();
  }

  createRoom(player, difficulty = 'FACIL', isPublic = false) {
    if (this.playerToRoom.has(player.playerId)) {
      this.leaveRoom(player.playerId);
    }
    const code = this.generateRoomCode();
    const diff = GameConfig.DIFFICULTIES[difficulty] ? difficulty : 'FACIL';
    const room = {
      code,
      hostId: player.playerId,
      isPublic: Boolean(isPublic),
      difficulty: diff,
      status: 'lobby', // 'lobby' | 'playing' | 'finished'
      seed: crypto.randomInt(10000, 99999999),
      startTime: null,
      matchId: null,
      obstaclesDestroyed: 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      players: [
        this.makeRoomPlayer(player, 0, true)
      ]
    };
    this.rooms.set(code, room);
    this.playerToRoom.set(player.playerId, code);
    return { ok: true, room };
  }

  findOrCreateQuickMatch(player, difficulty = 'FACIL') {
    for (const room of this.rooms.values()) {
      if (
        room.isPublic &&
        room.status === 'lobby' &&
        room.players.length === 1 &&
        room.players[0].playerId !== player.playerId
      ) {
        return this.joinRoom(room.code, player);
      }
    }
    return this.createRoom(player, difficulty, true);
  }

  makeRoomPlayer(player, slot, isHost) {
    const defaultChar = slot === 0 ? 'di5' : 'wendel';
    return {
      slot,
      playerId: player.playerId,
      nickname: player.nickname,
      isHost,
      characterId: defaultChar,
      variantId: null,
      ready: false,
      online: true,
      disconnectedAt: null,
      alive: true,
      needsRescue: false,
      rescueProgress: 0,
      revivedCount: 0,
      score: 0,
      skillsUsed: 0,
      rematchAccepted: false
    };
  }

  joinRoom(codeRaw, player) {
    const code = String(codeRaw || '').trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      return { ok: false, error: 'Sala não encontrada ou expirada.' };
    }

    const existing = room.players.find((p) => p.playerId === player.playerId);
    if (existing) {
      // Reconnect or duplicate join protection
      existing.online = true;
      existing.disconnectedAt = null;
      existing.nickname = player.nickname;
      this.playerToRoom.set(player.playerId, code);
      room.updatedAt = Date.now();
      return { ok: true, room, reconnected: true };
    }

    if (room.players.length >= GameConfig.GAME_CONSTANTS.MAX_PLAYERS_PER_ROOM) {
      return { ok: false, error: 'A sala já está cheia (2/2 jogadores).' };
    }

    if (room.status === 'playing') {
      return { ok: false, error: 'A partida já está em andamento.' };
    }

    if (this.playerToRoom.has(player.playerId)) {
      this.leaveRoom(player.playerId);
    }

    const slot = room.players.some((p) => p.slot === 0) ? 1 : 0;
    room.players.push(this.makeRoomPlayer(player, slot, false));
    room.players.sort((a, b) => a.slot - b.slot);
    room.updatedAt = Date.now();
    this.playerToRoom.set(player.playerId, code);

    return { ok: true, room, reconnected: false };
  }

  leaveRoom(playerId) {
    const code = this.playerToRoom.get(playerId);
    if (!code) return null;
    this.playerToRoom.delete(playerId);

    const room = this.rooms.get(code);
    if (!room) return null;

    room.players = room.players.filter((p) => p.playerId !== playerId);
    room.updatedAt = Date.now();

    if (room.players.length === 0) {
      this.rooms.delete(code);
      return { code, deleted: true, room: null };
    }

    // Reassign slots/host in lobby
    if (room.status === 'lobby') {
      room.players.forEach((p, idx) => {
        p.slot = idx;
        p.isHost = idx === 0;
        p.ready = false;
      });
      room.hostId = room.players[0].playerId;
    } else if (room.hostId === playerId && room.players[0]) {
      room.players[0].isHost = true;
      room.hostId = room.players[0].playerId;
    }

    return { code, deleted: false, room };
  }

  getRoomByPlayer(playerId) {
    const code = this.playerToRoom.get(playerId);
    return code ? this.rooms.get(code) || null : null;
  }

  selectCharacter(playerId, characterId, variantId) {
    const room = this.getRoomByPlayer(playerId);
    if (!room || room.status !== 'lobby') return null;
    const p = room.players.find((pl) => pl.playerId === playerId);
    if (!p) return null;

    const charDef = GameConfig.getCharacterById(characterId);
    p.characterId = charDef.id;
    p.variantId = charDef.variants ? (variantId || charDef.variants[0].id) : null;
    p.ready = false;
    room.updatedAt = Date.now();
    return room;
  }

  setDifficulty(playerId, difficulty) {
    const room = this.getRoomByPlayer(playerId);
    if (!room || room.status !== 'lobby' || room.hostId !== playerId) return null;
    if (!GameConfig.DIFFICULTIES[difficulty]) return null;
    room.difficulty = difficulty;
    room.updatedAt = Date.now();
    return room;
  }

  setReady(playerId, ready) {
    const room = this.getRoomByPlayer(playerId);
    if (!room || room.status !== 'lobby') return null;
    const p = room.players.find((pl) => pl.playerId === playerId);
    if (!p) return null;
    p.ready = Boolean(ready);
    room.updatedAt = Date.now();
    return room;
  }

  startMatch(playerId) {
    const room = this.getRoomByPlayer(playerId);
    if (!room || room.status !== 'lobby') {
      return { ok: false, error: 'Sala indisponível para iniciar.' };
    }
    if (room.hostId !== playerId) {
      return { ok: false, error: 'Apenas o anfitrião pode iniciar a partida.' };
    }
    if (room.players.length < 2) {
      return { ok: false, error: 'Aguardando o segundo jogador entrar na sala.' };
    }
    if (!room.players.every((p) => p.ready && p.online)) {
      return { ok: false, error: 'Os dois jogadores precisam confirmar prontidão.' };
    }

    room.status = 'playing';
    room.seed = crypto.randomInt(10000, 99999999);
    room.startTime = Date.now() + 300;
    room.matchId = 'm_' + crypto.randomBytes(8).toString('hex');
    room.obstaclesDestroyed = 0;
    room.updatedAt = Date.now();

    for (const p of room.players) {
      p.alive = true;
      p.needsRescue = false;
      p.rescueProgress = 0;
      p.revivedCount = 0;
      p.score = 0;
      p.skillsUsed = 0;
      p.rematchAccepted = false;
    }

    return { ok: true, room };
  }

  handleDisconnect(playerId) {
    const room = this.getRoomByPlayer(playerId);
    if (!room) return null;

    if (room.status === 'lobby') {
      return this.leaveRoom(playerId);
    }

    const p = room.players.find((pl) => pl.playerId === playerId);
    if (p) {
      p.online = false;
      p.disconnectedAt = Date.now();
      room.updatedAt = Date.now();
    }
    return { code: room.code, deleted: false, room, graceStarted: true };
  }

  handleReconnect(playerId) {
    const room = this.getRoomByPlayer(playerId);
    if (!room) return null;
    const p = room.players.find((pl) => pl.playerId === playerId);
    if (!p) return null;
    p.online = true;
    p.disconnectedAt = null;
    room.updatedAt = Date.now();
    return room;
  }

  requestRematch(playerId) {
    const room = this.getRoomByPlayer(playerId);
    if (!room || room.status !== 'finished') return null;
    const p = room.players.find((pl) => pl.playerId === playerId);
    if (!p) return null;
    p.rematchAccepted = true;
    room.updatedAt = Date.now();

    const bothAccepted = room.players.length === 2 && room.players.every((pl) => pl.rematchAccepted && pl.online);
    if (bothAccepted) {
      room.status = 'lobby';
      room.players.forEach((pl) => {
        pl.ready = false;
        pl.alive = true;
        pl.needsRescue = false;
        pl.rescueProgress = 0;
        pl.revivedCount = 0;
        pl.score = 0;
        pl.skillsUsed = 0;
        pl.rematchAccepted = false;
      });
    }
    return { room, bothAccepted };
  }

  handlePlayerFall(room, playerId, reportedScore) {
    const p = room.players.find((pl) => pl.playerId === playerId);
    if (!p || !p.alive) return null;
    p.alive = false;
    if (typeof reportedScore === 'number') {
      p.score = Math.max(p.score, Math.floor(reportedScore));
    }
    const partnerAlive = room.players.some((pl) => pl.playerId !== playerId && pl.alive);
    if (p.revivedCount < 1 && partnerAlive) {
      p.needsRescue = true;
      p.rescueProgress = 0;
      return { outcome: 'rescue_started', fallenSlot: p.slot, fallenName: p.nickname };
    }
    p.needsRescue = false;
    const allDead = room.players.every((pl) => !pl.alive);
    return { outcome: allDead ? 'all_dead' : 'spectator', fallenSlot: p.slot, fallenName: p.nickname };
  }

  addRescueProgress(room, survivorPlayerId, delta) {
    if (!room || room.status !== 'playing') return null;
    const survivor = room.players.find((pl) => pl.playerId === survivorPlayerId);
    const fallen = room.players.find((pl) => pl.playerId !== survivorPlayerId && pl.needsRescue);
    if (!survivor || !survivor.alive || !fallen) return null;

    const safeDelta = Math.min(35, Math.max(1, Number(delta) || 0));
    fallen.rescueProgress = Math.min(100, fallen.rescueProgress + safeDelta);

    if (fallen.rescueProgress >= 100) {
      fallen.alive = true;
      fallen.needsRescue = false;
      fallen.rescueProgress = 0;
      fallen.revivedCount += 1;
      return {
        completed: true,
        revivedSlot: fallen.slot,
        revivedName: fallen.nickname
      };
    }

    return {
      completed: false,
      fallenSlot: fallen.slot,
      fallenName: fallen.nickname,
      progress: Math.floor(fallen.rescueProgress)
    };
  }

  cleanupExpired() {
    const now = Date.now();
    const expiredEvents = [];

    for (const [code, room] of this.rooms.entries()) {
      // Check 30s reconnect grace expiration during active match
      if (room.status === 'playing') {
        for (const p of room.players) {
          if (!p.online && p.disconnectedAt && now - p.disconnectedAt > this.reconnectGraceMs) {
            p.alive = false;
            expiredEvents.push({ type: 'grace_expired', code, playerId: p.playerId, room });
          }
        }
      }

      // Expire idle/abandoned rooms
      const allOffline = room.players.every((p) => !p.online);
      const idleTime = now - room.updatedAt;
      if ((allOffline && idleTime > this.reconnectGraceMs) || idleTime > this.roomExpireMs) {
        for (const p of room.players) {
          this.playerToRoom.delete(p.playerId);
        }
        this.rooms.delete(code);
        expiredEvents.push({ type: 'room_expired', code });
      }
    }

    return expiredEvents;
  }

  listOpenRooms() {
    const list = [];
    for (const room of this.rooms.values()) {
      if (room.status === 'lobby' && room.players.length < GameConfig.GAME_CONSTANTS.MAX_PLAYERS_PER_ROOM) {
        list.push({
          code: room.code,
          hostName: room.players[0]?.nickname || 'Anfitrião',
          difficulty: room.difficulty,
          playersCount: room.players.length,
          isPublic: room.isPublic
        });
      }
    }
    return list;
  }

  serializeRoom(room) {
    if (!room) return null;
    return {
      code: room.code,
      hostId: room.hostId,
      difficulty: room.difficulty,
      status: room.status,
      seed: room.seed,
      startTime: room.startTime,
      matchId: room.matchId,
      players: room.players.map((p) => ({
        slot: p.slot,
        playerId: p.playerId,
        nickname: p.nickname,
        isHost: p.isHost,
        characterId: p.characterId,
        variantId: p.variantId,
        ready: p.ready,
        online: p.online,
        alive: p.alive,
        score: p.score,
        rematchAccepted: p.rematchAccepted
      }))
    };
  }
}

module.exports = CoopRoomManager;
