import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { CharacterId, ClientGameState, ExpansionId, GameAction } from '@umbra-hex/engine';
import type {
  ActionAck,
  ClientToServerEvents,
  ErrorAck,
  LobbyStateDTO,
  ServerToClientEvents,
  SessionAck,
} from '../protocol';

type TypedSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

const SESSION_KEY = 'umbra_hex_session_v1';

interface StoredSession {
  roomCode: string;
  playerId: string;
  playerToken: string;
}

function parseStoredSession(raw: string | null): StoredSession | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredSession>;
    if (parsed.roomCode && parsed.playerId && parsed.playerToken) {
      return parsed as StoredSession;
    }
    return null;
  } catch {
    return null;
  }
}

function hasRoomInviteQueryParam(): boolean {
  try {
    return Boolean(new URLSearchParams(window.location.search).get('room')?.trim());
  } catch {
    return false;
  }
}

function readStoredSession(): StoredSession | null {
  try {
    const tabSession = parseStoredSession(sessionStorage.getItem(SESSION_KEY));
    if (tabSession) return tabSession;
  } catch {
    // Ignore storage errors in private contexts
  }

  if (hasRoomInviteQueryParam()) {
    return null;
  }

  try {
    return parseStoredSession(localStorage.getItem(SESSION_KEY));
  } catch {
    return null;
  }
}

function saveStoredSession(session: StoredSession | null): void {
  const serialized = session ? JSON.stringify(session) : null;
  try {
    if (serialized === null) {
      sessionStorage.removeItem(SESSION_KEY);
    } else {
      sessionStorage.setItem(SESSION_KEY, serialized);
    }
  } catch {
    // Ignore storage errors in private contexts
  }
  try {
    if (serialized === null) {
      localStorage.removeItem(SESSION_KEY);
    } else {
      localStorage.setItem(SESSION_KEY, serialized);
    }
  } catch {
    // Ignore storage errors in private contexts
  }
}

export interface ToastNotice {
  readonly id: number;
  readonly kind: 'error' | 'info';
  readonly message: string;
}

export function useGameSocket() {
  const socketRef = useRef<TypedSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const [hasEverConnected, setHasEverConnected] = useState(false);
  const [session, setSession] = useState<StoredSession | null>(() => readStoredSession());
  const [lobby, setLobby] = useState<LobbyStateDTO | null>(null);
  const [gameState, setGameState] = useState<ClientGameState | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const toastSeqRef = useRef(1);

  const reconnecting = hasEverConnected && !connected;

  const pushToast = useCallback((kind: 'error' | 'info', message: string) => {
    const id = toastSeqRef.current++;
    setToast({ id, kind, message });
    setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3600);
  }, []);

  useEffect(() => {
    const serverUrl =
      (import.meta.env.VITE_SERVER_URL as string | undefined) || undefined;
    const socket: TypedSocket = io(serverUrl, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      setHasEverConnected(true);
      const saved = readStoredSession();
      if (saved) {
        socket.emit(
          'room:reconnect',
          { roomCode: saved.roomCode, playerToken: saved.playerToken },
          (res) => {
            if (res.ok) {
              const nextSess: StoredSession = {
                roomCode: res.roomCode,
                playerId: res.playerId,
                playerToken: res.playerToken,
              };
              saveStoredSession(nextSess);
              setSession(nextSess);
              setLobby(res.lobby);
            } else {
              saveStoredSession(null);
              setSession(null);
              setLobby(null);
              setGameState(null);
            }
          },
        );
      }
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('lobby:state', (nextLobby) => {
      setLobby(nextLobby);
      if (nextLobby.status === 'LOBBY') {
        setGameState(null);
      }
    });

    socket.on('game:state', (nextState) => {
      setGameState(nextState);
    });

    socket.on('game:error', (err) => {
      pushToast('error', err.message);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [pushToast]);

  const createRoom = useCallback(
    (playerName: string, characterId?: CharacterId): Promise<SessionAck | ErrorAck> =>
      new Promise((resolve) => {
        const sock = socketRef.current;
        if (!sock) {
          resolve({ ok: false, code: 'NO_SOCKET', message: 'Connessione al server assente.' });
          return;
        }
        sock.emit('room:create', { playerName, characterId }, (res) => {
          if (res.ok) {
            const nextSess = {
              roomCode: res.roomCode,
              playerId: res.playerId,
              playerToken: res.playerToken,
            };
            saveStoredSession(nextSess);
            setSession(nextSess);
            setLobby(res.lobby);
          } else {
            pushToast('error', res.message);
          }
          resolve(res);
        });
      }),
    [pushToast],
  );

  const joinRoom = useCallback(
    (roomCode: string, playerName: string): Promise<SessionAck | ErrorAck> =>
      new Promise((resolve) => {
        const sock = socketRef.current;
        if (!sock) {
          resolve({ ok: false, code: 'NO_SOCKET', message: 'Connessione al server assente.' });
          return;
        }
        sock.emit('room:join', { roomCode, playerName }, (res) => {
          if (res.ok) {
            const nextSess = {
              roomCode: res.roomCode,
              playerId: res.playerId,
              playerToken: res.playerToken,
            };
            saveStoredSession(nextSess);
            setSession(nextSess);
            setLobby(res.lobby);
          } else {
            pushToast('error', res.message);
          }
          resolve(res);
        });
      }),
    [pushToast],
  );

  const selectCharacter = useCallback(
    (characterId: CharacterId) => {
      socketRef.current?.emit('lobby:selectCharacter', { characterId }, (res) => {
        if (!res.ok) pushToast('error', res.message);
      });
    },
    [pushToast],
  );

  const setExpansions = useCallback(
    (enabledExpansions: readonly ExpansionId[]) => {
      socketRef.current?.emit('lobby:setExpansions', { enabledExpansions }, (res) => {
        if (!res.ok) pushToast('error', res.message);
      });
    },
    [pushToast],
  );

  const addBot = useCallback(() => {
    socketRef.current?.emit('lobby:addBot', (res) => {
      if (!res.ok) pushToast('error', res.message);
    });
  }, [pushToast]);

  const removeBot = useCallback(
    (playerId: string) => {
      socketRef.current?.emit('lobby:removeBot', { playerId }, (res) => {
        if (!res.ok) pushToast('error', res.message);
      });
    },
    [pushToast],
  );

  const startGame = useCallback(
    (seed?: number) => {
      socketRef.current?.emit('lobby:startGame', seed ? { seed } : undefined, (res) => {
        if (!res.ok) pushToast('error', res.message);
      });
    },
    [pushToast],
  );

  const returnToLobby = useCallback(() => {
    socketRef.current?.emit('lobby:returnToLobby', (res) => {
      if (!res.ok) pushToast('error', res.message);
    });
  }, [pushToast]);

  const leaveRoomLocal = useCallback(() => {
    socketRef.current?.emit('lobby:leaveRoom', () => undefined);
    saveStoredSession(null);
    setSession(null);
    setLobby(null);
    setGameState(null);
  }, []);

  const dispatchAction = useCallback(
    (action: GameAction): Promise<ActionAck> =>
      new Promise((resolve) => {
        const sock = socketRef.current;
        if (!sock) {
          resolve({ ok: false, code: 'NO_SOCKET', message: 'Connessione al server assente.' });
          return;
        }
        sock.emit('game:action', { action }, (res) => {
          if (!res.ok) {
            pushToast('error', res.message);
          }
          resolve(res);
        });
      }),
    [pushToast],
  );

  return {
    connected,
    hasEverConnected,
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
  };
}
