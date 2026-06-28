import React, { useState, useEffect } from 'react';
import { Download, Link2, Info } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import DownloadQueue from '../components/DownloadQueue.jsx';

export const DownloadMusic = () => {
  const { token } = useAuth();
  const [url, setUrl] = useState('');
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchQueue = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/downloads', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setQueue(data);
      }
    } catch (err) {
      console.warn('Failed to fetch download queue:', err);
    }
  };

  // Poll download queue status
  useEffect(() => {
    fetchQueue();
    const pollInterval = setInterval(() => {
      fetchQueue();
    }, 2000);

    return () => clearInterval(pollInterval);
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!url || !url.trim()) return;

    setLoading(true);
    try {
      const res = await fetch('/api/downloads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ url: url.trim() })
      });

      const data = await res.json();
      if (res.ok) {
        setUrl('');
        fetchQueue();
        alert('Download queued successfully! Monitor progress below.');
      } else {
        alert(data.error || 'Failed to submit download URL.');
      }
    } catch (err) {
      console.error(err);
      alert('An error occurred during submission.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (id) => {
    try {
      const res = await fetch(`/api/downloads/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        fetchQueue();
      } else {
        const errData = await res.json();
        alert(errData.error || 'Failed to cancel download.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="download-page-container">
      <div className="dashboard-title-row">
        <h1 style={{ fontSize: '30px', fontWeight: 800 }}>Download Music</h1>
        <p style={{ color: 'var(--color-text-secondary)', marginTop: '8px' }}>
          Fetch tracks, albums, or playlists from Spotify using `spotdl`.
        </p>
      </div>

      <div className="download-card">
        <form className="download-form" onSubmit={handleSubmit}>
          <div style={{ position: 'relative', flexGrow: 1 }}>
            <Link2 size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
            <input 
              type="text" 
              placeholder="Paste Spotify Link (e.g. https://open.spotify.com/track/...)" 
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="download-input"
              style={{ paddingLeft: '44px' }}
              disabled={loading}
            />
          </div>
          <button type="submit" className="download-submit-btn" disabled={loading}>
            <Download size={18} />
            <span>{loading ? 'Queueing...' : 'Download'}</span>
          </button>
        </form>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', fontSize: '12px', color: 'var(--color-text-secondary)', backgroundColor: '#1f1f1f', padding: '12px 16px', borderRadius: '6px', border: '1px solid var(--border-light)' }}>
          <Info size={16} style={{ color: 'var(--color-primary)', flexShrink: 0, marginTop: '2px' }} />
          <div>
            <strong>How it works:</strong> spotdl will parse the Spotify link, search for match audio files on YouTube, download high-quality audio files, attach official cover arts/metadata, and place them directly in your local <code>songs/</code> folder. The app will then auto-rescan and import them.
          </div>
        </div>
      </div>

      <div className="download-queue-header">
        Active Queue & History
      </div>

      <DownloadQueue queue={queue} onCancel={handleCancel} token={token} />
    </div>
  );
};
export default DownloadMusic;
