import fs from 'fs';
import { join, resolve, relative, extname, dirname } from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { parseFile } from 'music-metadata';
import { dbAll, dbRun } from '../db.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const songsDir = resolve(__dirname, '../../songs');
const coversDir = resolve(__dirname, '../cache/covers');

// Ensure covers directory exists
if (!fs.existsSync(coversDir)) {
  fs.mkdirSync(coversDir, { recursive: true });
}

// Recursively find audio files
const getAudioFiles = (dir, files_ = []) => {
  if (!fs.existsSync(dir)) return files_;
  
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      getAudioFiles(fullPath, files_);
    } else {
      const ext = extname(fullPath).toLowerCase();
      if (['.mp3', '.m4a', '.flac', '.ogg', '.wav'].includes(ext)) {
        files_.push(fullPath);
      }
    }
  }
  return files_;
};

export const scanLibrary = async () => {
  console.log(`Starting library scan in: ${songsDir}`);
  const startTime = Date.now();
  
  // 1. Get files on disk
  const filesOnDisk = getAudioFiles(songsDir);
  console.log(`Found ${filesOnDisk.length} audio files on disk.`);

  // 2. Get files in DB
  const dbSongs = await dbAll('SELECT id, filepath, cover_path FROM songs');
  const dbSongMap = new Map(); // filepath -> song
  for (const song of dbSongs) {
    dbSongMap.set(song.filepath, song);
  }

  let added = 0;
  let updated = 0;
  let removed = 0;

  // Set of current file paths for fast lookups
  const filesOnDiskSet = new Set();

  for (const fullPath of filesOnDisk) {
    // Save relative path or absolute path normalized
    const relativePath = relative(songsDir, fullPath).replace(/\\/g, '/');
    filesOnDiskSet.add(relativePath);

    const existingSong = dbSongMap.get(relativePath);

    // If already exists, we skip unless we want to do deep validation (like checks on missing cover art etc.)
    if (existingSong) {
      continue;
    }

    // Try to parse metadata
    try {
      const metadata = await parseFile(fullPath);
      
      const title = metadata.common.title || relativePath.split('/').pop().replace(/\.[^/.]+$/, "");
      const artist = metadata.common.artist || 'Unknown Artist';
      const album = metadata.common.album || 'Unknown Album';
      const duration = metadata.format.duration || 0;
      const genre = metadata.common.genre && metadata.common.genre.length > 0 ? metadata.common.genre[0] : 'Unknown';
      
      // Extract lyrics if available
      let lyrics = null;
      if (metadata.common.lyrics && metadata.common.lyrics.length > 0) {
        lyrics = metadata.common.lyrics.join('\n');
      } else if (metadata.native) {
        // Sometimes lyrics are nested in format-specific tags
        for (const format in metadata.native) {
          const tags = metadata.native[format];
          const lyricsTag = tags.find(t => t.id === 'USLT' || t.id === 'lyrics' || t.id === 'LYRICS');
          if (lyricsTag) {
            lyrics = lyricsTag.value.text || lyricsTag.value;
            break;
          }
        }
      }

      // Handle Cover Art
      let coverPath = null;
      const picture = metadata.common.picture && metadata.common.picture[0];
      if (picture) {
        const ext = picture.format.includes('png') ? 'png' : 'jpg';
        const md5Hash = crypto.createHash('md5').update(relativePath).digest('hex');
        const filename = `${md5Hash}.${ext}`;
        const coverOutPath = join(coversDir, filename);
        
        fs.writeFileSync(coverOutPath, picture.data);
        coverPath = `/cache/covers/${filename}`;
      }

      await dbRun(
        `INSERT INTO songs (filepath, title, artist, album, duration, genre, cover_path, lyrics)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [relativePath, title, artist, album, duration, genre, coverPath, lyrics]
      );
      added++;
    } catch (err) {
      console.error(`Error scanning metadata for ${relativePath}:`, err);
      // Fallback insertion
      const title = relativePath.split('/').pop().replace(/\.[^/.]+$/, "");
      await dbRun(
        `INSERT INTO songs (filepath, title, artist, album, duration, genre, cover_path, lyrics)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [relativePath, title, 'Unknown Artist', 'Unknown Album', 0, 'Unknown', null, null]
      );
      added++;
    }
  }

  // 3. Remove files from DB that no longer exist on disk
  for (const [filepath, song] of dbSongMap.entries()) {
    if (!filesOnDiskSet.has(filepath)) {
      console.log(`Removing non-existent song from database: ${filepath}`);
      
      // Delete cover art if it exists
      if (song.cover_path) {
        const fullCoverPath = join(coversDir, song.cover_path.replace('/cache/covers/', ''));
        if (fs.existsSync(fullCoverPath)) {
          try {
            fs.unlinkSync(fullCoverPath);
          } catch (e) {
            console.error('Error deleting cached cover art:', e);
          }
        }
      }

      // Delete from db
      await dbRun('DELETE FROM songs WHERE id = ?', [song.id]);
      removed++;
    }
  }

  const durationSec = ((Date.now() - startTime) / 1000).toFixed(2);
  console.log(`Scan completed in ${durationSec}s. Added: ${added}, Removed: ${removed}.`);
  return { added, removed, total: filesOnDisk.length, duration: durationSec };
};
