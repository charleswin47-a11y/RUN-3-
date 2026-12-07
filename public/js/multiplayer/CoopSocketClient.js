(function (root) {
  'use strict';

  class CoopSocketClient {
    constructor() {
      this.ws = null;
      this.handlers = new Map();
      this.connected = false;
      this.authed = false;
      this.pingMs = 0;
      this.auth = null;
      this.reconnectTimer = null;
      this.pingTimer = null;
      this.connectPromise = null;
    }

    on(event, fn) {
      if (!this.handlers.has(event)) this.handlers.set(event, []);
      this.handlers.get(event).push(fn);
    }

    emitLocal(event, data) {
      const list = this.handlers.get(event) || [];
      for (const fn of list) fn(data);
    }

    getHttpBase() {
      const custom = (localStorage.getItem('ddt_remote_server') || '').trim().replace(/\/+$/, '');
      if (custom && /^https?:\/\//i.test(custom)) return custom;
      return location.origin;
    }

    getWsUrl() {
      const base = this.getHttpBase();
      return base.replace(/^http/i, 'ws') + '/ws';
    }

    setRemoteServer(url, nickname) {
      const clean = (url || '').trim().replace(/\/+$/, '');
      if (clean) localStorage.setItem('ddt_remote_server', clean);
      else localStorage.removeItem('ddt_remote_server');
      this.connected = false;
      this.authed = false;
      this.connectPromise = null;
      if (this.ws) {
        try { this.ws.close(); } catch {}
        this.ws = null;
      }
      return this.connect(nickname);
    }

    async ensureAuth(nickname) {
      const storedId = localStorage.getItem('ddt_player_id');
      const storedToken = localStorage.getItem('ddt_player_token');
      const res = await fetch(`${this.getHttpBase()}/api/player/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId: storedId,
          playerToken: storedToken,
          nickname: nickname || localStorage.getItem('ddt_nickname') || 'Jogador'
        })
      });
      const data = await res.json();
      if (data.ok) {
        this.auth = data;
        localStorage.setItem('ddt_player_id', data.playerId);
        localStorage.setItem('ddt_player_token', data.playerToken);
        localStorage.setItem('ddt_nickname', data.nickname);
      }
      return this.auth;
    }

    connect(nickname) {
      if (this.connectPromise) return this.connectPromise;

      this.connectPromise = this.ensureAuth(nickname).then(() => new Promise((resolve) => {
        if (this.ws && this.ws.readyState === WebSocket.OPEN && this.authed) {
          this.connectPromise = null;
          return resolve(this.auth);
        }

        this.ws = new WebSocket(this.getWsUrl());
        let settled = false;

        this.ws.onopen = () => {
          this.connected = true;
          this.send('auth', this.auth);
          this.emitLocal('connection', { connected: true });
          clearInterval(this.pingTimer);
          this.pingTimer = setInterval(() => {
            if (this.connected) this.send('ping', { t: Date.now() });
          }, 5000);
        };

        this.ws.onmessage = (ev) => {
          let msg;
          try {
            msg = JSON.parse(ev.data);
          } catch {
            return;
          }
          if (msg.event === 'pong') {
            this.pingMs = Math.max(1, Date.now() - (msg.data?.t || Date.now()));
            this.emitLocal('ping', { pingMs: this.pingMs });
            return;
          }
          if (msg.event === 'auth:ok') {
            this.authed = true;
            if (!settled) {
              settled = true;
              this.connectPromise = null;
              resolve(this.auth);
            }
          }
          this.emitLocal(msg.event, msg.data);
        };

        this.ws.onclose = () => {
          this.connected = false;
          this.authed = false;
          this.connectPromise = null;
          clearInterval(this.pingTimer);
          this.emitLocal('connection', { connected: false });
          if (!settled) {
            settled = true;
            resolve(null);
          }
          clearTimeout(this.reconnectTimer);
          this.reconnectTimer = setTimeout(() => this.connect(this.auth?.nickname), 2500);
        };
      }));

      return this.connectPromise;
    }

    async ensureConnected(nickname) {
      await this.ensureAuth(nickname);
      if (this.ws && this.ws.readyState === WebSocket.OPEN && this.authed) {
        this.send('auth', this.auth);
        return true;
      }
      await this.connect(nickname);
      return Boolean(this.ws && this.ws.readyState === WebSocket.OPEN && this.authed);
    }

    send(event, data = {}) {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ event, data }));
      }
    }
  }

  root.CoopSocketClient = new CoopSocketClient();
}(typeof window !== 'undefined' ? window : this));
