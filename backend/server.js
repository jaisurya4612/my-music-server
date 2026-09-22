import express from 'express';
import cors from 'cors';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { initDB } from './db.js';
import { scanLibrary } from './utils/scanner.js';
import authRouter from './routes/auth.js';
import libraryRouter from './routes/library.js';
import playlistsRouter from './routes/playlists.js';
import downloadsRouter from './routes/downloads.js';

dotenv.config();

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS for frontend requests
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// Serve extracted covers cache statically
app.use('/cache/covers', express.static(join(__dirname, 'cache/covers')));

// Register API Routes
app.use('/api/auth', authRouter);
app.use('/api/library', libraryRouter);
app.use('/api/playlists', playlistsRouter);
app.use('/api/downloads', downloadsRouter);

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err);
  res.status(500).json({ error: 'Internal Server Error' });
});

// Initialize DB, run startup scan, and launch server
const startServer = async () => {
  try {
    await initDB();
    
    // Non-blocking initial scan of songs folder
    scanLibrary()
      .then(stats => console.log(`Startup scan finished:`, stats))
      .catch(err => console.error(`Startup scan failed:`, err));

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`=========================================`);
      console.log(`  Music Server Backend running on port ${PORT}`);
      console.log(`=========================================`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
};

startServer();

