import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { getFullCardCatalog } from '@umbra-hex/engine';
import type { CardCatalogEntry, ContentExpansion, SpellLevel } from '@umbra-hex/engine';
import { Layers, Library, Search, ShieldCheck, X } from 'lucide-react';
import { CardView } from './CardView';

type CategoryFilter =
  | 'ALL'
  | 'ATTACK_SPELL'
  | 'CONVERSION_SPELL'
  | 'RESOURCE'
  | 'COMPANION'
  | 'COUNTERSPELL';

type SetFilter = 'ALL' | ContentExpansion;

const DECK_GROUP_LABELS: Record<CardCatalogEntry['deckGroup'], string> = {
  MAIN: 'Mazzo Principale',
  COMPANION: 'Compagno',
  COUNTERSPELL: 'Controincantesimo',
};

const SET_LABELS: Record<ContentExpansion, string> = {
  BASE: 'Gioco Base',
  ICE_STORM: 'Tempesta di Ghiaccio',
  MOLTEN_ROCK: 'Roccia Fusa',
};

const SET_BADGE_STYLES: Record<ContentExpansion, string> = {
  BASE: 'bg-fuchsia-500/20 border-fuchsia-400/45 text-fuchsia-200',
  ICE_STORM: 'bg-cyan-500/20 border-cyan-400/45 text-cyan-200',
  MOLTEN_ROCK: 'bg-orange-500/20 border-orange-400/45 text-orange-200',
};

export interface CardCompendiumModalProps {
  onClose: () => void;
}

/**
 * Public Card Encyclopedia ("Archivio Carte") driven strictly by engine registry metadata.
 * Never reads or exposes live match deck orders or hidden opponent cards.
 */
export function CardCompendiumModal({ onClose }: CardCompendiumModalProps) {
  const catalog = useMemo(() => getFullCardCatalog(), []);
  const [setFilter, setSetFilter] = useState<SetFilter>('ALL');
  const [category, setCategory] = useState<CategoryFilter>('ALL');
  const [attackLevel, setAttackLevel] = useState<SpellLevel | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandCopies, setExpandCopies] = useState(false);

  // Close cleanly on ESC
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const countsBySet = useMemo(() => {
    const sums: Record<SetFilter, number> = {
      ALL: catalog.totalCards,
      BASE: 0,
      ICE_STORM: 0,
      MOLTEN_ROCK: 0,
    };
    for (const entry of catalog.entries) {
      sums[entry.setId] += entry.copies;
    }
    return sums;
  }, [catalog]);

  const setFilteredEntries = useMemo(
    () =>
      setFilter === 'ALL'
        ? catalog.entries
        : catalog.entries.filter((e) => e.setId === setFilter),
    [catalog, setFilter],
  );

  const countsByCategory = useMemo(() => {
    const sums: Record<CategoryFilter, number> = {
      ALL: 0,
      ATTACK_SPELL: 0,
      CONVERSION_SPELL: 0,
      RESOURCE: 0,
      COMPANION: 0,
      COUNTERSPELL: 0,
    };
    for (const entry of setFilteredEntries) {
      sums.ALL += entry.copies;
      sums[entry.card.kind] += entry.copies;
    }
    return sums;
  }, [setFilteredEntries]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return setFilteredEntries.filter((entry) => {
      if (category !== 'ALL' && entry.card.kind !== category) {
        return false;
      }
      if (
        category === 'ATTACK_SPELL' &&
        attackLevel !== 'ALL' &&
        entry.card.kind === 'ATTACK_SPELL' &&
        entry.card.level !== attackLevel
      ) {
        return false;
      }
      if (q.length > 0) {
        const hay = `${entry.card.name} ${entry.card.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [setFilteredEntries, category, attackLevel, searchQuery]);

  const filteredTotalCopies = useMemo(
    () => filteredEntries.reduce((sum, e) => sum + e.copies, 0),
    [filteredEntries],
  );

  const displayedTiles = useMemo(() => {
    if (!expandCopies) {
      return filteredEntries.map((entry) => ({
        key: entry.card.id,
        entry,
        copyIndex: null as number | null,
      }));
    }
    const expanded: { key: string; entry: CardCatalogEntry; copyIndex: number }[] = [];
    for (const entry of filteredEntries) {
      for (let i = 1; i <= entry.copies; i++) {
        expanded.push({
          key: `${entry.card.id}-copy-${i}`,
          entry,
          copyIndex: i,
        });
      }
    }
    return expanded;
  }, [filteredEntries, expandCopies]);

  const tabs: { id: CategoryFilter; label: string }[] = [
    { id: 'ALL', label: `Tutte (${countsByCategory.ALL})` },
    { id: 'ATTACK_SPELL', label: `Attacco (${countsByCategory.ATTACK_SPELL})` },
    { id: 'CONVERSION_SPELL', label: `Conversione (${countsByCategory.CONVERSION_SPELL})` },
    { id: 'RESOURCE', label: `Risorse (${countsByCategory.RESOURCE})` },
    { id: 'COMPANION', label: `Compagni (${countsByCategory.COMPANION})` },
    { id: 'COUNTERSPELL', label: `Controincantesimi (${countsByCategory.COUNTERSPELL})` },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Archivio Carte"
      onClick={onClose}
      className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
    >
      <motion.div
        initial={{ scale: 0.96, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.16 }}
        onClick={(e) => e.stopPropagation()}
        className="max-w-6xl w-full max-h-[90vh] flex flex-col rounded-2xl border border-purple-400/50 bg-[#120c22]/98 shadow-[0_0_55px_rgba(168,85,247,0.28)] overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 bg-gradient-to-r from-purple-950/60 via-[#170f2c] to-fuchsia-950/40 flex flex-wrap items-start justify-between gap-3 shrink-0">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <Library className="w-5 h-5 text-fuchsia-300" />
              <h2 className="font-display text-xl font-extrabold text-white tracking-wide">
                Archivio Carte ({catalog.totalCards})
              </h2>
              {catalog.sets.map((setId) => (
                <span
                  key={setId}
                  className={`px-2 py-0.5 rounded-full border text-[10px] font-extrabold uppercase tracking-wider ${SET_BADGE_STYLES[setId]}`}
                >
                  {SET_LABELS[setId]}
                </span>
              ))}
            </div>
            <p className="text-xs text-slate-300">
              <strong className="text-white">{catalog.totalCards} Carte Totali</strong> —{' '}
              {catalog.mainDeckTotal} Mazzo Principale · {catalog.companionDeckTotal} Compagni ·{' '}
              {catalog.counterspellDeckTotal} Controincantesimi
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-950/60 border border-emerald-400/30 text-[10px] font-semibold text-emerald-200">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              Enciclopedia pubblica
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Chiudi Archivio Carte"
              className="p-2 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 text-slate-200 cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter Tabs, Search & Copy Expansion Toggle */}
        <div className="px-5 py-3 border-b border-white/10 bg-[#0e091b]/90 space-y-2.5 shrink-0">
          {/* Expansion Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'ALL', label: `Tutti i Set (${countsBySet.ALL})` },
                { id: 'BASE', label: `Gioco Base (${countsBySet.BASE})` },
                { id: 'ICE_STORM', label: `Tempesta di Ghiaccio (${countsBySet.ICE_STORM})` },
                { id: 'MOLTEN_ROCK', label: `Roccia Fusa (${countsBySet.MOLTEN_ROCK})` },
              ] as const
            ).map((pill) => {
              const active = setFilter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setSetFilter(pill.id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
                    active
                      ? pill.id === 'ICE_STORM'
                        ? 'bg-cyan-500/30 border-cyan-400 text-cyan-100'
                        : pill.id === 'MOLTEN_ROCK'
                          ? 'bg-orange-500/30 border-orange-400 text-orange-100'
                          : 'bg-purple-500/35 border-purple-300 text-white'
                      : 'bg-white/5 border-white/10 text-slate-400 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Category Tabs */}
            <div className="flex flex-wrap items-center gap-1.5">
              {tabs.map((tab) => {
                const active = category === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setCategory(tab.id);
                      if (tab.id !== 'ATTACK_SPELL') setAttackLevel('ALL');
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                      active
                        ? 'bg-fuchsia-500/30 border-fuchsia-400 text-white shadow-[0_0_12px_rgba(217,70,239,0.3)]'
                        : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Expand Copies Toggle */}
            <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs font-semibold text-slate-200 cursor-pointer select-none hover:border-purple-400/40">
              <input
                type="checkbox"
                checked={expandCopies}
                onChange={(e) => setExpandCopies(e.target.checked)}
                className="accent-fuchsia-500 cursor-pointer"
              />
              <Layers className="w-3.5 h-3.5 text-fuchsia-300" />
              Mostra copie singole
            </label>
          </div>

          {/* Attack Level Sub-Pills + Instant Search */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 flex-wrap">
              {category === 'ATTACK_SPELL' && (
                <div className="flex items-center gap-1">
                  <span className="text-[11px] font-semibold text-slate-400 mr-1">Livello:</span>
                  {(['ALL', 1, 2, 3] as const).map((lv) => (
                    <button
                      key={String(lv)}
                      type="button"
                      onClick={() => setAttackLevel(lv)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold border cursor-pointer transition-all ${
                        attackLevel === lv
                          ? 'bg-rose-500/30 border-rose-400 text-white'
                          : 'bg-black/35 border-white/10 text-slate-300 hover:border-rose-400/40'
                      }`}
                    >
                      {lv === 'ALL' ? 'Tutti' : `Liv. ${lv}`}
                    </button>
                  ))}
                </div>
              )}
              <span className="text-[11px] text-slate-400">
                Mostrando <strong className="text-slate-200">{filteredEntries.length}</strong> carte uniche ({filteredTotalCopies} copie nel mazzo)
              </span>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cerca nome o effetto..."
                className="w-full rounded-xl bg-black/45 border border-purple-400/30 pl-8 pr-8 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-fuchsia-400"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Pulisci ricerca"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Scrollable Card Grid */}
        <div className="flex-1 overflow-y-auto p-5">
          {displayedTiles.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <p className="font-display text-base font-bold text-slate-300">
                Nessuna carta trovata
              </p>
              <p className="text-xs text-slate-500">
                Prova a cambiare filtro o svuotare la casella di ricerca.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 justify-items-center">
              {displayedTiles.map(({ key, entry, copyIndex }) => (
                <div key={key} className="flex flex-col items-center gap-1.5">
                  <CardView cardId={entry.card.id} zoom />
                  <div className="w-[192px] flex items-center justify-between gap-1.5 px-2 py-1 rounded-lg bg-white/5 border border-white/10">
                    <span className="text-[9.5px] font-semibold text-slate-400 truncate">
                      {DECK_GROUP_LABELS[entry.deckGroup]}
                      {entry.setId !== 'BASE' && (
                        <span
                          className={`ml-1 font-bold ${
                            entry.setId === 'ICE_STORM' ? 'text-cyan-300' : 'text-orange-300'
                          }`}
                        >
                          · {entry.setId === 'ICE_STORM' ? 'Ghiaccio' : 'Roccia'}
                        </span>
                      )}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-fuchsia-500/25 border border-fuchsia-400/50 text-[10px] font-extrabold font-mono text-fuchsia-100 shrink-0">
                      {copyIndex !== null ? `#${copyIndex}/${entry.copies}` : `×${entry.copies}`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
