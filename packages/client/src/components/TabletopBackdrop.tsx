import React from 'react';

const EMBERS = [
  { left: '8%', top: '82%', size: 3, dur: '9.5s', delay: '0s', color: '#e879f9' },
  { left: '16%', top: '65%', size: 2.5, dur: '11s', delay: '1.8s', color: '#a855f7' },
  { left: '28%', top: '88%', size: 3.5, dur: '8.5s', delay: '3.2s', color: '#34d399' },
  { left: '42%', top: '76%', size: 2.5, dur: '12s', delay: '0.9s', color: '#f472b6' },
  { left: '54%', top: '90%', size: 3, dur: '10.2s', delay: '2.5s', color: '#c084fc' },
  { left: '66%', top: '72%', size: 2, dur: '9s', delay: '4.1s', color: '#e879f9' },
  { left: '78%', top: '85%', size: 3.5, dur: '11.4s', delay: '1.2s', color: '#38bdf8' },
  { left: '91%', top: '68%', size: 2.5, dur: '8.8s', delay: '2.9s', color: '#f472b6' },
  { left: '22%', top: '34%', size: 2, dur: '10.5s', delay: '5.0s', color: '#c084fc' },
  { left: '72%', top: '38%', size: 2.5, dur: '9.8s', delay: '3.7s', color: '#a855f7' },
] as const;

/**
 * Ambient tabletop lighting & floating shadow-ember particles.
 * Strictly pointer-events-none so it never interferes with gameplay interactions.
 */
export function TabletopBackdrop() {
  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden z-0"
      aria-hidden="true"
    >
      {/* Soft edge vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 78% at 50% 50%, transparent 45%, rgba(4, 2, 9, 0.72) 100%)',
        }}
      />

      {/* Drifting arcane embers */}
      {EMBERS.map((e, i) => (
        <span
          key={i}
          className="absolute rounded-full animate-ember"
          style={
            {
              left: e.left,
              top: e.top,
              width: `${e.size}px`,
              height: `${e.size}px`,
              backgroundColor: e.color,
              boxShadow: `0 0 ${e.size * 3}px ${e.color}`,
              '--ember-dur': e.dur,
              '--ember-delay': e.delay,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
