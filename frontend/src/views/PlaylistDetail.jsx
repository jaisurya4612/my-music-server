import React, { useState, useEffect } from 'react';
import { Play, Trash2, Edit, Clock, Heart, Trash, Shuffle } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { usePlayback } from '../context/PlaybackContext.jsx';

export const PlaylistDetail = ({ playlistId, setActiveView }) => {
  const { token } = useAuth();
  const { playSong, toggleFavorite } = usePlayback();
  const [playlist, setPlaylist] = useState(null);
  const [songs, setSongs] = useState([]);
  const [draggedIndex, setDraggedIndex] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchPlaylistDetails = async () => {
    if (!token || !playlistId) return;
    try {
      const res = await fetch(`/api/playlists/${playlistId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setPlaylist(data);
        setSongs(data.songs || []);
      } else {
        alert('Playlist not found or access denied.');
        setActiveView('Playlists');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlaylistDetails();
  }, [playlistId, token]);

  const handleRename = async () => {
    const newName = prompt('Rename playlist to:', playlist.name);
    if (!newName || !newName.trim() || newName.trim() === playlist.name) return;

    try {
      const res = await fetch(`/api/playlists/${playlistId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: newName.trim() })
      });
      if (res.ok) {
        setPlaylist(prev => ({ ...prev, name: newName.trim() }));
        window.dispatchEvent(new Event('refreshPlaylists'));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this playlist? This action cannot be undone.')) return;

    try {
      const res = await fetch(`/api/playlists/${playlistId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        window.dispatchEvent(new Event('refreshPlaylists'));
        window.dispatchEvent(new Event('refreshPlaylistsView'));
        setActiveView('Playlists');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRemoveSong = async (songId) => {
    try {
      const res = await fetch(`/api/playlists/${playlistId}/songs/${songId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setSongs(prev => prev.filter(s => s.id !== songId));
        window.dispatchEvent(new Event('refreshPlaylists'));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handlePlayPlaylist = () => {
    if (songs.length === 0) return;
    playSong(songs[0], songs);
  };

  const handleShufflePlay = () => {
    if (songs.length === 0) return;
    // Fisher-Yates shuffle on a copy
    const shuffled = [...songs];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    playSong(shuffled[0], shuffled);
  };

  // HTML5 Drag-and-drop Reordering handlers
  const handleDragStart = (e, index) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', e.target.parentNode);
  };

  const handleDragOver = (e, targetIndex) => {
    e.preventDefault(); // enable drop event
    if (draggedIndex === null || draggedIndex === targetIndex) return;

    const list = [...songs];
    const draggedItem = list[draggedIndex];
    list.splice(draggedIndex, 1);
    list.splice(targetIndex, 0, draggedItem);
    
    setSongs(list);
    setDraggedIndex(targetIndex);
  };

  const handleDragEnd = async () => {
    setDraggedIndex(null);
    try {
      // Save new order positions to backend
      const songIds = songs.map(s => s.id);
      await fetch(`/api/playlists/${playlistId}/songs/reorder`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ songIds })
      });
    } catch (e) {
      console.error('Failed to save playlist order:', e);
    }
  };

  const formatDuration = (seconds) => {
    if (isNaN(seconds) || seconds === 0) return '--:--';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  if (loading) {
    return <div style={{ color: 'var(--color-text-secondary)' }}>Loading playlist...</div>;
  }

  if (!playlist) return null;

  return (
    <div>
      {/* Playlist Header Panel */}
      <div className="playlist-header-panel">
        <div className="playlist-header-cover">
          {songs.length > 0 ? (
            <img 
              src={`/api/library/songs/${songs[0].id}/cover`} 
              alt={playlist.name}
              onError={(e) => {
                e.target.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192"><rect width="192" height="192" fill="%23282828"/><circle cx="96" cy="96" r="48" fill="%231db954" opacity="0.4"/></svg>';
              }}
            />
          ) : (
            <div style={{ color: 'var(--color-text-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
              <Clock size={48} strokeWidth={1} />
            </div>
          )}
        </div>
        <div className="playlist-header-info">
          <span className="playlist-header-type">Playlist</span>
          <h1 className="playlist-header-title">{playlist.name}</h1>
          <div className="playlist-header-desc">
            Created for library users &bull; {songs.length} {songs.length === 1 ? 'song' : 'songs'}
          </div>
        </div>
      </div>

      {/* Action triggers */}
      <div className="playlist-actions-row">
        <button 
          className="btn-primary" 
          onClick={handlePlayPlaylist} 
          disabled={songs.length === 0}
          style={{ opacity: songs.length === 0 ? 0.5 : 1, cursor: songs.length === 0 ? 'not-allowed' : 'pointer' }}
        >
          PLAY
        </button>
        <button 
          className="btn-primary" 
          onClick={handleShufflePlay} 
          disabled={songs.length === 0}
          style={{ 
            opacity: songs.length === 0 ? 0.5 : 1, 
            cursor: songs.length === 0 ? 'not-allowed' : 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: 'transparent',
            border: '1px solid var(--color-primary)',
            color: 'var(--color-primary)'
          }}
          title="Shuffle and play all songs in random order"
        >
          <Shuffle size={16} />
          SHUFFLE
        </button>
        <button className="icon-btn" onClick={handleRename} title="Rename Playlist">
          <Edit size={20} />
        </button>
        <button className="icon-btn" onClick={handleDelete} title="Delete Playlist" style={{ color: '#ff5c5c' }}>
          <Trash2 size={20} />
        </button>
      </div>

      {/* Playlist tracks table */}
      {songs.length > 0 ? (
        <table className="songs-table">
          <thead>
            <tr>
              <th className="song-row-num">#</th>
              <th>Title</th>
              <th className="album">Album</th>
              <th style={{ textAlign: 'right', paddingRight: '24px' }}>
                <Clock size={16} style={{ display: 'inline', verticalAlign: 'middle' }} />
              </th>
            </tr>
          </thead>
          <tbody>
            {songs.map((song, idx) => (
              <tr 
                key={song.id} 
                onClick={() => playSong(song, songs)}
                draggable
                onDragStart={(e) => handleDragStart(e, idx)}
                onDragOver={(e) => handleDragOver(e, idx)}
                onDragEnd={handleDragEnd}
                style={{
                  cursor: 'grab',
                  opacity: draggedIndex === idx ? 0.5 : 1,
                  backgroundColor: draggedIndex === idx ? 'var(--bg-active)' : 'transparent'
                }}
              >
                <td className="song-row-num">{idx + 1}</td>
                <td>
                  <div className="song-row-title-cell">
                    <img 
                      src={`/api/library/songs/${song.id}/cover`} 
                      alt={song.title} 
                      className="song-row-cover"
                      onError={(e) => {
                        e.target.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="%23282828"/><circle cx="20" cy="20" r="10" fill="%231db954" opacity="0.4"/></svg>';
                      }}
                    />
                    <div className="song-row-metadata">
                      <span className="song-row-title">{song.title}</span>
                      <span className="song-row-artist">{song.artist}</span>
                    </div>
                  </div>
                </td>
                <td className="song-row-album">{song.album}</td>
                <td className="song-row-actions" onClick={(e) => e.stopPropagation()}>
                  <button 
                    className={`icon-btn ${song.is_favorite ? 'active' : ''}`}
                    onClick={() => {
                      toggleFavorite(song.id);
                      setSongs(prev => prev.map(s => s.id === song.id ? { ...s, is_favorite: s.is_favorite ? 0 : 1 } : s));
                    }}
                    title="Favorite"
                  >
                    <Heart size={16} fill={song.is_favorite ? 'var(--color-primary)' : 'none'} />
                  </button>
                  <button 
                    className="icon-btn" 
                    onClick={() => handleRemoveSong(song.id)}
                    title="Remove from playlist"
                    style={{ color: '#ff5c5c' }}
                  >
                    <Trash size={16} />
                  </button>
                  <span style={{ color: 'var(--color-text-secondary)', minWidth: '40px', textAlign: 'right' }}>
                    {formatDuration(song.duration)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div style={{ textAlign: 'center', padding: '100px 20px', color: 'var(--color-text-muted)' }}>
          This playlist has no songs yet. Go to search or your library to add songs!
        </div>
      )}
    </div>
  );
};
export default PlaylistDetail;
