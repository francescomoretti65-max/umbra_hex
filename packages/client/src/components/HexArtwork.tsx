import React from 'react';
import type { HexId } from '@umbra-hex/engine';

/**
 * Original multi-layered SVG biome artwork for each of the 7 Casting Shadows hex tiles.
 * Rendered inside each hex's SVG clipPath centered at (cx, cy) with radius ~68.
 */
export function HexBiomeArtwork({
  hexId,
  cx,
  cy,
}: {
  hexId: HexId;
  cx: number;
  cy: number;
}) {
  return (
    <g transform={`translate(${cx}, ${cy})`} className="pointer-events-none">
      {hexId === 'RUNA_ANTICA' && (
        <g>
          {/* Verdant mossy clearing */}
          <ellipse cx="0" cy="4" rx="56" ry="44" fill="#134e4a" opacity="0.55" />
          {/* Glowing turquoise spring pool */}
          <ellipse cx="2" cy="8" rx="34" ry="20" fill="#0d9488" opacity="0.82" />
          <ellipse cx="0" cy="6" rx="26" ry="13" fill="#2dd4bf" opacity="0.7" />
          <ellipse cx="-4" cy="4" rx="14" ry="6" fill="#99f6e4" opacity="0.55" />
          {/* Carved violet rune monoliths */}
          <g fill="#312e81" stroke="#a78bfa" strokeWidth="1">
            <polygon points="-44,10 -38,-22 -28,-18 -26,14" />
            <polygon points="30,-16 40,-24 46,8 32,12" />
            <polygon points="-14,-36 -4,-44 4,-34 -2,-18 -14,-20" />
          </g>
          {/* Glowing violet runes etched on monoliths */}
          <g stroke="#e879f9" strokeWidth="1.3" strokeLinecap="round" fill="none" opacity="0.9">
            <path d="M-36,-12 L-34,-2 M-38,-7 L-31,-7" />
            <path d="M36,-12 L38,-1 M33,-7 L41,-6" />
            <path d="M-7,-34 L-5,-26 M-9,-30 L-3,-30" />
          </g>
          {/* Arcane sparkles */}
          <circle cx="-18" cy="18" r="1.8" fill="#5eead4" opacity="0.8" />
          <circle cx="22" cy="-8" r="2" fill="#f0abfc" opacity="0.85" />
          <circle cx="15" cy="22" r="1.5" fill="#99f6e4" opacity="0.7" />
        </g>
      )}

      {hexId === 'DESERTO_POLVEROSO' && (
        <g>
          {/* Warm ochre desert dunes */}
          <path d="M-72,18 Q-30,-4 10,16 T72,12 L72,72 L-72,72 Z" fill="#b45309" opacity="0.72" />
          <path d="M-72,34 Q-15,12 35,30 T72,26 L72,72 L-72,72 Z" fill="#d97706" opacity="0.65" />
          {/* Canyon sandstone arch */}
          <path
            d="M-46,-2 C-46,-28 -14,-34 -6,-10 L-16,-6 C-20,-18 -34,-16 -36,-2 Z"
            fill="#92400e"
            stroke="#fbbf24"
            strokeWidth="0.9"
            opacity="0.9"
          />
          {/* Sunlit mesa */}
          <polygon points="18,-26 42,-26 52,2 10,2" fill="#9a3412" opacity="0.85" />
          <polygon points="18,-26 42,-26 38,-18 22,-18" fill="#f59e0b" opacity="0.45" />
          {/* Cacti */}
          <g fill="#15803d" stroke="#4ade80" strokeWidth="0.7">
            <rect x="-32" y="14" width="6" height="18" rx="3" />
            <path d="M-32,20 h-5 v-5" fill="none" stroke="#15803d" strokeWidth="3.5" strokeLinecap="round" />
            <rect x="26" y="10" width="5" height="15" rx="2.5" />
            <path d="M31,16 h4 v-4" fill="none" stroke="#15803d" strokeWidth="3" strokeLinecap="round" />
          </g>
          {/* Warm golden sun glow */}
          <circle cx="14" cy="-34" r="9" fill="#fde68a" opacity="0.28" />
        </g>
      )}

      {hexId === 'VULCANO_SOTTERRANEO' && (
        <g>
          {/* Dark basalt ridges */}
          <polygon points="-68,-10 -24,-34 10,-16 58,-28 70,18 -70,22" fill="#1c1917" opacity="0.75" />
          {/* Glowing magma river veins */}
          <path
            d="M-55,24 Q-20,6 4,14 T56,-6"
            fill="none"
            stroke="#f97316"
            strokeWidth="8"
            strokeLinecap="round"
            opacity="0.55"
          />
          <path
            d="M-55,24 Q-20,6 4,14 T56,-6"
            fill="none"
            stroke="#fde047"
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.88"
          />
          <path
            d="M-14,-28 Q-4,-4 4,14"
            fill="none"
            stroke="#ef4444"
            strokeWidth="5"
            strokeLinecap="round"
            opacity="0.75"
          />
          <path
            d="M-14,-28 Q-4,-4 4,14"
            fill="none"
            stroke="#fef08a"
            strokeWidth="1.8"
            strokeLinecap="round"
            opacity="0.9"
          />
          {/* Volcanic crater glow */}
          <ellipse cx="32" cy="24" rx="14" ry="7" fill="#ea580c" opacity="0.65" />
          <ellipse cx="32" cy="24" rx="8" ry="3.5" fill="#fde047" opacity="0.8" />
          {/* Rising embers */}
          <circle cx="-26" cy="-14" r="2" fill="#fb923c" opacity="0.9" />
          <circle cx="18" cy="-18" r="1.6" fill="#fde047" opacity="0.85" />
          <circle cx="42" cy="6" r="1.8" fill="#fb7185" opacity="0.8" />
        </g>
      )}

      {hexId === 'LAGUNA_BOLLA' && (
        <g>
          {/* Aqua pond water rings */}
          <ellipse cx="0" cy="6" rx="54" ry="38" fill="#0891b2" opacity="0.55" />
          <ellipse cx="-2" cy="8" rx="38" ry="24" fill="#22d3ee" opacity="0.35" />
          {/* Lily pads */}
          <g fill="#059669" stroke="#34d399" strokeWidth="0.8">
            <path d="M-34,14 A11,7 0 1,1 -22,19 L-28,14 Z" />
            <path d="M24,-10 A10,6.5 0 1,1 35,-6 L29,-10 Z" />
            <path d="M16,24 A9,5.5 0 1,1 26,27 L21,24 Z" />
          </g>
          {/* Floating iridescent bubbles */}
          <g>
            <circle cx="-26" cy="-14" r="9" fill="#67e8f9" fillOpacity="0.22" stroke="#a5f3fc" strokeWidth="1.2" />
            <circle cx="-29" cy="-17" r="2.4" fill="#ffffff" opacity="0.7" />
            <circle cx="28" cy="10" r="7" fill="#a5f3fc" fillOpacity="0.2" stroke="#e0f2fe" strokeWidth="1.1" />
            <circle cx="26" cy="8" r="1.8" fill="#ffffff" opacity="0.75" />
            <circle cx="4" cy="-24" r="5.5" fill="#e879f9" fillOpacity="0.18" stroke="#bae6fd" strokeWidth="1" />
            <circle cx="-6" cy="22" r="4.5" fill="#67e8f9" fillOpacity="0.25" stroke="#a5f3fc" strokeWidth="0.9" />
          </g>
        </g>
      )}

      {hexId === 'PICCHI_DAUTUNNO' && (
        <g>
          {/* Amber cliff peaks */}
          <polygon points="-64,34 -34,-24 -4,34" fill="#9a3412" opacity="0.85" />
          <polygon points="-24,34 8,-30 40,34" fill="#c2410c" opacity="0.82" />
          <polygon points="16,34 44,-16 68,34" fill="#7c2d12" opacity="0.85" />
          {/* Sunlit cliff edges */}
          <polygon points="8,-30 16,-14 0,-12" fill="#fdba74" opacity="0.55" />
          <polygon points="-34,-24 -27,-10 -40,-10" fill="#fed7aa" opacity="0.45" />
          {/* Autumn canopy trees */}
          <circle cx="-36" cy="16" r="11" fill="#ea580c" opacity="0.9" />
          <circle cx="-26" cy="20" r="8" fill="#f59e0b" opacity="0.88" />
          <circle cx="34" cy="14" r="10" fill="#f97316" opacity="0.9" />
          <circle cx="24" cy="20" r="7.5" fill="#fbbf24" opacity="0.85" />
          {/* Drifting autumn leaves */}
          <ellipse cx="-8" cy="-16" rx="3" ry="1.5" transform="rotate(-25 -8 -16)" fill="#fde047" opacity="0.85" />
          <ellipse cx="26" cy="-12" rx="3" ry="1.5" transform="rotate(20 26 -12)" fill="#fb923c" opacity="0.85" />
        </g>
      )}

      {hexId === 'BOSCO_DEI_ROVI' && (
        <g>
          {/* Crescent twilight moon */}
          <path d="M-26,-28 A11,11 0 1,0 -16,-14 A8.5,8.5 0 1,1 -26,-28 Z" fill="#e9d5ff" opacity="0.7" />
          {/* Dark silhouetted trees */}
          <polygon points="-54,32 -42,-22 -30,32" fill="#1e1b4b" opacity="0.9" />
          <polygon points="28,32 42,-24 56,32" fill="#1e1b4b" opacity="0.9" />
          {/* Thorny bramble vines */}
          <path
            d="M-58,18 Q-20,30 10,14 T58,24"
            fill="none"
            stroke="#581c87"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d="M-48,-8 Q-12,6 24,-10"
            fill="none"
            stroke="#7e22ce"
            strokeWidth="2"
            strokeDasharray="4 6"
            opacity="0.7"
          />
          {/* Glowing purple lantern hanging on left */}
          <line x1="-22" y1="-8" x2="-22" y2="4" stroke="#a855f7" strokeWidth="1.2" />
          <circle cx="-22" cy="10" r="11" fill="#d946ef" opacity="0.22" />
          <rect x="-25.5" y="4" width="7" height="10" rx="2" fill="#f0abfc" stroke="#701a75" strokeWidth="1.2" />
          <circle cx="24" cy="10" r="2" fill="#c084fc" opacity="0.8" />
        </g>
      )}

      {hexId === 'CAVERNA_DI_CRISTALLO' && (
        <g>
          {/* Glowing cave moss floor */}
          <ellipse cx="0" cy="24" rx="48" ry="18" fill="#065f46" opacity="0.45" />
          <ellipse cx="-16" cy="24" rx="18" ry="6" fill="#34d399" opacity="0.35" />
          {/* Luminous crystal clusters (left magenta, right cyan) */}
          <g strokeWidth="1" strokeLinejoin="round">
            <polygon points="-44,20 -36,-22 -24,18" fill="#db2777" stroke="#fbcfe8" opacity="0.88" />
            <polygon points="-32,24 -20,-10 -14,22" fill="#a855f7" stroke="#e9d5ff" opacity="0.85" />
            <polygon points="20,22 30,-20 42,20" fill="#06b6d4" stroke="#cffafe" opacity="0.88" />
            <polygon points="34,24 46,-6 52,22" fill="#ec4899" stroke="#fbcfe8" opacity="0.85" />
            <polygon points="-6,-18 2,-36 10,-16" fill="#c084fc" stroke="#f5d0fe" opacity="0.75" />
          </g>
          {/* Crystal shimmer glints */}
          <path d="M-34,-8 L-34,2 M-39,-3 L-29,-3" stroke="#ffffff" strokeWidth="1.2" opacity="0.85" />
          <path d="M31,-6 L31,2 M27,-2 L35,-2" stroke="#ffffff" strokeWidth="1.2" opacity="0.85" />
        </g>
      )}

      {hexId === 'GHIACCIAIO_DESOLATO' && (
        <g>
          {/* Frozen glacier shelf */}
          <ellipse cx="0" cy="24" rx="56" ry="24" fill="#0369a1" opacity="0.55" />
          <polygon points="-52,22 -30,-28 -8,22" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="1" opacity="0.82" />
          <polygon points="-14,26 12,-34 38,26" fill="#7dd3fc" stroke="#ffffff" strokeWidth="1" opacity="0.85" />
          <polygon points="20,24 44,-18 62,24" fill="#0284c7" stroke="#bae6fd" strokeWidth="1" opacity="0.85" />
          {/* Frost sparkles */}
          <path d="M-26,-4 L-26,4 M-30,0 L-22,0" stroke="#ffffff" strokeWidth="1.2" opacity="0.9" />
          <path d="M22,-10 L22,-2 M18,-6 L26,-6" stroke="#ffffff" strokeWidth="1.2" opacity="0.9" />
        </g>
      )}

      {hexId === 'TEMPIO_FLUTTUANTE' && (
        <g>
          {/* Cloud bank */}
          <ellipse cx="-24" cy="20" rx="26" ry="12" fill="#4338ca" opacity="0.55" />
          <ellipse cx="22" cy="22" rx="28" ry="12" fill="#6366f1" opacity="0.45" />
          {/* Floating sanctuary platform & pillars */}
          <polygon points="-36,10 36,10 26,24 -26,24" fill="#312e81" stroke="#a5b4fc" strokeWidth="1" />
          <rect x="-26" y="-16" width="8" height="26" rx="1.5" fill="#c7d2fe" opacity="0.85" />
          <rect x="18" y="-16" width="8" height="26" rx="1.5" fill="#c7d2fe" opacity="0.85" />
          <polygon points="-32,-16 32,-16 0,-32" fill="#818cf8" stroke="#e0e7ff" strokeWidth="1" opacity="0.9" />
          {/* Storm lightning */}
          <polyline points="2,-12 -4,0 2,0 -3,10" fill="none" stroke="#fde047" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )}

      {hexId === 'PRATI_INFUOCATI' && (
        <g>
          {/* Scorched volcanic meadow */}
          <ellipse cx="0" cy="18" rx="54" ry="26" fill="#7c2d12" opacity="0.65" />
          <path d="M-54,18 Q-18,2 14,16 T56,8" fill="none" stroke="#f97316" strokeWidth="4" opacity="0.7" />
          {/* Flame tufts */}
          <path d="M-28,12 C-34,0 -22,-14 -24,-22 C-14,-10 -14,4 -20,12 Z" fill="#fb923c" opacity="0.9" />
          <path d="M18,14 C12,2 24,-12 22,-20 C32,-8 32,6 26,14 Z" fill="#ef4444" opacity="0.9" />
          <path d="M-2,8 C-6,-2 2,-12 0,-18 C8,-8 8,2 4,8 Z" fill="#fde047" opacity="0.88" />
        </g>
      )}

      {hexId === 'BAIA_DI_CIOTTOLI' && (
        <g>
          {/* Warm bay water */}
          <ellipse cx="0" cy="16" rx="54" ry="26" fill="#155e75" opacity="0.5" />
          {/* Stacked basalt boulders & pebbles */}
          <ellipse cx="-26" cy="16" rx="18" ry="12" fill="#57534e" stroke="#a8a29e" strokeWidth="1" />
          <ellipse cx="22" cy="18" rx="20" ry="13" fill="#44403c" stroke="#a8a29e" strokeWidth="1" />
          <ellipse cx="0" cy="6" rx="16" ry="11" fill="#78716c" stroke="#d6d3d1" strokeWidth="1" />
          <ellipse cx="0" cy="-6" rx="10" ry="7" fill="#a8a29e" stroke="#f5f5f4" strokeWidth="0.9" />
          <circle cx="-18" cy="-8" r="4" fill="#fbbf24" opacity="0.45" />
        </g>
      )}
    </g>
  );
}
