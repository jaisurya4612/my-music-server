import React, { useState, useEffect } from 'react';
import { Play } from 'lucide-react';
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
  const [loading, setLoading] = useState(true);

  const fetchDashboard = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/library/dashboard', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const dashboardData = await res.json();
        setData(dashboardData);
      }
    } catch (err) {
      console.error('Failed to fetch dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, [token]);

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
            {[1, 2, 3, 4, 5, 6].map(i => (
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
