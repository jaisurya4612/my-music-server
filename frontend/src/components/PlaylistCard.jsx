import React from 'react';
import { ListMusic } from 'lucide-react';

export const PlaylistCard = ({ playlist, onClick }) => {
  return (
    <div className="playlist-card" onClick={onClick}>
      <div className="playlist-card-cover">
        <ListMusic size={64} strokeWidth={1} />
      </div>
      <div className="playlist-card-title">{playlist.name}</div>
      <div className="playlist-card-tracks">
        {playlist.track_count} {playlist.track_count === 1 ? 'song' : 'songs'}
      </div>
    </div>
  );
};
export default PlaylistCard;
