import express from 'express';
import fs from 'fs';
import { join, resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { dbAll, dbGet, dbRun } from '../db.js';
import { authenticateToken } from '../middleware/auth.js';
import { scanLibrary } from '../utils/scanner.js';

const router = express.Router();
const __dirname = dirname(fileURLToPath(import.meta.url));
const songsDir = resolve(__dirname, '../../songs');
const cacheCoversDir = resolve(__dirname, '../cache/covers');

// Get all songs with filtering, searching, and sorting
router.get('/songs', authenticateToken, async (req, res) => {
  const userId = req.user.id;
  const { search, artist, album, genre, favoritesOnly, sort, limit = 100, offset = 0 } = req.query;

  let query = `
    SELECT s.*, 
           CASE WHEN f.user_id IS NOT NULL THEN 1 ELSE 0 END as is_favorite
    FROM songs s
    LEFT JOIN favorites f ON f.song_id = s.id AND f.user_id = ?
    WHERE 1=1
  `;
  const params = [userId];

  if (search) {
    query += ` AND (s.title LIKE ? OR s.artist LIKE ? OR s.album LIKE ? OR s.genre LIKE ?)`;
    const searchParam = `%${search}%`;
    params.push(searchParam, searchParam, searchParam, searchParam);
  }

  if (artist) {
    query += ` AND s.artist = ?`;
    params.push(artist);
  }

  if (album) {
    query += ` AND s.album = ?`;
    params.push(album);
  }

  if (genre) {
    query += ` AND s.genre = ?`;
    params.push(genre);
  }

  if (favoritesOnly === 'true' || favoritesOnly === '1') {
    query += ` AND f.user_id IS NOT NULL`;
  }

  // Sorting
  const allowedSorts = {
    title: 's.title ASC',
    artist: 's.artist ASC',
    album: 's.album ASC',
    duration: 's.duration ASC',
    newest: 's.created_at DESC',
    oldest: 's.created_at ASC'
  };

  const orderBy = allowedSorts[sort] || 's.title ASC';
  query += ` ORDER BY ${orderBy}`;

  // Pagination
  query += ` LIMIT ? OFFSET ?`;
  params.push(parseInt(limit, 10), parseInt(offset, 10));

  try {
    const songs = await dbAll(query, params);
    res.json(songs);
  } catch (err) {
    console.error('Failed to get songs:', err);
    res.status(500).json({ error: 'Failed to retrieve songs.' });
  }
});

// Get unique filter dimensions
router.get('/filters', authenticateToken, async (req, res) => {
  try {
    const artists = await dbAll('SELECT DISTINCT artist FROM songs WHERE artist IS NOT NULL AND artist != "" ORDER BY artist ASC');
    const albums = await dbAll('SELECT DISTINCT album FROM songs WHERE album IS NOT NULL AND album != "" ORDER BY album ASC');
    const genres = await dbAll('SELECT DISTINCT genre FROM songs WHERE genre IS NOT NULL AND genre != "" ORDER BY genre ASC');

    res.json({
      artists: artists.map(a => a.artist),
      albums: albums.map(a => a.album),
      genres: genres.map(g => g.genre),
    });
  } catch (err) {
    console.error('Failed to get filters:', err);
    res.status(500).json({ error: 'Failed to retrieve library filters.' });
  }
});

// Trigger folder rescan manually
router.post('/scan', authenticateToken, async (req, res) => {
  try {
    const stats = await scanLibrary();
    res.json({ message: 'Library scanned successfully', stats });
  } catch (err) {
    console.error('Scan error:', err);
    res.status(500).json({ error: 'Failed to scan library.' });
  }
});

// Stream audio file with HTTP Range support
router.get('/songs/:id/stream', async (req, res) => {
  const { id } = req.params;

  try {
    const song = await dbGet('SELECT filepath FROM songs WHERE id = ?', [id]);
    if (!song) {
      return res.status(404).json({ error: 'Song not found in database.' });
    }

    const filepath = join(songsDir, song.filepath);
    if (!fs.existsSync(filepath)) {
      return res.status(404).json({ error: `Audio file not found on disk: ${song.filepath}` });
    }

    const stat = fs.statSync(filepath);
    const fileSize = stat.size;
    const range = req.headers.range;

    if (range) {
      const parts = range.replace(/bytes=/, "").split("-");
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;

      if (start >= fileSize || end >= fileSize) {
        res.status(416).set('Content-Range', `bytes */${fileSize}`).end();
        return;
      }

      const chunksize = (end - start) + 1;
      const file = fs.createReadStream(filepath, { start, end });
      const head = {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunksize,
        'Content-Type': 'audio/mpeg',
      };

      res.writeHead(206, head);
      file.pipe(res);
    } else {
      const head = {
        'Content-Length': fileSize,
        'Content-Type': 'audio/mpeg',
        'Accept-Ranges': 'bytes',
      };
      res.writeHead(200, head);
      fs.createReadStream(filepath).pipe(res);
    }
  } catch (err) {
    console.error('Streaming error:', err);
    res.status(500).json({ error: 'Failed to stream audio file.' });
  }
});

// Serve cached cover art
router.get('/songs/:id/cover', async (req, res) => {
  const { id } = req.params;

  try {
    const song = await dbGet('SELECT cover_path FROM songs WHERE id = ?', [id]);
    
    if (song && song.cover_path) {
      const coverFilename = song.cover_path.replace('/cache/covers/', '');
      const coverFullDiskPath = join(cacheCoversDir, coverFilename);
      
      if (fs.existsSync(coverFullDiskPath)) {
        return res.sendFile(coverFullDiskPath);
      }
    }

    // Default cover art placeholder (glowing SVG)
    res.setHeader('Content-Type', 'image/svg+xml');
    res.send(`
      <svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300">
        <defs>
          <radialGradient id="grad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#1db954" stop-opacity="0.3"/>
            <stop offset="100%" stop-color="#121212"/>
          </radialGradient>
        </defs>
        <rect width="100%" height="100%" fill="#121212"/>
        <circle cx="150" cy="150" r="100" fill="url(#grad)"/>
        <path d="M120 180 C120 160, 140 150, 150 150 L150 90 L200 100 L200 130 L165 125 L165 170 C165 183.8, 153.8 195, 140 195 C126.2 195, 115 183.8, 115 170 C115 156.2, 126.2 145, 140 145 C146 145, 150 148, 150 148 L150 180" fill="none" stroke="#1db954" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    `);
  } catch (err) {
    console.error('Cover art fetch error:', err);
    res.status(500).json({ error: 'Failed to retrieve cover art.' });
  }
});

// Toggle favorite status
router.post('/songs/:id/favorite', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  try {
    const favorite = await dbGet('SELECT * FROM favorites WHERE user_id = ? AND song_id = ?', [userId, id]);
    
    if (favorite) {
      await dbRun('DELETE FROM favorites WHERE user_id = ? AND song_id = ?', [userId, id]);
      res.json({ isFavorite: false });
    } else {
      await dbRun('INSERT INTO favorites (user_id, song_id) VALUES (?, ?)', [userId, id]);
      res.json({ isFavorite: true });
    }
  } catch (err) {
    console.error('Favorite toggle error:', err);
    res.status(500).json({ error: 'Failed to update favorite status.' });
  }
});

// Add to history
router.post('/songs/:id/history', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  try {
    await dbRun('INSERT INTO listening_history (user_id, song_id) VALUES (?, ?)', [userId, id]);
    res.json({ message: 'Playback logged in history.' });
  } catch (err) {
    console.error('History logging error:', err);
    res.status(500).json({ error: 'Failed to log history.' });
  }
});

// Retrieve User Playback State
router.get('/playback', authenticateToken, async (req, res) => {
  const userId = req.user.id;

  try {
    const state = await dbGet('SELECT * FROM playback_states WHERE user_id = ?', [userId]);
    res.json(state || null);
  } catch (err) {
    console.error('Playback state fetch error:', err);
    res.status(500).json({ error: 'Failed to fetch playback state.' });
  }
});

// Save User Playback State
router.post('/playback', authenticateToken, async (req, res) => {
  const userId = req.user.id;
  const { current_song_id, position, volume, playback_rate, queue_songs } = req.body;

  try {
    await dbRun(
      `INSERT INTO playback_states (user_id, current_song_id, position, volume, playback_rate, queue_songs)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET
        current_song_id = excluded.current_song_id,
        position = excluded.position,
        volume = excluded.volume,
        playback_rate = excluded.playback_rate,
        queue_songs = excluded.queue_songs`,
      [userId, current_song_id, position, volume, playback_rate, JSON.stringify(queue_songs)]
    );
    res.json({ message: 'Playback state saved successfully.' });
  } catch (err) {
    console.error('Playback state save error:', err);
    res.status(500).json({ error: 'Failed to save playback state.' });
  }
});

// Get library dashboard statistics (Home sections)
router.get('/dashboard', authenticateToken, async (req, res) => {
  const userId = req.user.id;

  try {
    // 1. Recently Played (last 6 distinct songs)
    const recentlyPlayed = await dbAll(`
      SELECT s.*, MAX(h.played_at) as last_played,
             CASE WHEN f.user_id IS NOT NULL THEN 1 ELSE 0 END as is_favorite
      FROM listening_history h
      JOIN songs s ON s.id = h.song_id
      LEFT JOIN favorites f ON f.song_id = s.id AND f.user_id = ?
      WHERE h.user_id = ?
      GROUP BY s.id
      ORDER BY last_played DESC
      LIMIT 6
    `, [userId, userId]);

    // 2. Continue Listening (last played song detail)
    const continueListening = await dbGet(`
      SELECT s.*, h.played_at,
             CASE WHEN f.user_id IS NOT NULL THEN 1 ELSE 0 END as is_favorite
      FROM listening_history h
      JOIN songs s ON s.id = h.song_id
      LEFT JOIN favorites f ON f.song_id = s.id AND f.user_id = ?
      WHERE h.user_id = ?
      ORDER BY h.played_at DESC
      LIMIT 1
    `, [userId, userId]);

    // 3. Most Played Songs (top 6)
    const topSongs = await dbAll(`
      SELECT s.*, COUNT(h.id) as play_count,
             CASE WHEN f.user_id IS NOT NULL THEN 1 ELSE 0 END as is_favorite
      FROM listening_history h
      JOIN songs s ON s.id = h.song_id
      LEFT JOIN favorites f ON f.song_id = s.id AND f.user_id = ?
      WHERE h.user_id = ?
      GROUP BY s.id
      ORDER BY play_count DESC
      LIMIT 6
    `, [userId, userId]);

    // 4. Recently Added Songs (newest 6 uploaded/downloaded)
    const recentlyAdded = await dbAll(`
      SELECT s.*, 
             CASE WHEN f.user_id IS NOT NULL THEN 1 ELSE 0 END as is_favorite
      FROM songs s
      LEFT JOIN favorites f ON f.song_id = s.id AND f.user_id = ?
      ORDER BY s.created_at DESC
      LIMIT 6
    `, [userId]);

    // 5. Recommended (songs in genres user plays most, or just random selections from library)
    const recommended = await dbAll(`
      SELECT s.*,
             CASE WHEN f.user_id IS NOT NULL THEN 1 ELSE 0 END as is_favorite
      FROM songs s
      LEFT JOIN favorites f ON f.song_id = s.id AND f.user_id = ?
      ORDER BY RANDOM()
      LIMIT 6
    `, [userId]);

    res.json({
      recentlyPlayed,
      continueListening: continueListening || null,
      topSongs,
      recentlyAdded,
      recommended
    });
  } catch (err) {
    console.error('Failed to get dashboard data:', err);
    res.status(500).json({ error: 'Failed to retrieve dashboard sections.' });
  }
});

// Get detailed stats panel analytics (for Settings view)
router.get('/stats', authenticateToken, async (req, res) => {
  const userId = req.user.id;

  try {
    // Top Artists
    const topArtists = await dbAll(`
      SELECT s.artist, COUNT(h.id) as play_count
      FROM listening_history h
      JOIN songs s ON s.id = h.song_id
      WHERE h.user_id = ? AND s.artist != 'Unknown Artist'
      GROUP BY s.artist
      ORDER BY play_count DESC
      LIMIT 10
    `, [userId]);

    // Play count history over time (grouped by date)
    const listenTrend = await dbAll(`
      SELECT DATE(played_at) as date, COUNT(id) as count
      FROM listening_history
      WHERE user_id = ? AND played_at >= date('now', '-7 days')
      GROUP BY date
      ORDER BY date ASC
    `, [userId]);

    // Total library size
    const libraryCount = await dbGet('SELECT COUNT(*) as count FROM songs');

    res.json({
      topArtists,
      listenTrend,
      totalSongs: libraryCount.count
    });
  } catch (err) {
    console.error('Failed to get stats data:', err);
    res.status(500).json({ error: 'Failed to retrieve stats analytics.' });
  }
});

export default router;
