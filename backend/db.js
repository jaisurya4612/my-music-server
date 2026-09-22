import sqlite3 from 'sqlite3';
import bcrypt from 'bcryptjs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dbDir = join(__dirname, 'db');

// Ensure db directory exists
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const dbPath = join(dbDir, 'music_server.db');

// Initialize sqlite3 database connection
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err);
  } else {
    console.log('Connected to SQLite database at:', dbPath);
  }
});

// Enable foreign keys
db.run('PRAGMA foreign_keys = ON;');

// Promisified DB helpers
export const dbRun = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) {
        console.error(`DB Run Error: ${sql} | Params: ${JSON.stringify(params)} |`, err);
        reject(err);
      } else {
        resolve({ id: this.lastID, changes: this.changes });
      }
    });
  });
};

export const dbGet = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) {
        console.error(`DB Get Error: ${sql} | Params: ${JSON.stringify(params)} |`, err);
        reject(err);
      } else {
        resolve(row);
      }
    });
  });
};

export const dbAll = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) {
        console.error(`DB All Error: ${sql} | Params: ${JSON.stringify(params)} |`, err);
        reject(err);
      } else {
        resolve(rows);
      }
    });
  });
};

// Initialize schema
export const initDB = async () => {
  console.log('Initializing database schema...');

  // Users Table
  await dbRun(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Songs Table
  await dbRun(`
    CREATE TABLE IF NOT EXISTS songs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filepath TEXT UNIQUE NOT NULL,
      title TEXT,
      artist TEXT,
      album TEXT,
      duration REAL,
      genre TEXT,
      cover_path TEXT,
      lyrics TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Playlists Table
  await dbRun(`
    CREATE TABLE IF NOT EXISTS playlists (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
    )
  `);

  // Playlist Songs Table
  await dbRun(`
    CREATE TABLE IF NOT EXISTS playlist_songs (
      playlist_id INTEGER NOT NULL,
      song_id INTEGER NOT NULL,
      position INTEGER NOT NULL,
      PRIMARY KEY (playlist_id, song_id),
      FOREIGN KEY (playlist_id) REFERENCES playlists (id) ON DELETE CASCADE,
      FOREIGN KEY (song_id) REFERENCES songs (id) ON DELETE CASCADE
    )
  `);

  // Favorites Table
  await dbRun(`
    CREATE TABLE IF NOT EXISTS favorites (
      user_id INTEGER NOT NULL,
      song_id INTEGER NOT NULL,
      PRIMARY KEY (user_id, song_id),
      FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
      FOREIGN KEY (song_id) REFERENCES songs (id) ON DELETE CASCADE
    )
  `);

  // History Table
  await dbRun(`
    CREATE TABLE IF NOT EXISTS listening_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      song_id INTEGER NOT NULL,
      played_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
      FOREIGN KEY (song_id) REFERENCES songs (id) ON DELETE CASCADE
    )
  `);

  // Playback States Table (for resuming audio layout states)
  await dbRun(`
    CREATE TABLE IF NOT EXISTS playback_states (
      user_id INTEGER PRIMARY KEY,
      current_song_id INTEGER,
      position REAL,
      volume REAL,
      playback_rate REAL,
      queue_songs TEXT,
      shuffle INTEGER DEFAULT 0,
      repeat_mode TEXT DEFAULT 'off',
      FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
      FOREIGN KEY (current_song_id) REFERENCES songs (id) ON DELETE SET NULL
    )
  `);

  // Schema migrations for existing databases
  try {
    await dbRun('ALTER TABLE playback_states ADD COLUMN shuffle INTEGER DEFAULT 0');
  } catch (e) {
    // Column may already exist
  }

  try {
    await dbRun('ALTER TABLE playback_states ADD COLUMN repeat_mode TEXT DEFAULT "off"');
  } catch (e) {
    // Column may already exist
  }

  const userCount = await dbGet('SELECT COUNT(*) as count FROM users');
  if (!userCount || Number(userCount.count) === 0) {
    const defaultUsername = process.env.DEFAULT_USERNAME || 'demo';
    const defaultPassword = process.env.DEFAULT_PASSWORD || 'demo123';
    const passwordHash = await bcrypt.hash(defaultPassword, 10);
    const result = await dbRun(
      'INSERT INTO users (username, password_hash) VALUES (?, ?)',
      [defaultUsername, passwordHash]
    );
    await dbRun('INSERT INTO playlists (user_id, name) VALUES (?, ?)', [result.id, 'My Favorites']);
    console.log(`Created default user: ${defaultUsername}`);
  }

  console.log('Database initialization completed.');
};

export default db;

