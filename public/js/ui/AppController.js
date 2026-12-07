(function (root) {
  'use strict';

  const cfg = root.DuplaConfig;
  const sock = root.CoopSocketClient;

  class AppController {
    constructor() {
      this.currentRoom = null;
      this.engine = null;
      this.selectedChar = 'di5';
      this.selectedVariant = 'sonic';
      this.isLocalMode = false;
      this.localEditingSlot = 0;
      this.localChars = [
        { characterId: 'di5', variantId: null },
        { characterId: 'wendel', variantId: null }
      ];

      this.cacheElements();
      this.bindUI();
      this.bindSocket();
      this.renderCharGrid();
      this.initIdentity();
    }

    cacheElements() {
      this.screens = {
        menu: document.getElementById('screen-menu'),
        profile: document.getElementById('screen-profile'),
        join: document.getElementById('screen-join'),
        lobby: document.getElementById('screen-lobby'),
        localSetup: document.getElementById('screen-local-setup'),
        game: document.getElementById('screen-game'),
        result: document.getElementById('screen-result'),
        ranking: document.getElementById('screen-ranking'),
        howto: document.getElementById('screen-howto')
      };

      this.elNickname = document.getElementById('input-nickname');
      this.elConnPill = document.getElementById('conn-pill');
      this.elRoomCodeInput = document.getElementById('input-room-code');
      this.elJoinError = document.getElementById('join-error');
      this.elLobbyCode = document.getElementById('lobby-code');
      this.elSelectDiff = document.getElementById('select-difficulty');
      this.elLobbyError = document.getElementById('lobby-error');
      this.elCharGrid = document.getElementById('char-grid');
      this.elCharDetail = document.getElementById('selected-char-detail');
      this.elVitorVarBox = document.getElementById('vitor-variant-box');
      this.elBtnReady = document.getElementById('btn-lobby-ready');
      this.elBtnStart = document.getElementById('btn-lobby-start');
      this.elGameCanvas = document.getElementById('game-canvas');
      this.elSpectator = document.getElementById('spectator-banner');
    }

    showScreen(name) {
      Object.entries(this.screens).forEach(([k, el]) => {
        el.classList.toggle('active', k === name);
      });
    }

    initIdentity() {
      const savedName = localStorage.getItem('ddt_nickname') || 'TropaPlayer';
      this.elNickname.value = savedName;
      sock.connect(savedName).then(() => {
        const params = new URLSearchParams(location.search);
        const inviteCode = params.get('sala');
        if (inviteCode && inviteCode.trim().length >= 4) {
          sock.send('room:join', { code: inviteCode.trim().toUpperCase() });
          history.replaceState({}, '', location.pathname);
        }
      });
    }

    bindUI() {
      document.getElementById('btn-mute').onclick = () => {
        root.RetroAudio.setMuted(!root.RetroAudio.muted);
        document.getElementById('btn-mute').textContent = root.RetroAudio.muted ? 'SOM: MUDO' : 'SOM: LIGADO';
      };
      const volInput = document.getElementById('input-volume');
      volInput.value = root.RetroAudio.volume;
      volInput.oninput = (e) => root.RetroAudio.setVolume(e.target.value);

      document.getElementById('btn-open-profile').onclick = () => {
        root.RetroAudio.playClick();
        document.getElementById('profile-nickname').value = this.elNickname.value;
        document.getElementById('profile-net-status').textContent = sock.connected ? '● CONECTADO' : '● DESCONECTADO';
        document.getElementById('profile-net-status').style.color = sock.connected ? 'var(--neon-green)' : 'var(--neon-pink)';
        document.getElementById('profile-current-server').textContent = sock.getHttpBase();
        document.getElementById('profile-player-id').textContent = sock.auth?.playerId || '-';
        document.getElementById('profile-remote-url').value = localStorage.getItem('ddt_remote_server') || '';
        this.showScreen('profile');
      };

      document.getElementById('btn-profile-close').onclick = () => this.showScreen('menu');

      document.getElementById('btn-profile-save').onclick = async () => {
        root.RetroAudio.playClick();
        const newNick = document.getElementById('profile-nickname').value.trim() || 'Jogador';
        const remoteUrl = document.getElementById('profile-remote-url').value.trim();
        this.elNickname.value = newNick;
        localStorage.setItem('ddt_nickname', newNick);
        await sock.setRemoteServer(remoteUrl, newNick);
        this.showScreen('menu');
      };

      document.getElementById('btn-create-public').onclick = async () => {
        root.RetroAudio.playClick();
        const ok = await sock.ensureConnected(this.elNickname.value);
        if (ok) sock.send('room:create', { difficulty: 'FACIL', isPublic: true });
      };

      document.getElementById('global-chat-form').onsubmit = async (e) => {
        e.preventDefault();
        const inp = document.getElementById('global-chat-input');
        const text = inp.value.trim();
        if (!text) return;
        inp.value = '';
        const ok = await sock.ensureConnected(this.elNickname.value);
        if (ok) sock.send('chat:global', { text });
      };

      document.getElementById('room-chat-form').onsubmit = (e) => {
        e.preventDefault();
        const inp = document.getElementById('room-chat-input');
        const text = inp.value.trim();
        if (!text) return;
        inp.value = '';
        sock.send('chat:room', { text });
      };

      document.querySelectorAll('.quick-msg-btn').forEach((btn) => {
        btn.onclick = () => {
          if (!this.isLocalMode) {
            sock.send('chat:room', { text: btn.dataset.msg });
          }
        };
      });

      document.getElementById('btn-quickmatch').onclick = async () => {
        root.RetroAudio.playClick();
        const ok = await sock.ensureConnected(this.elNickname.value);
        if (ok) sock.send('room:quickmatch', { difficulty: 'FACIL' });
      };

      document.getElementById('btn-create-room').onclick = async () => {
        root.RetroAudio.playClick();
        const ok = await sock.ensureConnected(this.elNickname.value);
        if (ok) sock.send('room:create', { difficulty: 'FACIL' });
      };

      document.getElementById('btn-open-join').onclick = () => {
        root.RetroAudio.playClick();
        this.elJoinError.textContent = '';
        this.elRoomCodeInput.value = '';
        this.showScreen('join');
      };

      document.getElementById('btn-join-back').onclick = () => {
        root.RetroAudio.playClick();
        this.showScreen('menu');
      };

      document.getElementById('btn-join-confirm').onclick = async () => {
        root.RetroAudio.playClick();
        const code = this.elRoomCodeInput.value.trim().toUpperCase();
        if (code.length < 4) {
          this.elJoinError.textContent = 'Digite um código válido.';
          return;
        }
        const ok = await sock.ensureConnected(this.elNickname.value);
        if (ok) sock.send('room:join', { code });
      };

      document.getElementById('btn-play-local').onclick = () => {
        root.RetroAudio.playClick();
        this.openLocalSetup();
      };

      document.getElementById('btn-local-back').onclick = () => this.showScreen('menu');
      document.getElementById('btn-local-start').onclick = () => {
        root.RetroAudio.playClick();
        this.startLocalPractice();
      };
      document.getElementById('local-slot-0').onclick = () => this.selectLocalEditSlot(0);
      document.getElementById('local-slot-1').onclick = () => this.selectLocalEditSlot(1);
      document.getElementById('local-btn-var-sonic').onclick = () => this.setLocalVitorVariant('sonic');
      document.getElementById('local-btn-var-mario').onclick = () => this.setLocalVitorVariant('mario');

      document.getElementById('btn-ranking').onclick = () => {
        root.RetroAudio.playClick();
        this.loadRanking();
        this.showScreen('ranking');
      };
      document.getElementById('btn-ranking-back').onclick = () => this.showScreen('menu');

      document.getElementById('btn-howto').onclick = () => {
        root.RetroAudio.playClick();
        this.showScreen('howto');
      };
      document.getElementById('btn-howto-back').onclick = () => this.showScreen('menu');

      document.getElementById('btn-copy-code').onclick = () => {
        if (!this.currentRoom) return;
        navigator.clipboard?.writeText(this.currentRoom.code).catch(() => {});
        const btn = document.getElementById('btn-copy-code');
        btn.textContent = 'COPIADO!';
        setTimeout(() => { btn.textContent = 'COPIAR CÓDIGO'; }, 1500);
      };

      document.getElementById('btn-copy-link').onclick = () => {
        if (!this.currentRoom) return;
        const url = `${location.origin}/?sala=${this.currentRoom.code}`;
        navigator.clipboard?.writeText(url).catch(() => {});
        const btn = document.getElementById('btn-copy-link');
        btn.textContent = 'LINK COPIADO!';
        setTimeout(() => { btn.textContent = 'COPIAR LINK'; }, 1500);
      };

      this.elSelectDiff.onchange = (e) => {
        sock.send('room:difficulty', { difficulty: e.target.value });
      };

      document.getElementById('btn-var-sonic').onclick = () => this.setVitorVariant('sonic');
      document.getElementById('btn-var-mario').onclick = () => this.setVitorVariant('mario');

      this.elBtnReady.onclick = () => {
        if (!this.currentRoom) return;
        const me = this.currentRoom.players.find((p) => p.playerId === sock.auth?.playerId);
        const nextReady = !(me && me.ready);
        root.RetroAudio.playReady();
        sock.send('room:ready', { ready: nextReady });
      };

      this.elBtnStart.onclick = () => {
        root.RetroAudio.playClick();
        sock.send('game:start', {});
      };

      document.getElementById('btn-lobby-leave').onclick = () => {
        sock.send('room:leave', {});
        this.currentRoom = null;
        this.showScreen('menu');
      };

      // Mobile / On-screen controls
      const bindTap = (id, fn) => {
        const el = document.getElementById(id);
        el.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          fn();
        });
      };
      bindTap('ctrl-jump', () => this.engine && this.engine.triggerJump(this.engine.localSlot));
      bindTap('ctrl-crouch', () => this.engine && this.engine.triggerCrouch(this.engine.localSlot));
      bindTap('ctrl-skill', () => this.engine && this.engine.triggerSkill(this.engine.localSlot));

      // Result buttons
      document.getElementById('btn-rematch').onclick = () => {
        if (this.isLocalMode) {
          this.startLocalPractice();
          return;
        }
        sock.send('game:rematch', {});
        document.getElementById('rematch-status').textContent = 'Aguardando confirmação do parceiro...';
      };

      document.getElementById('btn-invite-other').onclick = () => {
        if (this.currentRoom) {
          sock.send('room:leave', {});
        }
        sock.send('room:create', { difficulty: 'FACIL' });
      };

      document.getElementById('btn-result-menu').onclick = () => {
        if (this.currentRoom) sock.send('room:leave', {});
        this.currentRoom = null;
        this.showScreen('menu');
      };
    }

    bindSocket() {
      sock.on('connection', ({ connected }) => {
        this.elConnPill.textContent = connected ? 'ONLINE' : 'OFFLINE';
        this.elConnPill.className = `conn-pill ${connected ? 'online' : 'offline'}`;
      });

      sock.on('ping', ({ pingMs }) => {
        const el = document.getElementById('hud-conn-indicator');
        if (el) el.textContent = `ONLINE ${pingMs}ms`;
      });

      sock.on('auth:ok', (data) => {
        if (Array.isArray(data.chatHistory)) {
          const log = document.getElementById('global-chat-log');
          log.innerHTML = '';
          data.chatHistory.forEach((m) => this.appendChatMessage(log, m));
        }
        if (data.room && data.room.status === 'lobby') {
          this.currentRoom = data.room;
          this.renderLobby(data.room);
          this.showScreen('lobby');
        }
      });

      sock.on('presence:list', ({ count, players }) => {
        document.getElementById('online-count-badge').textContent = `${count} ONLINE`;
        const listEl = document.getElementById('online-players-list');
        if (!players || players.length === 0) {
          listEl.innerHTML = '<div class="muted">Nenhum jogador online.</div>';
          return;
        }
        listEl.innerHTML = '';
        players.forEach((pl) => {
          const row = document.createElement('div');
          row.className = 'online-player-row';
          const nameSpan = document.createElement('span');
          nameSpan.textContent = `● ${pl.nickname}`;
          nameSpan.style.color = 'var(--neon-green)';
          const statusSpan = document.createElement('span');
          statusSpan.className = 'muted';
          statusSpan.textContent = pl.status;
          row.appendChild(nameSpan);
          row.appendChild(statusSpan);
          listEl.appendChild(row);
        });
      });

      sock.on('rooms:list', ({ rooms }) => {
        const listEl = document.getElementById('open-rooms-list');
        if (!rooms || rooms.length === 0) {
          listEl.innerHTML = '<div class="muted">Nenhuma sala aberta no momento.</div>';
          return;
        }
        listEl.innerHTML = '';
        rooms.forEach((rm) => {
          const row = document.createElement('div');
          row.className = 'open-room-row';
          const info = document.createElement('span');
          info.textContent = `${rm.hostName} (${rm.code}) • ${rm.playersCount}/2`;
          const btn = document.createElement('button');
          btn.className = 'btn btn-mini';
          btn.textContent = 'ENTRAR';
          btn.onclick = async () => {
            root.RetroAudio.playClick();
            const ok = await sock.ensureConnected(this.elNickname.value);
            if (ok) sock.send('room:join', { code: rm.code });
          };
          row.appendChild(info);
          row.appendChild(btn);
          listEl.appendChild(row);
        });
      });

      sock.on('chat:global', (msg) => {
        this.appendChatMessage(document.getElementById('global-chat-log'), msg);
      });

      sock.on('chat:room', (msg) => {
        this.appendChatMessage(document.getElementById('room-chat-log'), msg);
        if (this.engine) {
          const toast = document.getElementById('match-chat-toast');
          toast.textContent = `${msg.nickname}: ${msg.text}`;
          toast.classList.remove('hidden');
          clearTimeout(this._chatToastTimer);
          this._chatToastTimer = setTimeout(() => toast.classList.add('hidden'), 2600);
        }
      });

      sock.on('room:update', (room) => {
        if (!room) return;
        this.currentRoom = room;
        if (room.status === 'lobby') {
          this.renderLobby(room);
          this.showScreen('lobby');
        }
      });

      sock.on('room:error', ({ message }) => {
        this.elJoinError.textContent = message;
        this.elLobbyError.textContent = message;
      });

      sock.on('game:start', (room) => {
        this.currentRoom = room;
        this.startOnlineMatch(room);
      });

      ['player:move', 'player:jump', 'player:crouch', 'player:skill', 'player:death', 'rescue:started', 'rescue:update', 'rescue:complete'].forEach((ev) => {
        sock.on(ev, (payload) => {
          if (this.engine && !this.isLocalMode) {
            this.engine.applyRemoteEvent(ev, payload);
          }
        });
      });

      sock.on('game:finish', (result) => {
        if (this.engine) {
          this.engine.destroy();
          this.engine = null;
        }
        this.showResult(result);
      });

      sock.on('game:rematch', ({ room, bothAccepted }) => {
        this.currentRoom = room;
        if (bothAccepted) {
          this.renderLobby(room);
          this.showScreen('lobby');
        } else {
          document.getElementById('rematch-status').textContent = 'Um jogador pediu revanche! Clique em JOGAR NOVAMENTE.';
        }
      });
    }

    appendChatMessage(logEl, msg) {
      if (!logEl || !msg) return;
      const div = document.createElement('div');
      div.className = 'chat-msg';
      const strong = document.createElement('strong');
      strong.textContent = `${msg.nickname}: `;
      const span = document.createElement('span');
      span.textContent = msg.text;
      div.appendChild(strong);
      div.appendChild(span);
      logEl.appendChild(div);
      logEl.scrollTop = logEl.scrollHeight;
    }

    setVitorVariant(variant) {
      this.selectedVariant = variant;
      document.getElementById('btn-var-sonic').classList.toggle('active', variant === 'sonic');
      document.getElementById('btn-var-mario').classList.toggle('active', variant === 'mario');
      if (this.currentRoom) {
        sock.send('room:character', { characterId: 'vitor', variantId: variant });
      }
      this.updateCharDetail('vitor', variant);
    }

    renderCharGrid() {
      this.elCharGrid.innerHTML = '';
      cfg.CHARACTERS.forEach((ch) => {
        const card = document.createElement('div');
        card.className = 'char-card' + (ch.id === this.selectedChar ? ' selected' : '');
        card.dataset.charId = ch.id;

        const cvs = document.createElement('canvas');
        cvs.width = 48;
        cvs.height = 72;
        cvs.className = 'pixel-canvas';
        root.PixelSpriteGenerator.drawPortrait(cvs, ch.id, ch.id === 'vitor' ? this.selectedVariant : null);

        const label = document.createElement('div');
        label.className = 'char-card-name';
        label.textContent = ch.name;

        card.appendChild(cvs);
        card.appendChild(label);
        card.onclick = () => {
          root.RetroAudio.playClick();
          this.selectedChar = ch.id;
          document.querySelectorAll('.char-card').forEach((el) => {
            el.classList.toggle('selected', el.dataset.charId === ch.id);
          });
          this.elVitorVarBox.classList.toggle('hidden', ch.id !== 'vitor');
          this.updateCharDetail(ch.id, ch.id === 'vitor' ? this.selectedVariant : null);
          if (this.currentRoom) {
            sock.send('room:character', {
              characterId: ch.id,
              variantId: ch.id === 'vitor' ? this.selectedVariant : null
            });
          }
        };

        this.elCharGrid.appendChild(card);
      });
      this.updateCharDetail(this.selectedChar, null);
    }

    updateCharDetail(charId, variantId) {
      const ch = cfg.getCharacterById(charId);
      const varLabel = variantId ? ` (${variantId.toUpperCase()})` : '';
      this.elCharDetail.innerHTML = `<strong>${ch.name}${varLabel}</strong> — ${ch.identity}.<br><span style="color:#00f5d4">Habilidade: ${ch.skillName}</span> — ${ch.skillDesc}`;
    }

    renderLobby(room) {
      this.elLobbyError.textContent = '';
      this.elLobbyCode.textContent = room.code;
      this.elSelectDiff.value = room.difficulty;
      const isHost = room.hostId === sock.auth?.playerId;
      this.elSelectDiff.disabled = !isHost;

      for (let i = 0; i < 2; i++) {
        const p = room.players[i];
        const avatar = document.getElementById(`slot-${i}-avatar`);
        const nameEl = document.getElementById(`slot-${i}-name`);
        const charEl = document.getElementById(`slot-${i}-char`);
        const statusEl = document.getElementById(`slot-${i}-status`);

        if (!p) {
          nameEl.textContent = 'Aguardando amigo...';
          charEl.textContent = '-';
          statusEl.textContent = 'VAGA ABERTA';
          avatar.getContext('2d').clearRect(0, 0, avatar.width, avatar.height);
        } else {
          const ch = cfg.getCharacterById(p.characterId);
          nameEl.textContent = p.nickname + (p.isHost ? ' ★' : '');
          charEl.textContent = ch.name + (p.variantId ? ` (${p.variantId})` : '');
          statusEl.textContent = !p.online ? 'OFFLINE' : (p.ready ? 'PRONTO!' : 'ESCOLHENDO...');
          root.PixelSpriteGenerator.drawPortrait(avatar, p.characterId, p.variantId);
        }
      }

      const me = room.players.find((p) => p.playerId === sock.auth?.playerId);
      this.elBtnReady.textContent = me && me.ready ? 'CANCELAR PRONTIDÃO' : 'CONFIRMAR PRONTIDÃO';
      const canStart = isHost && room.players.length === 2 && room.players.every((p) => p.ready && p.online);
      this.elBtnStart.disabled = !canStart;
      this.elBtnStart.classList.toggle('hidden', !isHost);
    }

    startOnlineMatch(room) {
      this.isLocalMode = false;
      if (this.engine) this.engine.destroy();
      this.elSpectator.classList.add('hidden');

      const mySlot = Math.max(0, room.players.findIndex((p) => p.playerId === sock.auth?.playerId));
      this.setupHudPlayers(room.players, room.difficulty, mySlot);
      this.showScreen('game');

      this.engine = new root.CoopGameEngine(this.elGameCanvas, {
        mode: 'online',
        localSlot: mySlot,
        difficulty: room.difficulty,
        seed: room.seed,
        startTime: room.startTime,
        players: room.players,
        onLocalAction: (ev, data) => sock.send(ev, data),
        onHudUpdate: (snap) => this.updateHud(snap, mySlot),
        onMatchEnd: (res) => {
          sock.send('game:finish', res);
        }
      });
      this.engine.start();
    }

    openLocalSetup() {
      this.localEditingSlot = 0;
      const nick = this.elNickname.value.trim() || 'Jogador 1';
      document.getElementById('local-0-name').textContent = nick;
      this.renderLocalSetup();
      this.showScreen('localSetup');
    }

    selectLocalEditSlot(slot) {
      this.localEditingSlot = slot;
      this.renderLocalSetup();
    }

    setLocalVitorVariant(variant) {
      this.localChars[this.localEditingSlot].variantId = variant;
      document.getElementById('local-btn-var-sonic').classList.toggle('active', variant === 'sonic');
      document.getElementById('local-btn-var-mario').classList.toggle('active', variant === 'mario');
      this.renderLocalSetup();
    }

    renderLocalSetup() {
      document.getElementById('local-slot-0').style.borderColor = this.localEditingSlot === 0 ? 'var(--neon-blue)' : 'var(--hairline)';
      document.getElementById('local-slot-1').style.borderColor = this.localEditingSlot === 1 ? 'var(--neon-pink)' : 'var(--hairline)';
      document.getElementById('local-editing-label').textContent = `SELECIONANDO PARA: JOGADOR ${this.localEditingSlot + 1}`;

      [0, 1].forEach((i) => {
        const lc = this.localChars[i];
        const ch = cfg.getCharacterById(lc.characterId);
        document.getElementById(`local-${i}-char`).textContent = ch.name + (lc.variantId ? ` (${lc.variantId})` : '');
        root.PixelSpriteGenerator.drawPortrait(document.getElementById(`local-${i}-avatar`), lc.characterId, lc.variantId);
      });

      const active = this.localChars[this.localEditingSlot];
      document.getElementById('local-vitor-variant-box').classList.toggle('hidden', active.characterId !== 'vitor');

      const grid = document.getElementById('local-char-grid');
      grid.innerHTML = '';
      cfg.CHARACTERS.forEach((ch) => {
        const card = document.createElement('div');
        card.className = 'char-card' + (ch.id === active.characterId ? ' selected' : '');
        const cvs = document.createElement('canvas');
        cvs.width = 48;
        cvs.height = 72;
        cvs.className = 'pixel-canvas';
        root.PixelSpriteGenerator.drawPortrait(cvs, ch.id, ch.id === 'vitor' ? (active.variantId || 'sonic') : null);
        const label = document.createElement('div');
        label.className = 'char-card-name';
        label.textContent = ch.name;
        card.appendChild(cvs);
        card.appendChild(label);
        card.onclick = () => {
          root.RetroAudio.playClick();
          this.localChars[this.localEditingSlot] = {
            characterId: ch.id,
            variantId: ch.id === 'vitor' ? (active.variantId || 'sonic') : null
          };
          this.renderLocalSetup();
        };
        grid.appendChild(card);
      });

      const chDef = cfg.getCharacterById(active.characterId);
      const varLabel = active.variantId ? ` (${active.variantId.toUpperCase()})` : '';
      document.getElementById('local-char-detail').innerHTML = `<strong>${chDef.name}${varLabel}</strong> — ${chDef.identity}.<br><span style="color:#2dd4bf">Habilidade: ${chDef.skillName}</span> — ${chDef.skillDesc}`;
    }

    startLocalPractice() {
      this.isLocalMode = true;
      if (this.engine) this.engine.destroy();
      this.elSpectator.classList.add('hidden');

      const nick = this.elNickname.value.trim() || 'Jogador 1';
      const diffId = document.getElementById('local-select-difficulty').value || 'FACIL';
      const players = [
        {
          playerId: 'local1',
          nickname: nick,
          characterId: this.localChars[0].characterId,
          variantId: this.localChars[0].variantId
        },
        {
          playerId: 'local2',
          nickname: 'Parceiro P2',
          characterId: this.localChars[1].characterId,
          variantId: this.localChars[1].variantId
        }
      ];
      this.setupHudPlayers(players, diffId, 0);
      this.showScreen('game');

      this.engine = new root.CoopGameEngine(this.elGameCanvas, {
        mode: 'local',
        localSlot: 0,
        difficulty: diffId,
        seed: Math.floor(Math.random() * 999999),
        players,
        onHudUpdate: (snap) => this.updateHud(snap, 0),
        onMatchEnd: (res) => {
          this.engine.destroy();
          this.engine = null;
          this.showResult({
            victory: res.victory,
            teamScore: res.teamScore,
            goal: res.goal,
            durationMs: res.durationMs,
            obstaclesDestroyed: res.obstaclesDestroyed,
            p1: res.players[0],
            p2: res.players[1]
          });
        }
      });
      this.engine.start();
    }

    setupHudPlayers(players, _diffId, mySlot) {
      [0, 1].forEach((i) => {
        const p = players[i] || players[0];
        const tag = i === 0 ? 'p1' : 'p2';
        document.getElementById(`hud-${tag}-name`).textContent = p.nickname;
        root.PixelSpriteGenerator.drawPortrait(document.getElementById(`hud-${tag}-avatar`), p.characterId, p.variantId);
      });
      const myChar = cfg.getCharacterById(players[mySlot]?.characterId || 'di5');
      document.getElementById('ctrl-skill-label').textContent = myChar.skillName.toUpperCase();
    }

    updateHud(snap, mySlot) {
      document.getElementById('hud-team-score').textContent = snap.teamScore;
      const totalSec = Math.floor((snap.elapsedMs || 0) / 1000);
      const mm = String(Math.floor(totalSec / 60)).padStart(2, '0');
      const ss = String(totalSec % 60).padStart(2, '0');
      document.getElementById('hud-timer').textContent = `${mm}:${ss}`;
      document.getElementById('hud-tier').textContent = snap.difficultyLabel || 'FÁCIL';
      document.getElementById('hud-biome').textContent = snap.biomeLabel || 'BAIRRO';
      document.getElementById('hud-destroyed').textContent = `DESTRUÍDOS: ${snap.obstaclesDestroyed}`;
      document.getElementById('hud-mult').classList.toggle('hidden', snap.scoreMultiplier <= 1);

      snap.players.forEach((p, idx) => {
        const tag = idx === 0 ? 'p1' : 'p2';
        document.getElementById(`hud-${tag}-score`).textContent = `${p.score} pts`;
        const stEl = document.getElementById(`hud-${tag}-state`);
        stEl.textContent = p.alive ? (p.hasShield ? 'ESCUDO' : 'ATIVO') : 'DERROTADO';
        stEl.classList.toggle('dead', !p.alive);
      });

      const me = snap.players[mySlot];
      if (me) {
        this.elSpectator.classList.toggle('hidden', me.alive);
        this.elSpectator.textContent = me.needsRescue
          ? 'VOCÊ CAIU — AGUARDANDO RESGATE DO PARCEIRO!'
          : 'VOCÊ FOI DERROTADO — MODO ESPECTADOR!';
        const cdEl = document.getElementById('ctrl-skill-cd');
        cdEl.textContent = me.cooldownRemainingMs > 0
          ? `RECARGA ${Math.ceil(me.cooldownRemainingMs / 1000)}s`
          : '(X / E) PRONTA!';
      }

      const rescueHud = document.getElementById('rescue-hud');
      if (snap.rescue && snap.rescue.active) {
        rescueHud.classList.remove('hidden');
        document.getElementById('rescue-sub').textContent = `Resgatando ${snap.rescue.fallenName} (colete orbes verdes!)`;
        document.getElementById('rescue-fill').style.width = `${Math.min(100, snap.rescue.progress)}%`;
        document.getElementById('rescue-pts').textContent = `${Math.floor(snap.rescue.progress)} / ${snap.rescue.target} PTS DE RESGATE`;
      } else {
        rescueHud.classList.add('hidden');
      }

      const revivedToast = document.getElementById('revived-toast');
      if (snap.revivedBannerActive) {
        revivedToast.textContent = snap.revivedBannerText || 'PARCEIRO REVIVIDO!';
        revivedToast.classList.remove('hidden');
      } else {
        revivedToast.classList.add('hidden');
      }
    }

    showResult(res) {
      document.getElementById('result-title').textContent = 'FIM DE JOGO, TROPA!';
      document.getElementById('result-subtitle').textContent = 'Corrida infinita encerrada — confira o desempenho da dupla!';
      document.getElementById('res-team-score').textContent = res.teamScore;
      document.getElementById('res-goal').textContent = 'INFINITO';
      document.getElementById('res-time').textContent = `${Math.round((res.durationMs || 0) / 1000)}s`;
      document.getElementById('res-destroyed').textContent = res.obstaclesDestroyed || 0;
      document.getElementById('rematch-status').textContent = '';

      [res.p1, res.p2].forEach((p, idx) => {
        if (!p) return;
        const tag = idx === 0 ? 'p1' : 'p2';
        const ch = cfg.getCharacterById(p.characterId);
        document.getElementById(`res-${tag}-name`).textContent = `${p.nickname} (${ch.name})`;
        document.getElementById(`res-${tag}-detail`).textContent = `${p.score} pts • ${p.skillsUsed || 0} skills`;
        root.PixelSpriteGenerator.drawPortrait(document.getElementById(`res-${tag}-avatar`), p.characterId, p.variantId);
      });

      this.showScreen('result');
    }

    async loadRanking() {
      const tbody = document.getElementById('ranking-tbody');
      tbody.innerHTML = '<tr><td colspan="5">Carregando...</td></tr>';
      try {
        const res = await fetch('/api/ranking');
        const data = await res.json();
        if (!data.topDuos || data.topDuos.length === 0) {
          tbody.innerHTML = '<tr><td colspan="5">Nenhuma partida registrada ainda. Sejam a primeira dupla!</td></tr>';
          return;
        }
        tbody.innerHTML = data.topDuos.map((d, idx) => `
          <tr>
            <td>${idx + 1}º</td>
            <td>${d.p1_name} &amp; ${d.p2_name}</td>
            <td>${d.best_score} pts</td>
            <td>${d.victories}</td>
            <td>${d.matches_played}</td>
          </tr>
        `).join('');
      } catch {
        tbody.innerHTML = '<tr><td colspan="5">Erro ao carregar ranking.</td></tr>';
      }
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    root.App = new AppController();
  });
}(typeof window !== 'undefined' ? window : this));
