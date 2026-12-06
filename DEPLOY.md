# Guida al Deploy di Umbra Hex

Umbra Hex gira in modalità **single-origin**: il server Node.js (`@umbra-hex/server`) serve sia l'app React compilata sia i WebSocket Socket.IO sulla stessa porta (`3001` di default, o `process.env.PORT` in cloud).

Puoi pubblicare il gioco per giocare con gli amici in due modi gratuiti.

---

## Metodo 1 (Consigliato — Gratis 24/7 su Render.com)

Zero carta di credito richiesta. Render legge automaticamente [`render.yaml`](./render.yaml) (piano Free, regione Francoforte, Node 22).

### 1. Carica il progetto su GitHub

```bash
git init
git add .
git commit -m "Deploy Umbra Hex"
git branch -M main
git remote add origin https://github.com/<TUO-USERNAME>/umbra-hex.git
git push -u origin main
```

*(Se il repository GitHub è già collegato, ti basta eseguire `git add .`, `git commit -m "Aggiornamento deploy"` e `git push`.)*

### 2. Deploy in 3 clic su Render.com

1. Accedi a **[render.com](https://render.com)** con il tuo account GitHub.
2. Clicca su **New +** → **Blueprint** e seleziona il repository `umbra-hex`.
3. Conferma cliccando su **Apply**: Render creerà automaticamente il servizio web `umbra-hex` usando `render.yaml`, eseguirà la build (`pnpm build`), avvierà il server (`pnpm start`) e verificherà `/health`.

Al termine della build (circa 2–3 minuti) riceverai un URL pubblico del tipo:

```text
https://umbra-hex.onrender.com
```

### 3. Invita gli amici

1. Apri l'URL, crea una stanza e clicca **Copia Link Invito** (`https://<tuo-url>/?room=XXXX`).
2. Invia il link agli amici: aprendolo, il codice stanza viene compilato automaticamente.

> **Nota sul piano Free (Cold Start):** dopo **15 minuti di inattività**, Render mette in sospensione il server. Alla prima apertura successiva il risveglio richiede **30–50 secondi** (l'interfaccia mostra automaticamente il banner di connessione in corso). Una volta attivo, la partita gira senza interruzioni.

---

## Metodo 2 (Istantaneo dal tuo PC — Zero attesa Cold Start)

Ideale per una partita al volo ospitata dal tuo computer, senza GitHub e senza cold start. Finché il terminale resta aperto, il link è attivo.

### 1. Compila e avvia il server in produzione

Apri un terminale nella root del progetto ed esegui:

**Linux / macOS / Git Bash:**
```bash
pnpm build && pnpm start
```

**Windows PowerShell:**
```powershell
pnpm build
pnpm start
```

Quando vedi il messaggio:
```text
[umbra-hex/server] Listening on http://0.0.0.0:3001 [single-origin ...]
```
il gioco è attivo in locale su `http://localhost:3001` (controllo stato: `http://localhost:3001/health`).

### 2. Apri un tunnel HTTPS pubblico con Cloudflare

In un **secondo terminale** esegui:

```bash
cloudflared tunnel --url http://localhost:3001
```

*(Se non hai `cloudflared`, installalo su Windows con `winget install Cloudflare.cloudflared`, su macOS con `brew install cloudflared`, oppure scaricalo da [developers.cloudflare.com](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/).)*

Cloudflare stamperà subito un link HTTPS pubblico temporaneo:

```text
https://<parole-casuali>.trycloudflare.com
```

Aprilo nel browser, crea la stanza e condividi il link con **Copia Link Invito**. Per chiudere la sessione, premi `Ctrl + C` in entrambi i terminali.
