import React, { useState, useEffect, useRef } from 'react';
import { X, Mic, Music2, ChevronDown } from 'lucide-react';
import { usePlayback } from '../context/PlaybackContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export const LyricsOverlay = ({ onClose }) => {
  const { currentSong, currentTime, getAudioIntensity, seek } = usePlayback();
  const { token } = useAuth();
  const [lyrics, setLyrics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [palette, setPalette] = useState(['#1a0533', '#0d1f2d', '#1a1a2e', '#0f2027', '#1b1b2f']);
  const [intensity, setIntensity] = useState(0.4);

  const activeLineRef = useRef(null);
  const containerRef = useRef(null);
  const animRef = useRef(null);
  const prevSongId = useRef(null);
  const userScrollTimeout = useRef(null);
  const [isUserScrolling, setIsUserScrolling] = useState(false);

  // Fetch lyrics whenever song changes
  useEffect(() => {
    if (!currentSong) return;
    if (currentSong.id === prevSongId.current) return;
    prevSongId.current = currentSong.id;
    setLyrics(null);
    // Use lyrics already on the song object if present
    if (currentSong.lyrics && currentSong.lyrics.trim()) {
      setLyrics(currentSong.lyrics);
      return;
    }
    if (!token) return;
    setLoading(true);
    fetch(`/api/library/songs/${currentSong.id}/lyrics`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => { if (data.lyrics) setLyrics(data.lyrics); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [currentSong?.id, token]);



  // Real-time audio intensity with EMA smoothing
  useEffect(() => {
    const loop = () => {
      if (getAudioIntensity) setIntensity(prev => prev * 0.78 + getAudioIntensity() * 0.22);
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [getAudioIntensity]);

  // Extract 5-point colour palette from album art using canvas
  useEffect(() => {
    if (!currentSong) return;
    const img = new Image();
    img.crossOrigin = 'Anonymous';
    img.src = `/api/library/songs/${currentSong.id}/cover?t=${Date.now()}`;
    img.onload = () => {
      try {
        const sz = 50;
        const canvas = document.createElement('canvas');
        canvas.width = sz; canvas.height = sz;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, sz, sz);
        const data = ctx.getImageData(0, 0, sz, sz).data;
        const sample = (x, y) => {
          const i = (y * sz + x) * 4;
          // Cap brightness to 100 for a more ambient, softer background
          return `rgb(${Math.max(10, Math.min(100, data[i]))},${Math.max(10, Math.min(100, data[i+1]))},${Math.max(10, Math.min(100, data[i+2]))})`;
        };
        setPalette([sample(3, 3), sample(sz-4, 3), sample(sz/2|0, sz/2|0), sample(3, sz-4), sample(sz-4, sz-4)]);
      } catch (e) { /* keep defaults */ }
    };
  }, [currentSong?.id]);

  if (!currentSong) return null;

  // Parse LRC timestamp format [mm:ss.xx] lines, supporting multiple timestamps per line
  const parseLrc = (lrcString) => {
    if (!lrcString) return [];
    const lines = lrcString.split(/\r?\n/);
    const parsed = [];
    const timeRegex = /\[(\d{2}):(\d{2})\.(\d{2,3})\]/g;
    for (const line of lines) {
      const stripped = line.replace(/\[\d{2}:\d{2}\.\d{2,3}\]/g, '').trim();
      if (!stripped) continue;
      const times = [];
      let m; timeRegex.lastIndex = 0;
      while ((m = timeRegex.exec(line)) !== null) {
        const min = parseInt(m[1], 10);
        const sec = parseInt(m[2], 10);
        const msStr = m[3];
        const t = min * 60 + sec + (msStr.length === 3 ? parseInt(msStr, 10) / 1000 : parseInt(msStr, 10) / 100);
        times.push(t);
      }
      if (times.length > 0) {
        for (const t of times) parsed.push({ time: t, text: stripped });
      } else {
        parsed.push({ time: null, text: stripped });
      }
    }
    return parsed.sort((a, b) => (a.time ?? Infinity) - (b.time ?? Infinity));
  };

  const parsedLines = parseLrc(lyrics);
  const hasTimestamps = parsedLines.some(l => l.time !== null);

  // Compute active line index based on real-time currentTime
  let activeIndex = -1;
  if (hasTimestamps) {
    for (let i = 0; i < parsedLines.length; i++) {
      if (parsedLines[i].time !== null && currentTime >= parsedLines[i].time) {
        activeIndex = i;
      } else if (parsedLines[i].time !== null && currentTime < parsedLines[i].time) {
        break;
      }
    }
  }

  // Auto-scroll active line to center view
  useEffect(() => {
    if (!activeLineRef.current || !containerRef.current) return;
    
    // If the user manually scrolled, check if the song has "caught up" to their view
    if (isUserScrolling) {
      const lineRect = activeLineRef.current.getBoundingClientRect();
      const containerRect = containerRef.current.getBoundingClientRect();
      // If the active line is now visible in the viewport, resume auto-scrolling
      if (lineRect.top >= containerRect.top && lineRect.bottom <= containerRect.bottom) {
        setIsUserScrolling(false);
        clearTimeout(userScrollTimeout.current);
      }
      return; // Otherwise, stay where the user scrolled
    }

    activeLineRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [activeIndex, isUserScrolling]);

  // Handle user scroll interactions
  const handleUserScroll = () => {
    setIsUserScrolling(true);
    clearTimeout(userScrollTimeout.current);
    // After 15 seconds of no scrolling, auto-resume
    userScrollTimeout.current = setTimeout(() => {
      setIsUserScrolling(false);
    }, 15000);
  };

  // Derived layout values
  const ps = i => palette[i % palette.length];
  const glowR = Math.round(58 + intensity * 110);
  const bright = (0.72 + intensity * 0.5).toFixed(3);
  const glowOp = (0.5 + intensity * 0.45).toFixed(3);
  const ox = (50 + Math.sin(currentTime * 0.18) * 16).toFixed(1);
  const oy = (50 + Math.cos(currentTime * 0.22) * 11).toFixed(1);
  const ringPx = Math.round(14 + intensity * 16);
  const ringW = Math.round(380 + intensity * 220);

  return (
    <div
      className="lyrics-overlay"
      style={{
        background: `radial-gradient(ellipse ${glowR}% ${glowR}% at ${ox}% ${oy}%, ${ps(0)} 0%, ${ps(1)} 40%, ${ps(2)} 70%, ${ps(3)} 100%), linear-gradient(135deg, ${ps(4)} 0%, ${ps(0)} 50%, ${ps(2)} 100%)`,
        filter: `brightness(${bright})`,
        transition: 'filter 0.15s ease-out',
      }}
    >
      {/* Cinematic vignette */}
      <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at center, transparent 35%, rgba(0,0,0,0.75) 100%)', pointerEvents: 'none', zIndex: 1 }} />
      {/* Audio-reactive ambient glow ring */}
      <div aria-hidden="true" style={{ position: 'absolute', top: '-60px', left: '50%', transform: 'translateX(-50%)', width: `${ringW}px`, height: `${ringW}px`, borderRadius: '50%', background: `radial-gradient(circle, ${ps(0)} 0%, transparent 68%)`, opacity: glowOp, filter: `blur(${ringPx}px)`, transition: 'opacity 0.09s, width 0.14s, height 0.14s', pointerEvents: 'none', zIndex: 1 }} />

      {/* Header */}
      <div className="lyrics-header" style={{ position: 'relative', zIndex: 10, backdropFilter: 'blur(22px) saturate(180%)', WebkitBackdropFilter: 'blur(22px) saturate(180%)', backgroundColor: 'rgba(0,0,0,0.3)', borderBottom: '1px solid rgba(255,255,255,0.08)', padding: '18px 28px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', minWidth: 0 }}>
          {/* Album art with reactive glow halo */}
          <div style={{ flexShrink: 0, borderRadius: '10px', boxShadow: `0 0 ${Math.round(10 + intensity * 22)}px ${ps(0)}, 0 4px 20px rgba(0,0,0,0.6)`, transition: 'box-shadow 0.15s' }}>
            <img
              src={`/api/library/songs/${currentSong.id}/cover`}
              alt={currentSong.title}
              style={{ width: '62px', height: '62px', borderRadius: '10px', display: 'block', objectFit: 'cover' }}
              onError={(e) => { e.target.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="%23282828"/><circle cx="40" cy="40" r="25" fill="%231db954" opacity="0.4"/></svg>'; }}
            />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '19px', fontWeight: 800, color: '#fff', textShadow: '0 2px 12px rgba(0,0,0,0.7)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{currentSong.title}</div>
            <div style={{ fontSize: '14px', color: 'rgba(255,255,255,0.65)', marginTop: '3px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {currentSong.artist}
              {currentSong.album && currentSong.album !== 'Unknown Album' && <span style={{ color: 'rgba(255,255,255,0.35)', marginLeft: '6px' }}>· {currentSong.album}</span>}
            </div>
            {hasTimestamps && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', marginTop: '5px', fontSize: '10px', fontWeight: 700, letterSpacing: '0.7px', textTransform: 'uppercase', color: ps(0), background: 'rgba(255,255,255,0.1)', padding: '3px 8px', borderRadius: '20px', border: `1px solid ${ps(0)}40` }}>
                <Music2 size={10} /> Synced
              </div>
            )}
          </div>
        </div>
        <button className="icon-btn" onClick={onClose} title="Close Lyrics" style={{ padding: '10px', borderRadius: '50%', background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.1)', flexShrink: 0 }}>
          <X size={22} />
        </button>
      </div>

      {/* Lyrics scroll area */}
      <div
        ref={containerRef}
        className="lyrics-text-container"
        onWheel={handleUserScroll}
        onTouchMove={handleUserScroll}
        style={{ position: 'relative', zIndex: 5, overflowY: 'auto', flex: 1, padding: '60px 4% 120px', scrollBehavior: 'smooth', scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.15) transparent' }}
      >
        {loading ? (
          <div style={{ textAlign: 'center', marginTop: '80px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px' }}>
            <div style={{ width: '60px', height: '60px', borderRadius: '50%', border: `3px solid ${ps(0)}`, borderTopColor: 'transparent', animation: 'lyricSpin 0.8s linear infinite' }} />
            <div style={{ fontSize: '17px', fontWeight: 600, color: 'rgba(255,255,255,0.8)' }}>Finding lyrics for <em style={{ color: '#fff', marginLeft: '4px' }}>\u201c{currentSong.title}\u201d</em>\u2026</div>
            <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.38)' }}>Searching LRCLIB database</div>
          </div>
        ) : parsedLines.length > 0 ? (
          <>
            <div style={{ height: '26vh' }} />
            {parsedLines.map((lineObj, i) => {
              const isActive = i === activeIndex;
              const dist = Math.abs(i - activeIndex);
              const opacity = !hasTimestamps ? 0.9 : isActive ? 1 : dist === 1 ? 0.52 : dist === 2 ? 0.33 : dist === 3 ? 0.2 : 0.1;
              const fs = isActive ? '33px' : dist <= 1 ? '25px' : '21px';
              const fw = isActive ? 800 : dist <= 1 ? 700 : 600;
              const gs = isActive ? Math.round(6 + intensity * 24) : 0;
              const ts = isActive ? `0 0 ${gs}px rgba(255,255,255,${(0.45 + intensity * 0.55).toFixed(2)}), 0 2px 18px rgba(0,0,0,0.85)` : '0 2px 6px rgba(0,0,0,0.5)';
              const ba = isActive ? (0.55 + intensity * 0.45).toFixed(2) : '0';
              return (
                <div
                  key={`${lineObj.time}-${i}`}
                  ref={isActive ? activeLineRef : null}
                  onClick={() => lineObj.time !== null && seek(lineObj.time)}
                  style={{ marginBottom: isActive ? '26px' : '18px', fontSize: fs, fontWeight: fw, lineHeight: 1.32, color: '#fff', opacity, transform: `scale(${isActive ? 1 : 0.965})`, transformOrigin: 'left center', transition: 'all 0.38s cubic-bezier(0.16,1,0.3,1)', cursor: lineObj.time !== null ? 'pointer' : 'default', textShadow: ts, letterSpacing: isActive ? '-0.03em' : '-0.01em', userSelect: 'none', WebkitUserSelect: 'none', borderLeft: `4px solid rgba(255,255,255,${ba})`, paddingLeft: '22px', willChange: 'transform, opacity', whiteSpace: 'nowrap' }}
                >
                  {lineObj.text}
                </div>
              );
            })}
            <div style={{ height: '48vh' }} />
          </>
        ) : (
          <div style={{ textAlign: 'center', marginTop: '80px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '18px' }}>
            <div style={{ width: '84px', height: '84px', borderRadius: '50%', background: 'rgba(255,255,255,0.07)', border: '2px solid rgba(255,255,255,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Mic size={34} strokeWidth={1.5} color="rgba(255,255,255,0.5)" />
            </div>
            <div style={{ fontSize: '21px', fontWeight: 700, color: 'rgba(255,255,255,0.82)' }}>No lyrics available</div>
            <div style={{ fontSize: '14px', color: 'rgba(255,255,255,0.42)', maxWidth: '270px', lineHeight: 1.6 }}>
              No lyrics found for <strong style={{ color: 'rgba(255,255,255,0.72)' }}>{currentSong.title}</strong>. Try the bulk fetcher in Settings.
            </div>
          </div>
        )}
      </div>

      {/* Scroll hint for plain (untimed) lyrics */}
      {!hasTimestamps && parsedLines.length > 0 && (
        <div style={{ position: 'absolute', bottom: '22px', left: '50%', transform: 'translateX(-50%)', zIndex: 20, animation: 'lyricFloat 2s ease-in-out infinite', opacity: 0.45, pointerEvents: 'none' }}>
          <ChevronDown size={20} color="white" />
        </div>
      )}

      <style>{`
        @keyframes lyricSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes lyricFloat { 0%,100% { transform: translateX(-50%) translateY(0); } 50% { transform: translateX(-50%) translateY(6px); } }
        .lyrics-text-container::-webkit-scrollbar { width: 4px; }
        .lyrics-text-container::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.15); border-radius: 4px; }
        .lyrics-text-container::-webkit-scrollbar-track { background: transparent; }
      `}</style>
    </div>
  );
};
export default LyricsOverlay;
