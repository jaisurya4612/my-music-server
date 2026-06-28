import React, { useState, useEffect } from 'react';
import { Home, Search, Music, ListMusic, Download, Settings, LogOut, Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export const Sidebar = ({ activeView, setActiveView, selectedPlaylistId, setSelectedPlaylistId }) => {
  const { user, token, logout } = useAuth();
  const [playlists, setPlaylists] = useState([]);

  // Fetch playlists for sidebar quicklist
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
      console.warn('Failed to fetch sidebar playlists:', err);
    }
  };

  useEffect(() => {
    fetchPlaylists();
    
    // Add global event listener to refresh playlists from sidebar
    window.addEventListener('refreshPlaylists', fetchPlaylists);
    return () => window.removeEventListener('refreshPlaylists', fetchPlaylists);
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
        // Trigger event to refresh playlists view if active
        window.dispatchEvent(new Event('refreshPlaylistsView'));
      } else {
        const errData = await res.json();
        alert(errData.error || 'Failed to create playlist.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handlePlaylistClick = (playlistId) => {
    setSelectedPlaylistId(playlistId);
    setActiveView('PlaylistDetail');
  };

  const mainNav = [
    { id: 'Home', label: 'Home', icon: Home },
    { id: 'Search', label: 'Search', icon: Search },
    { id: 'Library', label: 'Your Library', icon: Music },
    { id: 'Playlists', label: 'Playlists', icon: ListMusic },
    { id: 'DownloadMusic', label: 'Download Music', icon: Download },
    { id: 'Settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="sidebar">
      <div className="logo-container">
        <svg width="32" height="32" viewBox="0 0 300 300" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="150" cy="150" r="130" fill="#1DB954"/>
          <path d="M90 195 C90 175, 120 160, 140 160 L140 70 L220 85 L220 135 L170 125 L170 180 C170 200, 150 215, 130 215 C110 215, 90 200, 90 180 C90 160, 110 145, 130 145 C142 145, 150 150, 150 150" fill="black"/>
        </svg>
        <span className="logo-text">Music Server</span>
      </div>

      <nav className="nav-links">
        {mainNav.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.id}
              className={`nav-link ${activeView === item.id || (item.id === 'Playlists' && activeView === 'PlaylistDetail') ? 'active' : ''}`}
              onClick={() => {
                setActiveView(item.id);
                setSelectedPlaylistId(null);
              }}
            >
              <Icon size={20} />
              <span>{item.label}</span>
            </div>
          );
        })}
      </nav>

      <div className="divider"></div>

      <div className="playlists-sidebar-section">
        <div className="sidebar-section-title">
          <span>Playlists</span>
          <button className="create-playlist-btn-mini" onClick={handleCreatePlaylist} title="Create Playlist">
            <Plus size={16} />
          </button>
        </div>
        <div className="sidebar-playlists-list">
          {playlists.map((pl) => (
            <div
              key={pl.id}
              className={`sidebar-playlist-item ${activeView === 'PlaylistDetail' && selectedPlaylistId === pl.id ? 'active' : ''}`}
              onClick={() => handlePlaylistClick(pl.id)}
              title={pl.name}
            >
              {pl.name}
            </div>
          ))}
        </div>
      </div>

      {user && (
        <div className="sidebar-profile">
          <div className="profile-info">
            <div className="profile-avatar">
              {user.username.substring(0, 2).toUpperCase()}
            </div>
            <div className="profile-name" title={user.username}>{user.username}</div>
          </div>
          <button className="logout-btn" onClick={logout} title="Log Out">
            <LogOut size={18} />
          </button>
        </div>
      )}
    </div>
  );
};
