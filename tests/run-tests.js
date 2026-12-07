'use strict';

const assert = require('node:assert/strict');
const { WebSocket } = require('ws');
const { createApp } = require('../server');
const GameConfig = require('../public/js/shared/GameConfig');

function waitForEvent(ws, targetEvent, timeoutMs = 3000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timeout waiting for ${targetEvent}`)), timeoutMs);
    const handler = (raw) => {
      const msg = JSON.parse(raw.toString());
      if (msg.event === targetEvent) {
        clearTimeout(timer);
        ws.off('message', handler);
        resolve(msg.data);
      }
    };
    ws.on('message', handler);
  });
}

async function runTests() {
  // 1. Verify 15 characters and deterministic PRNG
  assert.equal(GameConfig.CHARACTERS.length, 15, 'Deve haver exatamente 15 personagens');
  assert.equal(GameConfig.DIFFICULTIES.FACIL.goal, 1000);
  assert.equal(GameConfig.DIFFICULTIES.EXTREMO.goal, 5000);

  const rngA = GameConfig.createRng(98765);
  const rngB = GameConfig.createRng(98765);
  for (let i = 0; i < 10; i++) {
    assert.equal(rngA(), rngB(), 'PRNG determinístico deve ser idêntico para mesma semente');
  }

  // 2. Start isolated server with in-memory SQLite
  const { httpServer, wsManager, database } = createApp({ dbPath: ':memory:' });
  await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
  const port = httpServer.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;
  const wsUrl = `ws://127.0.0.1:${port}/ws`;

  try {
    // Healthcheck
    const health = await fetch(`${baseUrl}/api/health`).then((r) => r.json());
    assert.equal(health.ok, true);

    // Register 2 players
    const p1Auth = await fetch(`${baseUrl}/api/player/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nickname: 'Di5Tester' })
    }).then((r) => r.json());

    const p2Auth = await fetch(`${baseUrl}/api/player/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nickname: 'WendelTester' })
    }).then((r) => r.json());

    assert.ok(p1Auth.playerId && p1Auth.playerToken);
    assert.ok(p2Auth.playerId && p2Auth.playerToken);

    // Connect 2 real WebSockets
    const ws1 = new WebSocket(wsUrl);
    const ws2 = new WebSocket(wsUrl);
    await Promise.all([
      new Promise((r) => ws1.once('open', r)),
      new Promise((r) => ws2.once('open', r))
    ]);

    const p1AuthOk = waitForEvent(ws1, 'auth:ok');
    ws1.send(JSON.stringify({ event: 'auth', data: p1Auth }));
    await p1AuthOk;

    const p2AuthOk = waitForEvent(ws2, 'auth:ok');
    ws2.send(JSON.stringify({ event: 'auth', data: p2Auth }));
    await p2AuthOk;

    // P1 creates room
    const createdP = waitForEvent(ws1, 'room:update');
    ws1.send(JSON.stringify({ event: 'room:create', data: { difficulty: 'FACIL' } }));
    const room1 = await createdP;
    assert.equal(room1.players.length, 1);

    // P2 joins room
    const joinedP1 = waitForEvent(ws1, 'room:update');
    const joinedP2 = waitForEvent(ws2, 'room:update');
    ws2.send(JSON.stringify({ event: 'room:join', data: { code: room1.code } }));
    const [r1AfterJoin, r2AfterJoin] = await Promise.all([joinedP1, joinedP2]);
    assert.equal(r1AfterJoin.players.length, 2);
    assert.equal(r2AfterJoin.players.length, 2);

    // Character selection (Vitor Mario variant + Nalu)
    const charUpd = waitForEvent(ws2, 'room:update');
    ws1.send(JSON.stringify({ event: 'room:character', data: { characterId: 'vitor', variantId: 'mario' } }));
    const roomAfterChar = await charUpd;
    assert.equal(roomAfterChar.players[0].characterId, 'vitor');
    assert.equal(roomAfterChar.players[0].variantId, 'mario');

    // Both ready
    const ready1 = waitForEvent(ws1, 'room:update');
    ws1.send(JSON.stringify({ event: 'room:ready', data: { ready: true } }));
    await ready1;

    const ready2 = waitForEvent(ws1, 'room:update');
    ws2.send(JSON.stringify({ event: 'room:ready', data: { ready: true } }));
    await ready2;

    // Host starts match
    const start1 = waitForEvent(ws1, 'game:start');
    const start2 = waitForEvent(ws2, 'game:start');
    ws1.send(JSON.stringify({ event: 'game:start', data: {} }));
    const [s1, s2] = await Promise.all([start1, start2]);
    assert.equal(s1.seed, s2.seed, 'Ambos devem receber a mesma semente');
    assert.equal(s1.status, 'playing');

    // Sync jump & skill across sockets
    const jumpSeenByP2 = waitForEvent(ws2, 'player:jump');
    ws1.send(JSON.stringify({ event: 'player:jump', data: {} }));
    const jumpData = await jumpSeenByP2;
    assert.equal(jumpData.slot, 0);

    // Revive system test: P1 falls -> rescue:started -> P2 progresses -> rescue:complete
    const rescueStartedP2 = waitForEvent(ws2, 'rescue:started');
    ws1.send(JSON.stringify({ event: 'player:death', data: { score: 200 } }));
    const rsData = await rescueStartedP2;
    assert.equal(rsData.fallenSlot, 0);

    for (let i = 0; i < 3; i++) {
      const updP1 = waitForEvent(ws1, 'rescue:update');
      ws2.send(JSON.stringify({ event: 'rescue:progress', data: { delta: 30 } }));
      await updP1;
    }

    const revivedP1 = waitForEvent(ws1, 'rescue:complete');
    ws2.send(JSON.stringify({ event: 'rescue:progress', data: { delta: 20 } }));
    const revData = await revivedP1;
    assert.equal(revData.revivedSlot, 0);

    // Second fall by P1 should NOT trigger rescue (max 1 revive per match)
    const death2P2 = waitForEvent(ws2, 'player:death');
    ws1.send(JSON.stringify({ event: 'player:death', data: { score: 300 } }));
    const d2 = await death2P2;
    assert.equal(d2.needsRescue, false);

    // Finish match and check DB + ranking persistence
    const fin1 = waitForEvent(ws1, 'game:finish');
    ws1.send(JSON.stringify({
      event: 'game:finish',
      data: { victory: true, teamScore: 1050, obstaclesDestroyed: 6 }
    }));
    const finished = await fin1;
    assert.equal(finished.victory, true);

    const ranking = await fetch(`${baseUrl}/api/ranking`).then((r) => r.json());
    assert.equal(ranking.ok, true);
    assert.equal(ranking.topDuos.length, 1);
    assert.equal(ranking.topDuos[0].victories, 1);

    // Quickmatch test: P1 creates public room, P2 auto-joins same room
    const qm1 = waitForEvent(ws1, 'room:update');
    ws1.send(JSON.stringify({ event: 'room:quickmatch', data: { difficulty: 'MEDIO' } }));
    const qmRoom1 = await qm1;
    assert.equal(qmRoom1.players.length, 1);

    const qm2 = waitForEvent(ws2, 'room:update');
    ws2.send(JSON.stringify({ event: 'room:quickmatch', data: { difficulty: 'MEDIO' } }));
    const qmRoom2 = await qm2;
    assert.equal(qmRoom2.code, qmRoom1.code);
    assert.equal(qmRoom2.players.length, 2);

    // Chat global & chat room test
    const globalChatSeenByP2 = waitForEvent(ws2, 'chat:global');
    ws1.send(JSON.stringify({ event: 'chat:global', data: { text: 'Fala tropa!' } }));
    const gMsg = await globalChatSeenByP2;
    assert.equal(gMsg.text, 'Fala tropa!');

    const roomChatSeenByP2 = waitForEvent(ws2, 'chat:room');
    ws1.send(JSON.stringify({ event: 'chat:room', data: { text: 'Bora jogar!' } }));
    const rMsg = await roomChatSeenByP2;
    assert.equal(rMsg.text, 'Bora jogar!');

    ws1.close();
    ws2.close();
    console.log('ALL_TESTS_PASSED');
  } finally {
    wsManager.close();
    httpServer.close();
    database.db.close();
  }
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
