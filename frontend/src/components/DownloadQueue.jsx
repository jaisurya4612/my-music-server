import React, { useState, useEffect, useRef } from 'react';
import { X, ChevronDown, ChevronUp, Terminal } from 'lucide-react';

const LogConsole = ({ logs }) => {
  const consoleRef = useRef(null);

  // Auto-scroll log console to bottom on new log additions
  useEffect(() => {
    if (consoleRef.current) {
      consoleRef.current.scrollTop = consoleRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <div className="download-logs-console" ref={consoleRef}>
      {logs.length > 0 ? (
        logs.map((log, i) => <div key={i}>{log}</div>)
      ) : (
        <div style={{ color: 'var(--color-text-muted)' }}>Console is empty. Waiting for process output...</div>
      )}
    </div>
  );
};

export const DownloadItem = ({ item, onCancel, token }) => {
  const [showLogs, setShowLogs] = useState(item.status === 'downloading');
  const [logs, setLogs] = useState(item.logs || []);

  // Poll for logs if downloading
  useEffect(() => {
    if (item.status !== 'downloading') {
      setLogs(item.logs || []);
      return;
    }

    const pollInterval = setInterval(async () => {
      try {
        const res = await fetch('/api/downloads', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const queue = await res.json();
          const currentItem = queue.find(q => q.id === item.id);
          if (currentItem) {
            setLogs(currentItem.logs || []);
          }
        }
      } catch (err) {
        console.warn('Polling logs error:', err);
      }
    }, 1500);

    return () => clearInterval(pollInterval);
  }, [item.status, item.id, token, item.logs]);

  const getBadgeClass = (status) => {
    switch (status) {
      case 'pending': return 'badge-pending';
      case 'downloading': return 'badge-downloading';
      case 'completed': return 'badge-completed';
      case 'failed': return 'badge-failed';
      case 'cancelled': return 'badge-cancelled';
      default: return '';
    }
  };

  return (
    <div className="download-item">
      <div className="download-item-header">
        <span className="download-url" title={item.url}>{item.url}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span className={`download-badge ${getBadgeClass(item.status)}`}>
            {item.status}
          </span>
          {(item.status === 'downloading' || item.status === 'pending') && (
            <button 
              className="icon-btn" 
              onClick={() => onCancel(item.id)} 
              title="Cancel download"
              style={{ color: '#ff5c5c' }}
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {(item.status === 'downloading' || item.status === 'completed') && (
        <div className="download-progress-bar-container">
          <div 
            className="download-progress-bar" 
            style={{ width: `${item.progress}%` }}
          ></div>
        </div>
      )}

      <div className="download-logs-toggle" onClick={() => setShowLogs(!showLogs)}>
        <Terminal size={14} />
        <span>{showLogs ? 'Hide console logs' : 'Show console logs'}</span>
        {showLogs ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </div>

      {showLogs && <LogConsole logs={logs} />}
    </div>
  );
};

export const DownloadQueue = ({ queue, onCancel, token }) => {
  if (queue.length === 0) {
    return (
      <div style={{ 
        textAlign: 'center', 
        padding: '40px', 
        color: 'var(--color-text-secondary)',
        backgroundColor: '#181818',
        borderRadius: '8px',
        border: '1px solid var(--border-light)'
      }}>
        No downloads active or in history. Paste a Spotify link above to download music.
      </div>
    );
  }

  return (
    <div className="download-queue-list">
      {queue.map((item) => (
        <DownloadItem 
          key={item.id} 
          item={item} 
          onCancel={onCancel} 
          token={token}
        />
      ))}
    </div>
  );
};
export default DownloadQueue;
