'use strict';

const http = require('node:http');
const path = require('node:path');
const express = require('express');

const Database = require('./server/database/Database');
const CoopSessionManager = require('./server/sessions/CoopSessionManager');
const CoopRoomManager = require('./server/rooms/CoopRoomManager');
const CoopRankingManager = require('./server/ranking/CoopRankingManager');
const CoopWebSocketManager = require('./server/websocket/CoopWebSocketManager');

function createApp(options = {}) {
  const app = express();
  app.use(express.json({ limit: '64kb' }));
  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  });

  const database = new Database(options.dbPath);
  const sessionManager = new CoopSessionManager(database);
  const roomManager = new CoopRoomManager(options);
  const rankingManager = new CoopRankingManager(database);

  // Healthcheck for Render & monitoring
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'dupla-da-tropa',
      roomsActive: roomManager.rooms.size,
      timestamp: Date.now()
    });
  });

  // Register or authenticate persistent player identity
  app.post('/api/player/register', (req, res) => {
    const { playerId, playerToken, nickname } = req.body || {};
    const auth = sessionManager.registerOrAuthPlayer({ playerId, playerToken, nickname });
    res.json({ ok: true, ...auth });
  });

  // Future A GRANDE FAMILIA RUN handoff endpoint (POST with temporary server-signed token)
  app.post('/api/auth/run-handoff', (req, res) => {
    const { handoffToken } = req.body || {};
    const claims = sessionManager.verifyRunHandoffToken(handoffToken);
    if (!claims) {
      return res.status(401).json({ ok: false, error: 'Token de integração inválido ou expirado.' });
    }
    const auth = sessionManager.registerOrAuthPlayer({ nickname: claims.nickname });
    return res.json({ ok: true, ...auth, source: 'run-handoff' });
  });

  // Cooperative ranking endpoints
  app.get('/api/ranking', (_req, res) => {
    res.json({
      ok: true,
      topDuos: rankingManager.getTopDuos(20),
      recentMatches: rankingManager.getRecentMatches(12)
    });
  });

  // Serve frontend static assets
  const publicDir = path.join(__dirname, 'public');
  app.use(express.static(publicDir));

  app.get('*', (_req, res) => {
    res.sendFile(path.join(publicDir, 'index.html'));
  });

  const httpServer = http.createServer(app);
  const wsManager = new CoopWebSocketManager(httpServer, {
    sessionManager,
    roomManager,
    rankingManager
  });

  return {
    app,
    httpServer,
    wsManager,
    database,
    sessionManager,
    roomManager,
    rankingManager
  };
}

if (require.main === module) {
  const PORT = Number(process.env.PORT || 3000);
  const { httpServer } = createApp();
  httpServer.listen(PORT, () => {
    console.log(`[DUPLA DA TROPA] Servidor rodando em http://localhost:${PORT}`);
  });
}

module.exports = { createApp };
