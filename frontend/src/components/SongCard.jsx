import React from 'react';
import { Play, Pause } from 'lucide-react';
import { usePlayback } from '../context/PlaybackContext.jsx';

export const SongCard = ({ song, queueList = [] }) => {
  const { currentSong, isPlaying, playSong, togglePlay } = usePlayback();

  const isCurrent = currentSong && currentSong.id === song.id;

  const handlePlayClick = (e) => {
    e.stopPropagation(); // Avoid triggering card click double events
    if (isCurrent) {
      togglePlay();
    } else {
      playSong(song, queueList);
    }
  };

  return (
    <div className="song-card" onClick={() => playSong(song, queueList)}>
      <div className="song-card-cover-container">
        <img 
          src={`/api/library/songs/${song.id}/cover`} 
          alt={song.title} 
          className="song-card-cover"
          loading="lazy"
          onError={(e) => {
            e.target.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180"><rect width="180" height="180" fill="%23282828"/><circle cx="90" cy="90" r="45" fill="%231db954" opacity="0.4"/></svg>';
          }}
        />
        <button className="song-card-play-btn" onClick={handlePlayClick}>
          {isCurrent && isPlaying ? <Pause size={20} fill="black" /> : <Play size={20} fill="black" style={{ marginLeft: '2px' }} />}
        </button>
      </div>
      <div className="song-card-title" title={song.title}>
        {song.title}
      </div>
      <div className="song-card-artist" title={song.artist}>
        {song.artist}
      </div>
    </div>
  );
};
export default SongCard;
