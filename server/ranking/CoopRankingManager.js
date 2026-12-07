'use strict';

const GameConfig = require('../../public/js/shared/GameConfig');

class CoopRankingManager {
  constructor(database) {
    this.db = database.db;
  }

  validateMatchSubmission(payload) {
    if (!payload || !payload.matchId || !payload.p1 || !payload.p2) {
      return { ok: false, reason: 'Dados da partida incompletos.' };
    }
    const durationSec = Math.max(1, (Number(payload.durationMs) || 0) / 1000);
    const maxTheoreticalPerPlayer = durationSec * (GameConfig.GAME_CONSTANTS.POINTS_PER_SECOND * 2 + 120) + 400;
    const teamScore = Number(payload.teamScore) || 0;

    if (teamScore < 0 || teamScore > maxTheoreticalPerPlayer * 2) {
      return { ok: false, reason: 'Pontuação fora do limite possível.' };
    }
    if (durationSec < 1 && teamScore > 250) {
      return { ok: false, reason: 'Duração inválida para a pontuação.' };
    }
    return { ok: true };
  }

  recordMatch(payload) {
    const check = this.validateMatchSubmission(payload);
    if (!check.ok) return check;

    const existing = this.db.prepare('SELECT match_id FROM matches WHERE match_id = ?').get(payload.matchId);
    if (existing) {
      return { ok: false, reason: 'Partida já registrada.' };
    }

    const now = Date.now();
    const p1 = payload.p1;
    const p2 = payload.p2;
    const victory = payload.victory ? 1 : 0;
    const teamScore = Math.floor(Number(payload.teamScore) || 0);
    const p1Score = Math.floor(Number(p1.score) || 0);
    const p2Score = Math.floor(Number(p2.score) || 0);

    this.db.prepare(`
      INSERT INTO matches (
        match_id, room_code, difficulty, goal, victory, team_score, duration_ms, obstacles_destroyed,
        p1_id, p1_name, p1_char, p1_score,
        p2_id, p2_name, p2_char, p2_score, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      payload.matchId,
      payload.roomCode || 'LOCAL',
      payload.difficulty || 'FACIL',
      Number(payload.goal) || 1000,
      victory,
      teamScore,
      Math.floor(Number(payload.durationMs) || 0),
      Math.floor(Number(payload.obstaclesDestroyed) || 0),
      p1.playerId,
      p1.nickname,
      p1.characterId,
      p1Score,
      p2.playerId,
      p2.nickname,
      p2.characterId,
      p2Score,
      now
    );

    const ids = [p1.playerId, p2.playerId].sort();
    const duoKey = `${ids[0]}::${ids[1]}`;
    const ordered = ids[0] === p1.playerId
      ? { n1: p1.nickname, n2: p2.nickname, s1: p1Score, s2: p2Score }
      : { n1: p2.nickname, n2: p1.nickname, s1: p2Score, s2: p1Score };

    const duo = this.db.prepare('SELECT * FROM duo_stats WHERE duo_key = ?').get(duoKey);
    if (!duo) {
      this.db.prepare(`
        INSERT INTO duo_stats (duo_key, p1_name, p2_name, matches_played, victories, best_score, best_p1_score, best_p2_score, updated_at)
        VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?)
      `).run(duoKey, ordered.n1, ordered.n2, victory, teamScore, ordered.s1, ordered.s2, now);
    } else {
      this.db.prepare(`
        UPDATE duo_stats
        SET p1_name = ?,
            p2_name = ?,
            matches_played = matches_played + 1,
            victories = victories + ?,
            best_score = MAX(best_score, ?),
            best_p1_score = MAX(best_p1_score, ?),
            best_p2_score = MAX(best_p2_score, ?),
            updated_at = ?
        WHERE duo_key = ?
      `).run(ordered.n1, ordered.n2, victory, teamScore, ordered.s1, ordered.s2, now, duoKey);
    }

    return { ok: true };
  }

  getTopDuos(limit = 20) {
    return this.db.prepare(`
      SELECT duo_key, p1_name, p2_name, matches_played, victories, best_score, best_p1_score, best_p2_score, updated_at
      FROM duo_stats
      ORDER BY best_score DESC, victories DESC, updated_at DESC
      LIMIT ?
    `).all(Math.min(50, Math.max(1, Number(limit) || 20)));
  }

  getRecentMatches(limit = 15) {
    return this.db.prepare(`
      SELECT match_id, room_code, difficulty, goal, victory, team_score, duration_ms, obstacles_destroyed,
             p1_name, p1_char, p1_score, p2_name, p2_char, p2_score, created_at
      FROM matches
      ORDER BY created_at DESC
      LIMIT ?
    `).all(Math.min(50, Math.max(1, Number(limit) || 15)));
  }
}

module.exports = CoopRankingManager;
