import React, { useState, useRef, useEffect } from 'react';
import { 
  Play, Pause, SkipForward, SkipBack, Shuffle, Repeat, Repeat1, Volume2, VolumeX, 
  ListMusic, Sliders, Mic2, Heart, Sparkles 
} from 'lucide-react';
import { usePlayback } from '../context/PlaybackContext.jsx';

export const PlayerBar = ({ 
  toggleQueue, 
  toggleEqualizer, 
  toggleLyrics, 
  showQueue, 
  showEqualizer, 
  showLyrics,
  onMobileExpand 
}) => {
  const {
    currentSong,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    playbackRate,
    repeat,
    shuffle,
    isReverbActive,
    isBassBoostActive,
    togglePlay,
    seek,
    changeVolume,
    toggleMute,
    changeSpeed,
    nextSong,
    prevSong,
    toggleFavorite,
    toggleShuffle,
    toggleRepeat,
    applyPreset
  } = usePlayback();

  const [localFavorite, setLocalFavorite] = useState(false);
  const [showFxMenu, setShowFxMenu] = useState(false);
  const fxMenuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (fxMenuRef.current && !fxMenuRef.current.contains(event.target)) {
        setShowFxMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Sync favorite state
  React.useEffect(() => {
    if (currentSong) {
      setLocalFavorite(currentSong.is_favorite === 1);
    }
  }, [currentSong]);

  const handleFavoriteClick = async () => {
    if (!currentSong) return;
    const isFav = await toggleFavorite(currentSong.id);
    setLocalFavorite(isFav);
  };

  const formatTime = (seconds) => {
    if (isNaN(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const handleSeekChange = (e) => {
    seek(parseFloat(e.target.value));
  };

  const handleVolumeChange = (e) => {
    changeVolume(parseFloat(e.target.value));
  };

  const speedPresets = [0.5, 0.75, 1.0, 1.25, 1.5, 2.0];

  return (
    <div className="player-bar">
      {/* Mobile tap overlay to expand Now Playing */}
      <div className="mobile-player-tap" onClick={onMobileExpand} />

      {/* Left: Song Metadata */}
      <div className="player-left">
        {currentSong ? (
          <>
            <img 
              src={`/api/library/songs/${currentSong.id}/cover`} 
              alt={currentSong.title} 
              className="player-song-cover"
              onError={(e) => {
                // Fallback inside audio loading error
                e.target.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="%23282828"/><circle cx="40" cy="40" r="25" fill="%231db954" opacity="0.4"/></svg>';
              }}
            />
            <div className="player-song-details">
              <div className="player-song-title" onClick={toggleLyrics} title="Click to view lyrics / details">
                {currentSong.title}
              </div>
              <div className="player-song-artist">
                {currentSong.artist}
              </div>
            </div>
            <button 
              className={`icon-btn ${localFavorite ? 'active' : ''}`} 
              onClick={handleFavoriteClick}
              title={localFavorite ? 'Remove from favorites' : 'Add to favorites'}
            >
              <Heart size={16} fill={localFavorite ? 'var(--color-primary)' : 'none'} />
            </button>
          </>
        ) : (
          <div style={{ color: 'var(--color-text-muted)', fontSize: '13px' }}>No track selected</div>
        )}
      </div>

      {/* Mobile-only play/pause + next controls (visible only on small screens) */}
      <div className="mobile-mini-controls">
        <button className="control-btn control-btn-play" onClick={togglePlay} title={isPlaying ? 'Pause' : 'Play'}>
          {isPlaying ? <Pause size={18} fill="black" /> : <Play size={18} fill="black" style={{ marginLeft: '2px' }} />}
        </button>
        <button className="control-btn" onClick={nextSong} title="Next">
          <SkipForward size={20} fill="currentColor" />
        </button>
      </div>

      {/* Center: Playback Controls & Seek Bar */}
      <div className="player-center">
        <div className="player-controls">
          <button 
            className={`control-btn ${shuffle ? 'active' : ''}`} 
            onClick={toggleShuffle}
            title="Shuffle"
          >
            <Shuffle size={16} />
          </button>
          
          <button className="control-btn" onClick={prevSong} title="Previous">
            <SkipBack size={20} fill="currentColor" />
          </button>
          
          <button className="control-btn control-btn-play" onClick={togglePlay} title={isPlaying ? 'Pause' : 'Play'}>
            {isPlaying ? <Pause size={18} fill="black" /> : <Play size={18} fill="black" style={{ marginLeft: '2px' }} />}
          </button>
          
          <button className="control-btn" onClick={nextSong} title="Next">
            <SkipForward size={20} fill="currentColor" />
          </button>
          
          <button 
            className={`control-btn ${repeat !== 'off' ? 'active' : ''}`} 
            onClick={toggleRepeat}
            title={repeat === 'track' ? 'Repeat current song (Track)' : repeat === 'context' ? 'Repeat playlist (Context)' : 'Repeat off'}
          >
            {repeat === 'track' ? <Repeat1 size={16} /> : <Repeat size={16} />}
          </button>
        </div>

        <div className="player-seekbar-container">
          <span className="playback-time">{formatTime(currentTime)}</span>
          <input 
            type="range"
            min="0"
            max={duration || 0}
            step="0.1"
            value={currentTime}
            onChange={handleSeekChange}
            className="slider-container"
            style={{
              accentColor: 'var(--color-primary)',
              background: `linear-gradient(to right, var(--color-primary) 0%, var(--color-primary) ${duration > 0 ? (currentTime / duration) * 100 : 0}%, #5e5e5e ${duration > 0 ? (currentTime / duration) * 100 : 0}%, #5e5e5e 100%)`,
              WebkitAppearance: 'none',
              height: '4px',
              borderRadius: '2px',
              outline: 'none'
            }}
          />
          <span className="playback-time">{formatTime(duration)}</span>
        </div>
      </div>

      {/* Right: Sound & Speed & Extra Panel Toggles */}
      <div className="player-right">
        {/* Playback speed controls */}
        <div className="speed-controls-container">
          <div className="speed-badge" title="Cycles speed rates" onClick={() => {
            const nextIdx = (speedPresets.indexOf(playbackRate) + 1) % speedPresets.length;
            changeSpeed(speedPresets[nextIdx]);
          }}>
            {playbackRate.toFixed(2)}x
          </div>
          <input 
            type="range"
            min="0.5"
            max="2.0"
            step="0.05"
            value={playbackRate}
            onChange={(e) => changeSpeed(parseFloat(e.target.value))}
            className="speed-slider"
            title="Speed Control Slider"
          />
        </div>

        <div className="fx-menu-container" ref={fxMenuRef}>
          <button 
            className={`icon-btn fx-trigger-btn ${showFxMenu || isReverbActive || isBassBoostActive ? 'active' : ''}`} 
            onClick={() => setShowFxMenu(!showFxMenu)}
            title="Audio Effects Preset"
          >
            <Sparkles size={18} />
          </button>
          
          {showFxMenu && (
            <div className="fx-branch-panel">
              <div className="fx-panel-header">Audio Effects</div>
              <div className="fx-panel-options">
                <button 
                  className={`fx-option-btn ${playbackRate === 1.0 && !isReverbActive && !isBassBoostActive ? 'active' : ''}`}
                  onClick={() => { applyPreset('normal'); setShowFxMenu(false); }}
                >
                  Normal
                </button>
                <button 
                  className={`fx-option-btn ${playbackRate === 0.8 && !isReverbActive && !isBassBoostActive ? 'active' : ''}`}
                  onClick={() => { applyPreset('slowed'); setShowFxMenu(false); }}
                >
                  Slowed (0.8x)
                </button>
                <button 
                  className={`fx-option-btn ${playbackRate === 0.7 && !isReverbActive && !isBassBoostActive ? 'active' : ''}`}
                  onClick={() => { applyPreset('superslowed'); setShowFxMenu(false); }}
                >
                  Superslowed (0.7x)
                </button>
                <button 
                  className={`fx-option-btn ${playbackRate === 1.25 && !isReverbActive && !isBassBoostActive ? 'active' : ''}`}
                  onClick={() => { applyPreset('sped_up'); setShowFxMenu(false); }}
                >
                  Sped Up (1.25x)
                </button>
                <button 
                  className={`fx-option-btn ${playbackRate === 1.5 && !isReverbActive && !isBassBoostActive ? 'active' : ''}`}
                  onClick={() => { applyPreset('ultrasped'); setShowFxMenu(false); }}
                >
                  Ultrasped (1.5x)
                </button>
                <button 
                  className={`fx-option-btn ${playbackRate === 1.0 && isReverbActive && !isBassBoostActive ? 'active' : ''}`}
                  onClick={() => { applyPreset('reverb'); setShowFxMenu(false); }}
                >
                  Reverb
                </button>
                <button 
                  className={`fx-option-btn ${playbackRate === 0.8 && isReverbActive && !isBassBoostActive ? 'active' : ''}`}
                  onClick={() => { applyPreset('slowed_reverb'); setShowFxMenu(false); }}
                >
                  Slowed + Reverb
                </button>
                <button 
                  className={`fx-option-btn ${playbackRate === 1.0 && !isReverbActive && isBassBoostActive ? 'active' : ''}`}
                  onClick={() => { applyPreset('bass_boost'); setShowFxMenu(false); }}
                >
                  Bass Boost
                </button>
                <button 
                  className={`fx-option-btn ${playbackRate === 0.8 && isReverbActive && isBassBoostActive ? 'active' : ''}`}
                  onClick={() => { applyPreset('slowed_reverb_bass'); setShowFxMenu(false); }}
                >
                  Slowed + Reverb + Bass
                </button>
              </div>
            </div>
          )}
        </div>

        <button 
          className={`icon-btn ${showLyrics ? 'active' : ''}`} 
          onClick={toggleLyrics}
          title="Lyrics"
        >
          <Mic2 size={18} />
        </button>

        <button 
          className={`icon-btn ${showEqualizer ? 'active' : ''}`} 
          onClick={toggleEqualizer}
          title="Equalizer"
        >
          <Sliders size={18} />
        </button>

        <button 
          className={`icon-btn ${showQueue ? 'active' : ''}`} 
          onClick={toggleQueue}
          title="Queue"
        >
          <ListMusic size={18} />
        </button>

        <div className="volume-container">
          <button className="icon-btn" onClick={toggleMute} title={isMuted ? 'Unmute' : 'Mute'}>
            {isMuted || volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
          <input 
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={isMuted ? 0 : volume}
            onChange={handleVolumeChange}
            className="volume-slider"
            style={{
              accentColor: 'var(--color-primary)'
            }}
            title="Volume Slider"
          />
        </div>
      </div>
    </div>
  );
};
