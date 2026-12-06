# Umbra Hex — Visual Style Guide

Synthesized from official *Casting Shadows* tabletop product showcases (TeeTurtle / Unstable Games & BoardGameGeek) cross-referenced with our local official Italian rulebook (`Casting_Shadows_ITA.pdf`, pp. 1–19). All assets in `packages/client` are original layered SVGs, CSS textures, and procedural Web Audio/VFX — zero copyrighted external images are hotlinked or copied.

---

## 1. Color Palette & Tabletop Atmosphere

- **Tabletop Game Mat Surface:** Deep night-indigo & obsidian velvet (`#080611` -> `#120d24` -> `#181130`) with subtle woven neoprene noise grain, soft radial arcane glow behind the 7-hex cluster, gentle edge vignette, and sparse drifting magenta/amethyst shadow-ember particles.
- **Signature Arcane Accents:**
  - Electric Magenta / Shadow Energy: `#e11d74` -> `#d946ef` (`#f0abfc` highlight)
  - Amethyst / Arcane Rim: `#7e22ce` -> `#a855f7`
  - Warm Gold / Action & Counterspell Trim: `#f59e0b` -> `#fde047`
- **Resource Color Coding (High-Contrast Print Clarity):**
  - **Red Gem / Red Orb:** Crimson `#ef4444` / Coral `#f43f5e` with warm highlight `#fca5a5`
  - **Blue Gem / Blue Orb:** Aqua Cyan `#06b6d4` / Cerulean `#0ea5e9` with ice highlight `#a5f3fc`
  - **Purple Wild Gem / Orb:** Vivid Violet `#9333ea` -> `#c084fc`
  - **Gray ("Any") Cost Symbol:** Cool Slate `#94a3b8` / `#e2e8f0`
  - **Shadow Fragment:** Glowing Fuchsia Flame `#d946ef` with white-pink core `#fdf4ff`
  - **Cursed Crystal:** Obsidian Slate `#18181b` with pulsing violet/crimson aura (`#c026d3` / `#f43f5e`) and electric lightning bolt `#fde047`
- **Card Bodies & Readability:**
  - Match the physical board game's iconic contrast: rich saturated header art & color-coded left cost rail paired with a **crisp light-parchment / alabaster rules box** (`#faf8ff` with deep ink `#18122b`) on full-size tabletop cards so card text reads instantaneously at arm's length just like real printed cards on a dark neoprene playmat!

---

## 2. Card Anatomy & Proportions

Faithful to `Casting_Shadows_ITA.pdf` (pp. 14–19):
- **Left Vertical Cost Rail (`28px` wide):**
  - **Attack Spells:** Deep burgundy (`#6b1038` -> `#881337`)
  - **Conversion Spells:** Deep emerald-teal (`#0f5e59` -> `#115e59`)
  - **Companions:** Dark enchanted slate (`#312447` -> `#1e1633`)
  - **Counterspells (Face-Up to Owner):** Burnished amber-bronze (`#78350f` -> `#92400e`)
  - **Counterspells (Face-Down to Opponents):** Ornate chestnut/gold filigree card back with central arcane emblem
  - Holds circular dark-rimmed sockets for each Collect Cost icon (and a crisp silver/slate Lv.1 or Lv.2 Spell Sacrifice badge at top when required).
- **Illustrated Header Art Band:**
  - Every card features a unique stylized original SVG illustration matching its spell/companion identity (e.g., glowing emerald fronds for *Fronde Fatali*, fiery phoenix burst for *Bagliore di Fenice*, tidal wave for *Ondata Abissale*, black hole void for *Maledizione del Vuoto*, lightning stag silhouette for *Cervo Folgorante*, armored shell for *Tartaruga di Ferro*).
  - **Top-Right Level Medallion:** Glowing circular starburst badge (`1`, `2`, `3`) on all Spells; companion crest on Companions; gold star-shield on Counterspells.
- **High-Contrast Rules Box:**
  - Bold uppercase `Cinzel` title, colored subtitle (`Incantesimo di Attacco` / `Incantesimo di Conversione` / `Compagno` / `Controincantesimo` / `Risorsa`), legible dark-ink Italian rules text, and bottom-right **7-Hex Range Mini-Diagram** on every Attack Spell.
- **Tabletop Hover Lift & Zoom:**
  - Hovering any card smoothly elevates it with deep contact shadow and lifts it cleanly above neighbors (`z-index`) without reflowing adjacent slots; affordable/playable cards emit a crisp emerald/amber rim glow.

---

## 3. Spatial Tabletop Feel & Physicality

- **Beveled 7-Hex Biome Tiles:** Each tile feels like a thick die-cut cardboard/stone hex resting on the velvet playmat with layered drop shadow, beveled stone/energy rim, and original multi-layered SVG biome art:
  1. **Runa Antica:** Glowing turquoise spring pool framed by carved violet rune monoliths.
  2. **Deserto Polveroso:** Warm ochre dunes, sunlit canyon arch, mesa rock, and desert cacti.
  3. **Vulcano Sotterraneo:** Cracked obsidian ridges with molten lava rivers and ember glow.
  4. **Laguna Bolla:** Crystal-aqua lagoon, lily pads, and translucent floating iridescent bubbles.
  5. **Picchi d'Autunno:** Layered amber cliffs, golden-rust autumn trees, and drifting leaves.
  6. **Bosco dei Rovi:** Moonlit indigo twilight woods, thorny silhouette vines, and a glowing purple lantern.
  7. **Caverna di Cristallo:** Luminous magenta/cyan crystal clusters and glowing emerald cave moss.
- **Sculpted Meeple/Spirit Pawns:** Crisp high-contrast character tokens with colored wooden/enamel base rings, grounding drop shadows, spring-interpolated movement across hexes, and dramatic Shadow Form evolution (dark obsidian silhouette aura + glowing eyes).
- **Chunky 3D Tabletop Dice:** Rounded-cube ivory/obsidian beveled dice with recessed colored faces, specular top highlight, tactile bottom bevel, and multi-frame tumble/bounce animation on Phase 1 roll & `Ripeti Tiro`.
- **Dual-Sided Physical Player Board:** Character board with rotary-dial-styled `PS` (emerald/crimson wheel) and `Energia Ombra` (violet flame wheel) indicators, flipping in 3D with a violet shockwave ring upon transforming into Forma Ombra.
- **Tabletop Feedback ("Juice"):** Arcane spell projectile beams flying from attacker hex to target hex, impact flash + micro-shake on damage, floating `-X PS` / `+X PS` / `+1 Ombra` popups over pawns, Counterspell reveal flash, and optional synthesized Web Audio SFX with a top-bar Mute toggle.
