import React, { useState, useEffect } from 'react';
import { ListMusic, Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import PlaylistCard from '../components/PlaylistCard.jsx';

export const Playlists = ({ setActiveView, setSelectedPlaylistId }) => {
  const { token } = useAuth();
  const [playlists, setPlaylists] = useState([]);

  const fetchPlaylists = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/playlists', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setPlaylists(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchPlaylists();
    
    // Support refreshing playlists aggregation
    window.addEventListener('refreshPlaylistsView', fetchPlaylists);
    return () => window.removeEventListener('refreshPlaylistsView', fetchPlaylists);
  }, [token]);

  const handleCreatePlaylist = async () => {
    const name = prompt('Enter a name for your playlist:');
    if (!name || !name.trim()) return;

    try {
      const res = await fetch('/api/playlists', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name })
      });
      if (res.ok) {
        fetchPlaylists();
        // Trigger event to refresh sidebar
        window.dispatchEvent(new Event('refreshPlaylists'));
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div>
      <div className="section-header" style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '30px', fontWeight: 800 }}>Playlists</h1>
        <button className="btn-primary" onClick={handleCreatePlaylist} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Plus size={18} />
          Create Playlist
        </button>
      </div>

      {playlists.length > 0 ? (
        <div className="grid-6">
          {playlists.map((pl) => (
            <PlaylistCard 
              key={pl.id} 
              playlist={pl} 
              onClick={() => {
                setSelectedPlaylistId(pl.id);
                setActiveView('PlaylistDetail');
              }}
            />
          ))}
        </div>
      ) : (
        <div style={{ 
          textAlign: 'center', 
          padding: '100px 20px', 
          color: 'var(--color-text-secondary)',
          backgroundColor: 'var(--bg-card)',
          borderRadius: '8px',
          border: '1px solid var(--border-light)',
          maxWidth: '600px',
          margin: '0 auto'
        }}>
          <ListMusic size={48} style={{ color: 'var(--color-text-muted)', marginBottom: '16px' }} />
          <h2 style={{ marginBottom: '8px' }}>No playlists yet.</h2>
          <p style={{ marginBottom: '20px' }}>Create playlists to organize your local tracks and listen your way.</p>
          <button className="btn-primary" onClick={handleCreatePlaylist}>Create Playlist</button>
        </div>
      )}
    </div>
  );
};
export default Playlists;
