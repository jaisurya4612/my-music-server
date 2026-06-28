import React, { useState } from 'react';
import { 
  Play, Pause, SkipForward, SkipBack, Shuffle, Repeat, Volume2, VolumeX, 
  ListMusic, Sliders, Mic2, Heart 
} from 'lucide-react';
import { usePlayback } from '../context/PlaybackContext.jsx';

export const PlayerBar = ({ 
  toggleQueue, 
  toggleEqualizer, 
  toggleLyrics, 
  showQueue, 
  showEqualizer, 
  showLyrics 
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
    togglePlay,
    seek,
    changeVolume,
    toggleMute,
    changeSpeed,
    nextSong,
    prevSong,
    toggleFavorite,
    toggleShuffle,
    toggleRepeat
  } = usePlayback();

  const [localFavorite, setLocalFavorite] = useState(false);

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
            title={`Repeat (${repeat})`}
          >
            <Repeat size={16} />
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
