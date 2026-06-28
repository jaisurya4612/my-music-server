import React from 'react';
import { usePlayback } from '../context/PlaybackContext.jsx';

export const Equalizer = () => {
  const { eqGains, changeEqGain, eqActive } = usePlayback();

  const bands = [
    { label: '60Hz', desc: 'Bass' },
    { label: '230Hz', desc: 'Low-Mid' },
    { label: '910Hz', desc: 'Mid' },
    { label: '4kHz', desc: 'Upper-Mid' },
    { label: '14kHz', desc: 'Treble' }
  ];

  return (
    <div className="equalizer-panel">
      {bands.map((band, idx) => (
        <div key={idx} className="eq-band">
          <span className="eq-label" style={{ color: 'var(--color-text-secondary)' }}>
            {eqGains[idx] > 0 ? `+${eqGains[idx]}` : eqGains[idx]}dB
          </span>
          <input 
            type="range"
            min="-12"
            max="12"
            step="1"
            value={eqGains[idx]}
            onChange={(e) => changeEqGain(idx, parseInt(e.target.value, 10))}
            className="eq-slider"
            style={{
              height: '120px',
              writingMode: 'vertical-lr',
              direction: 'rtl',
              appearance: 'slider-vertical', // standard for vertical rendering in Safari/Firefox
              accentColor: 'var(--color-primary)'
            }}
            title={`${band.desc} (${band.label})`}
          />
          <span className="eq-label" style={{ fontWeight: 600 }}>{band.label}</span>
          <span className="eq-label" style={{ fontSize: '9px', color: 'var(--color-text-muted)' }}>{band.desc}</span>
        </div>
      ))}
      {!eqActive && (
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(24, 24, 24, 0.9)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          padding: '10px',
          fontSize: '11px',
          color: 'var(--color-text-secondary)',
          borderRadius: '8px'
        }}>
          Play a song to enable Equalizer
        </div>
      )}
    </div>
  );
};
export default Equalizer;
