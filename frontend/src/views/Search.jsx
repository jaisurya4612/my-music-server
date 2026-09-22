import React, { useState, useEffect } from 'react';
import { Search as SearchIcon, Heart, Plus, ListMusic, Play, Clock } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { usePlayback } from '../context/PlaybackContext.jsx';

export const Search = () => {
  const { token } = useAuth();
  const { playSong, toggleFavorite } = usePlayback();
  const [searchQuery, setSearchQuery] = useState('');
  const [results, setResults] = useState([]);
  const [activeChip, setActiveChip] = useState('All'); // 'All' | 'Songs' | 'Artists' | 'Albums' | 'Genres'
  const [playAsPlaylist, setPlayAsPlaylist] = useState(false);
  
  const [playlists, setPlaylists] = useState([]);
  const [activeDropdown, setActiveDropdown] = useState(null); // songId of active playlist adder dropdown

  const fetchResults = async () => {
    if (!token) return;
    try {
      let url = `/api/library/songs?limit=10000&search=${encodeURIComponent(searchQuery)}`;
      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setResults(data);
      }
    } catch (err) {
      console.error('Failed to fetch search results:', err);
    }
  };

  const fetchPlaylists = async () => {
    try {
      const res = await fetch('/api/playlists', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setPlaylists(data);
      }
    } catch (e) {
      console.warn('Failed to load playlists in search view:', e);
    }
  };

  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      fetchResults();
    }, 250);

    return () => clearTimeout(delayDebounce);
  }, [searchQuery, token]);

  useEffect(() => {
    if (token) {
      fetchPlaylists();
    }
  }, [token]);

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
        // Trigger global custom event to update sidebar numbers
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

  // Filter query results client-side based on chips for instantaneous selection
  const getFilteredResults = () => {
    if (activeChip === 'All' || activeChip === 'Songs') return results;
    
    if (activeChip === 'Artists') {
      // Group results by unique artists matching search
      const artistsMap = new Map();
      results.forEach(song => {
        if (!artistsMap.has(song.artist)) {
          artistsMap.set(song.artist, song);
        }
      });
      return Array.from(artistsMap.values());
    }

    if (activeChip === 'Albums') {
      // Group results by unique albums matching search
      const albumsMap = new Map();
      results.forEach(song => {
        const key = `${song.album}-${song.artist}`;
        if (!albumsMap.has(key)) {
          albumsMap.set(key, song);
        }
      });
      return Array.from(albumsMap.values());
    }

    if (activeChip === 'Genres') {
      // Group results by unique genres matching search
      const genresMap = new Map();
      results.forEach(song => {
        if (song.genre && !genresMap.has(song.genre)) {
          genresMap.set(song.genre, song);
        }
      });
      return Array.from(genresMap.values());
    }

    return results;
  };

  const chips = ['All', 'Songs', 'Artists', 'Albums', 'Genres'];
  const filtered = getFilteredResults();

  return (
    <div>
      <div className="section-container">
        {/* Modern Search bar input */}
        <div style={{ position: 'relative', marginBottom: '24px' }}>
          <SearchIcon 
            size={20} 
            style={{ 
              position: 'absolute', 
              left: '16px', 
              top: '50%', 
              transform: 'translateY(-50%)', 
              color: 'var(--color-text-secondary)' 
            }} 
          />
          <input 
            type="text" 
            placeholder="What do you want to listen to?" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="download-input"
            style={{ paddingLeft: '52px', borderRadius: '50px', width: '100%', maxWidth: '600px' }}
            id="global-search-input"
          />
        </div>

        {/* Filter Chips & Play Mode Toggle */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px', marginBottom: '30px' }}>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {chips.map(chip => (
              <button
                key={chip}
                onClick={() => setActiveChip(chip)}
                style={{
                  backgroundColor: activeChip === chip ? 'white' : 'var(--bg-card)',
                  color: activeChip === chip ? 'black' : 'white',
                  border: 'none',
                  padding: '8px 16px',
                  borderRadius: '50px',
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'background-color 0.2s, color 0.2s'
                }}
              >
                {chip}
              </button>
            ))}
          </div>

          <label style={{ 
            display: 'inline-flex', 
            alignItems: 'center', 
            gap: '8px', 
            cursor: 'pointer', 
            fontSize: '14px', 
            fontWeight: 500,
            color: 'var(--color-text-secondary)',
            backgroundColor: 'var(--bg-card)',
            padding: '6px 14px',
            borderRadius: '20px',
            border: '1px solid rgba(255,255,255,0.08)',
            userSelect: 'none'
          }}>
            <input 
              type="checkbox" 
              checked={playAsPlaylist} 
              onChange={(e) => setPlayAsPlaylist(e.target.checked)}
              style={{ accentColor: 'var(--color-primary)', width: '16px', height: '16px', cursor: 'pointer' }}
            />
            Play as playlist
          </label>
        </div>

        {/* Search Results Display */}
        {filtered.length > 0 ? (
          <div>
            {activeChip === 'Artists' || activeChip === 'Albums' || activeChip === 'Genres' ? (
              // Card grids for artists/albums/genres
              <div className="grid-6">
                {filtered.map((item) => (
                  <div 
                    key={item.id} 
                    className="song-card" 
                    onClick={() => {
                      // Trigger search on selected category
                      setSearchQuery(activeChip === 'Artists' ? item.artist : activeChip === 'Albums' ? item.album : item.genre);
                      setActiveChip('Songs');
                    }}
                  >
                    <div className="song-card-cover-container">
                      <img 
                        src={`/api/library/songs/${item.id}/cover`} 
                        alt={item.title} 
                        className="song-card-cover"
                        onError={(e) => {
                          e.target.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180"><rect width="180" height="180" fill="%23282828"/><circle cx="90" cy="90" r="45" fill="%231db954" opacity="0.4"/></svg>';
                        }}
                      />
                    </div>
                    <div className="song-card-title">
                      {activeChip === 'Artists' ? item.artist : activeChip === 'Albums' ? item.album : item.genre}
                    </div>
                    <div className="song-card-artist">
                      {activeChip === 'Artists' ? 'Artist Profile' : activeChip === 'Albums' ? `Album by ${item.artist}` : 'Genre Category'}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              // Table listing for general tracks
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
                  {filtered.map((song, idx) => (
                    <tr key={song.id} onClick={() => playSong(song, playAsPlaylist ? filtered : [song], { isPlaylist: playAsPlaylist, isRandomMode: !playAsPlaylist })}>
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
                            // Toggle local state to avoid slow db roundtrips lagging UI updates
                            setResults(prev => prev.map(s => s.id === song.id ? { ...s, is_favorite: s.is_favorite ? 0 : 1 } : s));
                          }}
                          title="Favorite"
                        >
                          <Heart size={16} fill={song.is_favorite ? 'var(--color-primary)' : 'none'} />
                        </button>

                        {/* Add to Playlist trigger */}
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
            )}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '100px 20px', color: 'var(--color-text-muted)' }}>
            {searchQuery ? 'No tracks matched your query.' : 'Search for songs, artists, albums, or genres.'}
          </div>
        )}
      </div>
    </div>
  );
};
export default Search;
