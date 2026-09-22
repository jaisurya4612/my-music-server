import React, { useState, useEffect } from 'react';
import { Play, RefreshCw, Lock, Unlock, GripVertical } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { usePlayback } from '../context/PlaybackContext.jsx';
import SongCard from '../components/SongCard.jsx';

export const Home = () => {
  const { token, user } = useAuth();
  const { playSong } = usePlayback();
  const [data, setData] = useState({
    recentlyPlayed: [],
    continueListening: null,
    topSongs: [],
    recentlyAdded: [],
    recommended: []
  });
  const [allAlbums, setAllAlbums] = useState([]);
  const [randomSlots, setRandomSlots] = useState([]);
  const [albumsLoading, setAlbumsLoading] = useState(true);
  const [draggedIndex, setDraggedIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);
  const [loading, setLoading] = useState(true);

  // Safe helper to pick random count items from array (no infinite loop)
  const getRandomItems = (arr, count) => {
    if (!arr || arr.length === 0) return [];
    const shuffled = [...arr].sort(() => 0.5 - Math.random());
    // Take up to count items, cycling through if needed
    const result = [];
    for (let i = 0; i < count; i++) {
      result.push({
        ...shuffled[i % shuffled.length],
        uniqueSlotId: `slot_${i}_${Math.random().toString(36).substring(2, 7)}`
      });
    }
    return result;
  };

  const fetchDashboard = async () => {
    if (!token) return;
    try {
      // Fetch dashboard and albums in parallel
      const [dashRes, albumsRes] = await Promise.all([
        fetch('/api/library/dashboard', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/library/albums', { headers: { 'Authorization': `Bearer ${token}` } })
      ]);

      if (dashRes.ok) {
        const dashboardData = await dashRes.json();
        setData(dashboardData);
      } else {
        console.error('[Home] Dashboard fetch failed:', dashRes.status);
      }

      let albumList = [];
      if (albumsRes.ok) {
        albumList = await albumsRes.json();
        console.log('[Home] Albums loaded:', albumList.length);
        setAllAlbums(albumList);
        // Pick 12 random albums for the grid
        const picked = getRandomItems(albumList, 12);
        setRandomSlots(picked.map(alb => ({ album: alb, locked: false })));
      } else {
        console.error('[Home] Albums fetch failed:', albumsRes.status, await albumsRes.text());
      }
    } catch (err) {
      console.error('[Home] Failed to fetch home dashboard:', err);
    } finally {
      setLoading(false);
      setAlbumsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, [token]);

  // Reset unlocked slots with new random selection
  const handleResetRandom = () => {
    if (allAlbums.length === 0) return;

    const lockedSlots = randomSlots.filter(s => s.locked);
    const unlockedCount = randomSlots.filter(s => !s.locked).length;
    if (unlockedCount === 0) return;

    // Get fresh random picks from full album list
    const newPicks = getRandomItems(allAlbums, unlockedCount);
    let pickIdx = 0;

    const updatedSlots = randomSlots.map(slot => {
      if (slot.locked) return slot;
      const nextAlb = newPicks[pickIdx++] || slot.album;
      return { album: nextAlb, locked: false };
    });

    setRandomSlots(updatedSlots);
  };

  // Toggle lock state for slot index
  const toggleLock = (index) => {
    setRandomSlots(prev => {
      const next = [...prev];
      next[index] = { ...next[index], locked: !next[index].locked };
      return next;
    });
  };

  // Drag and Drop handlers
  const handleDragStart = (e, index) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', index.toString());
  };

  const handleDragOver = (e, index) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverIndex !== index) {
      setDragOverIndex(index);
    }
  };

  const handleDragLeave = () => {
    setDragOverIndex(null);
  };

  const handleDrop = (e, targetIndex) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === targetIndex) return;

    setRandomSlots(prev => {
      const updated = [...prev];
      const temp = updated[draggedIndex];
      updated[draggedIndex] = updated[targetIndex];
      updated[targetIndex] = temp;
      return updated;
    });

    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  // Play random albums in exact order (1,1 -> 2,1 -> 3,1 -> 4,1 -> 5,1 -> 6,1 -> 1,2 -> 2,2 -> 3,2 -> 4,2 -> 5,2 -> 6,2)
  const playRandomAlbums = (startIndex = 0) => {
    const queueSongs = [];
    for (let i = startIndex; i < randomSlots.length; i++) {
      const slot = randomSlots[i];
      if (slot?.album?.songs && slot.album.songs.length > 0) {
        queueSongs.push(...slot.album.songs);
      }
    }
    if (queueSongs.length > 0) {
      playSong(queueSongs[0], queueSongs);
    }
  };

  // Format position coordinates (1,1 through 6,2)
  const getPosLabel = (index) => {
    const col = (index % 6) + 1;
    const row = Math.floor(index / 6) + 1;
    return `${col},${row}`;
  };

  const getGreeting = () => {
    const hr = new Date().getHours();
    if (hr < 12) return 'Good morning';
    if (hr < 17) return 'Good afternoon';
    return 'Good evening';
  };

  if (loading) {
    return (
      <div>
        <div className="dashboard-title-row">
          <div className="skeleton skeleton-text" style={{ width: '200px', height: '36px' }}></div>
        </div>
        <div className="section-container" style={{ marginTop: '20px' }}>
          <div className="skeleton skeleton-text" style={{ width: '150px', height: '24px', marginBottom: '14px' }}></div>
          <div className="grid-6">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(i => (
              <div key={i} className="song-card" style={{ pointerEvents: 'none' }}>
                <div className="skeleton skeleton-rect" style={{ marginBottom: '10px' }}></div>
                <div className="skeleton skeleton-text" style={{ width: '80%' }}></div>
                <div className="skeleton skeleton-text" style={{ width: '50%' }}></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="dashboard-title-row">
        <h1>{getGreeting()}, {user?.username}</h1>
      </div>

      {/* Continue Listening Banner */}
      {data.continueListening && (
        <div className="continue-banner">
          <div className="continue-info">
            <img 
              src={`/api/library/songs/${data.continueListening.id}/cover`} 
              alt={data.continueListening.title}
              className="continue-cover"
              onError={(e) => {
                e.target.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="%23282828"/><circle cx="40" cy="40" r="25" fill="%231db954" opacity="0.4"/></svg>';
              }}
            />
            <div className="continue-details">
              <span style={{ fontSize: '12px', textTransform: 'uppercase', color: 'var(--color-primary)', fontWeight: 700, letterSpacing: '1px' }}>
                Continue Listening
              </span>
              <h3>{data.continueListening.title}</h3>
              <p>{data.continueListening.artist} &bull; {data.continueListening.album}</p>
            </div>
          </div>
          <button 
            className="continue-play-btn" 
            onClick={() => playSong(data.continueListening, [data.continueListening])}
            title="Play song"
          >
            <Play fill="black" size={24} style={{ marginLeft: '4px' }} />
          </button>
        </div>
      )}

      {/* Random Albums Section (2 x 6 Grid) - always rendered */}
      {(
        <div className="section-container" style={{ marginTop: '20px' }}>
          <div className="section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <h2 style={{ fontSize: '22px', fontWeight: 800, margin: 0 }}>Random</h2>
              <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', background: '#242424', padding: '3px 8px', borderRadius: '12px', fontWeight: 600 }}>
                2 &times; 6 Grid
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <button
                className="btn-secondary"
                onClick={() => playRandomAlbums(0)}
                style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', padding: '8px 14px', cursor: 'pointer' }}
                title="Play random sequence (1,1 to 6,2)"
              >
                <Play size={14} fill="white" />
                <span>Play All</span>
              </button>

              <button
                className="btn-primary"
                onClick={handleResetRandom}
                style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', padding: '8px 16px', cursor: 'pointer' }}
                title="Randomize unlocked albums"
              >
                <RefreshCw size={15} />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* 2 by 6 Albums Grid */}
          <div 
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(6, minmax(0, 1fr))',
              gap: '12px',
              marginBottom: '32px'
            }}
          >
            {randomSlots.map((slot, idx) => {
              const posLabel = getPosLabel(idx);
              const isDragging = draggedIndex === idx;
              const isDragOver = dragOverIndex === idx;

              return (
                <div
                  key={slot.album.uniqueSlotId || idx}
                  draggable
                  onDragStart={(e) => handleDragStart(e, idx)}
                  onDragOver={(e) => handleDragOver(e, idx)}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => handleDrop(e, idx)}
                  onDragEnd={handleDragEnd}
                  style={{
                    backgroundColor: isDragOver ? '#29293d' : 'var(--bg-card, #181818)',
                    borderRadius: '8px',
                    padding: '10px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                    position: 'relative',
                    minWidth: 0,
                    border: isDragOver 
                      ? '2px dashed #863bff' 
                      : isDragging 
                        ? '2px solid #535353' 
                        : slot.locked
                          ? '1px solid rgba(134, 59, 255, 0.4)'
                          : '1px solid var(--border-light, rgba(255,255,255,0.08))',
                    opacity: isDragging ? 0.4 : 1,
                    cursor: 'grab',
                    transition: 'transform 0.15s ease, background-color 0.15s ease, border-color 0.15s ease'
                  }}
                  title="Drag and drop to reposition album"
                >
                  {/* Position Badge e.g. 1,1 */}
                  <div style={{
                    position: 'absolute',
                    top: '8px',
                    left: '8px',
                    zIndex: 2,
                    backgroundColor: 'rgba(0, 0, 0, 0.75)',
                    color: '#fff',
                    fontSize: '10px',
                    fontWeight: 700,
                    padding: '2px 6px',
                    borderRadius: '4px',
                    backdropFilter: 'blur(4px)',
                    fontFamily: 'monospace'
                  }}>
                    {posLabel}
                  </div>

                  {/* Drag Grip Indicator */}
                  <div style={{
                    position: 'absolute',
                    top: '8px',
                    right: '8px',
                    zIndex: 2,
                    color: 'rgba(255, 255, 255, 0.6)',
                    background: 'rgba(0,0,0,0.5)',
                    borderRadius: '4px',
                    padding: '2px'
                  }}>
                    <GripVertical size={12} />
                  </div>

                  {/* Album Cover Container */}
                  <div 
                    className="song-card-cover-container" 
                    style={{ position: 'relative', width: '100%', aspectRatio: '1/1', borderRadius: '6px', overflow: 'hidden', backgroundColor: '#282828', cursor: 'pointer' }}
                    onClick={() => playRandomAlbums(idx)}
                  >
                    <img
                      src={slot.album.coverSongId ? `/api/library/songs/${slot.album.coverSongId}/cover` : '/favicon.svg'}
                      alt={slot.album.album}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      onError={(e) => {
                        e.target.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect width="120" height="120" fill="%23282828"/><circle cx="60" cy="60" r="35" fill="%23863bff" opacity="0.4"/></svg>';
                      }}
                    />
                    <div className="song-card-play-btn" style={{ position: 'absolute', right: '8px', bottom: '8px' }}>
                      <Play fill="black" size={18} style={{ marginLeft: '2px' }} />
                    </div>
                  </div>

                  {/* Album Title & Artist */}
                  <div style={{ overflow: 'hidden' }}>
                    <div style={{ fontWeight: 700, fontSize: '13px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: '#fff' }} title={slot.album.album}>
                      {slot.album.album}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--color-text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: '2px' }} title={slot.album.artist}>
                      {slot.album.artist}
                    </div>
                  </div>

                  {/* Lock Checkbox */}
                  <div 
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginTop: 'auto',
                      paddingTop: '6px',
                      borderTop: '1px solid rgba(255,255,255,0.06)'
                    }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '11px', color: slot.locked ? '#863bff' : 'var(--color-text-secondary)', fontWeight: slot.locked ? 700 : 500 }}>
                      <input
                        type="checkbox"
                        checked={slot.locked}
                        onChange={() => toggleLock(idx)}
                        style={{ accentColor: '#863bff', cursor: 'pointer' }}
                      />
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        {slot.locked ? <Lock size={11} /> : <Unlock size={11} />}
                        {slot.locked ? 'Locked' : 'Keep'}
                      </span>
                    </label>
                    <span style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>{slot.album.songs?.length || 1} tracks</span>
                  </div>
                </div>
              );
            })}

            {/* Skeleton tiles while loading */}
            {albumsLoading && randomSlots.length === 0 && [1,2,3,4,5,6,7,8,9,10,11,12].map(i => (
              <div key={`sk-${i}`} style={{ backgroundColor: 'var(--bg-card, #181818)', borderRadius: '8px', padding: '12px', border: '1px solid rgba(255,255,255,0.08)' }}>
                <div className="skeleton skeleton-rect" style={{ marginBottom: '10px', borderRadius: '6px' }}></div>
                <div className="skeleton skeleton-text" style={{ width: '80%', marginBottom: '6px' }}></div>
                <div className="skeleton skeleton-text" style={{ width: '55%' }}></div>
              </div>
            ))}

            {/* Empty state if not loading and no albums */}
            {!albumsLoading && randomSlots.length === 0 && (
              <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px', color: 'var(--color-text-secondary)' }}>
                No albums found in your library.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Recently Played */}
      {data.recentlyPlayed.length > 0 && (
        <div className="section-container">
          <div className="section-header">
            <h2>Recently Played</h2>
          </div>
          <div className="grid-6">
            {data.recentlyPlayed.map((song) => (
              <SongCard key={song.id} song={song} queueList={data.recentlyPlayed} />
            ))}
          </div>
        </div>
      )}

      {/* Recommended For You */}
      {data.recommended.length > 0 && (
        <div className="section-container">
          <div className="section-header">
            <h2>Recommended For You</h2>
          </div>
          <div className="grid-6">
            {data.recommended.map((song) => (
              <SongCard key={song.id} song={song} queueList={data.recommended} />
            ))}
          </div>
        </div>
      )}

      {/* Recently Added */}
      {data.recentlyAdded.length > 0 && (
        <div className="section-container">
          <div className="section-header">
            <h2>Recently Added</h2>
          </div>
          <div className="grid-6">
            {data.recentlyAdded.map((song) => (
              <SongCard key={song.id} song={song} queueList={data.recentlyAdded} />
            ))}
          </div>
        </div>
      )}

      {/* Most Played */}
      {data.topSongs.length > 0 && (
        <div className="section-container">
          <div className="section-header">
            <h2>Your Top Songs</h2>
          </div>
          <div className="grid-6">
            {data.topSongs.map((song) => (
              <SongCard key={song.id} song={song} queueList={data.topSongs} />
            ))}
          </div>
        </div>
      )}

      {/* Clean Empty State */}
      {data.recentlyAdded.length === 0 && (
        <div style={{ textAlign: 'center', padding: '100px 20px', color: 'var(--color-text-secondary)' }}>
          <h2 style={{ marginBottom: '12px' }}>Your library is empty.</h2>
          <p>Head over to the "Download Music" page to scan or add songs from Spotify.</p>
        </div>
      )}
    </div>
  );
};
export default Home;
