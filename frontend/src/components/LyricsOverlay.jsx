import React from 'react';
import { X, Mic } from 'lucide-react';
import { usePlayback } from '../context/PlaybackContext.jsx';

export const LyricsOverlay = ({ onClose }) => {
  const { currentSong } = usePlayback();

  if (!currentSong) return null;

  return (
    <div className="lyrics-overlay">
      <div className="lyrics-header">
        <div className="lyrics-title-area">
          <img 
            src={`/api/library/songs/${currentSong.id}/cover`} 
            alt={currentSong.title} 
            className="lyrics-cover"
            onError={(e) => {
              e.target.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="%23282828"/><circle cx="40" cy="40" r="25" fill="%231db954" opacity="0.4"/></svg>';
            }}
          />
          <div>
            <h2 style={{ fontSize: '24px', fontWeight: 800 }}>{currentSong.title}</h2>
            <p style={{ color: 'var(--color-text-secondary)', fontSize: '16px' }}>{currentSong.artist}</p>
          </div>
        </div>
        <button className="icon-btn" onClick={onClose} style={{ padding: '8px', borderRadius: '50%', backgroundColor: '#222' }} title="Close Lyrics">
          <X size={24} />
        </button>
      </div>

      <div className="lyrics-text-container">
        {currentSong.lyrics ? (
          // Split lyrics by line and render
          currentSong.lyrics.split('\n').map((line, i) => (
            <div 
              key={i} 
              className="lyrics-line"
              style={{ marginBottom: '12px', transition: 'color 0.2s' }}
            >
              {line}
            </div>
          ))
        ) : (
          <div style={{ textAlign: 'center', marginTop: '100px', color: 'var(--color-text-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
            <Mic size={48} strokeWidth={1.5} />
            <div style={{ fontSize: '24px', fontWeight: 600 }}>Lyrics aren't available right now.</div>
            <div style={{ fontSize: '14px', color: 'var(--color-text-secondary)' }}>This song doesn't have embedded lyrics.</div>
          </div>
        )}
      </div>
    </div>
  );
};
export default LyricsOverlay;
