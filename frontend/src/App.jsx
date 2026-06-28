import React, { useState, useEffect } from 'react';
import { useAuth } from './context/AuthContext.jsx';
import { usePlayback, PlaybackProvider } from './context/PlaybackContext.jsx';
import { Sidebar } from './components/Sidebar.jsx';
import { PlayerBar } from './components/PlayerBar.jsx';
import { LyricsOverlay } from './components/LyricsOverlay.jsx';
import { Equalizer } from './components/Equalizer.jsx';

// Import Views
import Home from './views/Home.jsx';
import Search from './views/Search.jsx';
import Library from './views/Library.jsx';
import Playlists from './views/Playlists.jsx';
import PlaylistDetail from './views/PlaylistDetail.jsx';
import DownloadMusic from './views/DownloadMusic.jsx';
import Settings from './views/Settings.jsx';

const LoginRegister = () => {
  const { login, register } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!username.trim() || !password.trim()) {
      setError('Please fill in all fields.');
      return;
    }

    try {
      if (isRegister) {
        await register(username.trim(), password);
        setIsRegister(false);
        alert('Registration successful! Please log in.');
      } else {
        await login(username.trim(), password);
      }
    } catch (err) {
      setError(err.message || 'An error occurred.');
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-logo">
          <svg width="36" height="36" viewBox="0 0 300 300" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="150" cy="150" r="130" fill="#1DB954"/>
            <path d="M90 195 C90 175, 120 160, 140 160 L140 70 L220 85 L220 135 L170 125 L170 180 C170 200, 150 215, 130 215 C110 215, 90 200, 90 180 C90 160, 110 145, 130 145 C142 145, 150 150, 150 150" fill="black"/>
          </svg>
          <span>Music Server</span>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {error && <div style={{ color: '#ff5c5c', fontSize: '13px', textAlign: 'center' }}>{error}</div>}
          
          <div className="form-group">
            <label>Username</label>
            <input 
              type="text" 
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your username"
              required
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
            />
          </div>

          <button type="submit" className="auth-btn">
            {isRegister ? 'Register' : 'Log In'}
          </button>
        </form>

        <div className="auth-toggle">
          {isRegister ? (
            <>Already have an account? <span onClick={() => { setIsRegister(false); setError(''); }}>Log In</span></>
          ) : (
            <>Don't have an account? <span onClick={() => { setIsRegister(true); setError(''); }}>Sign Up</span></>
          )}
        </div>
      </div>
    </div>
  );
};

const MainAppLayout = () => {
  const [activeView, setActiveView] = useState('Home'); // Home, Search, Library, Playlists, PlaylistDetail, DownloadMusic, Settings
  const [selectedPlaylistId, setSelectedPlaylistId] = useState(null);

  // Panel Toggles
  const [showQueue, setShowQueue] = useState(false);
  const [showEqualizer, setShowEqualizer] = useState(false);
  const [showLyrics, setShowLyrics] = useState(false);

  const {
    currentSong,
    isPlaying,
    currentTime,
    duration,
    playbackRate,
    queue,
    toasts,
    togglePlay,
    seek,
    changeSpeed,
    nextSong,
    prevSong
  } = usePlayback();

  // Keyboard Shortcuts Hook
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Don't intercept shortcuts when typing in inputs/textareas
      const activeEl = document.activeElement;
      if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.isContentEditable)) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.code === 'ArrowRight' && !e.ctrlKey) {
        e.preventDefault();
        seek(Math.min(currentTime + 5, duration));
      } else if (e.code === 'ArrowLeft' && !e.ctrlKey) {
        e.preventDefault();
        seek(Math.max(currentTime - 5, 0));
      } else if (e.code === 'ArrowRight' && e.ctrlKey) {
        e.preventDefault();
        nextSong();
      } else if (e.code === 'ArrowLeft' && e.ctrlKey) {
        e.preventDefault();
        prevSong();
      } else if (e.code === 'ArrowUp') {
        e.preventDefault();
        changeSpeed(playbackRate + 0.05);
      } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        changeSpeed(playbackRate - 0.05);
      } else if (e.code === 'Slash') {
        // Redirect to search view and focus search input
        e.preventDefault();
        setActiveView('Search');
        setTimeout(() => {
          document.getElementById('global-search-input')?.focus();
        }, 50);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [togglePlay, seek, currentTime, duration, playbackRate, changeSpeed, nextSong, prevSong]);

  const renderView = () => {
    switch (activeView) {
      case 'Home':
        return <Home />;
      case 'Search':
        return <Search />;
      case 'Library':
        return <Library setActiveView={setActiveView} setSelectedPlaylistId={setSelectedPlaylistId} />;
      case 'Playlists':
        return <Playlists setActiveView={setActiveView} setSelectedPlaylistId={setSelectedPlaylistId} />;
      case 'PlaylistDetail':
        return <PlaylistDetail playlistId={selectedPlaylistId} setActiveView={setActiveView} />;
      case 'DownloadMusic':
        return <DownloadMusic />;
      case 'Settings':
        return <Settings />;
      default:
        return <Home />;
    }
  };

  return (
    <div className="app-layout">
      {/* Sidebar Navigation */}
      <Sidebar 
        activeView={activeView} 
        setActiveView={setActiveView} 
        selectedPlaylistId={selectedPlaylistId}
        setSelectedPlaylistId={setSelectedPlaylistId}
      />

      {/* Main View Area */}
      <div className="main-content">
        {renderView()}

        {/* Floating Equalizer Panel */}
        {showEqualizer && <Equalizer />}

        {/* Floating Queue Drawer */}
        {showQueue && (
          <div className="queue-drawer">
            <div className="queue-header">
              <h3 style={{ fontSize: '16px', fontWeight: 700 }}>Playback Queue</h3>
              <button 
                className="icon-btn" 
                onClick={() => setShowQueue(false)}
                style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}
              >
                CLOSE
              </button>
            </div>
            <div className="queue-list">
              {queue.map((song, i) => (
                <div key={i} className="queue-item">
                  <img 
                    src={`/api/library/songs/${song.id}/cover`} 
                    alt={song.title} 
                    style={{ width: '36px', height: '36px', borderRadius: '4px', objectFit: 'cover' }}
                    onError={(e) => {
                      e.target.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36"><rect width="36" height="36" fill="%23282828"/><circle cx="18" cy="18" r="9" fill="%231db954" opacity="0.4"/></svg>';
                    }}
                  />
                  <div className="queue-item-details">
                    <div className="queue-item-title">{song.title}</div>
                    <div className="queue-item-artist">{song.artist}</div>
                  </div>
                </div>
              ))}
              {queue.length === 0 && (
                <div style={{ color: 'var(--color-text-muted)', fontSize: '12px', textAlign: 'center', marginTop: '40px' }}>
                  Queue is empty.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Full screen Lyrics view */}
        {showLyrics && <LyricsOverlay onClose={() => setShowLyrics(false)} />}
      </div>

      {/* Sticky Bottom Control Player */}
      <PlayerBar 
        toggleQueue={() => setShowQueue(!showQueue)} 
        toggleEqualizer={() => setShowEqualizer(!showEqualizer)} 
        toggleLyrics={() => setShowLyrics(!showLyrics)} 
        showQueue={showQueue}
        showEqualizer={showEqualizer}
        showLyrics={showLyrics}
      />

      {/* Floating toasts */}
      <div className="toast-container">
        {toasts.map(toast => (
          <div key={toast.id} className="toast">
            <span>{toast.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const AppContent = () => {
  const { token, loading } = useAuth();

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        backgroundColor: '#121212',
        color: 'white',
        gap: '16px'
      }}>
        <svg width="48" height="48" viewBox="0 0 300 300" fill="none" className="animate-pulse" style={{ animation: 'pulse 1.5s infinite' }} xmlns="http://www.w3.org/2000/svg">
          <circle cx="150" cy="150" r="130" fill="#1DB954"/>
        </svg>
        <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>Resuming session...</span>
      </div>
    );
  }

  return token ? <MainAppLayout /> : <LoginRegister />;
};

export const App = () => {
  return (
    <PlaybackProvider>
      <AppContent />
    </PlaybackProvider>
  );
};

export default App;
