import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  buildCardCatalog,
  CHARACTERS,
  EXPANSION_METADATA,
  getActiveHexIds,
  getAvailableCharacters,
  getFullCardCatalog,
  HEX_BY_ID,
} from '@umbra-hex/engine';
import type { CharacterId, ExpansionId } from '@umbra-hex/engine';
import {
  BookOpen,
  Bot,
  Check,
  Copy,
  Crown,
  Flame,
  Layers,
  Library,
  Link2,
  Loader2,
  LogOut,
  Play,
  Plus,
  Snowflake,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import type { LobbyStateDTO } from '../protocol';
import { CharacterAvatar } from './Icons';

function copyTextToClipboard(text: string): void {
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).catch(() => {
      fallbackCopyText(text);
    });
    return;
  }
  fallbackCopyText(text);
}

function fallbackCopyText(text: string): void {
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
  } catch {
    // Ignore clipboard fallback errors
  }
}

interface LobbyScreenProps {
  connected: boolean;
  reconnecting?: boolean;
  lobby: LobbyStateDTO | null;
  selfPlayerId: string | null;
  onCreateRoom: (playerName: string, characterId: CharacterId) => void;
  onJoinRoom: (roomCode: string, playerName: string) => void;
  onSelectCharacter: (characterId: CharacterId) => void;
  onSetExpansions: (enabledExpansions: readonly ExpansionId[]) => void;
  onAddBot: () => void;
  onRemoveBot: (playerId: string) => void;
  onStartGame: () => void;
  onLeaveRoom: () => void;
  onOpenCompendium: () => void;
  onOpenRules: () => void;
}

export function LobbyScreen({
  connected,
  reconnecting = false,
  lobby,
  selfPlayerId,
  onCreateRoom,
  onJoinRoom,
  onSelectCharacter,
  onSetExpansions,
  onAddBot,
  onRemoveBot,
  onStartGame,
  onLeaveRoom,
  onOpenCompendium,
  onOpenRules,
}: LobbyScreenProps) {
  const totalCatalogCards = useMemo(() => getFullCardCatalog().totalCards, []);
  const baseCharacters = useMemo(() => getAvailableCharacters([]), []);
  const [lobbyTab, setLobbyTab] = useState<'PLAYERS' | 'EXPANSIONS'>('PLAYERS');
  const [playerName, setPlayerName] = useState('Evocatore');
  const [joinCode, setJoinCode] = useState(() => {
    try {
      const param = new URLSearchParams(window.location.search).get('room');
      return param
        ? param
            .trim()
            .toUpperCase()
            .replace(/[^A-Z0-9]/g, '')
            .slice(0, 4)
        : '';
    } catch {
      return '';
    }
  });
  const [preferredChar, setPreferredChar] = useState<CharacterId>('FRILL');
  const [copied, setCopied] = useState<'code' | 'link' | null>(null);
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current !== null) {
        clearTimeout(copiedTimerRef.current);
      }
    };
  }, []);

  const markCopied = (kind: 'code' | 'link', durationMs: number) => {
    if (copiedTimerRef.current !== null) {
      clearTimeout(copiedTimerRef.current);
    }
    setCopied(kind);
    copiedTimerRef.current = setTimeout(() => {
      setCopied(null);
      copiedTimerRef.current = null;
    }, durationMs);
  };

  const handleCopyCode = () => {
    if (!lobby) return;
    copyTextToClipboard(lobby.roomCode);
    markCopied('code', 1800);
  };

  const handleCopyInviteLink = () => {
    if (!lobby) return;
    const url = `${window.location.origin}/?room=${encodeURIComponent(lobby.roomCode)}`;
    copyTextToClipboard(url);
    markCopied('link', 2000);
  };

  if (!lobby) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6">
        <div className="max-w-4xl w-full space-y-8">
          {/* Hero Header */}
          <div className="text-center space-y-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-fuchsia-500/15 border border-fuchsia-400/35 text-fuchsia-200 text-xs font-semibold tracking-wider uppercase">
              <Sparkles className="w-3.5 h-3.5 text-fuchsia-300" />
              Casting Shadows — Edizione Online
            </div>
            <h1 className="font-display text-5xl md:text-6xl font-extrabold tracking-wider bg-gradient-to-r from-fuchsia-300 via-purple-200 to-cyan-300 bg-clip-text text-transparent drop-shadow-[0_4px_24px_rgba(217,70,239,0.35)]">
              UMBRA HEX
            </h1>
            <p className="text-slate-300/90 max-w-xl mx-auto text-sm leading-relaxed">
              Esplora gli esagoni incantati, accumula Risorse, padroneggia Incantesimi e Controincantesimi segreti, risveglia la tua Forma Ombra e rimani l&apos;ultimo Evocatore in piedi.
            </p>
            <div className="flex items-center justify-center gap-3 flex-wrap pt-1">
              <div className="flex items-center gap-2 text-xs">
                {connected ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                    <span className="text-slate-400">Connesso al server autorevole</span>
                  </>
                ) : (
                  <>
                    <Loader2 className="w-3.5 h-3.5 text-amber-300 animate-spin" />
                    <span className="text-amber-200/90">
                      {reconnecting
                        ? 'Riconnessione automatica al server...'
                        : 'In attesa del server remoto...'}
                    </span>
                  </>
                )}
              </div>

              <span className="hidden sm:inline text-white/15">|</span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onOpenCompendium}
                  className="px-3 py-1.5 rounded-xl bg-fuchsia-500/15 hover:bg-fuchsia-500/25 border border-fuchsia-400/40 text-xs font-bold text-fuchsia-100 flex items-center gap-1.5 cursor-pointer transition-all"
                >
                  <Library className="w-3.5 h-3.5 text-fuchsia-300" />
                  Archivio Carte ({totalCatalogCards})
                </button>
                <button
                  type="button"
                  onClick={onOpenRules}
                  className="px-3 py-1.5 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer transition-all"
                >
                  <BookOpen className="w-3.5 h-3.5 text-fuchsia-300" />
                  Regolamento Rapido
                </button>
              </div>
            </div>
          </div>

          {/* Entry Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Create Room */}
            <div className="rounded-2xl border border-purple-500/30 bg-[#130e22]/90 backdrop-blur-md p-6 shadow-2xl space-y-5">
              <div>
                <h2 className="font-display text-xl font-bold text-white">Crea una Nuova Stanza</h2>
                <p className="text-xs text-slate-400 mt-1">
                  Ospita una partita da 2 a 8 giocatori (con le espansioni) o sfida i Bot IA.
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Il tuo Nome Evocatore
                </label>
                <input
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  maxLength={20}
                  placeholder="Inserisci il tuo nome"
                  className="w-full rounded-xl bg-black/40 border border-purple-400/30 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-fuchsia-400"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Scegli Personaggio Iniziale
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {baseCharacters.map((ch) => {
                    const selected = preferredChar === ch.id;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => setPreferredChar(ch.id)}
                        className={`flex items-center gap-2.5 p-2 rounded-xl border text-left transition-all cursor-pointer ${
                          selected
                            ? 'border-fuchsia-400 bg-fuchsia-500/20 shadow-[0_0_16px_rgba(232,121,249,0.25)]'
                            : 'border-white/10 bg-black/25 hover:border-purple-400/40'
                        }`}
                      >
                        <CharacterAvatar characterId={ch.id} size={34} />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">
                            {ch.baseName.split(' ')[0]}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {HEX_BY_ID[ch.homeHexId].name}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                disabled={!connected}
                onClick={() => onCreateRoom(playerName, preferredChar)}
                className="w-full py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-fuchsia-600 to-purple-600 hover:from-fuchsia-500 hover:to-purple-500 disabled:opacity-40 text-white shadow-lg shadow-fuchsia-950/50 transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                Crea Stanza
              </button>
            </div>

            {/* Join Room */}
            <div className="rounded-2xl border border-cyan-500/25 bg-[#110e20]/90 backdrop-blur-md p-6 shadow-2xl flex flex-col justify-between space-y-5">
              <div className="space-y-5">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">Unisciti con Codice</h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Inserisci il codice stanza a 4 caratteri condiviso dall&apos;host.
                  </p>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Il tuo Nome Evocatore
                  </label>
                  <input
                    type="text"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    maxLength={20}
                    placeholder="Inserisci il tuo nome"
                    className="w-full rounded-xl bg-black/40 border border-cyan-400/25 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Codice Stanza
                  </label>
                  <input
                    type="text"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase().slice(0, 4))}
                    maxLength={4}
                    placeholder="ES. HEX7"
                    className="w-full rounded-xl bg-black/40 border border-cyan-400/30 px-4 py-3 text-center font-display text-2xl tracking-[0.35em] text-cyan-200 placeholder-slate-600 focus:outline-none focus:border-cyan-400 uppercase"
                  />
                </div>
              </div>

              <button
                type="button"
                disabled={!connected || joinCode.trim().length !== 4}
                onClick={() => onJoinRoom(joinCode, playerName)}
                className="w-full py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 disabled:opacity-40 text-white shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <Users className="w-4 h-4" />
                Entra nella Stanza
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Active Room Lobby
  const selfSeat = lobby.seats.find((s) => s.playerId === selfPlayerId);
  const isHost = Boolean(selfSeat?.isHost);
  const availableCharacters = getAvailableCharacters(lobby.enabledExpansions);
  const activeHexCount = getActiveHexIds(lobby.enabledExpansions).length;
  const activeDeckTotal = buildCardCatalog(lobby.enabledExpansions).totalCards;
  const takenByOther = new Map<CharacterId, string>();
  for (const s of lobby.seats) {
    if (s.playerId !== selfPlayerId) {
      takenByOther.set(s.characterId, s.name);
    }
  }

  const toggleExpansion = (expId: ExpansionId) => {
    if (!isHost || !connected) return;
    const isEnabled = lobby.enabledExpansions.includes(expId);
    const next = isEnabled
      ? lobby.enabledExpansions.filter((e) => e !== expId)
      : [...lobby.enabledExpansions, expId];
    onSetExpansions(next);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-3">
      <div className="max-w-5xl w-full rounded-2xl border border-purple-500/35 bg-[#120d21]/95 backdrop-blur-xl p-5 shadow-2xl space-y-4">
        {/* Top Lobby Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-widest text-fuchsia-300">
              Sala d&apos;Attesa — Umbra Hex
            </span>
            <h1 className="font-display text-2xl font-bold text-white">
              Prepara gli Evocatori
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenCompendium}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-fuchsia-500/15 hover:bg-fuchsia-500/25 border border-fuchsia-400/40 text-fuchsia-100 text-xs font-bold transition-all cursor-pointer"
              title="Consulta tutte le carte del gioco"
            >
              <Library className="w-3.5 h-3.5 text-fuchsia-300" />
              Carte ({totalCatalogCards})
            </button>
            <button
              type="button"
              onClick={onOpenRules}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 text-slate-200 text-xs font-bold transition-all cursor-pointer"
              title="Regolamento Rapido"
            >
              <BookOpen className="w-3.5 h-3.5 text-fuchsia-300" />
              Regole
            </button>
            <button
              type="button"
              onClick={handleCopyCode}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-purple-950/80 border border-fuchsia-400/40 hover:border-fuchsia-300 transition-all cursor-pointer"
              title="Copia codice stanza"
            >
              <span className="text-[11px] uppercase tracking-wider text-slate-400">Codice:</span>
              <span className="font-display text-lg font-extrabold tracking-[0.22em] text-fuchsia-200">
                {lobby.roomCode}
              </span>
              {copied === 'code' ? (
                <Check className="w-4 h-4 text-emerald-400" />
              ) : (
                <Copy className="w-4 h-4 text-fuchsia-300" />
              )}
            </button>
            <button
              type="button"
              onClick={handleCopyInviteLink}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-950/75 border border-cyan-400/40 hover:border-cyan-300 text-cyan-100 text-xs font-bold transition-all cursor-pointer"
              title="Copia link diretto con codice stanza"
            >
              {copied === 'link' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  Link copiato!
                </>
              ) : (
                <>
                  <Link2 className="w-3.5 h-3.5 text-cyan-300" />
                  Copia Link Invito
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onLeaveRoom}
              className="p-2.5 rounded-xl bg-white/5 border border-white/10 hover:bg-rose-500/20 hover:border-rose-400/40 text-slate-300 transition-all cursor-pointer"
              title="Esci dalla stanza"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Secondary Screen Navigation Tabs + Live Match Scope Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl bg-black/40 p-1 border border-white/10">
            <button
              type="button"
              onClick={() => setLobbyTab('PLAYERS')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                lobbyTab === 'PLAYERS'
                  ? 'bg-fuchsia-600/80 text-white shadow-[0_0_14px_rgba(217,70,239,0.35)]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              Giocatori &amp; Inviti
              <span className="px-1.5 py-0.5 rounded bg-black/35 text-[10px] font-mono">
                {lobby.seats.length}/{lobby.maxPlayers}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setLobbyTab('EXPANSIONS')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                lobbyTab === 'EXPANSIONS'
                  ? 'bg-cyan-600/80 text-white shadow-[0_0_14px_rgba(6,182,212,0.35)]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Espansioni &amp; Mazzi
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                  lobby.enabledExpansions.length > 0
                    ? 'bg-emerald-500/30 text-emerald-200'
                    : 'bg-black/35 text-slate-300'
                }`}
              >
                {lobby.enabledExpansions.length === 0
                  ? 'Base'
                  : `+${lobby.enabledExpansions.length} Esp.`}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="px-2.5 py-1 rounded-lg bg-purple-950/70 border border-purple-400/30 text-purple-200 font-semibold">
              Max {lobby.maxPlayers} Giocatori
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-indigo-950/70 border border-indigo-400/30 text-indigo-200 font-semibold">
              {activeHexCount} Esagoni
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-fuchsia-950/70 border border-fuchsia-400/30 text-fuchsia-200 font-semibold">
              {activeDeckTotal} Carte
            </span>
          </div>
        </div>

        {lobbyTab === 'EXPANSIONS' ? (
          /* Secondary Screen: Espansioni & Mazzi */
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-black/30 border border-white/10 px-4 py-3">
              <div>
                <h2 className="font-display text-sm font-bold text-white">
                  Configura Espansioni della Partita
                </h2>
                <p className="text-xs text-slate-400">
                  Ogni espansione aggiunge +2 posti giocatore, +2 tessere esagono, +2 personaggi giocabili e +32 carte nei mazzi.
                </p>
              </div>
              {!isHost && (
                <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/35 text-[11px] font-semibold text-amber-200">
                  Solo l&apos;host può modificare le espansioni
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {EXPANSION_METADATA.map((exp) => {
                const enabled = lobby.enabledExpansions.includes(exp.id);
                const isIce = exp.id === 'ICE_STORM';
                const expChars = CHARACTERS.filter((c) => c.expansion === exp.id);
                return (
                  <div
                    key={exp.id}
                    className={`rounded-2xl border p-4 transition-all flex flex-col justify-between gap-4 ${
                      enabled
                        ? isIce
                          ? 'border-cyan-400/75 bg-gradient-to-br from-cyan-950/55 via-[#13152a] to-sky-950/40 shadow-[0_0_24px_rgba(34,211,238,0.2)]'
                          : 'border-amber-400/75 bg-gradient-to-br from-orange-950/55 via-[#1d121c] to-rose-950/40 shadow-[0_0_24px_rgba(251,146,60,0.2)]'
                        : 'border-white/10 bg-black/30'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
                              isIce
                                ? 'bg-cyan-500/15 border-cyan-400/40 text-cyan-300'
                                : 'bg-orange-500/15 border-orange-400/40 text-orange-300'
                            }`}
                          >
                            {isIce ? (
                              <Snowflake className="w-5 h-5" />
                            ) : (
                              <Flame className="w-5 h-5" />
                            )}
                          </div>
                          <div>
                            <h3 className="font-display text-base font-extrabold text-white">
                              {exp.name}
                            </h3>
                            <span className="text-[11px] text-slate-400 font-medium">
                              {isIce ? 'Espansione 5–6 Giocatori' : 'Espansione fino a 8 Giocatori'}
                            </span>
                          </div>
                        </div>

                        {isHost ? (
                          <button
                            type="button"
                            disabled={!connected}
                            onClick={() => toggleExpansion(exp.id)}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                              enabled
                                ? isIce
                                  ? 'bg-cyan-400 text-slate-950 border-cyan-300 hover:bg-cyan-300'
                                  : 'bg-amber-400 text-slate-950 border-amber-300 hover:bg-amber-300'
                                : 'bg-white/8 text-slate-200 border-white/20 hover:bg-white/15'
                            }`}
                          >
                            {enabled ? 'Attiva ✓' : 'Attiva'}
                          </button>
                        ) : (
                          <span
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                              enabled
                                ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-200'
                                : 'bg-white/5 border-white/10 text-slate-400'
                            }`}
                          >
                            {enabled ? 'Attiva' : 'Disattiva'}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed">{exp.tagline}</p>

                      {/* Impact Pills */}
                      <div className="flex flex-wrap gap-1.5">
                        <span className="px-2 py-0.5 rounded-md bg-white/8 border border-white/10 text-[10px] font-bold text-emerald-300">
                          +{exp.extraPlayers} Posti Giocatore
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-white/8 border border-white/10 text-[10px] font-bold text-indigo-300">
                          +{exp.extraHexes} Tessere Esagono
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-white/8 border border-white/10 text-[10px] font-bold text-fuchsia-300">
                          +{exp.extraCharacters} Personaggi
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-white/8 border border-white/10 text-[10px] font-bold text-amber-300">
                          +{exp.totalExtraCards} Carte nei Mazzi
                        </span>
                      </div>

                      {/* Unlocked Characters Preview */}
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        {expChars.map((ch) => (
                          <div
                            key={ch.id}
                            className="flex items-center gap-2 rounded-xl bg-black/35 border border-white/8 p-2"
                          >
                            <CharacterAvatar characterId={ch.id} size={32} />
                            <div className="min-w-0">
                              <div className="text-[11px] font-bold text-white truncate">
                                {ch.baseName}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate">
                                {HEX_BY_ID[ch.homeHexId].name}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Primary Screen: Giocatori & Inviti + Character Picker */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Seats List (5 cols) */}
            <div className="lg:col-span-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Giocatori ({lobby.seats.length}/{lobby.maxPlayers})
                </h2>
                {isHost && lobby.seats.length < lobby.maxPlayers && (
                  <button
                    type="button"
                    disabled={!connected}
                    onClick={onAddBot}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-500/20 border border-indigo-400/40 hover:bg-indigo-500/30 disabled:opacity-40 text-indigo-200 text-xs font-semibold cursor-pointer transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Aggiungi Bot IA
                  </button>
                )}
              </div>

              <div className="space-y-1.5 max-h-[370px] overflow-y-auto pr-1">
                {lobby.seats.map((seat) => {
                  const ch = CHARACTERS.find((c) => c.id === seat.characterId)!;
                  const isSelf = seat.playerId === selfPlayerId;
                  const compact = lobby.maxPlayers > 4;
                  return (
                    <div
                      key={seat.playerId}
                      className={`flex items-center justify-between rounded-xl border ${
                        compact ? 'p-2' : 'p-2.5'
                      } ${
                        isSelf
                          ? 'border-fuchsia-400/60 bg-fuchsia-500/12'
                          : 'border-white/10 bg-black/30'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CharacterAvatar
                          characterId={seat.characterId}
                          size={compact ? 34 : 40}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-xs sm:text-sm text-white truncate">
                              {seat.name}
                            </span>
                            {isSelf && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-fuchsia-500/30 text-fuchsia-200">
                                Tu
                              </span>
                            )}
                            {seat.isHost && (
                              <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                            )}
                            {seat.isBot && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-500/30 text-indigo-200">
                                <Bot className="w-3 h-3" /> IA
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {ch.baseName} · {HEX_BY_ID[ch.homeHexId].name}
                          </div>
                        </div>
                      </div>

                      {isHost && seat.isBot && (
                        <button
                          type="button"
                          onClick={() => onRemoveBot(seat.playerId)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/15 cursor-pointer"
                          title="Rimuovi Bot"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  );
                })}

                {Array.from({ length: Math.max(0, lobby.maxPlayers - lobby.seats.length) }).map(
                  (_, i) => (
                    <div
                      key={`empty-${i}`}
                      className={`${
                        lobby.maxPlayers > 4 ? 'p-2' : 'p-2.5'
                      } rounded-xl border border-dashed border-white/10 bg-black/15 text-[11px] text-slate-500 text-center`}
                    >
                      Posto libero — invita un amico o aggiungi un Bot IA
                    </div>
                  ),
                )}
              </div>
            </div>

            {/* Character Roster Picker (7 cols) */}
            <div className="lg:col-span-7 space-y-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Scegli il tuo Personaggio ({availableCharacters.length} disponibili)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[370px] overflow-y-auto pr-1">
                {availableCharacters.map((ch) => {
                  const isMine = selfSeat?.characterId === ch.id;
                  const takenName = takenByOther.get(ch.id);
                  const homeHex = HEX_BY_ID[ch.homeHexId];
                  const expBadge =
                    ch.expansion === 'ICE_STORM'
                      ? { label: 'Ghiaccio', cls: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40' }
                      : ch.expansion === 'MOLTEN_ROCK'
                        ? { label: 'Roccia Fusa', cls: 'bg-orange-500/20 text-orange-200 border-orange-400/40' }
                        : null;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      disabled={Boolean(takenName)}
                      onClick={() => onSelectCharacter(ch.id)}
                      className={`p-3 rounded-xl border text-left transition-all flex flex-col gap-1.5 ${
                        isMine
                          ? 'border-fuchsia-400 bg-fuchsia-500/15 shadow-[0_0_20px_rgba(232,121,249,0.2)] cursor-pointer'
                          : takenName
                            ? 'border-white/5 bg-black/20 opacity-45 cursor-not-allowed'
                            : 'border-white/10 bg-black/30 hover:border-purple-400/50 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="flex -space-x-2 shrink-0">
                            <CharacterAvatar characterId={ch.id} form="BASE" size={36} />
                            <CharacterAvatar characterId={ch.id} form="SHADOW" size={36} />
                          </div>
                          <div className="min-w-0">
                            <div className="font-display text-xs sm:text-sm font-bold text-white truncate">
                              {ch.baseName}
                            </div>
                            <div className="text-[10px] font-semibold text-fuchsia-300 truncate">
                              &rarr; {ch.shadowName}
                            </div>
                          </div>
                        </div>
                        {expBadge && (
                          <span
                            className={`px-1.5 py-0.5 rounded-md border text-[9px] font-extrabold uppercase shrink-0 ${expBadge.cls}`}
                          >
                            {expBadge.label}
                          </span>
                        )}
                      </div>

                      <div className="text-[10.5px] text-slate-300 leading-snug bg-black/30 rounded-lg p-1.5 border border-white/5">
                        <span className="font-bold text-emerald-300">Casa ({homeHex.name}): </span>
                        {homeHex.description}
                      </div>
                      <div className="text-[10.5px] text-slate-300 leading-snug bg-fuchsia-950/30 rounded-lg p-1.5 border border-fuchsia-500/20">
                        <span className="font-bold text-fuchsia-300">Forma Ombra: </span>
                        {ch.shadowAbilityDescription}
                      </div>

                      {takenName && (
                        <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                          Scelto da {takenName}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Footer Start Button */}
        <div className="flex items-center justify-between pt-4 border-t border-white/10">
          <p className="text-xs text-slate-400">
            {lobby.seats.length < 2
              ? 'Aggiungi almeno 1 altro giocatore o un Bot IA per avviare la partita.'
              : isHost
                ? 'Tutti pronti! Avvia la partita quando vuoi.'
                : 'In attesa che l\'host avvii la partita...'}
          </p>

          {isHost && (
            <button
              type="button"
              disabled={!connected || lobby.seats.length < 2}
              onClick={onStartGame}
              className="px-6 py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:opacity-40 text-slate-950 shadow-lg shadow-emerald-950/50 transition-all cursor-pointer flex items-center gap-2"
            >
              <Play className="w-4 h-4 fill-current" />
              Inizia Partita ({lobby.seats.length} Giocatori)
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
