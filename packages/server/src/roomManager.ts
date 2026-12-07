import crypto from 'node:crypto';
import {
  applyAction,
  CHARACTERS,
  chooseBotAction,
  createInitialGameState,
  getAvailableCharacters,
  getMaxPlayersForExpansions,
  projectStateForPlayer,
} from '@umbra-hex/engine';
import type {
  CharacterId,
  ExpansionId,
  FullGameState,
  GameAction,
} from '@umbra-hex/engine';
import type {
  ActionAck,
  ErrorAck,
  LobbySeatDTO,
  LobbyStateDTO,
  SessionAck,
} from './protocol.js';

export interface RoomManagerOptions {
  readonly counterspellTimeoutMs?: number;
  readonly choiceTimeoutMs?: number;
  readonly botActionDelayMs?: number;
  readonly staleRoomTtlMs?: number;
  readonly cleanupIntervalMs?: number;
  readonly onEmitLobby: (socketId: string, lobby: LobbyStateDTO) => void;
  readonly onEmitGameState: (socketId: string, state: ReturnType<typeof projectStateForPlayer>) => void;
}

interface SeatRecord {
  readonly playerId: string;
  name: string;
  characterId: CharacterId;
  readonly isBot: boolean;
  isHost: boolean;
  readonly token: string;
  socketId: string | null;
}

interface RoomRecord {
  readonly roomCode: string;
  status: 'LOBBY' | 'IN_GAME';
  enabledExpansions: ExpansionId[];
  seats: SeatRecord[];
  gameState: FullGameState | null;
  reactionTimer: ReturnType<typeof setTimeout> | null;
  botTimer: ReturnType<typeof setTimeout> | null;
  emptySince: number | null;
  nextBotSeq: number;
}

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const BOT_NAMES = [
  'Ombra Bot',
  'Runa Bot',
  'Eclissi Bot',
  'Spire Bot',
  'Gelo Bot',
  'Bragia Bot',
  'Nebbia Bot',
  'Vortice Bot',
] as const;
const VALID_CHARACTER_IDS = new Set<string>(CHARACTERS.map((c) => c.id));
const VALID_EXPANSION_IDS = new Set<string>(['ICE_STORM', 'MOLTEN_ROCK']);

function isValidCharacterId(value: unknown): value is CharacterId {
  return typeof value === 'string' && VALID_CHARACTER_IDS.has(value);
}

function isValidExpansionId(value: unknown): value is ExpansionId {
  return typeof value === 'string' && VALID_EXPANSION_IDS.has(value);
}

export class RoomManager {
  private readonly rooms = new Map<string, RoomRecord>();
  private readonly socketToSeat = new Map<string, { roomCode: string; playerId: string }>();
  private readonly counterspellTimeoutMs: number;
  private readonly choiceTimeoutMs: number;
  private readonly botActionDelayMs: number;
  private readonly staleRoomTtlMs: number;
  private readonly cleanupIntervalMs: number;
  private cleanupTimer: ReturnType<typeof setInterval> | null = null;
  private readonly onEmitLobby: RoomManagerOptions['onEmitLobby'];
  private readonly onEmitGameState: RoomManagerOptions['onEmitGameState'];

  constructor(options: RoomManagerOptions) {
    this.counterspellTimeoutMs = options.counterspellTimeoutMs ?? 10_000;
    this.choiceTimeoutMs = options.choiceTimeoutMs ?? 20_000;
    this.botActionDelayMs = options.botActionDelayMs ?? 550;
    this.staleRoomTtlMs = options.staleRoomTtlMs ?? 30 * 60 * 1000;
    this.cleanupIntervalMs = options.cleanupIntervalMs ?? 60_000;
    this.onEmitLobby = options.onEmitLobby;
    this.onEmitGameState = options.onEmitGameState;
    this.startCleanupTimer();
  }

  private hasConnectedHumans(room: RoomRecord): boolean {
    return room.seats.some((s) => !s.isBot && s.socketId !== null);
  }

  private startCleanupTimer(): void {
    if (this.cleanupIntervalMs <= 0) return;
    this.cleanupTimer = setInterval(() => {
      this.cleanupStaleRooms();
    }, this.cleanupIntervalMs);
    if (typeof this.cleanupTimer.unref === 'function') {
      this.cleanupTimer.unref();
    }
  }

  private cleanupStaleRooms(now = Date.now()): void {
    for (const [roomCode, room] of this.rooms.entries()) {
      if (
        room.emptySince !== null &&
        !this.hasConnectedHumans(room) &&
        now - room.emptySince >= this.staleRoomTtlMs
      ) {
        this.clearTimers(room);
        for (const seat of room.seats) {
          if (seat.socketId) {
            this.socketToSeat.delete(seat.socketId);
          }
        }
        this.rooms.delete(roomCode);
      }
    }
  }

  private generateRoomCode(): string {
    for (let attempt = 0; attempt < 100; attempt++) {
      let code = '';
      for (let i = 0; i < 4; i++) {
        code += ROOM_CODE_ALPHABET[crypto.randomInt(ROOM_CODE_ALPHABET.length)]!;
      }
      if (!this.rooms.has(code)) {
        return code;
      }
    }
    throw new Error('Unable to allocate unique room code.');
  }

  private getMaxPlayers(room: RoomRecord): number {
    return getMaxPlayersForExpansions(room.enabledExpansions);
  }

  private pickAvailableCharacter(room: RoomRecord, preferred?: CharacterId): CharacterId | null {
    const available = getAvailableCharacters(room.enabledExpansions);
    const availableSet = new Set(available.map((c) => c.id));
    const taken = new Set(room.seats.map((s) => s.characterId));
    if (preferred && availableSet.has(preferred) && !taken.has(preferred)) {
      return preferred;
    }
    const free = available.find((c) => !taken.has(c.id));
    return free ? free.id : null;
  }

  private toLobbyDTO(room: RoomRecord): LobbyStateDTO {
    const seats: LobbySeatDTO[] = room.seats.map((s) => ({
      playerId: s.playerId,
      name: s.name,
      characterId: s.characterId,
      isBot: s.isBot,
      isHost: s.isHost,
      connected: s.isBot || s.socketId !== null,
    }));
    return {
      roomCode: room.roomCode,
      status: room.status,
      enabledExpansions: [...room.enabledExpansions],
      maxPlayers: this.getMaxPlayers(room),
      seats,
    };
  }

  private broadcastLobby(room: RoomRecord): void {
    const dto = this.toLobbyDTO(room);
    for (const seat of room.seats) {
      if (seat.socketId) {
        this.onEmitLobby(seat.socketId, dto);
      }
    }
  }

  /**
   * STRICT FOG-OF-WAR BROADCAST:
   * Projects FullGameState individually for each connected player socket.
   */
  private broadcastGameState(room: RoomRecord): void {
    if (!room.gameState) return;
    for (const seat of room.seats) {
      if (seat.socketId) {
        const projected = projectStateForPlayer(room.gameState, seat.playerId);
        this.onEmitGameState(seat.socketId, projected);
      }
    }
  }

  private clearTimers(room: RoomRecord): void {
    if (room.reactionTimer) {
      clearTimeout(room.reactionTimer);
      room.reactionTimer = null;
    }
    if (room.botTimer) {
      clearTimeout(room.botTimer);
      room.botTimer = null;
    }
  }

  private getCurrentActorId(state: FullGameState): string | null {
    switch (state.phase) {
      case 'AWAITING_COUNTERSPELL':
        return state.pendingAttack?.pendingResponderIds[0] ?? null;
      case 'AWAITING_CERVO_TRIGGER':
        return state.pendingCervo?.attackerId ?? null;
      case 'AWAITING_COMPANION_CHOICE':
        return state.pendingCompanionChoice?.playerId ?? null;
      case 'PHASE_2':
        return state.turn.activePlayerId;
      case 'GAME_OVER':
        return null;
    }
  }

  private syncTimersAndBots(room: RoomRecord): void {
    this.clearTimers(room);
    const state = room.gameState;
    if (!state || state.phase === 'GAME_OVER') {
      return;
    }

    const now = Date.now();
    // Inject authoritative deadlines for client countdown UI
    if (state.phase === 'AWAITING_COUNTERSPELL' && state.pendingAttack) {
      const expiresAt = now + this.counterspellTimeoutMs;
      room.gameState = {
        ...state,
        pendingAttack: {
          ...state.pendingAttack,
          expiresAt,
        },
      };
      const expectedResponder = state.pendingAttack.pendingResponderIds[0]!;
      room.reactionTimer = setTimeout(() => {
        const cur = room.gameState;
        if (
          cur &&
          cur.phase === 'AWAITING_COUNTERSPELL' &&
          cur.pendingAttack?.pendingResponderIds[0] === expectedResponder
        ) {
          this.applyInternalAction(room, expectedResponder, {
            type: 'RESPOND_COUNTERSPELL',
            counterspellInstanceId: null,
          });
        }
      }, this.counterspellTimeoutMs);
    } else if (state.phase === 'AWAITING_COMPANION_CHOICE' && state.pendingCompanionChoice) {
      const expiresAt = now + this.choiceTimeoutMs;
      room.gameState = {
        ...state,
        pendingCompanionChoice: {
          ...state.pendingCompanionChoice,
          expiresAt,
        },
      };
      const expectedPlayer = state.pendingCompanionChoice.playerId;
      room.reactionTimer = setTimeout(() => {
        const cur = room.gameState;
        if (
          cur &&
          cur.phase === 'AWAITING_COMPANION_CHOICE' &&
          cur.pendingCompanionChoice?.playerId === expectedPlayer &&
          cur.companionPortal[0]
        ) {
          this.applyInternalAction(room, expectedPlayer, {
            type: 'CHOOSE_COMPANION',
            companionInstanceId: cur.companionPortal[0].instanceId,
          });
        }
      }, this.choiceTimeoutMs);
    } else if (state.phase === 'AWAITING_CERVO_TRIGGER' && state.pendingCervo) {
      const expiresAt = now + this.choiceTimeoutMs;
      room.gameState = {
        ...state,
        pendingCervo: {
          ...state.pendingCervo,
          expiresAt,
        },
      };
      const expectedAttacker = state.pendingCervo.attackerId;
      room.reactionTimer = setTimeout(() => {
        const cur = room.gameState;
        if (
          cur &&
          cur.phase === 'AWAITING_CERVO_TRIGGER' &&
          cur.pendingCervo?.attackerId === expectedAttacker
        ) {
          this.applyInternalAction(room, expectedAttacker, {
            type: 'RESOLVE_CERVO_TRIGGER',
            activate: false,
          });
        }
      }, this.choiceTimeoutMs);
    }

    // Re-broadcast so clients receive authoritative expiresAt timestamps
    this.broadcastGameState(room);

    // Schedule bot action if current actor is a bot
    const actorId = this.getCurrentActorId(room.gameState!);
    if (!actorId) return;
    const seat = room.seats.find((s) => s.playerId === actorId);
    if (seat?.isBot) {
      room.botTimer = setTimeout(() => {
        const cur = room.gameState;
        if (!cur || cur.phase === 'GAME_OVER') return;
        const activeBotId = this.getCurrentActorId(cur);
        if (activeBotId !== seat.playerId) return;
        const projected = projectStateForPlayer(cur, seat.playerId);
        const action = chooseBotAction(projected, seat.playerId);
        const res = this.applyInternalAction(room, seat.playerId, action);
        if (!res.ok) {
          // Safe deterministic fallback so a bot can never stall a live room
          const fallback = this.getSafeFallbackAction(cur);
          if (fallback) {
            this.applyInternalAction(room, seat.playerId, fallback);
          }
        }
      }, this.botActionDelayMs);
    }
  }

  private getSafeFallbackAction(state: FullGameState): GameAction | null {
    switch (state.phase) {
      case 'AWAITING_COUNTERSPELL':
        return { type: 'RESPOND_COUNTERSPELL', counterspellInstanceId: null };
      case 'AWAITING_CERVO_TRIGGER':
        return { type: 'RESOLVE_CERVO_TRIGGER', activate: false };
      case 'AWAITING_COMPANION_CHOICE': {
        const first = state.companionPortal[0];
        return first
          ? { type: 'CHOOSE_COMPANION', companionInstanceId: first.instanceId }
          : null;
      }
      case 'PHASE_2':
        return { type: 'END_PHASE_2' };
      case 'GAME_OVER':
        return null;
    }
  }

  private applyInternalAction(
    room: RoomRecord,
    playerId: string,
    action: GameAction,
  ): ActionAck {
    if (!room.gameState) {
      return { ok: false, code: 'NO_GAME', message: 'La partita non è ancora iniziata.' };
    }
    const res = applyAction(room.gameState, playerId, action);
    if (!res.ok) {
      return { ok: false, code: res.code, message: res.message };
    }
    room.gameState = res.state;
    this.syncTimersAndBots(room);
    if (room.gameState.phase === 'GAME_OVER') {
      this.broadcastGameState(room);
    }
    return { ok: true };
  }

  public createRoom(
    socketId: string,
    rawPlayerName: string,
    preferredCharacterId?: CharacterId,
  ): SessionAck | ErrorAck {
    if (preferredCharacterId !== undefined && !isValidCharacterId(preferredCharacterId)) {
      return {
        ok: false,
        code: 'INVALID_CHARACTER',
        message: 'Personaggio selezionato non valido.',
      };
    }
    const playerName = rawPlayerName.trim().slice(0, 20) || 'Evocatore 1';
    this.detachSocket(socketId);

    const roomCode = this.generateRoomCode();
    const playerId = `p-${crypto.randomUUID().slice(0, 8)}`;
    const token = crypto.randomUUID();
    const baseCharacterIds = new Set(getAvailableCharacters([]).map((c) => c.id));
    const characterId: CharacterId =
      preferredCharacterId && baseCharacterIds.has(preferredCharacterId)
        ? preferredCharacterId
        : 'FRILL';

    const room: RoomRecord = {
      roomCode,
      status: 'LOBBY',
      enabledExpansions: [],
      seats: [
        {
          playerId,
          name: playerName,
          characterId,
          isBot: false,
          isHost: true,
          token,
          socketId,
        },
      ],
      gameState: null,
      reactionTimer: null,
      botTimer: null,
      emptySince: null,
      nextBotSeq: 1,
    };

    this.rooms.set(roomCode, room);
    this.socketToSeat.set(socketId, { roomCode, playerId });
    this.broadcastLobby(room);

    return {
      ok: true,
      roomCode,
      playerId,
      playerToken: token,
      lobby: this.toLobbyDTO(room),
    };
  }

  public joinRoom(
    socketId: string,
    rawRoomCode: string,
    rawPlayerName: string,
  ): SessionAck | ErrorAck {
    const roomCode = rawRoomCode.trim().toUpperCase();
    const room = this.rooms.get(roomCode);
    if (!room) {
      return { ok: false, code: 'ROOM_NOT_FOUND', message: `Stanza ${roomCode} non trovata.` };
    }
    if (room.status !== 'LOBBY') {
      return { ok: false, code: 'GAME_IN_PROGRESS', message: 'La partita è già in corso.' };
    }
    const maxPlayers = this.getMaxPlayers(room);
    if (room.seats.length >= maxPlayers) {
      return {
        ok: false,
        code: 'ROOM_FULL',
        message: `La stanza è piena (massimo ${maxPlayers} giocatori).`,
      };
    }

    const characterId = this.pickAvailableCharacter(room);
    if (!characterId) {
      return { ok: false, code: 'ROOM_FULL', message: 'Nessun personaggio disponibile.' };
    }

    this.detachSocket(socketId);
    const playerName = rawPlayerName.trim().slice(0, 20) || `Evocatore ${room.seats.length + 1}`;
    const playerId = `p-${crypto.randomUUID().slice(0, 8)}`;
    const token = crypto.randomUUID();

    room.seats.push({
      playerId,
      name: playerName,
      characterId,
      isBot: false,
      isHost: false,
      token,
      socketId,
    });
    room.emptySince = null;
    this.socketToSeat.set(socketId, { roomCode, playerId });
    this.broadcastLobby(room);

    return {
      ok: true,
      roomCode,
      playerId,
      playerToken: token,
      lobby: this.toLobbyDTO(room),
    };
  }

  public reconnectSeat(
    socketId: string,
    rawRoomCode: string,
    playerToken: string,
  ): SessionAck | ErrorAck {
    const roomCode = rawRoomCode.trim().toUpperCase();
    const room = this.rooms.get(roomCode);
    if (!room) {
      return { ok: false, code: 'ROOM_NOT_FOUND', message: 'Stanza non trovata.' };
    }
    const seat = room.seats.find((s) => !s.isBot && s.token === playerToken);
    if (!seat) {
      return { ok: false, code: 'INVALID_TOKEN', message: 'Token di sessione non valido.' };
    }

    if (seat.socketId && seat.socketId !== socketId) {
      this.socketToSeat.delete(seat.socketId);
    }
    this.detachSocket(socketId);

    seat.socketId = socketId;
    room.emptySince = null;
    this.socketToSeat.set(socketId, { roomCode, playerId: seat.playerId });
    this.broadcastLobby(room);

    if (room.gameState) {
      this.onEmitGameState(socketId, projectStateForPlayer(room.gameState, seat.playerId));
    }

    return {
      ok: true,
      roomCode,
      playerId: seat.playerId,
      playerToken: seat.token,
      lobby: this.toLobbyDTO(room),
    };
  }

  public selectCharacter(socketId: string, characterId: CharacterId): ActionAck {
    if (!isValidCharacterId(characterId)) {
      return {
        ok: false,
        code: 'INVALID_CHARACTER',
        message: 'Personaggio selezionato non valido.',
      };
    }
    const ctx = this.resolveSocketContext(socketId);
    if (!ctx) {
      return { ok: false, code: 'NOT_IN_ROOM', message: 'Non sei connesso a nessuna stanza.' };
    }
    const { room, seat } = ctx;
    if (room.status !== 'LOBBY') {
      return { ok: false, code: 'GAME_IN_PROGRESS', message: 'Non puoi cambiare personaggio a partita iniziata.' };
    }
    const availableChars = getAvailableCharacters(room.enabledExpansions);
    if (!availableChars.some((c) => c.id === characterId)) {
      return {
        ok: false,
        code: 'CHARACTER_LOCKED',
        message: "Questo personaggio richiede un'espansione non attiva.",
      };
    }
    const alreadyTaken = room.seats.some(
      (s) => s.playerId !== seat.playerId && s.characterId === characterId,
    );
    if (alreadyTaken) {
      return { ok: false, code: 'CHARACTER_TAKEN', message: 'Questo personaggio è già stato scelto.' };
    }
    seat.characterId = characterId;
    this.broadcastLobby(room);
    return { ok: true };
  }

  public setExpansions(socketId: string, rawExpansions: readonly unknown[]): ActionAck {
    const ctx = this.resolveSocketContext(socketId);
    if (!ctx) {
      return { ok: false, code: 'NOT_IN_ROOM', message: 'Non sei connesso a nessuna stanza.' };
    }
    const { room, seat } = ctx;
    if (!seat.isHost) {
      return { ok: false, code: 'HOST_ONLY', message: "Solo l'host può configurare le espansioni." };
    }
    if (room.status !== 'LOBBY') {
      return {
        ok: false,
        code: 'GAME_IN_PROGRESS',
        message: 'Non puoi modificare le espansioni a partita iniziata.',
      };
    }
    if (!Array.isArray(rawExpansions)) {
      return { ok: false, code: 'INVALID_EXPANSION', message: 'Elenco espansioni non valido.' };
    }

    const nextExpansions: ExpansionId[] = [];
    for (const item of rawExpansions) {
      if (!isValidExpansionId(item)) {
        return { ok: false, code: 'INVALID_EXPANSION', message: 'Espansione non valida.' };
      }
      if (!nextExpansions.includes(item)) {
        nextExpansions.push(item);
      }
    }

    const newMaxPlayers = getMaxPlayersForExpansions(nextExpansions);
    const humanCount = room.seats.filter((s) => !s.isBot).length;
    if (humanCount > newMaxPlayers) {
      return {
        ok: false,
        code: 'TOO_MANY_HUMANS',
        message: 'Troppi giocatori umani connessi per disattivare questa espansione.',
      };
    }

    // Safely remove excess bot seats from the end first
    if (room.seats.length > newMaxPlayers) {
      const keptSeats = [...room.seats];
      for (let i = keptSeats.length - 1; i >= 0 && keptSeats.length > newMaxPlayers; i--) {
        if (keptSeats[i]!.isBot) {
          keptSeats.splice(i, 1);
        }
      }
      room.seats = keptSeats;
    }

    room.enabledExpansions = nextExpansions;

    // Reassign any seat whose selected character is no longer unlocked
    const allowedIds = new Set(getAvailableCharacters(nextExpansions).map((c) => c.id));
    const takenValid = new Set(
      room.seats.filter((s) => allowedIds.has(s.characterId)).map((s) => s.characterId),
    );
    for (const s of room.seats) {
      if (!allowedIds.has(s.characterId)) {
        const replacement = getAvailableCharacters(nextExpansions).find(
          (c) => !takenValid.has(c.id),
        );
        if (replacement) {
          s.characterId = replacement.id;
          takenValid.add(replacement.id);
        }
      }
    }

    this.broadcastLobby(room);
    return { ok: true };
  }

  public addBot(socketId: string): ActionAck {
    const ctx = this.resolveSocketContext(socketId);
    if (!ctx) {
      return { ok: false, code: 'NOT_IN_ROOM', message: 'Non sei connesso a nessuna stanza.' };
    }
    const { room, seat } = ctx;
    if (!seat.isHost) {
      return { ok: false, code: 'HOST_ONLY', message: 'Solo l\'host può aggiungere bot.' };
    }
    if (room.status !== 'LOBBY') {
      return { ok: false, code: 'GAME_IN_PROGRESS', message: 'La partita è già in corso.' };
    }
    const maxPlayers = this.getMaxPlayers(room);
    if (room.seats.length >= maxPlayers) {
      return {
        ok: false,
        code: 'ROOM_FULL',
        message: `Massimo ${maxPlayers} giocatori per stanza.`,
      };
    }
    const characterId = this.pickAvailableCharacter(room);
    if (!characterId) {
      return { ok: false, code: 'ROOM_FULL', message: 'Nessun personaggio disponibile.' };
    }
    const botIndex = room.nextBotSeq++;
    const botName = BOT_NAMES[(botIndex - 1) % BOT_NAMES.length]!;
    room.seats.push({
      playerId: `bot-${botIndex}-${crypto.randomUUID().slice(0, 4)}`,
      name: botName,
      characterId,
      isBot: true,
      isHost: false,
      token: `bot-token-${botIndex}`,
      socketId: null,
    });
    this.broadcastLobby(room);
    return { ok: true };
  }

  public removeBot(socketId: string, botPlayerId: string): ActionAck {
    const ctx = this.resolveSocketContext(socketId);
    if (!ctx) {
      return { ok: false, code: 'NOT_IN_ROOM', message: 'Non sei connesso a nessuna stanza.' };
    }
    const { room, seat } = ctx;
    if (!seat.isHost) {
      return { ok: false, code: 'HOST_ONLY', message: 'Solo l\'host può rimuovere bot.' };
    }
    if (room.status !== 'LOBBY') {
      return { ok: false, code: 'GAME_IN_PROGRESS', message: 'La partita è già in corso.' };
    }
    const target = room.seats.find((s) => s.playerId === botPlayerId && s.isBot);
    if (!target) {
      return { ok: false, code: 'BOT_NOT_FOUND', message: 'Bot non trovato.' };
    }
    room.seats = room.seats.filter((s) => s.playerId !== botPlayerId);
    this.broadcastLobby(room);
    return { ok: true };
  }

  public startGame(socketId: string, explicitSeed?: number): ActionAck {
    const ctx = this.resolveSocketContext(socketId);
    if (!ctx) {
      return { ok: false, code: 'NOT_IN_ROOM', message: 'Non sei connesso a nessuna stanza.' };
    }
    const { room, seat } = ctx;
    if (!seat.isHost) {
      return { ok: false, code: 'HOST_ONLY', message: 'Solo l\'host può avviare la partita.' };
    }
    if (room.status !== 'LOBBY') {
      return { ok: false, code: 'GAME_IN_PROGRESS', message: 'La partita è già iniziata.' };
    }
    if (room.seats.length < 2) {
      return { ok: false, code: 'MIN_PLAYERS', message: 'Servono almeno 2 giocatori (o bot) per iniziare.' };
    }

    const seed = explicitSeed ?? crypto.randomInt(1, 0x7fffffff);
    room.gameState = createInitialGameState({
      seed,
      enabledExpansions: room.enabledExpansions,
      players: room.seats.map((s) => ({
        id: s.playerId,
        name: s.name,
        characterId: s.characterId,
        isBot: s.isBot,
      })),
    });
    room.status = 'IN_GAME';
    this.broadcastLobby(room);
    this.syncTimersAndBots(room);
    return { ok: true };
  }

  public returnToLobby(socketId: string): ActionAck {
    const ctx = this.resolveSocketContext(socketId);
    if (!ctx) {
      return { ok: false, code: 'NOT_IN_ROOM', message: 'Non sei connesso a nessuna stanza.' };
    }
    const { room, seat } = ctx;
    if (!seat.isHost) {
      return { ok: false, code: 'HOST_ONLY', message: 'Solo l\'host può riportare la stanza in lobby.' };
    }
    this.clearTimers(room);
    room.status = 'LOBBY';
    room.gameState = null;
    this.broadcastLobby(room);
    return { ok: true };
  }

  public leaveRoom(socketId: string): ActionAck {
    const ctx = this.resolveSocketContext(socketId);
    if (!ctx) {
      return { ok: false, code: 'NOT_IN_ROOM', message: 'Non sei connesso a nessuna stanza.' };
    }
    const { room, seat } = ctx;
    this.socketToSeat.delete(socketId);

    if (room.status === 'LOBBY') {
      room.seats = room.seats.filter((s) => s.playerId !== seat.playerId);
      const remainingHumans = room.seats.filter((s) => !s.isBot);
      if (remainingHumans.length === 0) {
        this.clearTimers(room);
        this.rooms.delete(room.roomCode);
        return { ok: true };
      }
      if (seat.isHost) {
        const nextHost =
          remainingHumans.find((s) => s.socketId !== null) ?? remainingHumans[0]!;
        nextHost.isHost = true;
      }
      if (!this.hasConnectedHumans(room) && room.emptySince === null) {
        room.emptySince = Date.now();
      }
      this.broadcastLobby(room);
      return { ok: true };
    }

    // In-game leave detaches the socket; if no connected humans remain, clean up empty room
    seat.socketId = null;
    const connectedHumans = room.seats.filter((s) => !s.isBot && s.socketId !== null);
    if (connectedHumans.length === 0) {
      this.clearTimers(room);
      this.rooms.delete(room.roomCode);
      return { ok: true };
    }
    if (seat.isHost) {
      seat.isHost = false;
      connectedHumans[0]!.isHost = true;
    }
    this.broadcastLobby(room);
    return { ok: true };
  }

  public handleGameAction(socketId: string, action: GameAction): ActionAck {
    const ctx = this.resolveSocketContext(socketId);
    if (!ctx) {
      return { ok: false, code: 'NOT_IN_ROOM', message: 'Non sei connesso a nessuna stanza.' };
    }
    return this.applyInternalAction(ctx.room, ctx.seat.playerId, action);
  }

  public handleDisconnect(socketId: string): void {
    this.detachSocket(socketId);
  }

  private detachSocket(socketId: string): void {
    const binding = this.socketToSeat.get(socketId);
    if (!binding) return;
    this.socketToSeat.delete(socketId);
    const room = this.rooms.get(binding.roomCode);
    if (!room) return;
    const seat = room.seats.find((s) => s.playerId === binding.playerId);
    if (seat && seat.socketId === socketId) {
      seat.socketId = null;
      if (!this.hasConnectedHumans(room) && room.emptySince === null) {
        room.emptySince = Date.now();
      }
      this.broadcastLobby(room);
    }
  }

  private resolveSocketContext(
    socketId: string,
  ): { readonly room: RoomRecord; readonly seat: SeatRecord } | null {
    const binding = this.socketToSeat.get(socketId);
    if (!binding) return null;
    const room = this.rooms.get(binding.roomCode);
    if (!room) return null;
    const seat = room.seats.find((s) => s.playerId === binding.playerId);
    if (!seat) return null;
    return { room, seat };
  }

  /**
   * Exposed strictly for server integration tests to inspect/seed room state.
   */
  public _getRoomStateForTest(roomCode: string): FullGameState | null {
    return this.rooms.get(roomCode.toUpperCase())?.gameState ?? null;
  }

  public _setRoomStateForTest(roomCode: string, state: FullGameState): void {
    const room = this.rooms.get(roomCode.toUpperCase());
    if (!room) return;
    room.gameState = state;
    this.syncTimersAndBots(room);
  }

  public dispose(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = null;
    }
    for (const room of this.rooms.values()) {
      this.clearTimers(room);
    }
    this.rooms.clear();
    this.socketToSeat.clear();
  }
}
