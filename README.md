# Music Server

A premium, Spotify-inspired local music streaming, search, and download manager. This app allows you to play the local tracks in your `songs/` folder, manage custom playlists, check listening history and analytics, adjust playback rates, customize a 5-band equalizer, and download new tracks or playlists from Spotify using `spotdl`.

---

## 🚀 Quick Start (Windows)

Simply double-click the **`run.bat`** file in the project root directory.

This script will:
1. Launch the Backend API server on `http://localhost:5000`.
2. Launch the Frontend Dev server on `http://localhost:5173`.
3. Auto-open your default web browser to the application page.

---

## 🛠️ Prerequisites & Setup

For full functionality, ensure the following are installed on your Windows machine:

1. **Node.js** (v18 or higher recommended)
2. **spotdl CLI**: Used for downloading songs.
   - Install via python pip: `pip install spotdl`
3. **ffmpeg**: Required by spotdl to parse and process audio metadata.
   - Install using winget: `winget install Gyan.FFmpeg` or download from [ffmpeg.org](https://ffmpeg.org).
   - Ensure `ffmpeg.exe` and `spotdl` are added to your Windows Environment System PATH.

### Manual Installation (If not using run.bat)
If you prefer to start elements separately in your terminal:

**1. Set up the Backend:**
```bash
cd backend
npm install
npm start
```

**2. Set up the Frontend:**
```bash
cd frontend
npm install
npm run dev
```

---

## 🎹 Keyboard Shortcuts

You can control music playback and navigate using system-wide hotkeys (disabled when typing inside inputs):

* ⎵ **Spacebar**: Play / Pause audio
* ➡️ **Arrow Right**: Seek forward 5 seconds
* ⬅️ **Arrow Left**: Seek backward 5 seconds
* **Ctrl + Arrow Right**: Jump to Next song
* **Ctrl + Arrow Left**: Jump to Previous song
* ⬆️ **Arrow Up**: Speed up playback speed (+0.05x)
* ⬇️ **Arrow Down**: Slow down playback speed (-0.05x)
* **Slash (/)**: Redirect focus to the global Search input box

---

## 📁 Project Structure

```
music_server/
├── songs/                    # Folder containing downloaded mp3s
├── run.bat                   # Concurrency launcher script
├── README.md                 # System manual
├── backend/                  # Express server
│   ├── cache/covers/         # Extracted song artwork covers
│   ├── db/                   # SQLite database directory
│   ├── utils/
│   │   ├── scanner.js        # ID3 scanner metadata extractor
│   │   └── spotdl.js         # spotdl CLI execution queue manager
│   ├── routes/               # Express API endpoints
│   ├── server.js             # Main server startup
│   └── .env                  # Port & JWT configurations
└── frontend/                 # Vite + React client
    ├── src/
    │   ├── components/       # Player bars, cards, drawers, overlays
    │   ├── context/          # Playback & auth contexts
    │   ├── styles/           # Main CSS stylesheets
    │   └── views/            # Home, Search, Library, Playlists, Settings
    └── index.html            # Entry markup html template
```

---

## 💎 Core Features

1. **Authentication & Multi-Profile**: Session logins with encrypted credentials hashed on the database.
2. **Smart Scanner**: Traverses the `songs/` folder recursively, parses metadata (artist, title, cover, duration) via `music-metadata` and indexes it.
3. **Sticky Bottom Player**: Seeking sliders, volume range controls, quick playback speed toggles (0.5x, 0.75x, 1x, 1.25x, 1.5x, 2x), repeat contexts, and shuffles.
4. **Custom 5-Band Equalizer**: Leverages browser Web Audio API `BiquadFilterNode` to filter frequency gains (60Hz, 230Hz, 910Hz, 4kHz, 14kHz).
5. **Drag-and-Drop Reordering**: Rearrange playlist order natively via HTML5 drags on track rows (synced to the SQLite database).
6. **spotdl Downloader Page**: Paste Spotify URLs, monitor download speeds and progress bars, view raw stdout logs, and automatically rescan when tasks complete.
7. **Listening Dashboard**: "Continue Listening", "Recently Played", "Recently Added", and "Recommended" discovery panels.
8. **Interactive Analytics**: Check total library numbers, top-played artists, and weekly activities.
