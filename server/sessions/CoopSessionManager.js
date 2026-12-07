'use strict';

const crypto = require('node:crypto');

class CoopSessionManager {
  constructor(database) {
    this.db = database.db;
    this.rateLimits = new Map();
    this.handoffSecret = process.env.RUN_INTEGRATION_SECRET || 'dev-run-integration-secret';
  }

  hashToken(token) {
    return crypto.createHash('sha256').update(String(token)).digest('hex');
  }

  sanitizeNickname(raw) {
    const cleaned = String(raw || 'Jogador')
      .replace(/[^\p{L}\p{N}_\- ]/gu, '')
      .trim()
      .slice(0, 16);
    return cleaned.length >= 2 ? cleaned : 'Jogador';
  }

  registerOrAuthPlayer({ playerId, playerToken, nickname }) {
    const now = Date.now();
    const safeName = this.sanitizeNickname(nickname);

    if (playerId && playerToken) {
      const existing = this.db.prepare('SELECT player_id, token_hash FROM players WHERE player_id = ?').get(playerId);
      if (existing && existing.token_hash === this.hashToken(playerToken)) {
        this.db.prepare('UPDATE players SET nickname = ?, last_seen_at = ? WHERE player_id = ?')
          .run(safeName, now, playerId);
        return { playerId, playerToken, nickname: safeName };
      }
    }

    const newId = 'ply_' + crypto.randomBytes(6).toString('hex');
    const newToken = crypto.randomBytes(24).toString('hex');
    this.db.prepare(`
      INSERT INTO players (player_id, token_hash, nickname, created_at, last_seen_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(newId, this.hashToken(newToken), safeName, now, now);

    return { playerId: newId, playerToken: newToken, nickname: safeName };
  }

  verifyPlayer(playerId, playerToken) {
    if (!playerId || !playerToken) return false;
    const row = this.db.prepare('SELECT token_hash FROM players WHERE player_id = ?').get(playerId);
    if (!row) return false;
    return row.token_hash === this.hashToken(playerToken);
  }

  checkRateLimit(socketId, limitPerSecond = 65) {
    const now = Date.now();
    let entry = this.rateLimits.get(socketId);
    if (!entry || now - entry.windowStart >= 1000) {
      entry = { windowStart: now, count: 1 };
      this.rateLimits.set(socketId, entry);
      return true;
    }
    entry.count += 1;
    return entry.count <= limitPerSecond;
  }

  clearRateLimit(socketId) {
    this.rateLimits.delete(socketId);
  }

  // Future A GRANDE FAMILIA RUN temporary handoff token verification (HMAC-SHA256)
  verifyRunHandoffToken(token) {
    if (!token || typeof token !== 'string' || !token.includes('.')) return null;
    const [payloadB64, sig] = token.split('.');
    const expected = crypto.createHmac('sha256', this.handoffSecret).update(payloadB64).digest('base64url');
    if (sig !== expected) return null;
    try {
      const data = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
      if (!data.exp || Date.now() > data.exp) return null;
      return data;
    } catch {
      return null;
    }
  }
}

module.exports = CoopSessionManager;
