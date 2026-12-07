'use strict';

const crypto = require('node:crypto');
const { WebSocketServer, WebSocket } = require('ws');
const GameConfig = require('../../public/js/shared/GameConfig');

class CoopWebSocketManager {
  constructor(httpServer, { sessionManager, roomManager, rankingManager }) {
    this.wss = new WebSocketServer({ server: httpServer, path: '/ws' });
    this.sessionManager = sessionManager;
    this.roomManager = roomManager;
    this.rankingManager = rankingManager;
    this.sockets = new Map(); // socketId -> { ws, playerId, nickname }
    this.playerSockets = new Map(); // playerId -> Set<socketId>
    this.globalChatHistory = [];

    this.wss.on('connection', (ws) => this.handleConnection(ws));

    this.cleanupTimer = setInterval(() => {
      const events = this.roomManager.cleanupExpired();
      for (const ev of events) {
        if (ev.type === 'grace_expired' && ev.room) {
          this.broadcastRoom(ev.room, 'player:death', {
            slot: ev.room.players.find((p) => p.playerId === ev.playerId)?.slot ?? 0,
            reason: 'disconnect_timeout'
          });
          this.broadcastRoom(ev.room, 'room:update', this.roomManager.serializeRoom(ev.room));
          if (ev.room.players.every((p) => !p.alive)) {
            this.consolidateFinish(ev.room, false);
          }
        }
      }
    }, 5000);
  }

  close() {
    clearInterval(this.cleanupTimer);
    this.wss.close();
  }

  send(ws, event, data) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ event, data }));
    }
  }

  broadcastAll(event, data) {
    for (const entry of this.sockets.values()) {
      if (entry.playerId) {
        this.send(entry.ws, event, data);
      }
    }
  }

  broadcastPresenceAndRooms() {
    const onlinePlayers = [];
    const seen = new Set();
    for (const entry of this.sockets.values()) {
      if (!entry.playerId || seen.has(entry.playerId)) continue;
      seen.add(entry.playerId);
      const room = this.roomManager.getRoomByPlayer(entry.playerId);
      const status = !room ? 'No Hub' : (room.status === 'playing' ? 'Jogando' : `Sala ${room.code}`);
      onlinePlayers.push({ playerId: entry.playerId, nickname: entry.nickname, status });
    }
    this.broadcastAll('presence:list', {
      count: onlinePlayers.length,
      players: onlinePlayers
    });
    this.broadcastAll('rooms:list', {
      rooms: this.roomManager.listOpenRooms()
    });
  }

  broadcastRoom(room, event, data, excludeSocketId = null) {
    if (!room) return;
    for (const p of room.players) {
      const sockSet = this.playerSockets.get(p.playerId);
      if (!sockSet) continue;
      for (const sid of sockSet) {
        if (sid === excludeSocketId) continue;
        const entry = this.sockets.get(sid);
        if (entry) this.send(entry.ws, event, data);
      }
    }
  }

  handleConnection(ws) {
    const socketId = crypto.randomBytes(6).toString('hex');
    this.sockets.set(socketId, { ws, playerId: null, nickname: null });

    ws.on('message', (raw) => {
      if (!this.sessionManager.checkRateLimit(socketId, 75)) {
        return this.send(ws, 'error', { message: 'Muitas requisições. Aguarde um instante.' });
      }
      let msg;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }
      if (!msg || typeof msg.event !== 'string') return;
      this.routeMessage(socketId, ws, msg.event, msg.data || {});
    });

    ws.on('close', () => {
      this.sessionManager.clearRateLimit(socketId);
      const entry = this.sockets.get(socketId);
      this.sockets.delete(socketId);
      if (!entry || !entry.playerId) return;

      const set = this.playerSockets.get(entry.playerId);
      if (set) {
        set.delete(socketId);
        if (set.size === 0) {
          this.playerSockets.delete(entry.playerId);
          const res = this.roomManager.handleDisconnect(entry.playerId);
          if (res && res.room) {
            this.broadcastRoom(res.room, 'player:disconnect', { playerId: entry.playerId });
            this.broadcastRoom(res.room, 'room:update', this.roomManager.serializeRoom(res.room));
          }
          this.broadcastPresenceAndRooms();
        }
      }
    });
  }

  routeMessage(socketId, ws, event, data) {
    if (event === 'ping') {
      return this.send(ws, 'pong', { t: data.t || Date.now() });
    }

    if (event === 'auth') {
      const { playerId, playerToken, nickname } = data;
      if (!this.sessionManager.verifyPlayer(playerId, playerToken)) {
        return this.send(ws, 'auth:error', { message: 'Sessão inválida.' });
      }
      const entry = this.sockets.get(socketId);
      entry.playerId = playerId;
      entry.nickname = this.sessionManager.sanitizeNickname(nickname);

      if (!this.playerSockets.has(playerId)) {
        this.playerSockets.set(playerId, new Set());
      }
      this.playerSockets.get(playerId).add(socketId);

      // Check if player has an active room for reconnection
      const existingRoom = this.roomManager.handleReconnect(playerId);
      this.send(ws, 'auth:ok', {
        playerId,
        nickname: entry.nickname,
        room: existingRoom ? this.roomManager.serializeRoom(existingRoom) : null,
        chatHistory: this.globalChatHistory
      });
      if (existingRoom) {
        this.broadcastRoom(existingRoom, 'player:reconnect', { playerId }, socketId);
        this.broadcastRoom(existingRoom, 'room:update', this.roomManager.serializeRoom(existingRoom));
      }
      this.broadcastPresenceAndRooms();
      return;
    }

    const entry = this.sockets.get(socketId);
    if (!entry || !entry.playerId) {
      return this.send(ws, 'error', { message: 'Autenticação necessária.' });
    }

    const player = { playerId: entry.playerId, nickname: entry.nickname };

    if (event === 'chat:global') {
      const text = String(data.text || '').trim().slice(0, 160);
      if (!text) return;
      const msgObj = {
        id: crypto.randomBytes(4).toString('hex'),
        playerId: player.playerId,
        nickname: player.nickname,
        text,
        ts: Date.now()
      };
      this.globalChatHistory.push(msgObj);
      if (this.globalChatHistory.length > 25) this.globalChatHistory.shift();
      this.broadcastAll('chat:global', msgObj);
      return;
    }

    if (event === 'chat:room') {
      const room = this.roomManager.getRoomByPlayer(player.playerId);
      if (!room) return;
      const text = String(data.text || '').trim().slice(0, 140);
      if (!text) return;
      this.broadcastRoom(room, 'chat:room', {
        playerId: player.playerId,
        nickname: player.nickname,
        text,
        ts: Date.now()
      });
      return;
    }

    if (event === 'room:create') {
      const res = this.roomManager.createRoom(player, data.difficulty, Boolean(data.isPublic));
      this.send(ws, 'room:update', this.roomManager.serializeRoom(res.room));
      this.broadcastPresenceAndRooms();
      return;
    }

    if (event === 'room:quickmatch') {
      const res = this.roomManager.findOrCreateQuickMatch(player, data.difficulty);
      if (!res.ok) {
        return this.send(ws, 'room:error', { message: res.error });
      }
      const serialized = this.roomManager.serializeRoom(res.room);
      this.broadcastRoom(res.room, 'room:update', serialized);
      this.broadcastPresenceAndRooms();
      return;
    }

    if (event === 'room:join') {
      const res = this.roomManager.joinRoom(data.code, player);
      if (!res.ok) {
        return this.send(ws, 'room:error', { message: res.error });
      }
      const serialized = this.roomManager.serializeRoom(res.room);
      this.broadcastRoom(res.room, 'room:update', serialized);
      this.broadcastPresenceAndRooms();
      return;
    }

    if (event === 'room:leave') {
      const res = this.roomManager.leaveRoom(player.playerId);
      this.send(ws, 'room:left', {});
      if (res && res.room) {
        this.broadcastRoom(res.room, 'room:update', this.roomManager.serializeRoom(res.room));
      }
      this.broadcastPresenceAndRooms();
      return;
    }

    if (event === 'room:character') {
      const room = this.roomManager.selectCharacter(player.playerId, data.characterId, data.variantId);
      if (room) {
        this.broadcastRoom(room, 'room:update', this.roomManager.serializeRoom(room));
      }
      return;
    }

    if (event === 'room:difficulty') {
      const room = this.roomManager.setDifficulty(player.playerId, data.difficulty);
      if (room) {
        this.broadcastRoom(room, 'room:update', this.roomManager.serializeRoom(room));
      }
      return;
    }

    if (event === 'room:ready') {
      const room = this.roomManager.setReady(player.playerId, data.ready);
      if (room) {
        this.broadcastRoom(room, 'room:update', this.roomManager.serializeRoom(room));
      }
      return;
    }

    if (event === 'game:start') {
      const res = this.roomManager.startMatch(player.playerId);
      if (!res.ok) {
        return this.send(ws, 'room:error', { message: res.error });
      }
      this.broadcastRoom(res.room, 'game:start', this.roomManager.serializeRoom(res.room));
      return;
    }

    const room = this.roomManager.getRoomByPlayer(player.playerId);
    if (!room) return;
    const roomPlayer = room.players.find((p) => p.playerId === player.playerId);
    if (!roomPlayer) return;

    if (event === 'player:move' || event === 'score:update') {
      if (room.status !== 'playing') return;
      const incomingScore = Math.max(roomPlayer.score, Math.floor(Number(data.score) || 0));
      roomPlayer.score = incomingScore;
      if (typeof data.destroyed === 'number') {
        room.obstaclesDestroyed = Math.max(room.obstaclesDestroyed, Math.floor(data.destroyed));
      }
      this.broadcastRoom(room, 'player:move', {
        slot: roomPlayer.slot,
        y: Number(data.y) || GameConfig.GAME_CONSTANTS.LANE_Y[roomPlayer.slot],
        score: roomPlayer.score
      }, socketId);
      return;
    }

    if (event === 'player:jump' || event === 'player:crouch') {
      if (room.status !== 'playing') return;
      this.broadcastRoom(room, event, { slot: roomPlayer.slot }, socketId);
      return;
    }

    if (event === 'player:skill') {
      if (room.status !== 'playing') return;
      roomPlayer.skillsUsed += 1;
      this.broadcastRoom(room, 'player:skill', {
        slot: roomPlayer.slot,
        skillType: data.skillType
      }, socketId);
      return;
    }

    if (event === 'player:hit' || event === 'player:death') {
      if (room.status !== 'playing') return;
      const res = this.roomManager.handlePlayerFall(room, player.playerId, data.score);
      if (!res) return;

      this.broadcastRoom(room, 'player:death', {
        slot: res.fallenSlot,
        needsRescue: res.outcome === 'rescue_started'
      }, socketId);

      if (res.outcome === 'rescue_started') {
        this.broadcastRoom(room, 'rescue:started', {
          fallenSlot: res.fallenSlot,
          fallenName: res.fallenName,
          target: 100
        });
      } else if (res.outcome === 'all_dead') {
        this.consolidateFinish(room, false);
      }
      return;
    }

    if (event === 'rescue:progress') {
      if (room.status !== 'playing') return;
      const res = this.roomManager.addRescueProgress(room, player.playerId, data.delta);
      if (!res) return;
      if (res.completed) {
        this.broadcastRoom(room, 'rescue:complete', {
          revivedSlot: res.revivedSlot,
          revivedName: res.revivedName,
          invulnMs: 2800
        });
      } else {
        this.broadcastRoom(room, 'rescue:update', {
          fallenSlot: res.fallenSlot,
          fallenName: res.fallenName,
          progress: res.progress,
          target: 100
        });
      }
      return;
    }

    if (event === 'game:finish') {
      if (room.status !== 'playing') return;
      this.consolidateFinish(room, Boolean(data.victory), data);
      return;
    }

    if (event === 'game:rematch') {
      const res = this.roomManager.requestRematch(player.playerId);
      if (!res) return;
      const serialized = this.roomManager.serializeRoom(res.room);
      this.broadcastRoom(res.room, 'game:rematch', {
        room: serialized,
        bothAccepted: res.bothAccepted
      });
      this.broadcastRoom(res.room, 'room:update', serialized);
    }
  }

  consolidateFinish(room, victory, clientReport = null) {
    if (room.status !== 'playing') return;
    room.status = 'finished';

    const p1 = room.players[0];
    const p2 = room.players[1] || room.players[0];
    const diff = GameConfig.DIFFICULTIES[room.difficulty] || GameConfig.DIFFICULTIES.FACIL;
    const durationMs = Math.max(1000, Date.now() - (room.startTime || Date.now()));
    const teamScore = Math.max(
      p1.score + (p2 !== p1 ? p2.score : 0),
      Number(clientReport?.teamScore) || 0
    );

    const matchRecord = {
      matchId: room.matchId || ('m_' + Date.now()),
      roomCode: room.code,
      difficulty: diff.id,
      goal: diff.goal,
      victory: Boolean(victory),
      teamScore,
      durationMs,
      obstaclesDestroyed: Math.max(room.obstaclesDestroyed, Number(clientReport?.obstaclesDestroyed) || 0),
      p1: {
        playerId: p1.playerId,
        nickname: p1.nickname,
        characterId: p1.characterId,
        variantId: p1.variantId,
        score: p1.score,
        skillsUsed: p1.skillsUsed
      },
      p2: {
        playerId: p2.playerId,
        nickname: p2.nickname,
        characterId: p2.characterId,
        variantId: p2.variantId,
        score: p2.score,
        skillsUsed: p2.skillsUsed
      }
    };

    this.rankingManager.recordMatch(matchRecord);
    this.broadcastRoom(room, 'game:finish', matchRecord);
  }
}

module.exports = CoopWebSocketManager;
