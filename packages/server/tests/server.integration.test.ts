import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { io as ioc, type Socket } from 'socket.io-client';
import type { ClientGameState } from '@umbra-hex/engine';
import type {
  ActionAck,
  ClientToServerEvents,
  ErrorAck,
  ServerToClientEvents,
  SessionAck,
} from '../src/protocol.js';
import { createUmbraHexServer } from '../src/server.js';

type TestSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

function waitForEvent<T>(socket: TestSocket, event: keyof ServerToClientEvents, predicate?: (payload: T) => boolean): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(event as never, handler as never);
      reject(new Error(`Timed out waiting for event "${String(event)}"`));
    }, 5000);
    const handler = (payload: T) => {
      if (!predicate || predicate(payload)) {
        clearTimeout(timer);
        socket.off(event as never, handler as never);
        resolve(payload);
      }
    };
    socket.on(event as never, handler as never);
  });
}

describe('Authoritative Multiplayer Server (Socket.IO)', () => {
  const servers: ReturnType<typeof createUmbraHexServer>[] = [];
  const sockets: TestSocket[] = [];

  afterEach(async () => {
    for (const s of sockets) {
      s.disconnect();
    }
    sockets.length = 0;
    for (const srv of servers) {
      await srv.close();
    }
    servers.length = 0;
  });

  async function bootServer(opts?: Parameters<typeof createUmbraHexServer>[0]) {
    const srv = createUmbraHexServer({
      counterspellTimeoutMs: 250,
      choiceTimeoutMs: 250,
      botActionDelayMs: 10,
      ...opts,
    });
    servers.push(srv);
    const port = await srv.listen(0);
    return { srv, url: `http://127.0.0.1:${port}` };
  }

  function connectClient(url: string): Promise<TestSocket> {
    return new Promise((resolve, reject) => {
      const sock: TestSocket = ioc(url, {
        transports: ['websocket'],
        forceNew: true,
      });
      sockets.push(sock);
      sock.once('connect', () => resolve(sock));
      sock.once('connect_error', reject);
    });
  }

  it('manages room lobby, rejects out-of-turn actions, enforces wire Fog of War, reconnects, and auto-passes timed-out Counterspells', async () => {
    const { srv, url } = await bootServer({ counterspellTimeoutMs: 200 });
    const s1 = await connectClient(url);
    const s2 = await connectClient(url);

    // 1. Create room & join by 4-char code
    const created = await new Promise<SessionAck | ErrorAck>((res) =>
      s1.emit('room:create', { playerName: 'Alice', characterId: 'FRILL' }, res),
    );
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect(created.roomCode).toMatch(/^[A-Z2-9]{4}$/);

    const joined = await new Promise<SessionAck | ErrorAck>((res) =>
      s2.emit('room:join', { roomCode: created.roomCode, playerName: 'Bob' }, res),
    );
    expect(joined.ok).toBe(true);
    if (!joined.ok) return;

    // 2. Start match & capture initial projected states
    const p1StatePromise = waitForEvent<ClientGameState>(s1, 'game:state');
    const p2StatePromise = waitForEvent<ClientGameState>(s2, 'game:state');
    const started = await new Promise<ActionAck>((res) =>
      s1.emit('lobby:startGame', { seed: 77 }, res),
    );
    expect(started.ok).toBe(true);

    const [p1Initial, p2Initial] = await Promise.all([p1StatePromise, p2StatePromise]);
    expect(p1Initial.selfPlayerId).toBe(created.playerId);
    expect(p2Initial.selfPlayerId).toBe(joined.playerId);

    // 3. Out-of-turn action from s2 rejected cleanly
    const outOfTurn = await new Promise<ActionAck>((res) =>
      s2.emit('game:action', { action: { type: 'END_PHASE_2' } }, res),
    );
    expect(outOfTurn.ok).toBe(false);
    if (!outOfTurn.ok) expect(outOfTurn.code).toBe('NOT_YOUR_TURN');

    // 4. Inject Counterspells and trigger Attack Spell to verify wire Fog-of-War & 200ms auto-pass timeout
    const rawState = srv.roomManager._getRoomStateForTest(created.roomCode)!;
    const seededState = {
      ...rawState,
      players: rawState.players.map((p) => {
        if (p.id === created.playerId) {
          return {
            ...p,
            hexId: 'LAGUNA_BOLLA' as const,
            spellBook: [
              { instanceId: 'sp-fronde', cardId: 'ATK_FRONDE_FATALI' },
              { instanceId: 'p1-secret-ctr', cardId: 'CTR_CUPOLA_PROTETTIVA' },
            ],
          };
        }
        return {
          ...p,
          hexId: 'LAGUNA_BOLLA' as const,
          spellBook: [
            { instanceId: 'p2-secret-ctr', cardId: 'CTR_SCUDO_RIFLETTENTE' },
          ],
        };
      }),
    };

    const s1UpdatedP = waitForEvent<ClientGameState>(s1, 'game:state');
    const s2UpdatedP = waitForEvent<ClientGameState>(s2, 'game:state');
    srv.roomManager._setRoomStateForTest(created.roomCode, seededState);
    const [s1View, s2View] = await Promise.all([s1UpdatedP, s2UpdatedP]);

    // STRICT FOG-OF-WAR WIRE CHECK:
    expect(JSON.stringify(s1View)).not.toContain('CTR_SCUDO_RIFLETTENTE');
    expect(JSON.stringify(s1View)).not.toContain('rngState');
    expect(JSON.stringify(s2View)).not.toContain('CTR_CUPOLA_PROTETTIVA');
    expect(s1View.players[0]!.spellBook.some((c) => !c.hidden && c.cardId === 'CTR_CUPOLA_PROTETTIVA')).toBe(true);
    expect(s1View.players[1]!.spellBook.some((c) => c.hidden && c.instanceId === 'p2-secret-ctr')).toBe(true);

    // 5. Cast Attack Spell -> enters AWAITING_COUNTERSPELL with expiresAt -> wait for 200ms server auto-pass!
    const reactionWindowP = waitForEvent<ClientGameState>(
      s2,
      'game:state',
      (st) => st.phase === 'AWAITING_COUNTERSPELL',
    );
    const resolvedAfterTimeoutP = waitForEvent<ClientGameState>(
      s1,
      'game:state',
      (st) => st.phase === 'PHASE_2' && st.players[1]!.hp === 16,
    );

    const castAck = await new Promise<ActionAck>((res) =>
      s1.emit(
        'game:action',
        {
          action: {
            type: 'CAST_ATTACK_SPELL',
            spellInstanceId: 'sp-fronde',
            targetPlayerId: joined.playerId,
          },
        },
        res,
      ),
    );
    expect(castAck.ok).toBe(true);

    const reactionState = await reactionWindowP;
    expect(reactionState.pendingAttack?.currentResponderId).toBe(joined.playerId);
    expect(reactionState.pendingAttack?.eligibleCounterspellInstanceIds).toEqual(['p2-secret-ctr']);
    expect(typeof reactionState.pendingAttack?.expiresAt).toBe('number');

    // Do NOT reply from s2 — authoritative 200ms timer should auto-pass and deal 2 DMG!
    const resolvedState = await resolvedAfterTimeoutP;
    expect(resolvedState.players[1]!.hp).toBe(16);

    // 6. Disconnect s2 and reconnect via session token on a brand-new socket
    s2.disconnect();
    const s2Reborn = await connectClient(url);
    const rebornGameStateP = waitForEvent<ClientGameState>(s2Reborn, 'game:state');
    const reconnAck = await new Promise<SessionAck | ErrorAck>((res) =>
      s2Reborn.emit(
        'room:reconnect',
        { roomCode: created.roomCode, playerToken: joined.playerToken },
        res,
      ),
    );
    expect(reconnAck.ok).toBe(true);
    const rebornState = await rebornGameStateP;
    expect(rebornState.selfPlayerId).toBe(joined.playerId);
    expect(rebornState.players[1]!.hp).toBe(16);
  });

  it('supports adding AI bots in lobby and lets bot turns progress automatically', async () => {
    const { url } = await bootServer({ botActionDelayMs: 5 });
    const host = await connectClient(url);

    const created = await new Promise<SessionAck | ErrorAck>((res) =>
      host.emit('room:create', { playerName: 'Host', characterId: 'FRILL' }, res),
    );
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const botAdded = await new Promise<ActionAck>((res) => host.emit('lobby:addBot', res));
    expect(botAdded.ok).toBe(true);

    const startStateP = waitForEvent<ClientGameState>(host, 'game:state');
    const started = await new Promise<ActionAck>((res) =>
      host.emit('lobby:startGame', { seed: 11 }, res),
    );
    expect(started.ok).toBe(true);
    const initial = await startStateP;
    expect(initial.turn.activePlayerId).toBe(created.playerId);

    // Host ends Phase 2 -> Bot takes Turn 2 automatically and returns turn 3 to Host!
    const backToHostP = waitForEvent<ClientGameState>(
      host,
      'game:state',
      (st) => st.turn.turnNumber >= 3 && st.turn.activePlayerId === created.playerId,
    );
    const ended = await new Promise<ActionAck>((res) =>
      host.emit('game:action', { action: { type: 'END_PHASE_2' } }, res),
    );
    expect(ended.ok).toBe(true);

    const turn3 = await backToHostP;
    expect(turn3.turn.turnNumber).toBe(3);
  });

  it('validates characterId at runtime and handles lobby:leaveRoom host transfer and empty room cleanup', async () => {
    const { url } = await bootServer();
    const s1 = await connectClient(url);
    const s2 = await connectClient(url);

    // Invalid characterId rejected on createRoom
    const badCreate = await new Promise<SessionAck | ErrorAck>((res) =>
      s1.emit(
        'room:create',
        { playerName: 'Alice', characterId: 'FAKE_CHAR' as never },
        res,
      ),
    );
    expect(badCreate.ok).toBe(false);
    if (!badCreate.ok) expect(badCreate.code).toBe('INVALID_CHARACTER');

    // Create valid room, join with s2, reject invalid selectCharacter
    const created = await new Promise<SessionAck | ErrorAck>((res) =>
      s1.emit('room:create', { playerName: 'Alice', characterId: 'FRILL' }, res),
    );
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const badSelect = await new Promise<ActionAck>((res) =>
      s1.emit('lobby:selectCharacter', { characterId: 'UNKNOWN' as never }, res),
    );
    expect(badSelect.ok).toBe(false);
    if (!badSelect.ok) expect(badSelect.code).toBe('INVALID_CHARACTER');

    const joined = await new Promise<SessionAck | ErrorAck>((res) =>
      s2.emit('room:join', { roomCode: created.roomCode, playerName: 'Bob' }, res),
    );
    expect(joined.ok).toBe(true);
    if (!joined.ok) return;

    // Host (s1) leaves -> s2 becomes host
    const lobbyUpdateP = waitForEvent<{ seats: readonly { playerId: string; isHost: boolean }[] }>(
      s2,
      'lobby:state',
      (l) => l.seats.length === 1 && l.seats[0]!.playerId === joined.playerId && l.seats[0]!.isHost,
    );
    const left1 = await new Promise<ActionAck>((res) => s1.emit('lobby:leaveRoom', res));
    expect(left1.ok).toBe(true);
    const updatedLobby = await lobbyUpdateP;
    expect(updatedLobby.seats[0]!.isHost).toBe(true);

    // Last human (s2) leaves -> room is cleaned up and no longer joinable
    const left2 = await new Promise<ActionAck>((res) => s2.emit('lobby:leaveRoom', res));
    expect(left2.ok).toBe(true);

    const joinDeleted = await new Promise<SessionAck | ErrorAck>((res) =>
      s1.emit('room:join', { roomCode: created.roomCode, playerName: 'Carol' }, res),
    );
    expect(joinDeleted.ok).toBe(false);
    if (!joinDeleted.ok) expect(joinDeleted.code).toBe('ROOM_NOT_FOUND');
  });

  it('serves built client SPA alongside /health and Socket.IO in single-origin production mode', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'umbra-hex-dist-'));
    fs.writeFileSync(
      path.join(tmpDir, 'index.html'),
      '<!doctype html><html><body><div id="root">UMBRA-HEX-SPA</div></body></html>',
      'utf8',
    );
    try {
      const { url } = await bootServer({ clientDistDir: tmpDir });

      // 1. /health returns JSON, not HTML
      const healthRes = await fetch(`${url}/health`);
      expect(healthRes.status).toBe(200);
      expect(await healthRes.json()).toEqual({ ok: true, service: 'umbra-hex-server' });

      // 2. Root serves SPA index.html
      const rootRes = await fetch(`${url}/`);
      expect(rootRes.status).toBe(200);
      expect(await rootRes.text()).toContain('UMBRA-HEX-SPA');

      // 3. Unknown client route falls back to index.html
      const spaRes = await fetch(`${url}/invite/HEX7`);
      expect(spaRes.status).toBe(200);
      expect(await spaRes.text()).toContain('UMBRA-HEX-SPA');

      // 4. Socket.IO still connects cleanly on the same origin & port
      const sock = await connectClient(url);
      expect(sock.connected).toBe(true);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('garbage-collects rooms with zero connected humans after staleRoomTtlMs while preserving active rooms', async () => {
    const { url } = await bootServer({
      staleRoomTtlMs: 80,
      cleanupIntervalMs: 25,
    });
    const activeHost = await connectClient(url);
    const staleHost = await connectClient(url);

    const activeRoom = await new Promise<SessionAck | ErrorAck>((res) =>
      activeHost.emit('room:create', { playerName: 'ActiveHost', characterId: 'FRILL' }, res),
    );
    expect(activeRoom.ok).toBe(true);
    if (!activeRoom.ok) return;

    const staleRoom = await new Promise<SessionAck | ErrorAck>((res) =>
      staleHost.emit('room:create', { playerName: 'StaleHost', characterId: 'KIT' }, res),
    );
    expect(staleRoom.ok).toBe(true);
    if (!staleRoom.ok) return;

    // Add a bot to the stale room to prove non-human seats do not prevent cleanup
    const botAdded = await new Promise<ActionAck>((res) => staleHost.emit('lobby:addBot', res));
    expect(botAdded.ok).toBe(true);

    // Disconnect the only human in staleRoom
    staleHost.disconnect();

    // Wait past staleRoomTtlMs + cleanupIntervalMs
    await new Promise((resolve) => setTimeout(resolve, 200));

    // Stale room should be garbage-collected (both reconnect and join fail with ROOM_NOT_FOUND)
    const probe = await connectClient(url);
    const reconnectStale = await new Promise<SessionAck | ErrorAck>((res) =>
      probe.emit(
        'room:reconnect',
        { roomCode: staleRoom.roomCode, playerToken: staleRoom.playerToken },
        res,
      ),
    );
    expect(reconnectStale.ok).toBe(false);
    if (!reconnectStale.ok) expect(reconnectStale.code).toBe('ROOM_NOT_FOUND');

    const joinStale = await new Promise<SessionAck | ErrorAck>((res) =>
      probe.emit('room:join', { roomCode: staleRoom.roomCode, playerName: 'Latecomer' }, res),
    );
    expect(joinStale.ok).toBe(false);
    if (!joinStale.ok) expect(joinStale.code).toBe('ROOM_NOT_FOUND');

    // Active room with connected human must remain intact and joinable
    const joinActive = await new Promise<SessionAck | ErrorAck>((res) =>
      probe.emit('room:join', { roomCode: activeRoom.roomCode, playerName: 'Guest' }, res),
    );
    expect(joinActive.ok).toBe(true);
  });
});
