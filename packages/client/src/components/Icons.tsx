import React from 'react';
import type {
  CharacterForm,
  CharacterId,
  CostResourceKind,
  RangePattern,
  ResourceType,
} from '@umbra-hex/engine';
import { isDistanceInRange } from '@umbra-hex/engine';

export function ResourceIcon({
  kind,
  size = 20,
  className = '',
}: {
  kind: ResourceType | CostResourceKind;
  size?: number;
  className?: string;
}) {
  // Gem SVG (faceted diamond)
  if (kind === 'RED_GEM' || kind === 'BLUE_GEM' || kind === 'PURPLE_GEM' || kind === 'ANY_GEM') {
    const colors = {
      RED_GEM: { fill: '#ef4444', hi: '#fca5a5', stroke: '#991b1b' },
      BLUE_GEM: { fill: '#06b6d4', hi: '#a5f3fc', stroke: '#155e75' },
      PURPLE_GEM: { fill: '#a855f7', hi: '#e9d5ff', stroke: '#581c87' },
      ANY_GEM: { fill: '#94a3b8', hi: '#e2e8f0', stroke: '#475569' },
    }[kind];
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-label={kind}>
        <polygon
          points="7,3 17,3 22,9 12,21 2,9"
          fill={colors.fill}
          stroke={colors.stroke}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <polygon points="7,3 17,3 14.5,9 9.5,9" fill={colors.hi} opacity="0.7" />
        <line x1="2" y1="9" x2="22" y2="9" stroke={colors.hi} strokeWidth="1" opacity="0.65" />
        <line x1="9.5" y1="9" x2="12" y2="21" stroke={colors.stroke} strokeWidth="1" opacity="0.5" />
        <line x1="14.5" y1="9" x2="12" y2="21" stroke={colors.stroke} strokeWidth="1" opacity="0.5" />
      </svg>
    );
  }

  // Orb SVG (arcane spiral)
  if (kind === 'RED_ORB' || kind === 'BLUE_ORB' || kind === 'PURPLE_ORB' || kind === 'ANY_ORB') {
    const colors = {
      RED_ORB: { fill: '#f43f5e', stroke: '#fff1f2', ring: '#9f1239' },
      BLUE_ORB: { fill: '#0ea5e9', stroke: '#e0f2fe', ring: '#075985' },
      PURPLE_ORB: { fill: '#9333ea', stroke: '#f3e8ff', ring: '#581c87' },
      ANY_ORB: { fill: '#64748b', stroke: '#f1f5f9', ring: '#334155' },
    }[kind];
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-label={kind}>
        <circle cx="12" cy="12" r="9.5" fill={colors.fill} stroke={colors.ring} strokeWidth="1.5" />
        <path
          d="M12 12c0-1.6 1.5-2.5 2.7-1.9 1.7.8 2.1 3.1.9 4.7-1.6 2.2-5 2.4-7 .6-2.5-2.2-2.5-6.2-.2-8.5 2.2-2.1 5.8-2.3 8.2-.4"
          fill="none"
          stroke={colors.stroke}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  // Shadow Fragment (magenta flame)
  if (kind === 'SHADOW_FRAGMENT') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-label="Frammento Ombra">
        <path
          d="M12 2C9.5 6.5 5 9.2 5 14.2 5 18.2 8.1 21.5 12 21.5s7-3.3 7-7.3C19 9.2 14.5 6.5 12 2z"
          fill="#d946ef"
          stroke="#701a75"
          strokeWidth="1.4"
        />
        <path
          d="M12 10.5c-1.5 2.1-3 3.4-3 5.5 0 1.8 1.3 3.2 3 3.2s3-1.4 3-3.2c0-2.1-1.5-3.4-3-5.5z"
          fill="#fdf4ff"
          opacity="0.9"
        />
      </svg>
    );
  }

  // Cursed Crystal (dark obsidian pentagon + lightning bolt)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-label="Cristallo Maledetto">
      <polygon
        points="12,2 21,8.5 17.5,21 6.5,21 3,8.5"
        fill="#18181b"
        stroke="#f43f5e"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <polygon points="13,5.5 8,13 12,13 10.5,19 16,11 12,11" fill="#fde047" />
    </svg>
  );
}

/**
 * 7-Hex Range Mini-Diagram matching Casting Shadows cards (bottom-right of Attack Spells).
 * Origin pawn sits at the bottom-center hex of the mini-cluster so all 0/1/2 distances read visually.
 */
const MINI_HEX_COORDS: readonly { q: number; r: number; dist: number }[] = [
  { q: 0, r: 1, dist: 0 }, // Pawn origin (bottom)
  { q: -1, r: 1, dist: 1 },
  { q: 0, r: 0, dist: 1 },
  { q: 1, r: 0, dist: 1 },
  { q: -1, r: 0, dist: 2 },
  { q: 0, r: -1, dist: 2 },
  { q: 1, r: -1, dist: 2 },
];

export function RangeMiniHex({
  pattern,
  size = 44,
}: {
  pattern: RangePattern;
  size?: number;
}) {
  const rHex = 6.2;
  const pts = (cx: number, cy: number) => {
    const out: string[] = [];
    for (let i = 0; i < 6; i++) {
      const ang = (Math.PI / 180) * (60 * i - 30);
      out.push(`${(cx + rHex * Math.cos(ang)).toFixed(1)},${(cy + rHex * Math.sin(ang)).toFixed(1)}`);
    }
    return out.join(' ');
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="-24 -24 48 48"
      className="shrink-0"
      aria-label={`Gittata ${pattern}`}
    >
      {MINI_HEX_COORDS.map((h, i) => {
        const x = rHex * Math.sqrt(3) * (h.q + h.r / 2) * 1.1;
        const y = rHex * 1.5 * h.r * 1.1;
        const active = isDistanceInRange(h.dist, pattern);
        const isOrigin = h.dist === 0;
        return (
          <g key={i}>
            <polygon
              points={pts(x, y)}
              fill={active ? '#ec4899' : '#312546'}
              stroke={active ? '#f9a8d4' : '#4c3a6e'}
              strokeWidth="0.9"
            />
            {isOrigin && (
              <circle cx={x} cy={y} r="2.2" fill="#ffffff" stroke="#1e1033" strokeWidth="0.7" />
            )}
          </g>
        );
      })}
    </svg>
  );
}

/**
 * Cute-dark mascot SVG portrait for each of the 4 characters in Base or Shadow Form.
 */
export function CharacterAvatar({
  characterId,
  form = 'BASE',
  size = 44,
  className = '',
}: {
  characterId: CharacterId;
  form?: CharacterForm;
  size?: number;
  className?: string;
}) {
  const isShadow = form === 'SHADOW';
  const palette = {
    FRILL: isShadow
      ? { bg: '#082f49', body: '#06b6d4', ear: '#e879f9', eye: '#f0abfc' }
      : { bg: '#0e7490', body: '#67e8f9', ear: '#f472b6', eye: '#0f172a' },
    KIT: isShadow
      ? { bg: '#431407', body: '#7c2d12', ear: '#fb923c', eye: '#fde047' }
      : { bg: '#c2410c', body: '#fdba74', ear: '#fff7ed', eye: '#0f172a' },
    NUZZLE: isShadow
      ? { bg: '#2e1065', body: '#4c1d95', ear: '#f43f5e', eye: '#fb7185' }
      : { bg: '#581c87', body: '#c4b5fd', ear: '#f5d0fe', eye: '#0f172a' },
    HAZE: isShadow
      ? { bg: '#052e16', body: '#14532d', ear: '#4ade80', eye: '#bef264' }
      : { bg: '#15803d', body: '#86efac', ear: '#dcfce7', eye: '#0f172a' },
    FROST: isShadow
      ? { bg: '#0c4a6e', body: '#38bdf8', ear: '#a5f3fc', eye: '#e0f2fe' }
      : { bg: '#0369a1', body: '#e0f2fe', ear: '#7dd3fc', eye: '#0f172a' },
    TALON: isShadow
      ? { bg: '#312e81', body: '#6366f1', ear: '#facc15', eye: '#fde047' }
      : { bg: '#4338ca', body: '#c7d2fe', ear: '#818cf8', eye: '#0f172a' },
    ASHE: isShadow
      ? { bg: '#7f1d1d', body: '#ef4444', ear: '#fde047', eye: '#fef08a' }
      : { bg: '#b91c1c', body: '#fca5a5', ear: '#fb923c', eye: '#0f172a' },
    DREAD: isShadow
      ? { bg: '#292524', body: '#78716c', ear: '#f59e0b', eye: '#fbbf24' }
      : { bg: '#57534e', body: '#d6d3d1', ear: '#a8a29e', eye: '#0f172a' },
  }[characterId];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className={`rounded-full shrink-0 ${className}`}
      aria-label={characterId}
    >
      <defs>
        <radialGradient id={`av-${characterId}-${form}`} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor={isShadow ? '#2e1065' : palette.bg} />
          <stop offset="100%" stopColor="#090711" />
        </radialGradient>
      </defs>
      <circle
        cx="24"
        cy="24"
        r="22.5"
        fill={`url(#av-${characterId}-${form})`}
        stroke={isShadow ? '#e879f9' : palette.body}
        strokeWidth={isShadow ? '2.2' : '1.6'}
      />

      {characterId === 'FRILL' && (
        <g>
          {/* Axolotl gills */}
          <path d="M11 19L5 14M10 23L4 22M11 27L6 30" stroke={palette.ear} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M37 19L43 14M38 23L44 22M37 27L42 30" stroke={palette.ear} strokeWidth="2.8" strokeLinecap="round" />
          <ellipse cx="24" cy="25" rx="12" ry="10.5" fill={palette.body} />
          <circle cx="19" cy="24" r="2.2" fill={palette.eye} />
          <circle cx="29" cy="24" r="2.2" fill={palette.eye} />
          <path d="M21 29q3 2.5 6 0" fill="none" stroke={palette.eye} strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )}

      {characterId === 'KIT' && (
        <g>
          {/* Fox ears */}
          <polygon points="12,21 10,8 20,15" fill={palette.body} />
          <polygon points="36,21 38,8 28,15" fill={palette.body} />
          <polygon points="13,18 12,11 18,15" fill={palette.ear} />
          <polygon points="35,18 36,11 30,15" fill={palette.ear} />
          <ellipse cx="24" cy="26" rx="12" ry="10" fill={palette.body} />
          <ellipse cx="24" cy="30" rx="7" ry="4.5" fill={palette.ear} opacity="0.85" />
          <circle cx="19" cy="24" r="2.2" fill={palette.eye} />
          <circle cx="29" cy="24" r="2.2" fill={palette.eye} />
          <polygon points="22.5,27 25.5,27 24,29.5" fill="#1e1b4b" />
        </g>
      )}

      {characterId === 'NUZZLE' && (
        <g>
          {/* Wolf cub ears & scarf */}
          <polygon points="13,20 12,9 21,15" fill={palette.body} />
          <polygon points="35,20 36,9 27,15" fill={palette.body} />
          <circle cx="24" cy="25" r="11.5" fill={palette.body} />
          <path d="M16 33q8 4 16 0l-2 4q-6 2-12 0z" fill={palette.ear} />
          <circle cx="19" cy="23.5" r="2.3" fill={palette.eye} />
          <circle cx="29" cy="23.5" r="2.3" fill={palette.eye} />
          <path d="M22 28l2 1.5 2-1.5" fill="none" stroke={palette.eye} strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )}

      {characterId === 'HAZE' && (
        <g>
          {/* Hooded arcane gecko */}
          <path d="M11 33C11 17 16 10 24 10s13 7 13 23z" fill={palette.bg} stroke={palette.body} strokeWidth="1.8" />
          <ellipse cx="24" cy="25" rx="9.5" ry="8.5" fill={palette.body} />
          <circle cx="20" cy="24" r="2.3" fill={palette.eye} />
          <circle cx="28" cy="24" r="2.3" fill={palette.eye} />
          <path d="M24 29c2 0 4 1 6 3" fill="none" stroke="#84cc16" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}

      {characterId === 'FROST' && (
        <g>
          {/* Polar bear cub with ice crown */}
          <circle cx="13" cy="16" r="5" fill={palette.body} stroke={palette.ear} strokeWidth="1.2" />
          <circle cx="35" cy="16" r="5" fill={palette.body} stroke={palette.ear} strokeWidth="1.2" />
          <ellipse cx="24" cy="26" rx="12.5" ry="11" fill={palette.body} />
          <polygon points="20,13 24,7 28,13" fill={palette.ear} />
          <circle cx="19" cy="24" r="2.2" fill={palette.eye} />
          <circle cx="29" cy="24" r="2.2" fill={palette.eye} />
          <ellipse cx="24" cy="29.5" rx="4.5" ry="3.2" fill={palette.ear} opacity="0.7" />
          <polygon points="22.5,27.5 25.5,27.5 24,29.8" fill="#0f172a" />
        </g>
      )}

      {characterId === 'TALON' && (
        <g>
          {/* Storm owl / feathered mystic */}
          <polygon points="11,17 14,8 21,15" fill={palette.ear} />
          <polygon points="37,17 34,8 27,15" fill={palette.ear} />
          <ellipse cx="24" cy="26" rx="12" ry="11" fill={palette.body} />
          <circle cx="18.5" cy="24" r="3.6" fill="#0f172a" opacity="0.2" />
          <circle cx="29.5" cy="24" r="3.6" fill="#0f172a" opacity="0.2" />
          <circle cx="18.5" cy="24" r="2.2" fill={palette.eye} />
          <circle cx="29.5" cy="24" r="2.2" fill={palette.eye} />
          <polygon points="22,26 26,26 24,31" fill="#f59e0b" />
        </g>
      )}

      {characterId === 'ASHE' && (
        <g>
          {/* Fiery ember phoenix/drake */}
          <path d="M16 14 L20 6 L24 12 L28 6 L32 14 Z" fill={palette.ear} />
          <ellipse cx="24" cy="26" rx="11.5" ry="10.5" fill={palette.body} />
          <circle cx="19" cy="24" r="2.3" fill={palette.eye} />
          <circle cx="29" cy="24" r="2.3" fill={palette.eye} />
          <path d="M19 30 q5 3 10 0" fill="none" stroke={palette.ear} strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {characterId === 'DREAD' && (
        <g>
          {/* Armored earth tortoise */}
          <path d="M10 26 C10 13 38 13 38 26 Z" fill={palette.ear} stroke="#1c1917" strokeWidth="1.4" />
          <ellipse cx="24" cy="28" rx="12" ry="9" fill={palette.body} />
          <circle cx="19" cy="26" r="2.2" fill={palette.eye} />
          <circle cx="29" cy="26" r="2.2" fill={palette.eye} />
          <path d="M20 31.5 h8" stroke={palette.eye} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}
