import React, { useState, useEffect } from 'react';
import { RefreshCw, Keyboard, BarChart3, Music, User, Globe, Server, Wifi, Copy, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export const Settings = () => {
  const { token } = useAuth();
  const [scanResult, setScanResult] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [serverInfo, setServerInfo] = useState(null);
  const [copiedUrl, setCopiedUrl] = useState('');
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

  const fetchServerInfo = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/library/server-info', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setServerInfo(data);
      }
    } catch (err) {
      console.warn('Failed to fetch server info:', err);
    }
  };

  const [bulkStatus, setBulkStatus] = useState(null);

  const checkBulkStatus = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/library/lyrics/bulk-status', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setBulkStatus(data);
      }
    } catch (e) {
      console.warn('Failed to fetch bulk status:', e);
    }
  };

  useEffect(() => {
    fetchStats();
    fetchServerInfo();
    checkBulkStatus();
  }, [token]);

  useEffect(() => {
    let interval;
    if (bulkStatus?.running) {
      interval = setInterval(checkBulkStatus, 1000);
    }
    return () => clearInterval(interval);
  }, [bulkStatus?.running, token]);

  const handleBulkLyricsFetch = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/library/lyrics/fetch-all', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        }
      });
      if (res.ok) {
        const data = await res.json();
        if (data.message) {
          alert(data.message);
        }
        checkBulkStatus();
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(errData.error || errData.message || 'Failed to start bulk lyrics download.');
      }
    } catch (err) {
      console.error(err);
      alert('Error triggering bulk lyrics download.');
    }
  };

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

      {/* Server Running Address & Network Location */}
      <div className="download-card" style={{ padding: '24px', marginBottom: '24px', borderLeft: '4px solid var(--color-primary, #863bff)' }}>
        <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Globe size={20} style={{ color: 'var(--color-primary, #863bff)' }} />
          Server & Network Address
        </h2>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: '14px', marginBottom: '16px' }}>
          Aurora Music is active and accessible on your local network:
        </p>

        {/* Primary Running Address Badge */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center', marginBottom: '16px' }}>
          <div style={{
            backgroundColor: '#181818',
            border: '1px solid #333',
            borderRadius: '8px',
            padding: '12px 18px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            flexGrow: 1
          }}>
            <Server size={20} style={{ color: '#863bff' }} />
            <div>
              <div style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--color-text-secondary)', fontWeight: 600, letterSpacing: '0.5px' }}>
                Active Host Location
              </div>
              <div style={{ fontSize: '18px', fontWeight: 700, fontFamily: 'monospace', color: '#fff', marginTop: '2px' }}>
                {window.location.host}
              </div>
            </div>
            <button
              className="btn-secondary"
              onClick={() => {
                const fullUrl = window.location.origin;
                navigator.clipboard.writeText(fullUrl);
                setCopiedUrl(fullUrl);
                setTimeout(() => setCopiedUrl(''), 2000);
              }}
              style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', padding: '8px 14px', cursor: 'pointer' }}
            >
              {copiedUrl === window.location.origin ? <Check size={16} style={{ color: '#1db954' }} /> : <Copy size={16} />}
              <span>{copiedUrl === window.location.origin ? 'Copied!' : 'Copy Link'}</span>
            </button>
          </div>
        </div>

        {/* Network LAN IPs */}
        {serverInfo && serverInfo.localIps && serverInfo.localIps.length > 0 && (
          <div style={{ backgroundColor: '#1d1d24', borderRadius: '6px', padding: '12px 16px', fontSize: '13px', border: '1px solid #2e2e3d' }}>
            <div style={{ fontWeight: 600, marginBottom: '8px', color: 'var(--color-text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Wifi size={14} style={{ color: '#863bff' }} /> Local Network Access Points (for mobile/tablet playback):
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px' }}>
              {serverInfo.localIps.map((ip, idx) => {
                const port = window.location.port || '5173';
                const lanAddress = `${ip}:${port}`;
                const lanUrl = `${window.location.protocol}//${lanAddress}`;
                return (
                  <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#141418', padding: '10px 14px', borderRadius: '6px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>LAN:</span>
                      <code style={{ fontSize: '15px', color: '#863bff', fontWeight: 700 }}>{lanAddress}</code>
                    </div>
                    <button
                      style={{ background: '#242432', border: '1px solid #3d3d52', color: '#fff', borderRadius: '4px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', padding: '6px 12px' }}
                      onClick={() => {
                        navigator.clipboard.writeText(lanAddress);
                        setCopiedUrl(lanAddress);
                        setTimeout(() => setCopiedUrl(''), 2000);
                      }}
                    >
                      {copiedUrl === lanAddress ? <Check size={14} style={{ color: '#1db954' }} /> : <Copy size={14} />}
                      <span>{copiedUrl === lanAddress ? 'Copied!' : 'Copy'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Library Rescan & Lyrics Fetcher Section */}
      <div className="download-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div>
          <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <RefreshCw size={18} />
            Library Management & Folder Rescan
          </h2>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '14px', marginBottom: '14px' }}>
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

        <hr style={{ borderColor: 'rgba(255,255,255,0.08)', margin: '4px 0' }} />

        {/* Bulk Lyrics Downloader */}
        <div>
          <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Music size={18} style={{ color: 'var(--color-primary)' }} />
            Bulk Online Lyrics Fetcher
          </h2>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '14px', marginBottom: '14px' }}>
            Fetch and save synchronized lyrics for all songs in your library from LRCLIB in the background.
          </p>
          
          <button 
            className="btn-primary" 
            onClick={handleBulkLyricsFetch} 
            disabled={bulkStatus?.running}
            style={{ display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: bulkStatus?.running ? '#333' : 'var(--color-primary)' }}
          >
            <Music size={16} className={bulkStatus?.running ? 'animate-pulse' : ''} />
            <span>{bulkStatus?.running ? 'Fetching Lyrics in Background...' : 'Fetch All Song Lyrics'}</span>
          </button>

          {bulkStatus && (
            <div style={{ marginTop: '16px', padding: '14px', backgroundColor: '#181820', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', fontSize: '13px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontWeight: 600 }}>
                <span>Status: {bulkStatus.running ? `Processing "${bulkStatus.currentSong}"` : bulkStatus.currentSong || 'Ready'}</span>
                <span>{bulkStatus.processed} / {bulkStatus.total} songs ({bulkStatus.updated} updated)</span>
              </div>
              <div style={{ width: '100%', height: '8px', backgroundColor: '#282830', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ 
                  width: `${bulkStatus.total > 0 ? (bulkStatus.processed / bulkStatus.total) * 100 : 0}%`, 
                  height: '100%', 
                  backgroundColor: 'var(--color-primary)', 
                  transition: 'width 0.3s' 
                }} />
              </div>
            </div>
          )}
        </div>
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
