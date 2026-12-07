import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  getAdjacentHexIds,
  getCardDef,
  getFullCardCatalog,
  HEX_BY_ID,
  isHexInRange,
  MAX_SPELLBOOK_SIZE,
} from '@umbra-hex/engine';
import type { HexId, RangePattern } from '@umbra-hex/engine';
import { AlertCircle, BookOpen, Library, Loader2, LogOut, ShieldAlert, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { CardCompendiumModal } from './components/CardCompendiumModal';
import { DiceTray } from './components/DiceTray';
import {
  CastSpellModal,
  CervoModal,
  CollectChoiceModal,
  CounterspellModal,
  NuzzleModal,
  OctoProtectModal,
  RulesModal,
  ShadowTransformModal,
  VictoryOverlay,
} from './components/GameModals';
import { HexBoard } from './components/HexBoard';
import { LobbyScreen } from './components/LobbyScreen';
import { OpponentInspectorModal } from './components/OpponentInspectorModal';
import { OpponentsHud } from './components/OpponentsHud';
import { SideRail } from './components/SideRail';
import { SpellBookDock } from './components/SpellBookDock';
import { TabletopBackdrop } from './components/TabletopBackdrop';
import { useGameSocket } from './hooks/useGameSocket';
import { useTabletopVfx } from './hooks/useTabletopVfx';
import { soundEngine } from './utils/sound';

export function App() {
  const {
    connected,
    reconnecting,
    session,
    lobby,
    gameState,
    toast,
    pushToast,
    createRoom,
    joinRoom,
    selectCharacter,
    setExpansions,
    addBot,
    removeBot,
    startGame,
    returnToLobby,
    leaveRoomLocal,
    dispatchAction,
  } = useGameSocket();

  const [travelMode, setTravelMode] = useState(false);
  const [rerollMode, setRerollMode] = useState(false);
  const [selectedRerollIds, setSelectedRerollIds] = useState<string[]>([]);
  const [hoverRange, setHoverRange] = useState<{
    originHexId: HexId;
    pattern: RangePattern;
    mode: 'attack' | 'haze';
  } | null>(null);
  const [hazeTargetMode, setHazeTargetMode] = useState(false);
  const [castingSpell, setCastingSpell] = useState<{
    instanceId: string;
    cardId: string;
  } | null>(null);
  const [collectModal, setCollectModal] = useState<{
    requiredSacrificeLevel?: 1 | 2;
    requiresDiscard: boolean;
  } | null>(null);
  const [octoProtectOpen, setOctoProtectOpen] = useState(false);
  const [nuzzleModalOpen, setNuzzleModalOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [compendiumOpen, setCompendiumOpen] = useState(false);
  const [inspectedOpponentId, setInspectedOpponentId] = useState<string | null>(null);
  const [sfxMuted, setSfxMuted] = useState(() => soundEngine.isMuted());
  const { rollEpoch, boardShake, beams, popups } = useTabletopVfx(gameState);
  const totalCatalogCards = getFullCardCatalog().totalCards;

  const toggleMute = () => {
    const next = !sfxMuted;
    setSfxMuted(next);
    soundEngine.setMuted(next);
  };

  // Reset transient UI selection modes whenever active turn or phase changes
  useEffect(() => {
    setTravelMode(false);
    setRerollMode(false);
    setSelectedRerollIds([]);
    setHazeTargetMode(false);
  }, [gameState?.turn.turnNumber, gameState?.phase]);

  // Auto-close browsing modals (Compendium, Opponent Inspector, Rules) whenever an urgent reaction/choice triggers for us
  const hasUrgentSelfPrompt = Boolean(
    gameState &&
      gameState.selfPlayerId &&
      ((gameState.phase === 'AWAITING_COUNTERSPELL' &&
        gameState.pendingAttack?.currentResponderId === gameState.selfPlayerId) ||
        (gameState.phase === 'AWAITING_COMPANION_CHOICE' &&
          gameState.pendingCompanionChoice?.playerId === gameState.selfPlayerId) ||
        (gameState.phase === 'AWAITING_CERVO_TRIGGER' &&
          gameState.pendingCervo?.attackerId === gameState.selfPlayerId)),
  );

  useEffect(() => {
    if (hasUrgentSelfPrompt) {
      setCompendiumOpen(false);
      setInspectedOpponentId(null);
      setRulesOpen(false);
    }
  }, [hasUrgentSelfPrompt]);

  if (!gameState || !lobby || lobby.status === 'LOBBY') {
    return (
      <>
        <TabletopBackdrop />
        <div className="relative z-10">
          <LobbyScreen
            connected={connected}
            reconnecting={reconnecting}
            lobby={lobby}
            selfPlayerId={session?.playerId ?? null}
            onCreateRoom={(name, ch) => {
              void createRoom(name, ch);
            }}
            onJoinRoom={(code, name) => {
              void joinRoom(code, name);
            }}
            onSelectCharacter={selectCharacter}
            onSetExpansions={setExpansions}
            onAddBot={addBot}
            onRemoveBot={removeBot}
            onStartGame={() => startGame()}
            onLeaveRoom={leaveRoomLocal}
            onOpenCompendium={() => setCompendiumOpen(true)}
            onOpenRules={() => setRulesOpen(true)}
          />
        </div>
        {compendiumOpen && (
          <CardCompendiumModal onClose={() => setCompendiumOpen(false)} />
        )}
        {rulesOpen && (
          <RulesModal
            onClose={() => setRulesOpen(false)}
            enabledExpansions={lobby?.enabledExpansions ?? []}
          />
        )}
        <ConnectionBanner connected={connected} reconnecting={reconnecting} />
        <ToastBanner toast={toast} offsetForBanner={!connected} />
      </>
    );
  }

  const selfPlayerId = gameState.selfPlayerId;
  const self = gameState.players.find((p) => p.id === selfPlayerId) ?? null;
  const isMyTurn =
    gameState.phase === 'PHASE_2' &&
    selfPlayerId !== null &&
    gameState.turn.activePlayerId === selfPlayerId;
  const activePlayer = gameState.players.find(
    (p) => p.id === gameState.turn.activePlayerId,
  );
  const currentResponder = gameState.pendingAttack?.currentResponderId
    ? gameState.players.find(
        (p) => p.id === gameState.pendingAttack?.currentResponderId,
      )
    : null;
  const isHost = Boolean(
    lobby.seats.find((s) => s.playerId === selfPlayerId)?.isHost,
  );

  // Compute selectable target hexes when Haze, Frost, or Ashe Shadow Ability targeting is active
  const shadowTargetPattern: RangePattern =
    self?.characterId === 'HAZE' ? 'R0_1' : 'R1';
  const hazeSelectableHexes: HexId[] | null =
    hazeTargetMode && self
      ? gameState.activeHexIds.filter((hexId) => {
          if (!isHexInRange(self.hexId, hexId, shadowTargetPattern)) return false;
          if (self.characterId === 'ASHE') return true;
          return gameState.players.some(
            (p) => !p.eliminated && p.id !== self.id && p.hexId === hexId,
          );
        })
      : null;

  const handleHexClick = (hexId: HexId) => {
    if (!self || !isMyTurn) return;
    if (hazeTargetMode) {
      if (hazeSelectableHexes?.includes(hexId)) {
        void dispatchAction({ type: 'USE_SHADOW_ABILITY', targetHexId: hexId });
        setHazeTargetMode(false);
      }
      return;
    }
    if (travelMode) {
      void dispatchAction({ type: 'TRAVEL', destinationHexId: hexId }).then((res) => {
        if (res.ok) setTravelMode(false);
      });
    }
  };

  const triggerCollect = () => {
    if (!self || !isMyTurn) return;
    const tile = HEX_BY_ID[self.hexId];
    if (!tile.canCollectMarket && !tile.isCounterspellHex) {
      pushToast('error', `Non puoi Raccogliere su ${tile.name}.`);
      return;
    }

    const isFull = self.spellBook.length >= MAX_SPELLBOOK_SIZE;
    if (tile.isCounterspellHex) {
      if (isFull) {
        setCollectModal({ requiresDiscard: true });
      } else {
        void dispatchAction({ type: 'COLLECT' });
      }
      return;
    }

    const marketCard = gameState.market[self.hexId];
    if (!marketCard) {
      pushToast('error', 'Nessuna carta disponibile su questa tessera.');
      return;
    }
    const def = getCardDef(marketCard.cardId);
    const sacrificeLevel =
      def.kind === 'ATTACK_SPELL' || def.kind === 'CONVERSION_SPELL'
        ? def.sacrificeSpellLevel
        : undefined;

    if (sacrificeLevel) {
      setCollectModal({ requiredSacrificeLevel: sacrificeLevel, requiresDiscard: false });
    } else if (isFull) {
      setCollectModal({ requiresDiscard: true });
    } else {
      void dispatchAction({ type: 'COLLECT' });
    }
  };

  const handleMarketCardClick = (hexId: HexId) => {
    if (!self || !isMyTurn) return;
    if (self.hexId === hexId) {
      triggerCollect();
    } else {
      pushToast('info', `Viaggia prima su ${HEX_BY_ID[hexId].name} per raccogliere questa carta.`);
    }
  };

  const handleSpellBookCardClick = (instanceId: string, cardId: string) => {
    if (!isMyTurn) return;
    const def = getCardDef(cardId);
    if (def.kind === 'RESOURCE') {
      void dispatchAction({ type: 'USE_RESOURCE_CARD', cardInstanceId: instanceId });
      return;
    }
    if (def.kind === 'ATTACK_SPELL' || def.kind === 'CONVERSION_SPELL') {
      setCastingSpell({ instanceId, cardId });
    }
  };

  const handleActivateShadowAbility = () => {
    if (!self || !isMyTurn) return;
    if (
      self.characterId === 'FRILL' ||
      self.characterId === 'KIT' ||
      self.characterId === 'TALON' ||
      self.characterId === 'DREAD'
    ) {
      void dispatchAction({ type: 'USE_SHADOW_ABILITY' });
    } else if (self.characterId === 'NUZZLE') {
      setNuzzleModalOpen(true);
    } else if (
      self.characterId === 'HAZE' ||
      self.characterId === 'FROST' ||
      self.characterId === 'ASHE'
    ) {
      setTravelMode(false);
      setRerollMode(false);
      setHazeTargetMode((v) => !v);
      const hint =
        self.characterId === 'HAZE'
          ? 'Clicca sulla mappa una tessera esagono entro gittata R0-1 con avversari!'
          : self.characterId === 'FROST'
            ? 'Clicca sulla mappa una tessera esagono adiacente con avversari da Congelare!'
            : 'Clicca sulla mappa una tessera esagono adiacente da Bruciare!';
      pushToast('info', hint);
    }
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden flex flex-col p-2.5 gap-2">
      <TabletopBackdrop />
      {/* Top Bar: Brand + Turn Status + Opponents HUD + Utilities */}
      <header className="relative z-10 flex items-center justify-between gap-2.5 shrink-0">
        <div className="flex items-center gap-2 shrink-0">
          <div className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-fuchsia-950/90 to-purple-950/90 border border-fuchsia-400/35 shadow">
            <div className="font-display text-xs font-extrabold tracking-widest text-fuchsia-200 leading-none">
              UMBRA HEX
            </div>
            <div className="text-[9.5px] font-mono text-slate-400 mt-0.5">
              {lobby.roomCode} · T{gameState.turn.turnNumber}
            </div>
          </div>

          {/* Active Turn / Phase Banner */}
          <div
            className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-1.5 ${
              gameState.phase === 'AWAITING_COUNTERSPELL'
                ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                : isMyTurn
                  ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200 shadow-[0_0_16px_rgba(16,185,129,0.2)]'
                  : 'border-purple-400/30 bg-purple-950/50 text-purple-200'
            }`}
          >
            {gameState.phase === 'AWAITING_COUNTERSPELL' ? (
              <>
                <ShieldAlert className="w-3.5 h-3.5 animate-pulse" />
                In attesa di reazione di {currentResponder?.name ?? '...'}
              </>
            ) : isMyTurn ? (
              <>
                <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
                Tuo turno ({gameState.turn.actionPoints} PA)
              </>
            ) : (
              <>Turno: {activePlayer?.name ?? '...'}</>
            )}
          </div>
        </div>

        {/* Opponents Compact HUDs */}
        <div className="flex-1 min-w-0 flex justify-center">
          <OpponentsHud
            state={gameState}
            selfPlayerId={selfPlayerId}
            onInspectOpponent={(playerId) => setInspectedOpponentId(playerId)}
          />
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={toggleMute}
            className="p-2 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 text-slate-200 cursor-pointer"
            title={sfxMuted ? 'Attiva Effetti Sonori' : 'Disattiva Effetti Sonori'}
          >
            {sfxMuted ? <VolumeX className="w-4 h-4 text-rose-300" /> : <Volume2 className="w-4 h-4 text-emerald-300" />}
          </button>
          <button
            type="button"
            onClick={() => setCompendiumOpen(true)}
            className="px-3 py-2 rounded-xl bg-fuchsia-500/15 hover:bg-fuchsia-500/25 border border-fuchsia-400/40 text-xs font-bold text-fuchsia-100 flex items-center gap-1.5 cursor-pointer transition-all"
            title="Apri l'Archivio Completo delle Carte"
          >
            <Library className="w-3.5 h-3.5 text-fuchsia-300" />
            Carte ({totalCatalogCards})
          </button>
          <button
            type="button"
            onClick={() => setRulesOpen(true)}
            className="px-3 py-2 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-fuchsia-300" />
            Regole
          </button>
          <button
            type="button"
            onClick={leaveRoomLocal}
            className="p-2 rounded-xl bg-white/5 hover:bg-rose-500/20 border border-white/10 text-slate-300 cursor-pointer"
            title="Esci dalla partita"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Middle Arena: Board + Dice Tray + Right Side Rail */}
      <main className="relative z-10 flex-1 min-h-0 flex gap-2.5 overflow-hidden">
        {/* Left/Center Main Tabletop */}
        <div className="flex-1 min-w-0 flex flex-col gap-2 min-h-0">
          <div className="flex-1 min-h-0 rounded-2xl border border-purple-400/30 tabletop-mat p-2 flex items-center justify-center overflow-hidden">
            <HexBoard
              state={gameState}
              selfPlayerId={selfPlayerId}
              travelMode={travelMode}
              previewRange={
                hazeTargetMode && self
                  ? { originHexId: self.hexId, pattern: shadowTargetPattern, mode: 'haze' }
                  : hoverRange
              }
              selectableTargetHexes={hazeSelectableHexes}
              beams={beams}
              popups={popups}
              boardShake={boardShake}
              onHexClick={handleHexClick}
              onMarketCardClick={handleMarketCardClick}
              onCounterspellDeckClick={() => handleMarketCardClick('DESERTO_POLVEROSO')}
              onInspectOpponent={(playerId) => setInspectedOpponentId(playerId)}
            />
          </div>

          <DiceTray
            state={gameState}
            isMyTurn={isMyTurn}
            travelMode={travelMode}
            rerollMode={rerollMode}
            rollEpoch={rollEpoch}
            selectedRerollIds={selectedRerollIds}
            onToggleTravel={() => {
              setRerollMode(false);
              setHazeTargetMode(false);
              setTravelMode((v) => !v);
            }}
            onToggleRerollMode={() => {
              setTravelMode(false);
              setHazeTargetMode(false);
              setSelectedRerollIds([]);
              setRerollMode((v) => !v);
            }}
            onToggleDieForReroll={(id) => {
              setSelectedRerollIds((prev) =>
                prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
              );
            }}
            onConfirmReroll={() => {
              if (selectedRerollIds.length === 0) return;
              void dispatchAction({ type: 'REROLL', poolItemIds: selectedRerollIds }).then(
                (res) => {
                  if (res.ok) {
                    setRerollMode(false);
                    setSelectedRerollIds([]);
                  }
                },
              );
            }}
            onProtect={() => {
              if (
                self?.companion?.cardId === 'COMP_POLPO_OCCULTO' &&
                getAdjacentHexIds(self.hexId, gameState.activeHexIds).some((hexId) =>
                  gameState.players.some(
                    (p) => !p.eliminated && p.id !== self.id && p.hexId === hexId,
                  ),
                )
              ) {
                setOctoProtectOpen(true);
                return;
              }
              void dispatchAction({ type: 'PROTECT' });
            }}
            onCollect={triggerCollect}
            onRefresh={() => {
              void dispatchAction({ type: 'REFRESH' });
            }}
            onEndTurn={() => {
              void dispatchAction({ type: 'END_PHASE_2' });
            }}
          />
        </div>

        {/* Right Side Rail: Portale Compagno + Action Log */}
        <SideRail state={gameState} />
      </main>

      {/* Bottom Dock: Player Character Plate + 5-Slot Spell Book + Companion Slot */}
      <footer className="relative z-20 shrink-0">
        <SpellBookDock
          state={gameState}
          selfPlayerId={selfPlayerId}
          isMyTurn={isMyTurn}
          onHoverAttackRange={setHoverRange}
          onSpellBookCardClick={handleSpellBookCardClick}
          onActivateShadowAbility={handleActivateShadowAbility}
        />
      </footer>

      {/* Modals & Overlays */}
      {selfPlayerId && (
        <>
          <CounterspellModal
            state={gameState}
            selfPlayerId={selfPlayerId}
            onDispatch={(a) => void dispatchAction(a)}
          />
          <ShadowTransformModal
            state={gameState}
            selfPlayerId={selfPlayerId}
            onDispatch={(a) => void dispatchAction(a)}
          />
          <CervoModal
            state={gameState}
            selfPlayerId={selfPlayerId}
            onDispatch={(a) => void dispatchAction(a)}
          />
          {castingSpell && (
            <CastSpellModal
              state={gameState}
              selfPlayerId={selfPlayerId}
              spellInstanceId={castingSpell.instanceId}
              cardId={castingSpell.cardId}
              onClose={() => setCastingSpell(null)}
              onDispatch={(a) => void dispatchAction(a)}
            />
          )}
          {collectModal && (
            <CollectChoiceModal
              state={gameState}
              selfPlayerId={selfPlayerId}
              requiredSacrificeLevel={collectModal.requiredSacrificeLevel}
              requiresDiscard={collectModal.requiresDiscard}
              onClose={() => setCollectModal(null)}
              onDispatch={(a) => void dispatchAction(a)}
            />
          )}
          {octoProtectOpen && (
            <OctoProtectModal
              state={gameState}
              selfPlayerId={selfPlayerId}
              onClose={() => setOctoProtectOpen(false)}
              onDispatch={(a) => void dispatchAction(a)}
            />
          )}
          {nuzzleModalOpen && self && (
            <NuzzleModal
              maxX={Math.min(4, Math.max(0, self.hp - 1))}
              onClose={() => setNuzzleModalOpen(false)}
              onConfirm={(xAmount) => {
                setNuzzleModalOpen(false);
                void dispatchAction({ type: 'USE_SHADOW_ABILITY', xAmount });
              }}
            />
          )}
        </>
      )}

      {compendiumOpen && (
        <CardCompendiumModal onClose={() => setCompendiumOpen(false)} />
      )}
      {inspectedOpponentId && (
        <OpponentInspectorModal
          state={gameState}
          selfPlayerId={selfPlayerId}
          inspectedPlayerId={inspectedOpponentId}
          onSelectOpponent={(id) => setInspectedOpponentId(id)}
          onClose={() => setInspectedOpponentId(null)}
        />
      )}
      {rulesOpen && (
        <RulesModal
          onClose={() => setRulesOpen(false)}
          enabledExpansions={gameState.enabledExpansions}
        />
      )}

      <VictoryOverlay
        state={gameState}
        isHost={isHost}
        onReturnToLobby={returnToLobby}
      />

      <ConnectionBanner connected={connected} reconnecting={reconnecting} />
      <ToastBanner toast={toast} offsetForBanner={!connected} />
    </div>
  );
}

function ConnectionBanner({
  connected,
  reconnecting,
}: {
  connected: boolean;
  reconnecting: boolean;
}) {
  return (
    <AnimatePresence>
      {!connected && (
        <motion.div
          key="connection-status-banner"
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.2 }}
          className="fixed top-3 left-1/2 -translate-x-1/2 z-[55] max-w-[94vw] pointer-events-none"
        >
          <div className="px-4 py-2 rounded-xl border border-amber-400/50 bg-[#171029]/95 backdrop-blur-md shadow-[0_8px_32px_rgba(0,0,0,0.6)] text-amber-100 text-xs font-semibold flex items-center gap-2.5">
            <Loader2 className="w-4 h-4 text-amber-300 animate-spin shrink-0" />
            <span className="leading-snug">
              Connessione al server in corso... (al primo avvio può richiedere 30–50 secondi)
            </span>
            {reconnecting && (
              <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/35 text-[10px] font-bold uppercase tracking-wider text-amber-200 shrink-0">
                Riconnessione
              </span>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function ToastBanner({
  toast,
  offsetForBanner = false,
}: {
  toast: { id: number; kind: 'error' | 'info'; message: string } | null;
  offsetForBanner?: boolean;
}) {
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          key={toast.id}
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className={`fixed ${offsetForBanner ? 'top-16' : 'top-4'} left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-xl border shadow-2xl text-xs font-bold flex items-center gap-2 ${
            toast.kind === 'error'
              ? 'bg-rose-950/95 border-rose-400/70 text-rose-100'
              : 'bg-purple-950/95 border-fuchsia-400/70 text-fuchsia-100'
          }`}
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          {toast.message}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
