import React from 'react';
import { PlaylistCover } from './PlaylistCover.jsx';

export const PlaylistCard = ({ playlist, onClick }) => {
  return (
    <div className="playlist-card" onClick={onClick}>
      <div className="playlist-card-cover" style={{ padding: 0, overflow: 'hidden' }}>
        <PlaylistCover songIds={playlist.preview_song_ids || []} size={180} />
      </div>
      <div className="playlist-card-title">{playlist.name}</div>
      <div className="playlist-card-tracks">
        {playlist.track_count} {playlist.track_count === 1 ? 'song' : 'songs'}
      </div>
    </div>
  );
};
export default PlaylistCard;
