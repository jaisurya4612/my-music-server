import React, { useState, useEffect } from 'react';
import { RefreshCw, Keyboard, BarChart3, Music, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export const Settings = () => {
  const { token } = useAuth();
  const [scanResult, setScanResult] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [stats, setStats] = useState({
    topArtists: [],
    listenTrend: [],
    totalSongs: 0
  });

  const fetchStats = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/library/stats', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (err) {
      console.warn('Failed to fetch stats:', err);
    }
  };

  useEffect(() => {
    fetchStats();
  }, [token]);

  const handleScan = async () => {
    setScanning(true);
    setScanResult(null);
    try {
      const res = await fetch('/api/library/scan', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setScanResult(data.stats);
        fetchStats();
        // Trigger event to refresh views
        window.dispatchEvent(new Event('refreshPlaylistsView'));
      } else {
        alert('Failed to rescan folder.');
      }
    } catch (err) {
      console.error(err);
      alert('Error occurred while rescanning.');
    } finally {
      setScanning(false);
    }
  };

  const shortcuts = [
    { key: 'Space', desc: 'Play / Pause audio track' },
    { key: 'Arrow Left / Right', desc: 'Seek backwards / forwards 5 seconds' },
    { key: 'Ctrl + Arrow Left / Right', desc: 'Jump to Previous / Next track' },
    { key: 'Slash (/)', desc: 'Focus the search bar on Search view' },
    { key: 'Arrow Up / Down', desc: 'Increase / Decrease playback speed (+/- 0.05x)' }
  ];

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', width: '100%' }}>
      <div className="dashboard-title-row">
        <h1 style={{ fontSize: '30px', fontWeight: 800 }}>Settings & Info</h1>
      </div>

      {/* Library Rescan Section */}
      <div className="download-card" style={{ padding: '24px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <RefreshCw size={18} />
          Library Management
        </h2>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: '14px', marginBottom: '18px' }}>
          Manually scan your <code>songs/</code> folder if you copied files there directly.
        </p>
        <button 
          className="btn-primary" 
          onClick={handleScan} 
          disabled={scanning}
          style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <RefreshCw size={16} className={scanning ? 'animate-spin' : ''} style={{ animation: scanning ? 'spin 1s linear infinite' : 'none' }} />
          <span>{scanning ? 'Scanning Folder...' : 'Rescan Songs Folder'}</span>
        </button>

        {scanResult && (
          <div style={{ marginTop: '16px', padding: '12px 16px', backgroundColor: '#1d2c1f', border: '1px solid #1db954', borderRadius: '6px', fontSize: '13px' }}>
            <strong>Scan completed!</strong> Added: {scanResult.added} &bull; Removed: {scanResult.removed} &bull; Total Songs: {scanResult.total} &bull; Duration: {scanResult.duration}s
          </div>
        )}
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>

      {/* Keyboard Shortcuts Summary */}
      <div className="download-card" style={{ padding: '24px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Keyboard size={20} />
          Keyboard Shortcuts
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {shortcuts.map((sh, idx) => (
            <div key={idx} className="shortcut-row">
              <span style={{ fontSize: '14px', color: 'var(--color-text-secondary)' }}>{sh.desc}</span>
              <kbd className="key-badge">{sh.key}</kbd>
            </div>
          ))}
        </div>
      </div>

      {/* Analytics dashboard */}
      <div className="download-card" style={{ padding: '24px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <BarChart3 size={20} />
          Library Analytics
        </h2>
        
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
          {/* Stats details */}
          <div>
            <div style={{ fontSize: '12px', textTransform: 'uppercase', color: 'var(--color-text-secondary)', fontWeight: 700, letterSpacing: '0.5px', marginBottom: '10px' }}>
              Library Overview
            </div>
            <div style={{ backgroundColor: '#242424', padding: '16px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '14px' }}>
              <Music size={32} style={{ color: 'var(--color-primary)' }} />
              <div>
                <div style={{ fontSize: '24px', fontWeight: 800 }}>{stats.totalSongs}</div>
                <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>Index Scanned Songs</div>
              </div>
            </div>
          </div>

          {/* Top Played Artists */}
          <div>
            <div style={{ fontSize: '12px', textTransform: 'uppercase', color: 'var(--color-text-secondary)', fontWeight: 700, letterSpacing: '0.5px', marginBottom: '10px' }}>
              Top Artists
            </div>
            <div style={{ backgroundColor: '#242424', padding: '16px', borderRadius: '6px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {stats.topArtists.length > 0 ? (
                stats.topArtists.map((art, idx) => (
                  <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden' }}>
                      <User size={14} style={{ color: 'var(--color-text-secondary)', flexShrink: 0 }} />
                      <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{art.artist}</span>
                    </div>
                    <span style={{ fontWeight: 600, color: 'var(--color-primary)' }}>{art.play_count} plays</span>
                  </div>
                ))
              ) : (
                <div style={{ color: 'var(--color-text-muted)', fontSize: '12px', padding: '8px 0' }}>No listening history recorded yet.</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default Settings;
