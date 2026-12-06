# AGENTS.md — Umbra Hex Architectural Invariants

This file defines the non-negotiable engineering invariants, package boundaries, tabletop rule guarantees, and verification workflow for **Umbra Hex**, a 2–4 player competitive online turn-based tabletop game faithfully emulating *Casting Shadows* (official Italian rulebook: `Casting_Shadows_ITA.pdf` at repository root).

Every contributor and AI agent working in this repository MUST obey these invariants.

---

## 1. Monorepo & TypeScript Standards

- **Package Manager:** `pnpm` workspaces (`pnpm-workspace.yaml`).
- **TypeScript Strictness:** All packages extend `tsconfig.base.json` with:
  - `"strict": true`
  - `"noUncheckedIndexedAccess": true`
  - `"exactOptionalPropertyTypes": true` (where practical; never weaken `strict` or `noUncheckedIndexedAccess`)
- **Packages & Dependency Direction:**
  1. `packages/engine` (`@umbra-hex/engine`)
     - 100% pure, deterministic, framework-agnostic TypeScript game engine.
     - **ZERO** imports from `react`, `react-dom`, `socket.io`, `express`, `node:http`, or browser DOM globals (`window`, `document`).
     - **ZERO** calls to `Math.random()` or `Date.now()` inside game-rule transitions. All randomness MUST flow through the seeded PRNG (`mulberry32`) whose state is stored inside `FullGameState.rngState`.
  2. `packages/server` (`@umbra-hex/server`)
     - Authoritative Node.js + Socket.IO multiplayer server.
     - Depends ONLY on `@umbra-hex/engine` (plus server libraries: `express`, `socket.io`, `cors`, etc.).
     - Owns all `FullGameState` instances, room lifecycle (2–4 players + optional AI bots), session-token reconnection, bot turn scheduling, and authoritative server-side timers (Counterspell 10s reaction windows, Shadow Transformation Companion pick timeouts).
  3. `packages/client` (`@umbra-hex/client`)
     - Desktop-first React + Vite + Tailwind CSS + Framer Motion + SVG Hex Board web app.
     - Depends on `@umbra-hex/engine` ONLY for shared TypeScript types, read-only card/hex/character registries, and pure UI helpers (e.g., hex geometry, range preview, cost preview).
     - Thin presentation layer: renders `ClientGameState` received from the server and dispatches typed `GameAction` intents. Never mutates game state locally and never simulates secret state.

---

## 2. Security & Fog-of-War Invariant

- **STRICT FOG OF WAR:** The server MUST NEVER emit `FullGameState` over the network.
- Every outbound game-state broadcast MUST pass through `projectStateForPlayer(fullState, recipientPlayerId)` in `packages/engine/src/projection.ts`.
- `ClientGameState` guarantees:
  1. **Opponents' Counterspells are hidden:** For any player `p !== recipientPlayerId`, face-down Counterspell cards in `p.spellBook` are replaced with `{ kind: 'HIDDEN_COUNTERSPELL', slotId }`. Never leak `cardId`, `name`, or trigger type.
  2. **Owner sees own Counterspells:** For `p === recipientPlayerId`, face-down Counterspells expose their full `cardId` (the owner may inspect their own face-down Counterspells at any time).
  3. **Deck orders are hidden:** `mainDeck`, `companionDeck`, and `counterspellDeck` arrays are replaced with integer counts (`mainDeckCount`, `companionDeckCount`, `counterspellDeckCount`). Only face-up Market cards, Companion Portal cards, and Discard Pile cards are exposed.
  4. **PRNG internals are hidden:** `rngState` is stripped from `ClientGameState` so clients cannot predict future dice rolls or draws.
  5. **Pending reaction details are private:** Only the active defender sees which specific Counterspell cards in their Spell Book are eligible to activate; other players see only that a reaction window is open for `defenderId` with `expiresAt`.

---

## 3. Data-Driven Card & Board Registry

- All Main Deck cards (Resource Cards, Attack Spells, Conversion Spells), Companion cards, Counterspell cards, Characters, and Hex Tiles MUST be defined in typed registries inside `packages/engine/src/` (`cards.ts`, `hex.ts`, `characters.ts`).
- UI components MUST render cards, costs, range mini-hex diagrams, and tooltips strictly from registry metadata — never hardcode card rules, costs, or Italian card text in React components.

---

## 4. Validation-First Pure Reducer

- Every state transition follows the strict pipeline:
  1. `validateAction(state, playerId, action): ValidationResult`
  2. If invalid, return `{ ok: false, code: ActionErrorCode, message: string }` with zero state mutation.
  3. If valid, `applyAction(state, playerId, action)` returns a brand-new immutable `FullGameState` plus structured `GameEvent[]` for the Action Log and UI animations.
- Invalid client actions are rejected cleanly by the server with structured error payloads; the server NEVER crashes or corrupts state on malformed or out-of-turn payloads.

---

## 5. Language Convention

- **UI & Action Log Language:** Italian, faithfully matching the terminology of `Casting_Shadows_ITA.pdf`:
  - Hexes: *Runa Antica*, *Deserto Polveroso*, *Vulcano Sotterraneo*, *Laguna Bolla*, *Picchi d'Autunno*, *Bosco dei Rovi*, *Caverna di Cristallo*.
  - Core terms: *Libro degli Incantesimi*, *Forma Base*, *Forma Ombra*, *Energia Ombra*, *Punti Salute (PS)*, *Punti Azione (PA)*, *Riserva*, *Gemma*, *Sfera*, *Frammento Ombra*, *Cristallo Maledetto*, *Controincantesimo*, *Compagno*, *Portale Compagno*, *Pila degli scarti*.
  - Actions: *Viaggiare*, *Lanciare un Incantesimo*, *Ripetere il Tiro*, *Proteggere*, *Ripristinare*, *Raccogliere*, *Passa / Termina Turno*.
- **Codebase Language:** All TypeScript identifiers, filenames, types, comments, tests, and documentation (except Italian card/UI display strings) MUST be in English.

---

## 6. Tabletop Rules Invariants

1. **Axial Hex Geometry:** 7-hex flower in pointy-top axial coordinates `(q, r)` with distance `(|dq| + |dq + dr| + |dr|) / 2`:
   - `(0,0)` Runa Antica | `(-1,0)` Deserto Polveroso | `(1,0)` Vulcano Sotterraneo
   - `(0,1)` Laguna Bolla (Frill) | `(-1,1)` Picchi d'Autunno (Kit) | `(0,-1)` Bosco dei Rovi (Nuzzle) | `(1,-1)` Caverna di Cristallo (Haze)
2. **Deck Separation:** Counterspells NEVER enter the Main Discard Pile. Used Counterspells (and an eliminated player's held Counterspells) ALWAYS return to the bottom of the Counterspell Deck.
3. **Cursed Crystals:** Cannot be rerolled (`REROLL` rejects them). Only `PROTECT` (1 AP) or `Maledizione del Vuoto` removes them before Phase 3 damage.
4. **Spell Book Capacity:** Max 5 cards + 1 dedicated permanent Companion Slot. Collecting when full (5/5) without sacrificing a lower-level Spell requires discarding 1 existing Spell or Resource Card (never a Counterspell).
5. **Once-Per-Turn Cast Limit:** Each Spell card in a player's Spell Book can be cast at most once per turn (tracked by card instance ID in `castCardInstanceIdsThisTurn`).
6. **Reaction Ordering:** Attack Spell Counterspells prompt eligible defenders in clockwise turn order starting from the next alive player after the attacker. Max 1 Counterspell per player per trigger.
7. **Shadow Form Charge Rule:** Base Form transforms at 3/3 Shadow Energy during Phase 3 (resets to 0/5, keeps HP, summons 1 Portal Companion). Shadow Form abilities require charging to 5/5 Shadow Energy before activation, then subtract the ability's Shadow Energy cost. Shadow Abilities are Character Abilities, not Attack Spells (not blocked by Attack Spell Counterspells or Picchi d'Autunno / Caverna di Cristallo).
8. **Immediate Elimination & Victory:** Any player reaching 0 HP is immediately eliminated (pawn removed from hex, Spell/Resource cards moved to Main Discard, Counterspells moved to bottom of Counterspell Deck). When 1 alive player remains, the game immediately transitions to `GAME_OVER`.

---

## 7. Verification Discipline

Every milestone MUST pass automated verification before moving to the next:
- `pnpm -r typecheck` — zero TypeScript errors across all packages.
- `pnpm --filter @umbra-hex/engine test` — unit tests + 300-game bot soak test pass with zero invariant violations.
- `pnpm --filter @umbra-hex/server test` — Socket.IO multiplayer & Fog-of-War integration tests pass.
- `pnpm -r build` — production builds succeed cleanly.
- End-to-end visual & interactive verification in a live browser against the running client + server.
