import React, { useEffect, useRef, useState } from 'react';
import { CHARACTERS, HEX_BY_ID } from '@umbra-hex/engine';
import type { CharacterId } from '@umbra-hex/engine';
import { Bot, Check, Copy, Crown, Link2, Loader2, LogOut, Play, Plus, Sparkles, Trash2, Users } from 'lucide-react';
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
  onAddBot: () => void;
  onRemoveBot: (playerId: string) => void;
  onStartGame: () => void;
  onLeaveRoom: () => void;
}

export function LobbyScreen({
  connected,
  reconnecting = false,
  lobby,
  selfPlayerId,
  onCreateRoom,
  onJoinRoom,
  onSelectCharacter,
  onAddBot,
  onRemoveBot,
  onStartGame,
  onLeaveRoom,
}: LobbyScreenProps) {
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
            <div className="flex items-center justify-center gap-2 text-xs">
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
          </div>

          {/* Entry Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Create Room */}
            <div className="rounded-2xl border border-purple-500/30 bg-[#130e22]/90 backdrop-blur-md p-6 shadow-2xl space-y-5">
              <div>
                <h2 className="font-display text-xl font-bold text-white">Crea una Nuova Stanza</h2>
                <p className="text-xs text-slate-400 mt-1">
                  Ospita una partita da 2 a 4 giocatori o sfida i Bot IA.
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
                  {CHARACTERS.map((ch) => {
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
  const takenByOther = new Map<CharacterId, string>();
  for (const s of lobby.seats) {
    if (s.playerId !== selfPlayerId) {
      takenByOther.set(s.characterId, s.name);
    }
  }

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

          <div className="flex items-center gap-2">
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

        {/* Main 2-column Lobby Body */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Seats List (5 cols) */}
          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Giocatori ({lobby.seats.length}/4)
              </h2>
              {isHost && lobby.seats.length < 4 && (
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

            <div className="space-y-2.5">
              {lobby.seats.map((seat) => {
                const ch = CHARACTERS.find((c) => c.id === seat.characterId)!;
                const isSelf = seat.playerId === selfPlayerId;
                return (
                  <div
                    key={seat.playerId}
                    className={`flex items-center justify-between p-3 rounded-xl border ${
                      isSelf
                        ? 'border-fuchsia-400/60 bg-fuchsia-500/12'
                        : 'border-white/10 bg-black/30'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <CharacterAvatar characterId={seat.characterId} size={42} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-sm text-white truncate">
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
                        <div className="text-xs text-slate-400 truncate">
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

              {Array.from({ length: Math.max(0, 4 - lobby.seats.length) }).map((_, i) => (
                <div
                  key={`empty-${i}`}
                  className="p-3 rounded-xl border border-dashed border-white/10 bg-black/15 text-xs text-slate-500 text-center"
                >
                  Posto libero — invita un amico o aggiungi un Bot IA
                </div>
              ))}
            </div>
          </div>

          {/* Character Roster Picker (7 cols) */}
          <div className="lg:col-span-7 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Scegli il tuo Personaggio (Base &rarr; Forma Ombra)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {CHARACTERS.map((ch) => {
                const isMine = selfSeat?.characterId === ch.id;
                const takenName = takenByOther.get(ch.id);
                const homeHex = HEX_BY_ID[ch.homeHexId];
                return (
                  <button
                    key={ch.id}
                    type="button"
                    disabled={Boolean(takenName)}
                    onClick={() => onSelectCharacter(ch.id)}
                    className={`p-3.5 rounded-xl border text-left transition-all flex flex-col gap-2 ${
                      isMine
                        ? 'border-fuchsia-400 bg-fuchsia-500/15 shadow-[0_0_20px_rgba(232,121,249,0.2)] cursor-pointer'
                        : takenName
                          ? 'border-white/5 bg-black/20 opacity-45 cursor-not-allowed'
                          : 'border-white/10 bg-black/30 hover:border-purple-400/50 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex -space-x-2">
                        <CharacterAvatar characterId={ch.id} form="BASE" size={40} />
                        <CharacterAvatar characterId={ch.id} form="SHADOW" size={40} />
                      </div>
                      <div className="min-w-0">
                        <div className="font-display text-sm font-bold text-white truncate">
                          {ch.baseName}
                        </div>
                        <div className="text-[11px] font-semibold text-fuchsia-300 truncate">
                          &rarr; {ch.shadowName}
                        </div>
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-300 leading-snug bg-black/30 rounded-lg p-2 border border-white/5">
                      <span className="font-bold text-emerald-300">Casa ({homeHex.name}): </span>
                      {homeHex.description}
                    </div>
                    <div className="text-[11px] text-slate-300 leading-snug bg-fuchsia-950/30 rounded-lg p-2 border border-fuchsia-500/20">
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
