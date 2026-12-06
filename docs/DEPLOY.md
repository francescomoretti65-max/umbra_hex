# Umbra Hex — Guida al Deploy Online (One-Link Multiplayer)

**Umbra Hex** usa un'architettura **single-origin**: in produzione `@umbra-hex/server` serve sia l'app frontend (`packages/client/dist`) che il server WebSocket (`Socket.IO`) sulla stessa porta (`$PORT`, bind su `0.0.0.0`). Non servono configurazioni CORS complesse o domini separati.

---

## Opzione 1 (Consigliata): Render.com Free Web Service

Il repository include già [render.yaml](../render.yaml) pronto per il deploy gratuito con un solo link pubblico (`https://umbra-hex.onrender.com`).

1. Carica il progetto su un repository GitHub (pubblico o privato).
2. Vai su [dashboard.render.com](https://dashboard.render.com) -> **New +** -> **Blueprint**.
3. Collega il repository GitHub: Render rileverà automaticamente `render.yaml` con:
   - **Plan:** `Free`
   - **Build Command:** `corepack enable && corepack prepare pnpm@10.0.0 --activate && pnpm install --frozen-lockfile && pnpm build`
   - **Start Command:** `pnpm start`
   - **Health Check Path:** `/health`
   - **Env Vars:** `NODE_ENV=production`, `NODE_VERSION=22`
4. Clicca **Apply**. Al termine della build otterrai il tuo link pubblico HTTPS permanente!
5. Apri il link, clicca **Crea Stanza**, poi clicca **Copia Link Invito** (`https://tuo-link.onrender.com/?room=XXXX`) e mandalo ai tuoi amici: entrando dal link il codice stanza sarà già precompilato.

> **Nota sul piano Free di Render:** dopo 15 minuti di inattività l'istanza va in sleep; alla prima apertura successiva si risveglia in ~30–50 secondi. Durante una partita attiva i WebSocket con `pingInterval: 10s` la mantengono sveglia.

---

## Opzione 2: Condivisione Istantanea Locale con Cloudflare Tunnel (Zero Account)

Se vuoi giocare subito dal tuo PC con amici online senza creare account cloud:

1. Compila e avvia il server single-origin in produzione su `http://localhost:3001`:
   ```powershell
   pnpm build
   pnpm start
   ```
2. In un secondo terminale, avvia un Quick Tunnel Cloudflare (installabile via `winget install Cloudflare.cloudflared`):
   ```powershell
   cloudflared tunnel --url http://localhost:3001
   ```
3. Copia il link HTTPS generato (`https://<casuale>.trycloudflare.com`), aprilo nel browser, crea la stanza e condividi il link con **Copia Link Invito**!

---

## Verifica Locale della Modalità Produzione Single-Origin

```powershell
pnpm build
$env:NODE_ENV="production"; pnpm start
```

Poi apri **http://localhost:3001** (una sola porta serve sia l'interfaccia React che Socket.IO, e `GET http://localhost:3001/health` risponde `{"ok":true,"service":"umbra-hex-server"}`).
