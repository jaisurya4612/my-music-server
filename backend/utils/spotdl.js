import { spawn } from 'child_process';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { scanLibrary } from './scanner.js';
import crypto from 'crypto';

const __dirname = dirname(fileURLToPath(import.meta.url));
const songsDir = resolve(__dirname, '../../songs');

// In-memory downloads queue
export const downloadQueue = [];
let activeDownload = null;

export const getQueue = () => {
  return downloadQueue.map(d => ({
    id: d.id,
    url: d.url,
    status: d.status,
    progress: d.progress,
    logs: d.logs,
    addedAt: d.addedAt
  }));
};

export const addDownload = (url) => {
  const download = {
    id: crypto.randomUUID(),
    url,
    status: 'pending',
    progress: 0,
    logs: [],
    child: null,
    addedAt: new Date().toISOString()
  };

  downloadQueue.push(download);
  processQueue();
  return download.id;
};

export const cancelDownload = (id) => {
  const download = downloadQueue.find(d => d.id === id);
  if (!download) return false;

  if (download.status === 'downloading' && download.child) {
    download.child.kill('SIGTERM');
    download.status = 'cancelled';
    download.logs.push('--- Download cancelled by user ---');
    activeDownload = null;
    processQueue();
    return true;
  }

  if (download.status === 'pending') {
    download.status = 'cancelled';
    download.logs.push('--- Download cancelled by user while pending ---');
    return true;
  }

  return false;
};

const processQueue = () => {
  if (activeDownload) return;

  const next = downloadQueue.find(d => d.status === 'pending');
  if (!next) return;

  startDownload(next);
};

const startDownload = (download) => {
  activeDownload = download;
  download.status = 'downloading';
  download.logs.push(`Starting spotdl process for URL: ${download.url}`);
  console.log(`Starting spotdl download: ${download.url}`);

  // Spawn spotdl CLI command. We target standard spotdl.
  // We pass url and download location. spotdl downloads into current directory.
  // Using shell: true handles command matching on Windows.
  const child = spawn('spotdl', ['--generate-lrc', download.url], {
    cwd: songsDir,
    shell: true
  });

  download.child = child;

  const appendLogs = (data) => {
    const text = data.toString();
    // Split by newlines or carriage returns to get progress lines
    const lines = text.split(/[\r\n]+/);
    for (const line of lines) {
      if (line.trim()) {
        download.logs.push(line.trim());
        
        // Truncate logs if they get too long to prevent memory issues
        if (download.logs.length > 500) {
          download.logs.shift();
        }

        // Parse progress. spotdl prints status with percentage like:
        // "Downloading: [name] (45%)" or similar progress bar indicators
        // We match any percentage digits in the string
        const matches = line.match(/(\d+(?:\.\d+)?)%/);
        if (matches) {
          const parsedProgress = Math.min(Math.floor(parseFloat(matches[1])), 100);
          // Only increase progress to avoid reset states when jumping files in a playlist
          if (parsedProgress > download.progress) {
            download.progress = parsedProgress;
          }
        }
      }
    }
  };

  child.stdout.on('data', appendLogs);
  child.stderr.on('data', appendLogs);

  child.on('error', (err) => {
    console.error('Failed to start spotdl:', err);
    download.status = 'failed';
    download.logs.push(`Failed to start spotdl CLI process: ${err.message}`);
    download.logs.push('Please check if spotdl is installed and in the system PATH.');
    activeDownload = null;
    processQueue();
  });

  child.on('close', async (code) => {
    console.log(`spotdl process closed with code ${code}`);
    download.child = null;
    
    if (download.status === 'downloading') {
      if (code === 0) {
        download.status = 'completed';
        download.progress = 100;
        download.logs.push('Download completed successfully.');
      } else {
        download.status = 'failed';
        download.logs.push(`spotdl process failed with exit code ${code}`);
      }
    }

    activeDownload = null;

    // Rescan library automatically if something was downloaded
    if (download.status === 'completed') {
      try {
        download.logs.push('Rescanning library...');
        await scanLibrary();
        download.logs.push('Library rescan finished successfully.');
      } catch (scanErr) {
        console.error('Rescan library error after download:', scanErr);
        download.logs.push(`Library scan failed: ${scanErr.message}`);
      }
    }

    // Process next task
    processQueue();
  });
};
