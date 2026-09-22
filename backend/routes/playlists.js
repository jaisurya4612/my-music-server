import express from 'express';
import { dbAll, dbGet, dbRun } from '../db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Get all playlists for user with track counts
router.get('/', authenticateToken, async (req, res) => {
  const userId = req.user.id;

  try {
    const playlists = await dbAll(`
      SELECT p.*, COUNT(ps.song_id) as track_count
      FROM playlists p
      LEFT JOIN playlist_songs ps ON ps.playlist_id = p.id
      WHERE p.user_id = ?
      GROUP BY p.id
      ORDER BY p.name ASC
    `, [userId]);

    for (let playlist of playlists) {
      if (playlist.track_count > 0) {
        const topSongs = await dbAll(`
          SELECT song_id FROM playlist_songs 
          WHERE playlist_id = ? 
          ORDER BY position ASC 
          LIMIT 4
        `, [playlist.id]);
        playlist.preview_song_ids = topSongs.map(s => s.song_id);
      } else {
        playlist.preview_song_ids = [];
      }
    }

    res.json(playlists);
  } catch (err) {
    console.error('Failed to get playlists:', err);
    res.status(500).json({ error: 'Failed to retrieve playlists.' });
  }
});

// Create a new playlist
router.post('/', authenticateToken, async (req, res) => {
  const userId = req.user.id;
  const { name } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Playlist name is required.' });
  }

  try {
    const result = await dbRun(
      'INSERT INTO playlists (user_id, name) VALUES (?, ?)',
      [userId, name.trim()]
    );
    res.status(201).json({ id: result.id, name: name.trim(), track_count: 0 });
  } catch (err) {
    console.error('Failed to create playlist:', err);
    res.status(500).json({ error: 'Failed to create playlist.' });
  }
});

// Get detailed playlist with sorted songs
router.get('/:id', authenticateToken, async (req, res) => {
  const userId = req.user.id;
  const { id } = req.params;

  try {
    const playlist = await dbGet('SELECT * FROM playlists WHERE id = ? AND user_id = ?', [id, userId]);
    if (!playlist) {
      return res.status(404).json({ error: 'Playlist not found.' });
    }

    const songs = await dbAll(`
      SELECT s.*, ps.position,
             CASE WHEN f.user_id IS NOT NULL THEN 1 ELSE 0 END as is_favorite
      FROM playlist_songs ps
      JOIN songs s ON s.id = ps.song_id
      LEFT JOIN favorites f ON f.song_id = s.id AND f.user_id = ?
      WHERE ps.playlist_id = ?
      ORDER BY ps.position ASC
    `, [userId, id]);

    res.json({
      ...playlist,
      songs
    });
  } catch (err) {
    console.error('Failed to get playlist details:', err);
    res.status(500).json({ error: 'Failed to retrieve playlist details.' });
  }
});

// Rename playlist
router.put('/:id', authenticateToken, async (req, res) => {
  const userId = req.user.id;
  const { id } = req.params;
  const { name } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Playlist name is required.' });
  }

  try {
    const playlist = await dbGet('SELECT id FROM playlists WHERE id = ? AND user_id = ?', [id, userId]);
    if (!playlist) {
      return res.status(404).json({ error: 'Playlist not found.' });
    }

    await dbRun('UPDATE playlists SET name = ? WHERE id = ?', [name.trim(), id]);
    res.json({ message: 'Playlist renamed successfully.' });
  } catch (err) {
    console.error('Failed to rename playlist:', err);
    res.status(500).json({ error: 'Failed to rename playlist.' });
  }
});

// Delete playlist
router.delete('/:id', authenticateToken, async (req, res) => {
  const userId = req.user.id;
  const { id } = req.params;

  try {
    const playlist = await dbGet('SELECT id FROM playlists WHERE id = ? AND user_id = ?', [id, userId]);
    if (!playlist) {
      return res.status(404).json({ error: 'Playlist not found.' });
    }

    await dbRun('DELETE FROM playlists WHERE id = ?', [id]);
    res.json({ message: 'Playlist deleted successfully.' });
  } catch (err) {
    console.error('Failed to delete playlist:', err);
    res.status(500).json({ error: 'Failed to delete playlist.' });
  }
});

// Add song to playlist
router.post('/:id/songs', authenticateToken, async (req, res) => {
  const userId = req.user.id;
  const { id } = req.params;
  const { songId } = req.body;

  if (!songId) {
    return res.status(400).json({ error: 'Song ID is required.' });
  }

  try {
    // Verify playlist ownership
    const playlist = await dbGet('SELECT id FROM playlists WHERE id = ? AND user_id = ?', [id, userId]);
    if (!playlist) {
      return res.status(404).json({ error: 'Playlist not found.' });
    }

    // Verify song exists
    const song = await dbGet('SELECT id FROM songs WHERE id = ?', [songId]);
    if (!song) {
      return res.status(404).json({ error: 'Song not found.' });
    }

    // Check if song already in playlist
    const exists = await dbGet('SELECT * FROM playlist_songs WHERE playlist_id = ? AND song_id = ?', [id, songId]);
    if (exists) {
      return res.status(409).json({ error: 'Song is already in this playlist.' });
    }

    // Find next position index
    const maxPosRow = await dbGet('SELECT MAX(position) as maxPos FROM playlist_songs WHERE playlist_id = ?', [id]);
    const nextPos = (maxPosRow && maxPosRow.maxPos !== null) ? maxPosRow.maxPos + 1 : 0;

    await dbRun(
      'INSERT INTO playlist_songs (playlist_id, song_id, position) VALUES (?, ?, ?)',
      [id, songId, nextPos]
    );

    res.status(201).json({ message: 'Song added to playlist.' });
  } catch (err) {
    console.error('Failed to add song to playlist:', err);
    res.status(500).json({ error: 'Failed to add song to playlist.' });
  }
});

// Remove song from playlist
router.delete('/:id/songs/:songId', authenticateToken, async (req, res) => {
  const userId = req.user.id;
  const { id, songId } = req.params;

  try {
    // Verify playlist ownership
    const playlist = await dbGet('SELECT id FROM playlists WHERE id = ? AND user_id = ?', [id, userId]);
    if (!playlist) {
      return res.status(404).json({ error: 'Playlist not found.' });
    }

    await dbRun('DELETE FROM playlist_songs WHERE playlist_id = ? AND song_id = ?', [id, songId]);
    res.json({ message: 'Song removed from playlist.' });
  } catch (err) {
    console.error('Failed to remove song from playlist:', err);
    res.status(500).json({ error: 'Failed to remove song from playlist.' });
  }
});

// Reorder playlist tracks (drag-and-drop sync)
router.put('/:id/songs/reorder', authenticateToken, async (req, res) => {
  const userId = req.user.id;
  const { id } = req.params;
  const { songIds } = req.body; // Array of song IDs in their new order

  if (!songIds || !Array.isArray(songIds)) {
    return res.status(400).json({ error: 'Invalid songIds array provided.' });
  }

  try {
    // Verify playlist ownership
    const playlist = await dbGet('SELECT id FROM playlists WHERE id = ? AND user_id = ?', [id, userId]);
    if (!playlist) {
      return res.status(404).json({ error: 'Playlist not found.' });
    }

    // Reorder inside a transaction-like sequence (or just simple statements)
    // To be perfectly safe and correct, we update position of each songId to its index
    for (let i = 0; i < songIds.length; i++) {
      const songId = songIds[i];
      await dbRun(
        'UPDATE playlist_songs SET position = ? WHERE playlist_id = ? AND song_id = ?',
        [i, id, songId]
      );
    }

    res.json({ message: 'Playlist reordered successfully.' });
  } catch (err) {
    console.error('Failed to reorder playlist songs:', err);
    res.status(500).json({ error: 'Failed to reorder playlist songs.' });
  }
});

// Get or create the user's Favourites playlist
router.get('/favourites', authenticateToken, async (req, res) => {
  const userId = req.user.id;

  try {
    let playlist = await dbGet(
      "SELECT * FROM playlists WHERE user_id = ? AND name = 'Favourites'",
      [userId]
    );

    if (!playlist) {
      const result = await dbRun(
        "INSERT INTO playlists (user_id, name) VALUES (?, 'Favourites')",
        [userId]
      );
      playlist = { id: result.id, name: 'Favourites', user_id: userId };
    }

    // Also get the song IDs currently in it
    const songs = await dbAll(
      'SELECT song_id FROM playlist_songs WHERE playlist_id = ? ORDER BY position ASC',
      [playlist.id]
    );

    res.json({ id: playlist.id, songIds: songs.map(s => s.song_id) });
  } catch (err) {
    console.error('Failed to get favourites playlist:', err);
    res.status(500).json({ error: 'Failed to retrieve favourites playlist.' });
  }
});

// Toggle a song in the Favourites playlist (synced with the heart/favorite action)
router.post('/favourites/toggle', authenticateToken, async (req, res) => {
  const userId = req.user.id;
  const { songId } = req.body;

  if (!songId) {
    return res.status(400).json({ error: 'Song ID is required.' });
  }

  try {
    // Get or create Favourites playlist
    let playlist = await dbGet(
      "SELECT * FROM playlists WHERE user_id = ? AND name = 'Favourites'",
      [userId]
    );

    if (!playlist) {
      const result = await dbRun(
        "INSERT INTO playlists (user_id, name) VALUES (?, 'Favourites')",
        [userId]
      );
      playlist = { id: result.id };
    }

    // Check if song is already in the playlist
    const exists = await dbGet(
      'SELECT * FROM playlist_songs WHERE playlist_id = ? AND song_id = ?',
      [playlist.id, songId]
    );

    if (exists) {
      // Remove from playlist
      await dbRun(
        'DELETE FROM playlist_songs WHERE playlist_id = ? AND song_id = ?',
        [playlist.id, songId]
      );
      res.json({ added: false, playlistId: playlist.id });
    } else {
      // Add to playlist at the end
      const maxPosRow = await dbGet(
        'SELECT MAX(position) as maxPos FROM playlist_songs WHERE playlist_id = ?',
        [playlist.id]
      );
      const nextPos = (maxPosRow && maxPosRow.maxPos !== null) ? maxPosRow.maxPos + 1 : 0;

      await dbRun(
        'INSERT INTO playlist_songs (playlist_id, song_id, position) VALUES (?, ?, ?)',
        [playlist.id, songId, nextPos]
      );
      res.json({ added: true, playlistId: playlist.id });
    }
  } catch (err) {
    console.error('Failed to toggle favourites playlist:', err);
    res.status(500).json({ error: 'Failed to update favourites playlist.' });
  }
});

export default router;
