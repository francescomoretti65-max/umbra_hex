import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express, { type Express } from 'express';
import { Server } from 'socket.io';
import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from './protocol.js';
import { RoomManager } from './roomManager.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface ServerConfig {
  readonly counterspellTimeoutMs?: number;
  readonly choiceTimeoutMs?: number;
  readonly botActionDelayMs?: number;
  readonly staleRoomTtlMs?: number;
  readonly cleanupIntervalMs?: number;
  readonly corsOrigin?: string | boolean;
  readonly host?: string;
  /** Override path to built client static directory (defaults to packages/client/dist). */
  readonly clientDistDir?: string;
  /** Disable static client serving (useful for isolated API-only tests). */
  readonly serveClient?: boolean;
}

export interface UmbraHexServer {
  readonly app: Express;
  readonly httpServer: http.Server;
  readonly io: Server<ClientToServerEvents, ServerToClientEvents>;
  readonly roomManager: RoomManager;
  readonly clientDistDir: string | null;
  readonly listen: (port: number, host?: string) => Promise<number>;
  readonly close: () => Promise<void>;
}

function resolveClientDistDir(explicitDir?: string): string | null {
  const candidates = [
    explicitDir,
    process.env.CLIENT_DIST_DIR,
    path.resolve(__dirname, '../../client/dist'),
  ].filter((p): p is string => Boolean(p));

  for (const dir of candidates) {
    const indexPath = path.join(dir, 'index.html');
    if (fs.existsSync(indexPath)) {
      return dir;
    }
  }
  return null;
}

export function createUmbraHexServer(config: ServerConfig = {}): UmbraHexServer {
  const app = express();
  app.set('trust proxy', 1);
  app.use(cors({ origin: config.corsOrigin ?? true }));
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ ok: true, service: 'umbra-hex-server' });
  });

  const shouldServeClient = config.serveClient ?? true;
  const clientDistDir = shouldServeClient ? resolveClientDistDir(config.clientDistDir) : null;

  if (clientDistDir) {
    app.use(
      express.static(clientDistDir, {
        index: 'index.html',
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      }),
    );

    // Express 5 safe SPA fallback: serve index.html for all GET routes except /socket.io and /health
    app.get(/^(?!\/(?:socket\.io|health)(?:\/|$)).*/, (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(clientDistDir, 'index.html'));
    });
  }

  const httpServer = http.createServer(app);
  const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
    cors: {
      origin: config.corsOrigin ?? true,
      methods: ['GET', 'POST'],
    },
    transports: ['websocket', 'polling'],
    pingTimeout: 25_000,
    pingInterval: 10_000,
  });

  const roomManager = new RoomManager({
    counterspellTimeoutMs: config.counterspellTimeoutMs,
    choiceTimeoutMs: config.choiceTimeoutMs,
    botActionDelayMs: config.botActionDelayMs,
    staleRoomTtlMs: config.staleRoomTtlMs,
    cleanupIntervalMs: config.cleanupIntervalMs,
    onEmitLobby: (socketId, lobby) => {
      io.to(socketId).emit('lobby:state', lobby);
    },
    onEmitGameState: (socketId, state) => {
      io.to(socketId).emit('game:state', state);
    },
  });

  io.on('connection', (socket) => {
    socket.on('room:create', (payload, cb) => {
      const res = roomManager.createRoom(
        socket.id,
        payload?.playerName ?? '',
        payload?.characterId,
      );
      if (typeof cb === 'function') cb(res);
    });

    socket.on('room:join', (payload, cb) => {
      const res = roomManager.joinRoom(
        socket.id,
        payload?.roomCode ?? '',
        payload?.playerName ?? '',
      );
      if (typeof cb === 'function') cb(res);
    });

    socket.on('room:reconnect', (payload, cb) => {
      const res = roomManager.reconnectSeat(
        socket.id,
        payload?.roomCode ?? '',
        payload?.playerToken ?? '',
      );
      if (typeof cb === 'function') cb(res);
    });

    socket.on('lobby:selectCharacter', (payload, cb) => {
      const res = roomManager.selectCharacter(socket.id, payload?.characterId);
      if (typeof cb === 'function') cb(res);
    });

    socket.on('lobby:setExpansions', (payload, cb) => {
      const res = roomManager.setExpansions(socket.id, payload?.enabledExpansions ?? []);
      if (typeof cb === 'function') cb(res);
    });

    socket.on('lobby:addBot', (cb) => {
      const res = roomManager.addBot(socket.id);
      if (typeof cb === 'function') cb(res);
    });

    socket.on('lobby:removeBot', (payload, cb) => {
      const res = roomManager.removeBot(socket.id, payload?.playerId ?? '');
      if (typeof cb === 'function') cb(res);
    });

    socket.on('lobby:startGame', (payload, cb) => {
      const res = roomManager.startGame(socket.id, payload?.seed);
      if (typeof cb === 'function') cb(res);
    });

    socket.on('lobby:returnToLobby', (cb) => {
      const res = roomManager.returnToLobby(socket.id);
      if (typeof cb === 'function') cb(res);
    });

    socket.on('lobby:leaveRoom', (cb) => {
      const res = roomManager.leaveRoom(socket.id);
      if (typeof cb === 'function') cb(res);
    });

    socket.on('game:action', (payload, cb) => {
      if (!payload || !payload.action || typeof payload.action.type !== 'string') {
        const err = { ok: false as const, code: 'MALFORMED_ACTION', message: 'Azione non valida.' };
        if (typeof cb === 'function') cb(err);
        return;
      }
      const res = roomManager.handleGameAction(socket.id, payload.action);
      if (!res.ok) {
        socket.emit('game:error', { code: res.code, message: res.message });
      }
      if (typeof cb === 'function') cb(res);
    });

    socket.on('disconnect', () => {
      roomManager.handleDisconnect(socket.id);
    });
  });

  const listen = (port: number, host = config.host ?? '0.0.0.0'): Promise<number> =>
    new Promise((resolve) => {
      httpServer.listen(port, host, () => {
        const addr = httpServer.address();
        const boundPort = typeof addr === 'object' && addr ? addr.port : port;
        resolve(boundPort);
      });
    });

  const close = async (): Promise<void> => {
    roomManager.dispose();
    await new Promise<void>((resolve) => {
      io.close(() => resolve());
    });
  };

  return { app, httpServer, io, roomManager, clientDistDir, listen, close };
}
