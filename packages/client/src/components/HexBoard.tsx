import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  axialToPixel,
  canAffordCost,
  CHARACTER_BY_ID,
  COUNTERSPELL_COLLECT_COST,
  getCardDef,
  HEX_BY_ID,
  hexIdDistance,
  isHexInRange,
} from '@umbra-hex/engine';
import type {
  ClientGameState,
  HexId,
  RangePattern,
} from '@umbra-hex/engine';
import { EyeOff, Flame, Heart, Shield, Snowflake, Sparkles } from 'lucide-react';
import type { FloatingPopupVfx, SpellBeamVfx } from '../hooks/useTabletopVfx';
import { CardView } from './CardView';
import { HexBiomeArtwork } from './HexArtwork';
import { CharacterAvatar, ResourceIcon } from './Icons';

export interface HexBoardProps {
  state: ClientGameState;
  selfPlayerId: string | null;
  travelMode: boolean;
  previewRange: { originHexId: HexId; pattern: RangePattern; mode: 'attack' | 'haze' } | null;
  selectableTargetHexes: readonly HexId[] | null;
  beams: readonly SpellBeamVfx[];
  popups: readonly FloatingPopupVfx[];
  boardShake: boolean;
  onHexClick: (hexId: HexId) => void;
  onMarketCardClick: (hexId: HexId) => void;
  onCounterspellDeckClick: () => void;
  onInspectOpponent?: (playerId: string) => void;
}

const HEX_RADIUS = 68;

function getHexPolygonPoints(cx: number, cy: number, radius: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i - 30);
    pts.push(
      `${(cx + radius * Math.cos(angle)).toFixed(1)},${(cy + radius * Math.sin(angle)).toFixed(1)}`,
    );
  }
  return pts.join(' ');
}

const HEX_GRADIENTS: Record<HexId, [string, string]> = {
  RUNA_ANTICA: ['#064e3b', '#1e1b4b'],
  DESERTO_POLVEROSO: ['#78350f', '#291509'],
  VULCANO_SOTTERRANEO: ['#7f1d1d', '#1c0909'],
  LAGUNA_BOLLA: ['#155e75', '#071c2b'],
  PICCHI_DAUTUNNO: ['#9a3412', '#261006'],
  BOSCO_DEI_ROVI: ['#4c1d95', '#120724'],
  CAVERNA_DI_CRISTALLO: ['#831843', '#1e0721'],
  GHIACCIAIO_DESOLATO: ['#075985', '#082f49'],
  TEMPIO_FLUTTUANTE: ['#3730a3', '#1e1b4b'],
  PRATI_INFUOCATI: ['#9a3412', '#450a0a'],
  BAIA_DI_CIOTTOLI: ['#57534e', '#1c1917'],
};

function getPawnOffsets(count: number, idx: number): { dx: number; dy: number } {
  if (count <= 1) return { dx: 0, dy: -2 };
  if (count === 2) {
    return idx === 0 ? { dx: -25, dy: -2 } : { dx: 25, dy: -2 };
  }
  if (count === 3) {
    const tri = [
      { dx: 0, dy: -19 },
      { dx: -25, dy: 9 },
      { dx: 25, dy: 9 },
    ];
    return tri[idx]!;
  }
  if (count === 4) {
    const quad = [
      { dx: -22, dy: -14 },
      { dx: 22, dy: -14 },
      { dx: -22, dy: 14 },
      { dx: 22, dy: 14 },
    ];
    return quad[idx] ?? { dx: 0, dy: 0 };
  }
  const angle = (Math.PI * 2 * idx) / count - Math.PI / 2;
  return {
    dx: Math.round(Math.cos(angle) * 26),
    dy: Math.round(Math.sin(angle) * 22),
  };
}

export function HexBoard({
  state,
  selfPlayerId,
  travelMode,
  previewRange,
  selectableTargetHexes,
  beams,
  popups,
  boardShake,
  onHexClick,
  onMarketCardClick,
  onCounterspellDeckClick,
  onInspectOpponent,
}: HexBoardProps) {
  const [hoveredHex, setHoveredHex] = useState<HexId | null>(null);
  const [zoomMarketCard, setZoomMarketCard] = useState<{
    hexId: HexId;
    cardId: string;
    side: 'left' | 'right';
  } | null>(null);

  const self = state.players.find((p) => p.id === selfPlayerId);
  const isMyTurn = state.phase === 'PHASE_2' && state.turn.activePlayerId === selfPlayerId;
  const maxTravelSteps = self?.companion?.cardId === 'COMP_TOPO_SAETTA' ? 2 : 1;

  const canTravelTo = (hexId: HexId): boolean => {
    if (!travelMode || !self || !isMyTurn || state.turn.actionPoints < 1 || self.frozen) {
      return false;
    }
    const d = hexIdDistance(self.hexId, hexId);
    return d >= 1 && d <= maxTravelSteps;
  };

  const canAffordMarketCard = (cardId: string): boolean => {
    if (!isMyTurn || state.turn.actionPoints < 1) return false;
    const def = getCardDef(cardId);
    if (def.kind === 'RESOURCE') return true;
    if (def.kind === 'ATTACK_SPELL' || def.kind === 'CONVERSION_SPELL') {
      return canAffordCost(state.turn.resourcePool, def.collectCost);
    }
    return false;
  };

  const activeTiles = state.activeHexIds.map((id) => HEX_BY_ID[id]);

  // Compute dynamic SVG viewBox so 7, 9, and 11-hex boards stay centered & crisp
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const tile of activeTiles) {
    const { x, y } = axialToPixel(tile.coord, HEX_RADIUS + 3);
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const padX = HEX_RADIUS + 20;
  const padY = HEX_RADIUS + 20;
  const svgViewBox = `${Math.round(minX - padX)} ${Math.round(minY - padY)} ${Math.round(
    maxX - minX + padX * 2,
  )} ${Math.round(maxY - minY + padY * 2)}`;

  const outerHexes = state.activeHexIds.filter(
    (id): id is Exclude<HexId, 'RUNA_ANTICA'> => id !== 'RUNA_ANTICA',
  );
  const leftHexes = outerHexes
    .filter((id) => axialToPixel(HEX_BY_ID[id].coord, 1).x <= 0.01)
    .sort((a, b) => axialToPixel(HEX_BY_ID[a].coord, 1).y - axialToPixel(HEX_BY_ID[b].coord, 1).y);
  const rightHexes = outerHexes
    .filter((id) => axialToPixel(HEX_BY_ID[id].coord, 1).x > 0.01)
    .sort((a, b) => axialToPixel(HEX_BY_ID[a].coord, 1).y - axialToPixel(HEX_BY_ID[b].coord, 1).y);

  const renderOuterCardSlot = (
    hexId: Exclude<HexId, 'RUNA_ANTICA'>,
    side: 'left' | 'right',
  ) => {
    const tile = HEX_BY_ID[hexId];
    const isStandingHere = self?.hexId === hexId && !self.eliminated;

    if (hexId === 'DESERTO_POLVEROSO') {
      const canAffordCtr =
        isMyTurn &&
        state.turn.actionPoints >= 1 &&
        state.counterspellDeckCount > 0 &&
        canAffordCost(state.turn.resourcePool, COUNTERSPELL_COLLECT_COST);
      return (
        <div key={hexId} className="flex flex-col items-center">
          <div className="flex items-center justify-between w-[138px] mb-0.5 px-0.5">
            <span className="text-[8.5px] font-bold uppercase tracking-tight text-amber-300">
              {tile.name}
            </span>
            <span className="text-[9px] text-amber-200/80 font-mono">
              {state.counterspellDeckCount}
            </span>
          </div>
          <button
            type="button"
            onClick={onCounterspellDeckClick}
            onMouseEnter={() => setHoveredHex(hexId)}
            onMouseLeave={() => setHoveredHex(null)}
            className={`relative w-[138px] py-2 px-2 rounded-xl border-2 flex flex-col items-center justify-center text-center transition-all cursor-pointer bg-gradient-to-br from-[#6b3410] via-[#3e1a07] to-[#230c03] card-elevation ${
              isStandingHere && canAffordCtr
                ? 'border-emerald-300 ring-2 ring-emerald-400/75 shadow-[0_0_18px_rgba(52,211,153,0.4)] hover:scale-[1.03]'
                : isStandingHere && isMyTurn
                  ? 'border-amber-300 ring-2 ring-amber-400/60 hover:scale-[1.02]'
                  : 'border-amber-500/45 hover:border-amber-400/75'
            }`}
          >
            <div className="flex items-center gap-1.5">
              <EyeOff className="w-4 h-4 text-amber-200 shrink-0" />
              <div className="font-display text-[9.5px] font-bold text-amber-100 leading-tight text-left">
                Controincantesimi
              </div>
            </div>
            <div className="mt-1 flex items-center gap-1 bg-black/45 px-2 py-0.5 rounded-full border border-amber-400/30">
              <ResourceIcon kind="ANY_GEM" size={12} />
              <span className="text-[9px] text-amber-200">+</span>
              <ResourceIcon kind="ANY_ORB" size={12} />
            </div>
            {isStandingHere && isMyTurn && (
              <span className="mt-1 text-[8px] font-extrabold text-emerald-300">
                {canAffordCtr ? 'Clicca per Raccogliere!' : 'Risorse insuff.'}
              </span>
            )}
          </button>
        </div>
      );
    }

    const marketCard = state.market[hexId];
    const affordable = marketCard ? canAffordMarketCard(marketCard.cardId) : false;

    return (
      <div
        key={hexId}
        className="flex flex-col items-center"
        onMouseEnter={() => {
          setHoveredHex(hexId);
          if (marketCard) setZoomMarketCard({ hexId, cardId: marketCard.cardId, side });
        }}
        onMouseLeave={() => {
          setHoveredHex(null);
          setZoomMarketCard(null);
        }}
      >
        <div className="flex items-center gap-1 mb-0.5 w-[138px]">
          <span
            className="w-1.5 h-1.5 rounded-full shrink-0"
            style={{ backgroundColor: tile.themeColor }}
          />
          <span className="text-[8.5px] font-bold uppercase tracking-tight text-slate-300 truncate">
            {tile.name}
          </span>
        </div>
        {marketCard ? (
          <CardView
            cardId={marketCard.cardId}
            compact
            highlight={isStandingHere && affordable ? 'playable' : isStandingHere && isMyTurn ? 'secret' : 'none'}
            onClick={() => onMarketCardClick(hexId)}
          />
        ) : (
          <div className="w-[138px] h-16 rounded-lg border border-dashed border-white/15 bg-black/25 flex items-center justify-center text-[10px] text-slate-500">
            Vuoto
          </div>
        )}
      </div>
    );
  };

  const activeHexInfo = hoveredHex
    ? HEX_BY_ID[hoveredHex]
    : self
      ? HEX_BY_ID[self.hexId]
      : HEX_BY_ID.RUNA_ANTICA;

  return (
    <div
      className={`relative flex flex-col justify-between h-full w-full min-h-0 select-none gap-1 ${
        boardShake ? 'animate-board-shake' : ''
      }`}
    >
      {/* Floating Full-Size Market Card Hover Preview (zero layout shift!) */}
      <AnimatePresence>
        {zoomMarketCard && (
          <motion.div
            key={zoomMarketCard.cardId}
            initial={{ opacity: 0, scale: 0.92, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{ duration: 0.14 }}
            className={`pointer-events-none absolute top-2 z-40 flex flex-col items-center gap-1.5 ${
              zoomMarketCard.side === 'left' ? 'left-[152px]' : 'right-[152px]'
            }`}
          >
            <CardView cardId={zoomMarketCard.cardId} zoom />
            <span
              className={`px-2.5 py-0.5 rounded-full text-[9.5px] font-extrabold shadow-lg border ${
                canAffordMarketCard(zoomMarketCard.cardId)
                  ? 'bg-emerald-950/95 text-emerald-300 border-emerald-400/70'
                  : 'bg-slate-950/95 text-slate-300 border-white/20'
              }`}
            >
              {canAffordMarketCard(zoomMarketCard.cardId)
                ? 'Risorse sufficienti per Raccogliere'
                : `Carta su ${HEX_BY_ID[zoomMarketCard.hexId].name}`}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Horizontal Arena: Left Market + Center Dynamic SVG Hex Board + Right Market */}
      <div className="flex items-center justify-center gap-2 xl:gap-3 w-full flex-1 min-h-0 overflow-hidden">
        {/* Left Market Column */}
        <div
          className={`flex flex-col gap-1 shrink-0 max-h-full ${
            leftHexes.length > 3 ? 'justify-start overflow-y-auto pr-0.5 py-0.5' : 'justify-center'
          }`}
        >
          {leftHexes.map((hexId) => renderOuterCardSlot(hexId, 'left'))}
        </div>

        {/* Center Pointy-Top SVG Hex Board (7 / 9 / 11 hexes) */}
        <div className="relative flex-1 h-full min-h-0 flex items-center justify-center">
          <svg
            viewBox={svgViewBox}
            preserveAspectRatio="xMidYMid meet"
            className={`w-full h-full max-h-full ${
              activeTiles.length > 7 ? 'max-w-[660px]' : 'max-w-[475px]'
            }`}
          >
            <defs>
              <filter id="hex-drop-shadow" x="-18%" y="-18%" width="136%" height="140%">
                <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#000000" floodOpacity="0.65" />
              </filter>
              <filter id="pawn-shadow" x="-30%" y="-30%" width="160%" height="170%">
                <feDropShadow dx="0" dy="4" stdDeviation="2.5" floodColor="#000000" floodOpacity="0.8" />
              </filter>
              {activeTiles.map((tile) => {
                const { x, y } = axialToPixel(tile.coord, HEX_RADIUS + 3);
                const [c1, c2] = HEX_GRADIENTS[tile.id];
                return (
                  <React.Fragment key={tile.id}>
                    <radialGradient id={`hex-grad-${tile.id}`} cx="40%" cy="30%" r="78%">
                      <stop offset="0%" stopColor={c1} />
                      <stop offset="100%" stopColor={c2} />
                    </radialGradient>
                    <clipPath id={`hex-clip-${tile.id}`}>
                      <polygon points={getHexPolygonPoints(x, y, HEX_RADIUS - 3.5)} />
                    </clipPath>
                  </React.Fragment>
                );
              })}
            </defs>

            {/* Layer 1: Beveled Hex Biome Tiles */}
            {activeTiles.map((tile) => {
              const { x, y } = axialToPixel(tile.coord, HEX_RADIUS + 3);
              const pts = getHexPolygonPoints(x, y, HEX_RADIUS);
              const innerPts = getHexPolygonPoints(x, y, HEX_RADIUS - 4.5);
              const isTravelTarget = canTravelTo(tile.id);
              const isInRangePreview =
                previewRange !== null &&
                isHexInRange(previewRange.originHexId, tile.id, previewRange.pattern);
              const isSelectableTarget =
                selectableTargetHexes !== null && selectableTargetHexes.includes(tile.id);
              const isSelfHere = self?.hexId === tile.id && !self.eliminated;
              const isHovered = hoveredHex === tile.id;
              const scorchCharges = state.scorchedHexes[tile.id] ?? 0;

              let strokeColor = tile.themeColor;
              let strokeWidth = isSelfHere ? 3.5 : 2.2;
              let hexClass = 'transition-all duration-150';

              if (isSelectableTarget) {
                strokeColor = '#f43f5e';
                strokeWidth = 4.2;
                hexClass += ' animate-arcane-pulse';
              } else if (isInRangePreview) {
                strokeColor = previewRange.mode === 'haze' ? '#4ade80' : '#ec4899';
                strokeWidth = 3.8;
                hexClass += ' animate-arcane-pulse';
              } else if (isTravelTarget) {
                strokeColor = '#34d399';
                strokeWidth = 4;
              } else if (isHovered) {
                strokeWidth = 3.1;
              }

              return (
                <g
                  key={tile.id}
                  data-hex-id={tile.id}
                  onClick={() => onHexClick(tile.id)}
                  onMouseEnter={() => setHoveredHex(tile.id)}
                  onMouseLeave={() => setHoveredHex(null)}
                  filter="url(#hex-drop-shadow)"
                  className={isTravelTarget || isSelectableTarget ? 'cursor-pointer' : 'cursor-default'}
                >
                  {/* Stone/energy beveled base slab */}
                  <polygon
                    points={pts}
                    fill={`url(#hex-grad-${tile.id})`}
                    stroke={strokeColor}
                    strokeWidth={strokeWidth}
                    className={hexClass}
                  />

                  {/* Layered original SVG biome illustration clipped to hex */}
                  <g clipPath={`url(#hex-clip-${tile.id})`} opacity="0.92">
                    <HexBiomeArtwork hexId={tile.id} cx={x} cy={y} />
                  </g>

                  {/* Soft dark top/bottom scrim for crisp title & passive legibility */}
                  <g clipPath={`url(#hex-clip-${tile.id})`} className="pointer-events-none">
                    <rect x={x - 75} y={y - 70} width={150} height={36} fill="#06040d" fillOpacity="0.48" />
                    <rect x={x - 75} y={y + 28} width={150} height={42} fill="#06040d" fillOpacity="0.54" />
                  </g>

                  {/* Range / Travel highlight overlays (pointer-events-none so clicks always hit cleanly) */}
                  {(isInRangePreview || isSelectableTarget) && (
                    <polygon
                      points={pts}
                      fill={previewRange?.mode === 'haze' ? '#22c55e' : '#ec4899'}
                      fillOpacity="0.24"
                      className="pointer-events-none"
                    />
                  )}
                  {isTravelTarget && (
                    <polygon
                      points={pts}
                      fill="#10b981"
                      fillOpacity="0.2"
                      className="pointer-events-none"
                    />
                  )}

                  {/* Inner beveled rim highlight */}
                  <polygon
                    points={innerPts}
                    fill="none"
                    stroke={isTravelTarget ? '#6ee7b7' : '#ffffff'}
                    strokeWidth={isTravelTarget ? '1.3' : '0.8'}
                    strokeOpacity={isTravelTarget ? 0.85 : 0.22}
                    strokeDasharray={isTravelTarget ? '5 4' : undefined}
                    className="pointer-events-none"
                  />

                  {/* Hex Name Label */}
                  <text
                    x={x}
                    y={y - 38}
                    textAnchor="middle"
                    className="fill-white font-display text-[8.5px] font-extrabold tracking-wide pointer-events-none"
                    style={{ textShadow: '0 1px 5px rgba(0,0,0,1)' }}
                  >
                    {tile.name}
                  </text>

                  {/* Passive Tag at Bottom of Hex */}
                  <g transform={`translate(${x}, ${y + 42})`} className="pointer-events-none">
                    {tile.id === 'RUNA_ANTICA' && (
                      <text textAnchor="middle" className="fill-emerald-300 text-[8.5px] font-extrabold">
                        +2 PS
                      </text>
                    )}
                    {tile.id === 'DESERTO_POLVEROSO' && (
                      <text textAnchor="middle" className="fill-amber-300 text-[8px] font-extrabold">
                        Controinc.
                      </text>
                    )}
                    {tile.id === 'VULCANO_SOTTERRANEO' && (
                      <text textAnchor="middle" className="fill-fuchsia-300 text-[8px] font-extrabold">
                        +1 Ombra
                      </text>
                    )}
                    {tile.id === 'LAGUNA_BOLLA' && (
                      <text textAnchor="middle" className="fill-cyan-300 text-[8px] font-extrabold">
                        +1 Sfera Blu
                      </text>
                    )}
                    {tile.id === 'PICCHI_DAUTUNNO' && (
                      <text textAnchor="middle" className="fill-orange-300 text-[8px] font-extrabold">
                        Scudo Solo
                      </text>
                    )}
                    {tile.id === 'BOSCO_DEI_ROVI' && (
                      <text textAnchor="middle" className="fill-rose-300 text-[8px] font-extrabold">
                        +1 Sfera Rossa
                      </text>
                    )}
                    {tile.id === 'CAVERNA_DI_CRISTALLO' && (
                      <text textAnchor="middle" className="fill-pink-300 text-[8px] font-extrabold">
                        -1 Danno
                      </text>
                    )}
                    {tile.id === 'GHIACCIAIO_DESOLATO' && (
                      <text textAnchor="middle" className="fill-sky-300 text-[8px] font-extrabold">
                        Rilancia 1×
                      </text>
                    )}
                    {tile.id === 'TEMPIO_FLUTTUANTE' && (
                      <text textAnchor="middle" className="fill-indigo-300 text-[8px] font-extrabold">
                        Sconto Racc.
                      </text>
                    )}
                    {tile.id === 'PRATI_INFUOCATI' && (
                      <text textAnchor="middle" className="fill-orange-300 text-[8px] font-extrabold">
                        +1 Danno
                      </text>
                    )}
                    {tile.id === 'BAIA_DI_CIOTTOLI' && (
                      <text textAnchor="middle" className="fill-stone-300 text-[8px] font-extrabold">
                        Fortifica
                      </text>
                    )}
                  </g>

                  {/* Scorched Hex Token Badge */}
                  {scorchCharges > 0 && (
                    <g transform={`translate(${x + 36}, ${y - 26})`} className="pointer-events-none">
                      <circle r="11" fill="#7c2d12" stroke="#fb923c" strokeWidth="1.6" />
                      <text
                        y="3.5"
                        textAnchor="middle"
                        className="fill-amber-200 text-[9px] font-black"
                      >
                        🔥{scorchCharges}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* Layer 2: Sculpted Spirit Pawns with Smooth Spring Movement Across Hexes */}
            {state.players
              .filter((p) => !p.eliminated)
              .map((p) => {
                const tile = HEX_BY_ID[p.hexId];
                const { x, y } = axialToPixel(tile.coord, HEX_RADIUS + 3);
                const coOccupants = state.players.filter(
                  (o) => !o.eliminated && o.hexId === p.hexId,
                );
                const idx = coOccupants.findIndex((o) => o.id === p.id);
                const { dx, dy } = getPawnOffsets(coOccupants.length, Math.max(0, idx));
                const px = x + dx;
                const py = y + dy;
                const ch = CHARACTER_BY_ID[p.characterId];
                const isActive = state.turn.activePlayerId === p.id;
                const isShadow = p.form === 'SHADOW';
                const avatarSize = coOccupants.length >= 2 ? 28 : 36;
                const halfAv = avatarSize / 2;
                const isTargetingMode = travelMode || selectableTargetHexes !== null;
                const canInspectPawn =
                  !isTargetingMode &&
                  Boolean(onInspectOpponent) &&
                  p.id !== selfPlayerId;

                return (
                  <motion.g
                    key={p.id}
                    initial={false}
                    animate={{ x: px, y: py }}
                    transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                    filter="url(#pawn-shadow)"
                    className={canInspectPawn ? 'cursor-pointer' : 'pointer-events-none'}
                    onClick={
                      canInspectPawn
                        ? (e) => {
                            e.stopPropagation();
                            onInspectOpponent?.(p.id);
                          }
                        : undefined
                    }
                  >
                    {canInspectPawn && (
                      <title>{`Clicca per ispezionare l'inventario di ${p.name}`}</title>
                    )}
                    {/* Shadow Form pulsing dark violet aura */}
                    {isShadow && (
                      <circle
                        cx={0}
                        cy={0}
                        r={halfAv + 5.5}
                        fill="#a855f7"
                        fillOpacity="0.28"
                        stroke="#e879f9"
                        strokeWidth="1.5"
                      />
                    )}
                    {/* Colored sculpted base ring */}
                    <ellipse
                      cx={0}
                      cy={halfAv - 1}
                      rx={halfAv + 2}
                      ry={5.5}
                      fill={ch.secondaryColor}
                      stroke={ch.accentColor}
                      strokeWidth="1.4"
                    />
                    {/* Active turn golden beacon */}
                    {isActive && (
                      <circle
                        cx={0}
                        cy={0}
                        r={halfAv + 4.5}
                        fill="none"
                        stroke="#fde047"
                        strokeWidth="2.2"
                        strokeDasharray="4 3"
                      />
                    )}
                    <foreignObject
                      x={-halfAv}
                      y={-halfAv}
                      width={avatarSize}
                      height={avatarSize}
                    >
                      <div className="w-full h-full flex items-center justify-center">
                        <CharacterAvatar
                          characterId={p.characterId}
                          form={p.form}
                          size={avatarSize}
                          className="shadow-lg"
                        />
                      </div>
                    </foreignObject>
                    {/* Frozen icy ring */}
                    {p.frozen && (
                      <circle
                        cx={0}
                        cy={0}
                        r={halfAv + 3}
                        fill="#38bdf8"
                        fillOpacity="0.22"
                        stroke="#7dd3fc"
                        strokeWidth="2"
                      />
                    )}
                    {/* Status pills (Frozen / Stunned / Fortified) */}
                    {(p.frozen || p.stunned || p.fortifyCharges > 0) && (
                      <g transform={`translate(${halfAv - 2}, ${-halfAv + 2})`}>
                        <rect
                          x={-10}
                          y={-7}
                          width={24}
                          height={12}
                          rx={5}
                          fill="#090711"
                          fillOpacity="0.92"
                          stroke={p.frozen ? '#38bdf8' : p.stunned ? '#facc15' : '#fb923c'}
                          strokeWidth="1"
                        />
                        <text
                          x={2}
                          y={2}
                          textAnchor="middle"
                          className="fill-white text-[7.5px] font-extrabold"
                        >
                          {p.frozen ? '❄️' : ''}
                          {p.stunned ? '⚡' : ''}
                          {p.fortifyCharges > 0 ? `🛡️${p.fortifyCharges}` : ''}
                        </text>
                      </g>
                    )}
                    <rect
                      x={-24}
                      y={halfAv + 0.5}
                      width={48}
                      height={12}
                      rx={6}
                      fill="#090711"
                      fillOpacity="0.94"
                      stroke={isShadow ? '#e879f9' : ch.accentColor}
                      strokeWidth="1"
                    />
                    <text
                      x={0}
                      y={halfAv + 9}
                      textAnchor="middle"
                      className="fill-white text-[7.5px] font-bold"
                    >
                      {p.name.slice(0, 9)}
                    </text>
                  </motion.g>
                );
              })}

            {/* Layer 3: Combat Spell Beams & Impact Flashes */}
            <AnimatePresence>
              {beams.map((beam) => {
                const from = axialToPixel(HEX_BY_ID[beam.fromHexId].coord, HEX_RADIUS + 3);
                const to = axialToPixel(HEX_BY_ID[beam.toHexId].coord, HEX_RADIUS + 3);
                const midX = (from.x + to.x) / 2;
                const midY = (from.y + to.y) / 2 - 22;
                const pathD = `M ${from.x} ${from.y} Q ${midX} ${midY} ${to.x} ${to.y}`;
                return (
                  <g key={beam.id} className="pointer-events-none">
                    <motion.path
                      d={pathD}
                      fill="none"
                      stroke={beam.color}
                      strokeWidth="6"
                      strokeLinecap="round"
                      initial={{ pathLength: 0, opacity: 0.95 }}
                      animate={{ pathLength: 1, opacity: [0.95, 0.9, 0] }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.65, ease: 'easeOut' }}
                    />
                    <motion.path
                      d={pathD}
                      fill="none"
                      stroke="#fdf4ff"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      initial={{ pathLength: 0, opacity: 1 }}
                      animate={{ pathLength: 1, opacity: [1, 0.85, 0] }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.65, ease: 'easeOut' }}
                    />
                    <motion.circle
                      cx={to.x}
                      cy={to.y}
                      r={10}
                      fill="none"
                      stroke="#fde047"
                      strokeWidth="3"
                      initial={{ scale: 0.4, opacity: 0.95 }}
                      animate={{ scale: 3.2, opacity: 0 }}
                      transition={{ duration: 0.55, delay: 0.12 }}
                    />
                  </g>
                );
              })}
            </AnimatePresence>

            {/* Layer 4: Floating Damage / Heal / Shadow / Counterspell Popups */}
            <AnimatePresence>
              {popups.map((pop) => {
                const pos = axialToPixel(HEX_BY_ID[pop.hexId].coord, HEX_RADIUS + 3);
                const colors = {
                  damage: { fill: '#fb7185', stroke: '#4c0519' },
                  heal: { fill: '#4ade80', stroke: '#052e16' },
                  shadow: { fill: '#f0abfc', stroke: '#3b0764' },
                  counter: { fill: '#fde047', stroke: '#451a03' },
                }[pop.tone];
                return (
                  <motion.g
                    key={pop.id}
                    initial={{ x: pos.x, y: pos.y - 12, opacity: 0, scale: 0.7 }}
                    animate={{ x: pos.x, y: pos.y - 52, opacity: [0, 1, 1, 0], scale: [0.7, 1.15, 1, 0.95] }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 1.25, ease: 'easeOut' }}
                    className="pointer-events-none"
                  >
                    <text
                      textAnchor="middle"
                      fill={colors.fill}
                      stroke={colors.stroke}
                      strokeWidth="3.2"
                      paintOrder="stroke"
                      className="font-display text-[13px] font-black tracking-wide"
                    >
                      {pop.text}
                    </text>
                  </motion.g>
                );
              })}
            </AnimatePresence>
          </svg>
        </div>

        {/* Right Market Column */}
        <div
          className={`flex flex-col gap-1 shrink-0 max-h-full ${
            rightHexes.length > 3 ? 'justify-start overflow-y-auto pr-0.5 py-0.5' : 'justify-center'
          }`}
        >
          {rightHexes.map((hexId) => renderOuterCardSlot(hexId, 'right'))}
        </div>
      </div>

      {/* Bottom Hex Info Strip */}
      <div className="w-full px-3 py-1.5 rounded-xl bg-black/55 border border-white/10 flex items-center gap-2 text-[11px] leading-snug shrink-0 backdrop-blur-sm">
        <span
          className="w-2.5 h-2.5 rounded-full shrink-0"
          style={{ backgroundColor: activeHexInfo.themeColor }}
        />
        <div className="flex items-center gap-1 shrink-0 font-display font-bold text-white">
          {activeHexInfo.id === 'RUNA_ANTICA' && <Heart className="w-3.5 h-3.5 text-emerald-400" />}
          {(activeHexInfo.id === 'VULCANO_SOTTERRANEO' || activeHexInfo.id === 'PRATI_INFUOCATI') && (
            <Flame className="w-3.5 h-3.5 text-fuchsia-400" />
          )}
          {activeHexInfo.id === 'GHIACCIAIO_DESOLATO' && (
            <Snowflake className="w-3.5 h-3.5 text-cyan-300" />
          )}
          {(activeHexInfo.id === 'PICCHI_DAUTUNNO' ||
            activeHexInfo.id === 'CAVERNA_DI_CRISTALLO' ||
            activeHexInfo.id === 'BAIA_DI_CIOTTOLI') && (
            <Shield className="w-3.5 h-3.5 text-amber-400" />
          )}
          {(activeHexInfo.id === 'DESERTO_POLVEROSO' ||
            activeHexInfo.id === 'LAGUNA_BOLLA' ||
            activeHexInfo.id === 'BOSCO_DEI_ROVI' ||
            activeHexInfo.id === 'TEMPIO_FLUTTUANTE') && (
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          )}
          {activeHexInfo.name}:
        </div>
        <span className="text-slate-300 truncate">{activeHexInfo.description}</span>
      </div>
    </div>
  );
}
