import React, { useState, useEffect } from 'react';
import { Clock, Heart, Plus, Search, ArrowUpDown, ChevronDown } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { usePlayback } from '../context/PlaybackContext.jsx';
import PlaylistCard from '../components/PlaylistCard.jsx';

export const Library = ({ setActiveView, setSelectedPlaylistId }) => {
  const { token } = useAuth();
  const { playSong, toggleFavorite } = usePlayback();
  const [activeTab, setActiveTab] = useState('Songs'); // 'Songs' | 'Playlists' | 'Artists' | 'Albums' | 'Genres'
  
  const [songs, setSongs] = useState([]);
  const [playlists, setPlaylists] = useState([]);
  const [filters, setFilters] = useState({ artists: [], albums: [], genres: [] });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  // Library filters
  const [librarySearch, setLibrarySearch] = useState('');
  const [sortBy, setSortBy] = useState('title'); // 'title' | 'artist' | 'album' | 'duration' | 'newest'
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState(null); // songId of active playlist adder dropdown

  const fetchSongs = async () => {
    if (!token) return;
    setError('');
    setIsLoading(true);
    try {
      let url = `/api/library/songs?sort=${sortBy}&favoritesOnly=${showFavoritesOnly}&limit=10000`;
      if (librarySearch) {
        url += `&search=${encodeURIComponent(librarySearch)}`;
      }
      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setSongs(data);
      } else {
        setSongs([]);
        setError(`Failed to load songs (${res.status} ${res.statusText}).`);
      }
    } catch (err) {
      console.error('Failed to fetch library songs:', err);
      setSongs([]);
      setError('Failed to load library songs. Check your connection or server status.');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchPlaylists = async () => {
    if (!token) return;
    setError('');
    try {
      const res = await fetch('/api/playlists', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setPlaylists(data);
      } else {
        setError(`Failed to load playlists (${res.status} ${res.statusText}).`);
      }
    } catch (err) {
      console.error('Failed to fetch library playlists:', err);
      setError('Failed to load playlists. Check your connection or server status.');
    }
  };

  const fetchFilters = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/library/filters', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setFilters(data);
      } else {
        setError(`Failed to load filters (${res.status} ${res.statusText}).`);
      }
    } catch (e) {
      console.warn('Failed to load filter dimensions:', e);
      setError('Failed to load library filters.');
    }
  };

  useEffect(() => {
    if (activeTab === 'Songs') {
      fetchSongs();
    } else if (activeTab === 'Playlists') {
      fetchPlaylists();
    }
  }, [activeTab, sortBy, showFavoritesOnly, librarySearch, token]);

  useEffect(() => {
    if (token) {
      fetchFilters();
      fetchPlaylists(); // Load playlists for track adder dropdown
    }
  }, [token]);

  // Listener to refresh custom playlists in library when added/deleted
  useEffect(() => {
    const refresh = () => {
      fetchPlaylists();
      fetchSongs();
    };
    window.addEventListener('refreshPlaylistsView', refresh);
    return () => window.removeEventListener('refreshPlaylistsView', refresh);
  }, [token, activeTab]);

  const handleAddToPlaylist = async (playlistId, songId) => {
    try {
      const res = await fetch(`/api/playlists/${playlistId}/songs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ songId })
      });
      
      if (res.ok) {
        window.dispatchEvent(new Event('refreshPlaylists'));
        alert('Song added to playlist.');
      } else {
        const errData = await res.json();
        alert(errData.error || 'Failed to add song.');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActiveDropdown(null);
    }
  };

  const formatDuration = (seconds) => {
    if (isNaN(seconds) || seconds === 0) return '--:--';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const tabs = ['Songs', 'Playlists', 'Artists', 'Albums', 'Genres'];

  return (
    <div>
      <div className="section-header" style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '30px', fontWeight: 800 }}>Your Library</h1>
        
        {/* Navigation Tabs */}
        <div style={{ display: 'flex', gap: '8px' }}>
          {tabs.map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                backgroundColor: activeTab === tab ? 'var(--color-primary)' : 'var(--bg-card)',
                color: activeTab === tab ? 'black' : 'white',
                border: 'none',
                padding: '8px 16px',
                borderRadius: '50px',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'background-color 0.2s, color 0.2s'
              }}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div style={{
          marginBottom: '16px',
          padding: '14px 18px',
          borderRadius: '10px',
          backgroundColor: '#421111',
          color: '#ffb3b3',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '14px',
          border: '1px solid #7a2727'
        }}>
          <div style={{ fontSize: '13px', lineHeight: '1.5' }}>
            {error}
          </div>
          <button
            onClick={() => {
              if (activeTab === 'Songs') {
                fetchSongs();
              } else if (activeTab === 'Playlists') {
                fetchPlaylists();
              } else {
                fetchSongs();
                fetchPlaylists();
              }
            }}
            style={{
              backgroundColor: 'var(--color-primary)',
              color: 'black',
              border: 'none',
              borderRadius: '999px',
              padding: '8px 16px',
              cursor: 'pointer',
              fontWeight: 700,
              fontSize: '13px'
            }}
          >
            Retry
          </button>
        </div>
      )}

      {!token && (
        <div style={{
          marginBottom: '16px',
          padding: '14px 18px',
          borderRadius: '10px',
          backgroundColor: '#222',
          color: '#ddd',
          border: '1px solid #444'
        }}>
          Please log in to view your music library.
        </div>
      )}

      {isLoading && (
        <div style={{
          marginBottom: '16px',
          padding: '14px 18px',
          borderRadius: '10px',
          backgroundColor: '#181818',
          color: '#ccc',
          border: '1px solid #333'
        }}>
          Loading your library...
        </div>
      )}

      {/* Action Filters Panel for Songs view */}
      {activeTab === 'Songs' && (
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '16px',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '20px',
          backgroundColor: '#181818',
          padding: '12px 16px',
          borderRadius: '8px',
          border: '1px solid var(--border-light)'
        }}>
          {/* Quick Search */}
          <div style={{ position: 'relative', width: '250px' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-secondary)' }} />
            <input 
              type="text" 
              placeholder="Search in Library..." 
              value={librarySearch}
              onChange={(e) => setLibrarySearch(e.target.value)}
              className="download-input"
              style={{ padding: '8px 12px 8px 36px', fontSize: '13px', borderRadius: '4px', width: '100%' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
            {/* Show Favorites Switch */}
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer', color: 'var(--color-text-secondary)' }}>
              <input 
                type="checkbox" 
                checked={showFavoritesOnly} 
                onChange={(e) => setShowFavoritesOnly(e.target.checked)}
                style={{ accentColor: 'var(--color-primary)', cursor: 'pointer' }}
              />
              <span>Favorites Only</span>
            </label>

            {/* Sort Dropdown */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--color-text-secondary)' }}>
              <ArrowUpDown size={14} />
              <span>Sort by:</span>
              <select 
                value={sortBy} 
                onChange={(e) => setSortBy(e.target.value)}
                style={{
                  backgroundColor: '#282828',
                  color: 'white',
                  border: '1px solid var(--border-light)',
                  padding: '6px 10px',
                  borderRadius: '4px',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="title">Alphabetical (Title)</option>
                <option value="artist">Artist</option>
                <option value="album">Album</option>
                <option value="duration">Track Length</option>
                <option value="newest">Recently Added</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Main Tab Render Grid/List */}
      <div className="library-results-panel">
        {activeTab === 'Songs' && (
          songs.length > 0 ? (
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
                  <tr key={song.id} onClick={() => playSong(song, songs)}>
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

                      {/* Add to Playlist */}
                      <div style={{ position: 'relative' }}>
                        <button 
                          className="icon-btn" 
                          onClick={() => setActiveDropdown(activeDropdown === song.id ? null : song.id)}
                          title="Add to Playlist"
                        >
                          <Plus size={16} />
                        </button>
                        
                        {activeDropdown === song.id && (
                          <div style={{
                            position: 'absolute',
                            right: 0,
                            top: '24px',
                            backgroundColor: '#282828',
                            border: '1px solid var(--border-light)',
                            borderRadius: '4px',
                            zIndex: 100,
                            boxShadow: '0 8px 16px rgba(0,0,0,0.5)',
                            minWidth: '150px',
                            maxHeight: '180px',
                            overflowY: 'auto',
                            padding: '4px'
                          }}>
                            <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', padding: '6px 8px', fontWeight: 600 }}>Add to Playlist</div>
                            {playlists.map(pl => (
                              <div
                                key={pl.id}
                                onClick={() => handleAddToPlaylist(pl.id, song.id)}
                                style={{
                                  padding: '6px 8px',
                                  fontSize: '13px',
                                  cursor: 'pointer',
                                  color: 'white',
                                  borderRadius: '2px',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis'
                                }}
                                onMouseEnter={(e) => e.target.style.backgroundColor = '#383838'}
                                onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                              >
                                {pl.name}
                              </div>
                            ))}
                            {playlists.length === 0 && (
                              <div style={{ fontSize: '11px', padding: '6px 8px', color: 'var(--color-text-muted)' }}>No playlists available</div>
                            )}
                          </div>
                        )}
                      </div>

                      <span style={{ color: 'var(--color-text-secondary)', minWidth: '40px', textAlign: 'right' }}>
                        {formatDuration(song.duration)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div style={{ textAlign: 'center', padding: '80px 20px', color: 'var(--color-text-secondary)' }}>
              No songs found matching your selections.
            </div>
          )
        )}

        {activeTab === 'Playlists' && (
          playlists.length > 0 ? (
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
            <div style={{ textAlign: 'center', padding: '80px 20px', color: 'var(--color-text-secondary)' }}>
              No playlists created yet. Create one from the sidebar!
            </div>
          )
        )}

        {(activeTab === 'Artists' || activeTab === 'Albums' || activeTab === 'Genres') && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
            {activeTab === 'Artists' && filters.artists.map(art => (
              <div 
                key={art} 
                onClick={() => {
                  setLibrarySearch(art);
                  setActiveTab('Songs');
                }}
                style={{
                  padding: '12px 24px',
                  backgroundColor: 'var(--bg-card)',
                  borderRadius: '6px',
                  border: '1px solid var(--border-light)',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: 600,
                  transition: 'background-color 0.2s'
                }}
                onMouseEnter={(e) => e.target.style.backgroundColor = 'var(--bg-card-hover)'}
                onMouseLeave={(e) => e.target.style.backgroundColor = 'var(--bg-card)'}
              >
                {art}
              </div>
            ))}

            {activeTab === 'Albums' && filters.albums.map(alb => (
              <div 
                key={alb} 
                onClick={() => {
                  setLibrarySearch(alb);
                  setActiveTab('Songs');
                }}
                style={{
                  padding: '12px 24px',
                  backgroundColor: 'var(--bg-card)',
                  borderRadius: '6px',
                  border: '1px solid var(--border-light)',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: 600,
                  transition: 'background-color 0.2s'
                }}
                onMouseEnter={(e) => e.target.style.backgroundColor = 'var(--bg-card-hover)'}
                onMouseLeave={(e) => e.target.style.backgroundColor = 'var(--bg-card)'}
              >
                {alb}
              </div>
            ))}

            {activeTab === 'Genres' && filters.genres.map(gen => (
              <div 
                key={gen} 
                onClick={() => {
                  setLibrarySearch(gen);
                  setActiveTab('Songs');
                }}
                style={{
                  padding: '12px 24px',
                  backgroundColor: 'var(--bg-card)',
                  borderRadius: '6px',
                  border: '1px solid var(--border-light)',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: 600,
                  transition: 'background-color 0.2s'
                }}
                onMouseEnter={(e) => e.target.style.backgroundColor = 'var(--bg-card-hover)'}
                onMouseLeave={(e) => e.target.style.backgroundColor = 'var(--bg-card)'}
              >
                {gen}
              </div>
            ))}

            {((activeTab === 'Artists' && filters.artists.length === 0) ||
              (activeTab === 'Albums' && filters.albums.length === 0) ||
              (activeTab === 'Genres' && filters.genres.length === 0)) && (
              <div style={{ textAlign: 'center', width: '100%', padding: '80px 20px', color: 'var(--color-text-secondary)' }}>
                No categories available. Add music first!
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
export default Library;
