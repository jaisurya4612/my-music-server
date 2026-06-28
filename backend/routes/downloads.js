import express from 'express';
import { getQueue, addDownload, cancelDownload } from '../utils/spotdl.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Get the current downloads queue, log states, and execution history
router.get('/', authenticateToken, (req, res) => {
  res.json(getQueue());
});

// Submit a spotdl URL to download
router.post('/', authenticateToken, (req, res) => {
  const { url } = req.body;

  if (!url || !url.trim()) {
    return res.status(400).json({ error: 'Spotify URL is required.' });
  }

  // Basic Spotify URL validation
  const spotifyRegex = /^(https:\/\/open\.spotify\.com\/(track|album|playlist|artist)\/[a-zA-Z0-9]+|spotify:(track|album|playlist|artist):[a-zA-Z0-9]+)/;
  if (!spotifyRegex.test(url.trim())) {
    return res.status(400).json({ error: 'Please enter a valid Spotify track, album, playlist, or artist URL.' });
  }

  try {
    const downloadId = addDownload(url.trim());
    res.status(202).json({ message: 'Download queued successfully.', downloadId });
  } catch (err) {
    console.error('Download dispatch error:', err);
    res.status(500).json({ error: 'Failed to queue download.' });
  }
});

// Cancel or remove a download task
router.delete('/:id', authenticateToken, (req, res) => {
  const { id } = req.params;

  try {
    const success = cancelDownload(id);
    if (success) {
      res.json({ message: 'Download cancelled successfully.' });
    } else {
      res.status(404).json({ error: 'Download task not found or not active.' });
    }
  } catch (err) {
    console.error('Download cancel error:', err);
    res.status(500).json({ error: 'Failed to cancel download task.' });
  }
});

export default router;
