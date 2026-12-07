import React from 'react';
import { getCardDef } from '@umbra-hex/engine';
import type { CostResourceKind, ResourceCost } from '@umbra-hex/engine';
import { EyeOff, ShieldAlert, Sparkles } from 'lucide-react';
import { CardArtwork } from './CardArtwork';
import { RangeMiniHex, ResourceIcon } from './Icons';

function expandCost(cost: ResourceCost): CostResourceKind[] {
  const keys: CostResourceKind[] = [
    'CURSED_CRYSTAL',
    'SHADOW_FRAGMENT',
    'RED_GEM',
    'BLUE_GEM',
    'ANY_GEM',
    'RED_ORB',
    'BLUE_ORB',
    'ANY_ORB',
  ];
  const out: CostResourceKind[] = [];
  for (const k of keys) {
    const n = cost[k] ?? 0;
    for (let i = 0; i < n; i++) out.push(k);
  }
  return out;
}

export interface CardViewProps {
  cardId?: string;
  hidden?: boolean;
  compact?: boolean;
  zoom?: boolean;
  disabled?: boolean;
  highlight?: 'none' | 'playable' | 'selected' | 'secret';
  badgeText?: string;
  onClick?: () => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

export function CardView({
  cardId,
  hidden = false,
  compact = false,
  zoom = false,
  disabled = false,
  highlight = 'none',
  badgeText,
  onClick,
  onMouseEnter,
  onMouseLeave,
}: CardViewProps) {
  // Ornate chestnut/gold card back for hidden opponent Counterspells
  if (hidden || !cardId) {
    return (
      <div
        className={`relative rounded-xl border-2 border-amber-500/60 bg-gradient-to-br from-[#6b3410] via-[#451d08] to-[#2b1005] flex flex-col items-center justify-center text-center select-none card-elevation overflow-hidden ${
          compact
            ? 'w-14 h-20 p-1'
            : zoom
              ? 'w-[192px] h-[222px] p-4'
              : 'w-full min-w-[132px] max-w-[168px] h-[170px] p-3'
        }`}
        title="Controincantesimo coperto"
      >
        {/* Filigree inner frame */}
        <div className="absolute inset-1.5 rounded-lg border border-amber-300/35 pointer-events-none" />
        <div className="w-10 h-10 rounded-full border-2 border-amber-300/60 bg-amber-500/20 flex items-center justify-center mb-2 shadow-inner">
          <EyeOff className="w-5 h-5 text-amber-200" />
        </div>
        {!compact && (
          <>
            <span className="font-display text-[10.5px] font-extrabold tracking-widest text-amber-100 uppercase leading-snug">
              Controincantesimo Coperto
            </span>
            <span className="mt-1.5 px-2 py-0.5 rounded-full bg-amber-950/80 border border-amber-400/45 text-[9px] font-bold uppercase tracking-wider text-amber-200">
              Segreto
            </span>
          </>
        )}
      </div>
    );
  }

  const def = getCardDef(cardId);

  const kindStyles = {
    ATTACK_SPELL: {
      border: 'border-rose-500/60',
      railBg: 'bg-gradient-to-b from-[#7a123b] to-[#4c0924]',
      subtitleColor: 'text-rose-700',
      levelBg: 'from-rose-500 to-fuchsia-600',
      label: 'Incantesimo di Attacco',
      shortLabel: 'Attacco',
    },
    CONVERSION_SPELL: {
      border: 'border-teal-400/60',
      railBg: 'bg-gradient-to-b from-[#0f5e59] to-[#083738]',
      subtitleColor: 'text-teal-700',
      levelBg: 'from-teal-500 to-cyan-600',
      label: 'Incantesimo di Conversione',
      shortLabel: 'Conversione',
    },
    RESOURCE: {
      border: 'border-indigo-400/55',
      railBg: 'bg-gradient-to-b from-[#312e81] to-[#1e1b4b]',
      subtitleColor: 'text-indigo-700',
      levelBg: 'from-indigo-500 to-violet-600',
      label: 'Carta Risorsa',
      shortLabel: 'Risorsa',
    },
    COMPANION: {
      border: 'border-fuchsia-400/70',
      railBg: 'bg-gradient-to-b from-[#3b1c5a] to-[#1f0e33]',
      subtitleColor: 'text-fuchsia-800',
      levelBg: 'from-fuchsia-500 to-purple-600',
      label: 'Compagno',
      shortLabel: 'Compagno',
    },
    COUNTERSPELL: {
      border: 'border-amber-400/75',
      railBg: 'bg-gradient-to-b from-[#92400e] to-[#582306]',
      subtitleColor: 'text-amber-800',
      levelBg: 'from-amber-500 to-orange-600',
      label: 'Controincantesimo',
      shortLabel: 'Controinc.',
    },
  }[def.kind];

  const highlightRing = {
    none: 'hover:-translate-y-1.5 hover:z-30',
    playable:
      'ring-2 ring-emerald-400/90 shadow-[0_0_20px_rgba(52,211,153,0.38)] hover:-translate-y-2 hover:scale-[1.03] hover:z-30',
    selected:
      'ring-2 ring-fuchsia-400 shadow-[0_0_24px_rgba(232,121,249,0.55)] -translate-y-1.5 scale-[1.03] z-30',
    secret:
      'ring-2 ring-amber-400/80 shadow-[0_0_16px_rgba(251,191,36,0.3)] hover:-translate-y-1.5 hover:z-30',
  }[highlight];

  const collectIcons =
    def.kind === 'ATTACK_SPELL' || def.kind === 'CONVERSION_SPELL'
      ? expandCost(def.collectCost)
      : [];

  const sacrificeLevel =
    def.kind === 'ATTACK_SPELL' || def.kind === 'CONVERSION_SPELL'
      ? def.sacrificeSpellLevel
      : undefined;

  // Compact outer market card (high-contrast tabletop feel)
  if (compact) {
    return (
      <button
        type="button"
        onClick={onClick}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
        className={`relative rounded-xl border ${kindStyles.border} bg-[#f8f5ff] overflow-hidden w-[138px] text-left transition-all duration-150 card-elevation ${highlightRing} ${
          disabled ? 'opacity-50' : 'cursor-pointer'
        }`}
        title={`${def.name} — ${def.description}`}
      >
        <div className="flex">
          {/* Mini Left Rail */}
          <div className={`w-6 ${kindStyles.railBg} flex flex-col items-center justify-center gap-0.5 py-1 shrink-0`}>
            {sacrificeLevel && (
              <span className="text-[7px] font-black bg-white text-slate-900 px-0.5 rounded leading-tight">
                L{sacrificeLevel}
              </span>
            )}
            {def.kind === 'RESOURCE' ? (
              <ResourceIcon kind={def.resourceGrant} size={14} />
            ) : (
              collectIcons.map((c, idx) => <ResourceIcon key={idx} kind={c} size={13} />)
            )}
          </div>

          <div className="flex-1 min-w-0">
            {/* Mini Art Strip */}
            <div className="relative h-7 w-full overflow-hidden border-b border-slate-300">
              {def.kind === 'RESOURCE' ? (
                <div className="w-full h-full bg-gradient-to-r from-indigo-900 via-purple-900 to-slate-900 flex items-center justify-center">
                  <ResourceIcon kind={def.resourceGrant} size={18} />
                </div>
              ) : (
                <CardArtwork cardId={def.id} />
              )}
              {(def.kind === 'ATTACK_SPELL' || def.kind === 'CONVERSION_SPELL') && (
                <span
                  className={`absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-gradient-to-br ${kindStyles.levelBg} text-[9px] font-black text-white flex items-center justify-center shadow border border-white/60`}
                >
                  {def.level}
                </span>
              )}
            </div>

            {/* Crisp Alabaster Mini Footer */}
            <div className="px-1.5 py-1 flex items-center justify-between gap-1 bg-[#faf8ff]">
              <div className="min-w-0">
                <div className={`text-[7.5px] font-extrabold uppercase tracking-tight leading-none ${kindStyles.subtitleColor}`}>
                  {kindStyles.shortLabel}
                </div>
                <div className="text-[10px] font-extrabold text-slate-900 leading-tight truncate mt-0.5">
                  {def.name}
                </div>
              </div>
              {def.kind === 'ATTACK_SPELL' && <RangeMiniHex pattern={def.range} size={22} />}
            </div>
          </div>
        </div>
      </button>
    );
  }

  // Full Tabletop Card (Spell Book, Modals, Zoom Preview)
  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick && !disabled ? 0 : undefined}
      onClick={!disabled ? onClick : undefined}
      onKeyDown={(e) => {
        if (!disabled && onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className={`relative flex rounded-xl border-2 ${kindStyles.border} bg-[#faf8ff] overflow-hidden card-elevation transition-all duration-150 select-none ${
        zoom
          ? 'w-[192px] h-[222px]'
          : 'w-full min-w-[132px] max-w-[168px] h-[170px]'
      } ${highlightRing} ${
        disabled ? 'opacity-55 grayscale-[30%]' : onClick ? 'cursor-pointer' : ''
      }`}
    >
      {/* Left Vertical Color-Coded Cost Rail */}
      {(def.kind === 'ATTACK_SPELL' || def.kind === 'CONVERSION_SPELL') && (
        <div
          className={`w-7 ${kindStyles.railBg} border-r border-black/25 flex flex-col items-center py-2 gap-1.5 shrink-0`}
          title="Costo di Raccolta"
        >
          {sacrificeLevel && (
            <div
              className="w-5 h-5 rounded-md bg-white text-slate-900 border border-slate-400 flex items-center justify-center text-[8.5px] font-black leading-none shadow"
              title={`Sacrifica 1 Incantesimo di Livello ${sacrificeLevel}`}
            >
              L{sacrificeLevel}
            </div>
          )}
          {collectIcons.map((c, idx) => (
            <div
              key={idx}
              className="w-5 h-5 rounded-full bg-black/45 border border-white/25 flex items-center justify-center shadow-inner"
            >
              <ResourceIcon kind={c} size={14} />
            </div>
          ))}
        </div>
      )}

      {/* Main Card Face */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#faf8ff]">
        {/* Illustrated Art Header */}
        <div className={`relative ${zoom ? 'h-[54px]' : 'h-[40px]'} w-full shrink-0 overflow-hidden border-b border-slate-300/90`}>
          {def.kind === 'RESOURCE' ? (
            <div className="w-full h-full bg-gradient-to-br from-indigo-950 via-purple-900 to-slate-900 flex items-center justify-center">
              <ResourceIcon kind={def.resourceGrant} size={28} />
            </div>
          ) : (
            <CardArtwork cardId={def.id} />
          )}

          {/* Top-Left Status Ribbon (for already-cast Spells) inside art banner so it never blocks text */}
          {badgeText && (def.kind === 'ATTACK_SPELL' || def.kind === 'CONVERSION_SPELL') && (
            <span className="absolute top-1 left-1 bg-slate-950/90 text-amber-300 text-[7.5px] font-extrabold px-1.5 py-0.5 rounded border border-amber-400/60 shadow">
              {badgeText}
            </span>
          )}

          {/* Top-Right Level Medallion / Emblem */}
          {(def.kind === 'ATTACK_SPELL' || def.kind === 'CONVERSION_SPELL') && (
            <span
              className={`absolute top-1 right-1 w-5 h-5 rounded-full bg-gradient-to-br ${kindStyles.levelBg} border border-white/80 text-[10px] font-black text-white flex items-center justify-center shadow-md`}
            >
              {def.level}
            </span>
          )}
          {def.kind === 'COUNTERSPELL' && (
            <span className="absolute top-1 right-1 w-5 h-5 rounded-full bg-amber-500 border border-amber-100 flex items-center justify-center shadow">
              <ShieldAlert className="w-3 h-3 text-amber-950" />
            </span>
          )}
          {def.kind === 'COMPANION' && (
            <span className="absolute top-1 right-1 w-5 h-5 rounded-full bg-fuchsia-600 border border-fuchsia-100 flex items-center justify-center shadow">
              <Sparkles className="w-3 h-3 text-white" />
            </span>
          )}
        </div>

        {/* High-Contrast Alabaster Rules Box */}
        <div className="flex-1 px-2 py-1 flex flex-col justify-between min-h-0">
          <div>
            <div className="font-display text-[10px] font-extrabold text-slate-950 leading-tight line-clamp-1">
              {def.name}
            </div>
            <div className={`text-[7.5px] font-extrabold uppercase tracking-wider leading-none mt-0.5 ${kindStyles.subtitleColor}`}>
              {kindStyles.shortLabel}
            </div>
          </div>

          <p className={`${zoom ? 'text-[9.5px] leading-[1.32]' : 'text-[8.5px] leading-[1.24]'} text-slate-800 font-medium overflow-y-auto my-0.5 pr-0.5`}>
            {def.description}
          </p>

          {/* Bottom Row: 7-Hex Range Mini-Diagram or Status Badge */}
          <div className="flex items-end justify-between gap-1 mt-auto">
            {def.kind === 'ATTACK_SPELL' ? (
              <>
                <span className="text-[7.5px] font-extrabold uppercase tracking-wide text-rose-800 bg-rose-100 border border-rose-300 px-1.5 py-0.5 rounded">
                  {def.targetMode === 'MULTI_HEX_TILE'
                    ? '1–3 Esagoni'
                    : def.targetMode === 'HEX_TILE'
                      ? 'Esagono'
                      : '1 Nemico'}
                </span>
                <RangeMiniHex pattern={def.range} size={32} />
              </>
            ) : badgeText && def.kind !== 'CONVERSION_SPELL' ? (
              <span className="text-[8px] font-extrabold text-amber-950 bg-amber-200 border border-amber-400 px-1.5 py-0.5 rounded w-full text-center truncate">
                {badgeText}
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
