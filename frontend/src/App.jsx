import React, { useState, useEffect } from 'react';
import { ChevronUp, ChevronDown, Trash2, Plus, Search as SearchIcon, X } from 'lucide-react';
import { useAuth } from './context/AuthContext.jsx';
import { usePlayback, PlaybackProvider } from './context/PlaybackContext.jsx';
import { Sidebar } from './components/Sidebar.jsx';
import { PlayerBar } from './components/PlayerBar.jsx';
import { LyricsOverlay } from './components/LyricsOverlay.jsx';
import { Equalizer } from './components/Equalizer.jsx';
import { MobileNav } from './components/MobileNav.jsx';
import { MobileNowPlaying } from './components/MobileNowPlaying.jsx';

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
        <div className="auth-logo" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
          <img src="/favicon.svg" alt="Aurora Logo" width="36" height="36" />
          <span>Aurora Music</span>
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

          <div style={{ marginTop: '12px', color: '#9aa4af', fontSize: '13px', textAlign: 'center' }}>
            Demo account: demo / demo123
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
  const { token } = useAuth();
  const [activeView, setActiveView] = useState('Home');
  const [selectedPlaylistId, setSelectedPlaylistId] = useState(null);

  // Panel Toggles
  const [showQueue, setShowQueue] = useState(false);
  const [showEqualizer, setShowEqualizer] = useState(false);
  const [showLyrics, setShowLyrics] = useState(false);
  const [mobileNowPlayingOpen, setMobileNowPlayingOpen] = useState(false);

  // Add Song inline picker state inside Queue Drawer
  const [showAddPicker, setShowAddPicker] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');
  const [pickerSongs, setPickerSongs] = useState([]);

  const {
    currentSong,
    isPlaying,
    currentTime,
    duration,
    playbackRate,
    queue,
    queueIndex,
    isRandomMode,
    stopRandom,
    toggleStopRandom,
    reorderQueue,
    removeFromQueue,
    addToQueue,
    playSong,
    toasts,
    togglePlay,
    seek,
    changeSpeed,
    nextSong,
    prevSong
  } = usePlayback();

  useEffect(() => {
    if (showAddPicker && token) {
      fetch(`/api/library/songs?limit=10000&search=${encodeURIComponent(pickerSearch)}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      .then(res => res.json())
      .then(data => setPickerSongs(data))
      .catch(console.error);
    }
  }, [showAddPicker, pickerSearch, token]);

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

        {/* Floating Expanded Queue Drawer */}
        {showQueue && (
          <div className="queue-drawer" style={{ width: '380px', display: 'flex', flexDirection: 'column' }}>
            <div className="queue-header" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '10px', paddingBottom: '12px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
              <div style={{ display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <h3 style={{ fontSize: '16px', fontWeight: 700, margin: 0 }}>Playback Queue</h3>
                  <span style={{
                    fontSize: '11px',
                    padding: '2px 8px',
                    borderRadius: '12px',
                    backgroundColor: stopRandom ? 'rgba(255,255,255,0.1)' : 'rgba(29, 185, 84, 0.2)',
                    color: stopRandom ? 'var(--color-text-secondary)' : 'var(--color-primary)',
                    fontWeight: 600
                  }}>
                    {stopRandom ? 'Random Stopped' : 'Random Active'}
                  </span>
                </div>
                <button 
                  className="icon-btn" 
                  onClick={() => setShowQueue(false)}
                  style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}
                >
                  CLOSE
                </button>
              </div>

              {/* Queue Controls Toolbar inside Tab */}
              <div style={{ display: 'flex', gap: '8px', width: '100%', flexWrap: 'wrap' }}>
                <button
                  onClick={() => setShowAddPicker(!showAddPicker)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 12px',
                    borderRadius: '20px',
                    backgroundColor: showAddPicker ? 'white' : 'rgba(255,255,255,0.08)',
                    color: showAddPicker ? 'black' : 'white',
                    border: 'none',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  <Plus size={14} /> Add Song to Queue
                </button>

                <button
                  onClick={toggleStopRandom}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 12px',
                    borderRadius: '20px',
                    backgroundColor: stopRandom ? 'var(--color-primary)' : 'rgba(255,255,255,0.08)',
                    color: stopRandom ? 'black' : 'white',
                    border: 'none',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  {stopRandom ? 'Resume Random' : 'Stop Random'}
                </button>
              </div>

              {/* Add Song Picker Inline Search */}
              {showAddPicker && (
                <div style={{ width: '100%', marginTop: '8px', backgroundColor: 'rgba(0,0,0,0.4)', padding: '10px', borderRadius: '8px' }}>
                  <div style={{ position: 'relative', marginBottom: '8px' }}>
                    <SearchIcon size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-secondary)' }} />
                    <input
                      type="text"
                      placeholder="Search song to add..."
                      value={pickerSearch}
                      onChange={(e) => setPickerSearch(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '6px 10px 6px 32px',
                        borderRadius: '20px',
                        backgroundColor: '#282828',
                        border: 'none',
                        color: 'white',
                        fontSize: '12px'
                      }}
                    />
                  </div>
                  <div style={{ maxHeight: '140px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {pickerSongs.slice(0, 10).map((song) => (
                      <div
                        key={song.id}
                        onClick={() => {
                          addToQueue(song);
                          setShowAddPicker(false);
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justify: 'space-between',
                          padding: '4px 8px',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          backgroundColor: 'rgba(255,255,255,0.03)'
                        }}
                      >
                        <span style={{ fontSize: '12px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '240px' }}>
                          {song.title} - <span style={{ color: 'var(--color-text-secondary)' }}>{song.artist}</span>
                        </span>
                        <Plus size={14} style={{ color: 'var(--color-primary)', flexShrink: 0 }} />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="queue-list" style={{ flex: 1, overflowY: 'auto' }}>
              {queue.map((song, i) => {
                const isCurrent = i === queueIndex;
                return (
                  <div 
                    key={`${song.id}-${i}`} 
                    className="queue-item"
                    style={{
                      backgroundColor: isCurrent ? 'rgba(29, 185, 84, 0.12)' : 'transparent',
                      borderLeft: isCurrent ? '3px solid var(--color-primary)' : '3px solid transparent',
                      padding: '8px 12px',
                      display: 'flex',
                      alignItems: 'center',
                      justify: 'space-between'
                    }}
                  >
                    <div 
                      style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, cursor: 'pointer', overflow: 'hidden' }}
                      onClick={() => playSong(song, queue, { keepQueue: true })}
                    >
                      <img 
                        src={`/api/library/songs/${song.id}/cover`} 
                        alt={song.title} 
                        style={{ width: '36px', height: '36px', borderRadius: '4px', objectFit: 'cover' }}
                        onError={(e) => {
                          e.target.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36"><rect width="36" height="36" fill="%23282828"/><circle cx="18" cy="18" r="9" fill="%231db954" opacity="0.4"/></svg>';
                        }}
                      />
                      <div className="queue-item-details" style={{ overflow: 'hidden' }}>
                        <div className="queue-item-title" style={{ color: isCurrent ? 'var(--color-primary)' : 'white', fontWeight: isCurrent ? 700 : 400 }}>{song.title}</div>
                        <div className="queue-item-artist">{song.artist}</div>
                      </div>
                    </div>

                    {/* Queue Actions (Up, Down, Remove) */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <button 
                        className="icon-btn"
                        disabled={i === 0}
                        onClick={() => reorderQueue(i, i - 1)}
                        title="Move Up"
                        style={{ padding: '4px', opacity: i === 0 ? 0.3 : 0.8 }}
                      >
                        <ChevronUp size={16} />
                      </button>
                      <button 
                        className="icon-btn"
                        disabled={i === queue.length - 1}
                        onClick={() => reorderQueue(i, i + 1)}
                        title="Move Down"
                        style={{ padding: '4px', opacity: i === queue.length - 1 ? 0.3 : 0.8 }}
                      >
                        <ChevronDown size={16} />
                      </button>
                      <button 
                        className="icon-btn"
                        onClick={() => removeFromQueue(i)}
                        title="Remove from Queue"
                        style={{ padding: '4px', color: '#ff5c5c', opacity: 0.8 }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                );
              })}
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

      {/* Mobile Bottom Navigation */}
      <MobileNav
        activeView={activeView}
        setActiveView={setActiveView}
        selectedPlaylistId={selectedPlaylistId}
        setSelectedPlaylistId={setSelectedPlaylistId}
      />

      {/* Sticky Bottom Control Player */}
      <PlayerBar 
        toggleQueue={() => setShowQueue(!showQueue)} 
        toggleEqualizer={() => setShowEqualizer(!showEqualizer)} 
        toggleLyrics={() => setShowLyrics(!showLyrics)} 
        showQueue={showQueue}
        showEqualizer={showEqualizer}
        showLyrics={showLyrics}
        onMobileExpand={() => setMobileNowPlayingOpen(true)}
      />

      {/* Mobile Full-Screen Now Playing */}
      {mobileNowPlayingOpen && (
        <MobileNowPlaying
          onClose={() => setMobileNowPlayingOpen(false)}
          toggleQueue={() => setShowQueue(!showQueue)}
          toggleEqualizer={() => setShowEqualizer(!showEqualizer)}
          toggleLyrics={() => setShowLyrics(!showLyrics)}
          showQueue={showQueue}
          showEqualizer={showEqualizer}
          showLyrics={showLyrics}
        />
      )}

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
        <img src="/favicon.svg" alt="Aurora Logo" width="48" height="48" className="animate-pulse" style={{ animation: 'pulse 1.5s infinite' }} />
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
