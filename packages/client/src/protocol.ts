import type {
  ActionErrorCode,
  CharacterId,
  ClientGameState,
  ExpansionId,
  GameAction,
} from '@umbra-hex/engine';

export interface LobbySeatDTO {
  readonly playerId: string;
  readonly name: string;
  readonly characterId: CharacterId;
  readonly isBot: boolean;
  readonly isHost: boolean;
  readonly connected: boolean;
}

export interface LobbyStateDTO {
  readonly roomCode: string;
  readonly status: 'LOBBY' | 'IN_GAME';
  readonly enabledExpansions: readonly ExpansionId[];
  readonly maxPlayers: number;
  readonly seats: readonly LobbySeatDTO[];
}

export interface SessionAck {
  readonly ok: true;
  readonly roomCode: string;
  readonly playerId: string;
  readonly playerToken: string;
  readonly lobby: LobbyStateDTO;
}

export interface ErrorAck {
  readonly ok: false;
  readonly code: string;
  readonly message: string;
}

export type ActionAck =
  | { readonly ok: true }
  | { readonly ok: false; readonly code: ActionErrorCode | string; readonly message: string };

export interface ClientToServerEvents {
  'room:create': (
    payload: { readonly playerName: string; readonly characterId?: CharacterId },
    cb: (res: SessionAck | ErrorAck) => void,
  ) => void;
  'room:join': (
    payload: { readonly roomCode: string; readonly playerName: string },
    cb: (res: SessionAck | ErrorAck) => void,
  ) => void;
  'room:reconnect': (
    payload: { readonly roomCode: string; readonly playerToken: string },
    cb: (res: SessionAck | ErrorAck) => void,
  ) => void;
  'lobby:selectCharacter': (
    payload: { readonly characterId: CharacterId },
    cb: (res: ActionAck) => void,
  ) => void;
  'lobby:setExpansions': (
    payload: { readonly enabledExpansions: readonly ExpansionId[] },
    cb: (res: ActionAck) => void,
  ) => void;
  'lobby:addBot': (cb: (res: ActionAck) => void) => void;
  'lobby:removeBot': (
    payload: { readonly playerId: string },
    cb: (res: ActionAck) => void,
  ) => void;
  'lobby:startGame': (
    payload: { readonly seed?: number } | undefined,
    cb: (res: ActionAck) => void,
  ) => void;
  'lobby:returnToLobby': (cb: (res: ActionAck) => void) => void;
  'lobby:leaveRoom': (cb: (res: ActionAck) => void) => void;
  'game:action': (
    payload: { readonly action: GameAction },
    cb: (res: ActionAck) => void,
  ) => void;
}

export interface ServerToClientEvents {
  'lobby:state': (lobby: LobbyStateDTO) => void;
  'game:state': (state: ClientGameState) => void;
  'game:error': (payload: { readonly code: string; readonly message: string }) => void;
}
