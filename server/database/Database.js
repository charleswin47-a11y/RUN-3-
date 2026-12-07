'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

class Database {
  constructor(dbPath) {
    const rawPath = dbPath || process.env.DB_PATH || './data/dupla_da_tropa.db';
    const resolved = rawPath === ':memory:' ? ':memory:' : path.resolve(rawPath);
    if (resolved !== ':memory:') {
      fs.mkdirSync(path.dirname(resolved), { recursive: true });
    }
    this.db = new DatabaseSync(resolved);
    this.init();
  }

  init() {
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS players (
        player_id TEXT PRIMARY KEY,
        token_hash TEXT NOT NULL,
        nickname TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        last_seen_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS matches (
        match_id TEXT PRIMARY KEY,
        room_code TEXT NOT NULL,
        difficulty TEXT NOT NULL,
        goal INTEGER NOT NULL,
        victory INTEGER NOT NULL,
        team_score INTEGER NOT NULL,
        duration_ms INTEGER NOT NULL,
        obstacles_destroyed INTEGER NOT NULL,
        p1_id TEXT NOT NULL,
        p1_name TEXT NOT NULL,
        p1_char TEXT NOT NULL,
        p1_score INTEGER NOT NULL,
        p2_id TEXT NOT NULL,
        p2_name TEXT NOT NULL,
        p2_char TEXT NOT NULL,
        p2_score INTEGER NOT NULL,
        created_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS duo_stats (
        duo_key TEXT PRIMARY KEY,
        p1_name TEXT NOT NULL,
        p2_name TEXT NOT NULL,
        matches_played INTEGER NOT NULL DEFAULT 0,
        victories INTEGER NOT NULL DEFAULT 0,
        best_score INTEGER NOT NULL DEFAULT 0,
        best_p1_score INTEGER NOT NULL DEFAULT 0,
        best_p2_score INTEGER NOT NULL DEFAULT 0,
        updated_at INTEGER NOT NULL
      );
    `);
  }
}

module.exports = Database;
