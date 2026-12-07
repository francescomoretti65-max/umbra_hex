# Casting Shadows — Base Game Card Reference (Umbra Hex)

Verified against the **Unstable Games Wiki** (*Casting Shadows* Base Deck, `CS-Base-001` through `CS-Base-044` — Base Game **only**, strictly excluding Kickstarter exclusives and the *Ice Storm* / *Molten Rock* expansions).

- **Source:** `https://www.unstablegameswiki.com/index.php?title=Casting_Shadows` (`CS_-_Base_Deck_-_Inventory_List` & individual card pages)
- **Official Deck Totals:**
  - **Main Deck:** **52 cards** (30 unique: 17 Attack Spells = 34 copies, 9 Conversion Spells = 10 copies, 4 Resource Cards = 8 copies)
  - **Companion Deck:** **10 cards** (10 unique, 1 copy each)
  - **Counterspell Deck:** **10 cards** (4 unique)
  - **Total Playable Cards:** **72 cards**

> [!NOTE]
> **Two minor upstream wiki notes:**
> 1. **Heat Wave (`CS-Base-005`):** The wiki text has a minor typo listing the collect cost as *"1 Red Gem, 1 Red Crystal"* (in *Casting Shadows* English terminology, Gems are red/blue gems and Orbs are orbs; there is no "Red Crystal"). As the exact Red mirror of **Bubble Trouble (`CS-Base-001`)** (*1 Blue Orb, 1 Blue Gem*), its collect cost is **`1 Red Orb + 1 Red Gem`**.
> 2. **Lightning Bug (`CS-Base-009`):** The wiki lists `CS-HexAtk-3` (`R1`, adjacent hex tiles only), whereas the illustrated example on p. 11 of `Casting_Shadows_ITA.pdf` displays `R1_2`. Umbra Hex uses `R1` to match the verified Unstable Games Wiki Base Deck card page (`CS-Base-009`).

---

## 1. Main Deck — 52 Cards

### 1.1 Attack Spells (17 unique, 34 copies)

| Wiki ID | English Name | Italian Name (Umbra Hex) | Engine ID | Lv. | Copies | Collect Cost | Range | Target | Cast Cost & Effect |
| --- | --- | --- | --- | :---: | :---: | --- | :---: | --- | --- |
| `CS-Base-001` | Bubble Trouble | Bolle Pericolose | `ATK_BOLLE_PERICOLOSE` | 1 | 3 | 1 Sfera Blu, 1 Gemma Blu | `R1` | 1 Nemico | Spendi 1 Gemma Blu → **3 DANNI**. |
| `CS-Base-002` | Deadly Shroud | Manto Letale | `ATK_MANTO_LETALE` | 2 | 1 | Inc. Lv.1, 2 Frammenti Ombra | `R1` | Esagono | Spendi 1 Cristallo Maledetto → **5 DANNI** a una tessera esagono. |
| `CS-Base-003` | Fatal Fronds | Fronde Fatali | `ATK_FRONDE_FATALI` | 1 | 4 | 2 Sfere qualsiasi | `R0` | 1 Nemico | Gratis → **2 DANNI** a un avversario sulla tua tessera. |
| `CS-Base-004` | Feeding Frenzy | Frenesia Famelica | `ATK_FRENESIA_FAMELICA` | 1 | 3 | 1 Sfera Blu, 1 Gemma Blu | `R0_1` | 1 Nemico | Spendi 1/2 Gemme Blu → **2/4 DANNI**. |
| `CS-Base-005` | Heat Wave | Ondata di Calore | `ATK_ONDATA_DI_CALORE` | 1 | 3 | 1 Sfera Rossa, 1 Gemma Rossa | `R1` | 1 Nemico | Spendi 1 Gemma Rossa → **3 DANNI**. |
| `CS-Base-006` | Heavy Hand | Mano Pesante | `ATK_MANO_PESANTE` | 1 | 3 | 1 Sfera Rossa, 1 Gemma Rossa | `R0_1` | 1 Nemico | Spendi 1/2 Gemme Rosse → **2/4 DANNI**. |
| `CS-Base-007` | Infernal Assault | Assalto Infernale | `ATK_ASSALTO_INFERNALE` | 3 | 1 | Inc. Lv.2, 1 Frammento Ombra, 1 Sfera Rossa | `R0_2` | 1 Nemico | Spendi 2 Gemme Rosse → **8 DANNI**. |
| `CS-Base-008` | Kinetic Wave | Onda Cinetica | `ATK_ONDA_CINETICA` | 2 | 1 | Inc. Lv.1, 1 Sfera Blu, 1 Frammento Ombra, 1 Gemma qualsiasi | `R1_2` | Esagono | Spendi 2 Gemme Blu → **5 DANNI** a una tessera esagono. |
| `CS-Base-009` | Lightning Bug | Insetto Fulmine | `ATK_INSETTO_FULMINE` | 1 | 3 | 1 Sfera qualsiasi, 1 Gemma qualsiasi | `R1` | 1 Nemico | Spendi 1 Gemma qualsiasi → **2 DANNI** (**0 DANNI** se in Forma Ombra). |
| `CS-Base-010` | Magma Hand | Mano di Magma | `ATK_MANO_DI_MAGMA` | 2 | 1 | Inc. Lv.1, 1 Sfera Rossa, 1 Frammento Ombra, 1 Gemma qualsiasi | `R0_2` | 1 Nemico | Spendi 2 Gemme qualsiasi → **5 DANNI**. |
| `CS-Base-011` | Personal Space | Spazio Personale | `ATK_SPAZIO_PERSONALE` | 2 | 1 | Inc. Lv.1, 2 Sfere qualsiasi | `R0` | 1 Nemico | Gratis → **4 DANNI** a un avversario sulla tua tessera. |
| `CS-Base-012` | Phoenix Flash | Bagliore di Fenice | `ATK_BAGLIORE_DI_FENICE` | 2 | 1 | Inc. Lv.1, 1 Sfera qualsiasi, 1 Gemma Rossa | `R0_1` | 1 Nemico | Spendi 1/2/3 Gemme Rosse → **3/5/6 DANNI**. |
| `CS-Base-013` | Psychic Spikes | Aculei Psichici | `ATK_ACULEI_PSICHICI` | 2 | 1 | Inc. Lv.1, 1 Sfera Rossa, 1 Frammento Ombra, 1 Gemma qualsiasi | `R1` | Esagono | Spendi 1/2/3/4 Gemme qualsiasi → **2/3/5/6 DANNI** a una tessera esagono. |
| `CS-Base-014` | Sinister Screech | Strido Sinistro | `ATK_STRIDO_SINISTRO` | 1 | 3 | 1 Frammento Ombra, 2 Gemme qualsiasi | `R1` | 1 Nemico | Spendi 1 Cristallo Maledetto → **4 DANNI**. |
| `CS-Base-015` | Spectral Slap | Schiaffo Spettrale | `ATK_SCHIAFFO_SPETTRALE` | 1 | 3 | 1 Sfera Blu, 1 Gemma qualsiasi | `R1` | Esagono | Spendi 1 Gemma Rossa + 1 Gemma Blu → **3 DANNI** a una tessera esagono. |
| `CS-Base-016` | Sudden Doom | Rovinoso Destino | `ATK_ROVINOSO_DESTINO` | 3 | 1 | Inc. Lv.2, 1 Frammento Ombra, 1 Sfera Blu | `R0_1` | 1–3 Esagoni | Spendi 1/2/3 Gemme Blu → **5 DANNI** a **1/2/3** tessere esagono entro gittata. |
| `CS-Base-017` | Unicorn Rush | Carica Unicorno | `ATK_CARICA_UNICORNO` | 2 | 1 | Inc. Lv.1, 1 Sfera qualsiasi, 1 Gemma Blu | `R0_1` | 1 Nemico | Spendi 1/2/3 Gemme Blu → **3/5/6 DANNI**. |

*Subtotal: **34 cards**.*

---

### 1.2 Conversion Spells (9 unique, 10 copies)

| Wiki ID | English Name | Italian Name (Umbra Hex) | Engine ID | Lv. | Copies | Collect Cost | Effect |
| --- | --- | --- | --- | :---: | :---: | --- | --- |
| `CS-Base-028` | Crystallization | Cristallizzazione | `CONV_CRISTALLIZZAZIONE` | 1 | 1 | 1 Sfera Blu, 1 Gemma Rossa | Converti 1 Gemma nella tua Riserva in 1 Sfera dello stesso colore. |
| `CS-Base-029` | Curse Void | Maledizione del Vuoto | `CONV_MALEDIZIONE_DEL_VUOTO` | 1 | 2 | 1 Frammento Ombra, 1 Gemma qualsiasi | Converti 1 Cristallo Maledetto nella tua Riserva in 1 Gemma (Rossa o Blu). |
| `CS-Base-030` | Energy Bloom | Fioritura Energetica | `CONV_FIORITURA_ENERGETICA` | 1 | 1 | 2 Gemme qualsiasi | Converti 1 Gemma Blu in 1 Gemma Rossa, oppure 1 Gemma Rossa in 1 Gemma Blu. |
| `CS-Base-031` | Gem Duplication | Duplicazione della Gemma | `CONV_DUPLICAZIONE_DELLA_GEMMA` | 2 | 1 | Inc. Lv.1, 1 Gemma qualsiasi | Converti 1 Gemma nella tua Riserva in 2 Gemme dello stesso colore. |
| `CS-Base-032` | Luminous Glow | Bagliore Luminoso | `CONV_BAGLIORE_LUMINOSO` | 1 | 1 | 1 Sfera Rossa, 1 Gemma Blu | Converti 1 Sfera nella tua Riserva in 1 Gemma dello stesso colore. |
| `CS-Base-033` | Metamorphosis | Metamorfosi | `CONV_METAMORFOSI` | 1 | 1 | 2 Sfere qualsiasi | Converti 1 Sfera Blu in 1 Sfera Rossa, oppure 1 Sfera Rossa in 1 Sfera Blu. |
| `CS-Base-034` | Orb Duplication | Duplicazione della Sfera | `CONV_DUPLICAZIONE_DELLA_SFERA` | 2 | 1 | Inc. Lv.1, 1 Sfera qualsiasi | Converti 1 Sfera nella tua Riserva in 2 Sfere dello stesso colore. |
| `CS-Base-035` | Ruby Synthesis | Sintesi Rubino | `CONV_SINTESI_RUBINO` | 1 | 1 | 1 Sfera qualsiasi, 1 Gemma Rossa | Converti 1 Sfera Rossa in 1 Gemma Rossa, oppure 1 Gemma Rossa in 1 Sfera Rossa. |
| `CS-Base-036` | Sapphire Synthesis | Sintesi Zaffiro | `CONV_SINTESI_ZAFFIRO` | 1 | 1 | 1 Sfera qualsiasi, 1 Gemma Blu | Converti 1 Sfera Blu in 1 Gemma Blu, oppure 1 Gemma Blu in 1 Sfera Blu. |

*Subtotal: **10 cards**.*

---

### 1.3 Resource Cards (4 unique, 8 copies)

| Wiki ID | English Name | Italian Name (Umbra Hex) | Engine ID | Copies | Effect |
| --- | --- | --- | --- | :---: | --- |
| `CS-Base-041` | Blue Gem | Gemma Blu | `RES_BLUE_GEM` | 3 | Muovi nella pila degli scarti → +1 Gemma Blu nella Riserva. |
| `CS-Base-042` | Blue Orb | Sfera Blu | `RES_BLUE_ORB` | 1 | Muovi nella pila degli scarti → +1 Sfera Blu nella Riserva. |
| `CS-Base-043` | Red Gem | Gemma Rossa | `RES_RED_GEM` | 3 | Muovi nella pila degli scarti → +1 Gemma Rossa nella Riserva. |
| `CS-Base-044` | Red Orb | Sfera Rossa | `RES_RED_ORB` | 1 | Muovi nella pila degli scarti → +1 Sfera Rossa nella Riserva. |

*Subtotal: **8 cards**.*

---

## 2. Companion Deck — 10 Cards (10 unique, 1 copy each)

| Wiki ID | English Name | Italian Name (Umbra Hex) | Engine ID | Copies | Effect |
| --- | --- | --- | --- | :---: | --- |
| `CS-Base-018` | Charging Stag | Cervo Folgorante | `COMP_CERVO_FOLGORANTE` | 1 | Ogni volta che Lanci un Incantesimo di Attacco, puoi spendere 1 Gemma per infliggere 2 DANNI a un avversario su una tessera adiacente. |
| `CS-Base-019` | Crushing Tortoise | Tartaruga Frantumante | `COMP_TARTARUGA_FRANTUMANTE` | 1 | Ogni volta che termini il turno sulla stessa tessera esagono di un avversario, infliggi 1 DANNO a ogni avversario su quella tessera. |
| `CS-Base-020` | Cursemaster Raccoon | Procione Maledetto | `COMP_PROCIONE_MALEDETTO` | 1 | Ogni volta che Ripeti il Tiro, puoi scegliere di ripetere il tiro anche dei Cristalli Maledetti. |
| `CS-Base-021` | Hydrattle Snake | Idra Repentina | `COMP_IDRA_REPENTINA` | 1 | Durante il tuo turno puoi spendere fino a 5 Punti Azione invece di 4. |
| `CS-Base-022` | Occult Octo | Polpo Occulto | `COMP_POLPO_OCCULTO` | 1 | Ogni volta che usi Proteggere, puoi infliggere 1 DANNO a una tessera esagono adiacente. |
| `CS-Base-023` | Protective Panda | Panda Protettivo | `COMP_PANDA_PROTETTIVO` | 1 | Ogni volta che un avversario ti infligge più di 1 DANNO con un Incantesimo di Attacco, riduci quei DANNI di 1. |
| `CS-Base-024` | Recovery Raven | Corvo Curativo | `COMP_CORVO_CURATIVO` | 1 | Ogni volta che Lanci un Incantesimo di Conversione, puoi spendere 1 Sfera per recuperare 1 PS. |
| `CS-Base-025` | Sharp Hedge | Riccio Spinoso | `COMP_RICCIO_SPINOSO` | 1 | Ogni volta che un avversario ti infligge più di 1 DANNO con un Incantesimo di Attacco, infliggi 1 DANNO a quell'avversario. |
| `CS-Base-026` | Speed Mouster | Topo Saetta | `COMP_TOPO_SAETTA` | 1 | Ogni volta che Viaggi, puoi muoverti fino a 2 tessere esagono invece di 1. |
| `CS-Base-027` | Swamp Monster | Mostro della Palude | `COMP_MOSTRO_PALUDE` | 1 | Ogni volta che usi Proteggere, puoi rimuovere qualsiasi numero di Cristalli Maledetti dalla tua Riserva invece di 1. |

*Subtotal: **10 cards**.*

---

## 3. Counterspell Deck — 10 Cards (4 unique)

| Wiki ID | English Name | Italian Name (Umbra Hex) | Engine ID | Copies | Effect |
| --- | --- | --- | --- | :---: | --- |
| `CS-Base-037` | Bees Everywhere | Api Ovunque | `CTR_API_OVUNQUE` | 2 | Rivela quando un avversario ti infligge DANNI con un Incantesimo di Attacco → Infliggi **3 DANNI** a quell'avversario. |
| `CS-Base-038` | Pointed Shield | Scudo Appuntito | `CTR_SCUDO_APPUNTITO` | 4 | Rivela quando un avversario ti infligge DANNI con un Incantesimo di Attacco → Riduci quei DANNI di **2**. |
| `CS-Base-039` | Run Away! | Fuga! | `CTR_FUGA` | 3 | Rivela quando un avversario ti infligge DANNI con un Incantesimo di Attacco → Viaggia su una tessera esagono adiacente (subisci comunque i DANNI). |
| `CS-Base-040` | Safety Dome | Cupola Protettiva | `CTR_CUPOLA_PROTETTIVA` | 1 | Rivela quando un avversario ti infligge DANNI con un Incantesimo di Attacco → Riduci quei DANNI a **0**. |

*Subtotal: **10 cards**.*

---

## 4. Diff vs Previous `packages/engine/src/cards.ts`

### Summary of Deck Count Changes

| Deck | Previous `cards.ts` | Official Base Game | Delta |
| --- | :---: | :---: | :---: |
| Resource Cards | 12 (5 unique) | **8** (4 unique) | -4 |
| Attack Spells | 25 (10 unique) | **34** (17 unique) | +9 |
| Conversion Spells | 14 (5 unique) | **10** (9 unique) | -4 |
| **Main Deck Total** | **51** | **52** | **+1** |
| **Companion Deck** | **8** | **10** | **+2** |
| **Counterspell Deck** | **10** | **10** | **0** |

### Detailed Card-Level Diff

- **Resource Cards:**
  - Removed non-base `RES_SHADOW_FRAGMENT` (x2).
  - Reduced `RES_RED_ORB` (2 → 1) and `RES_BLUE_ORB` (2 → 1).
- **Attack Spells:**
  - Removed 2 placeholder spells: `ATK_ONDATA_ABISSALE` (x2), `ATK_TEMPESTA_DOMBRA` (x2).
  - Added 9 official Base Game spells:
    - Lv.1: `ATK_BOLLE_PERICOLOSE` (Bubble Trouble, x3), `ATK_ONDATA_DI_CALORE` (Heat Wave, x3), `ATK_STRIDO_SINISTRO` (Sinister Screech, x3 — Cursed Crystal cast cost).
    - Lv.2: `ATK_MANTO_LETALE` (Deadly Shroud, x1 — Cursed Crystal cast cost), `ATK_ONDA_CINETICA` (Kinetic Wave, x1), `ATK_MANO_DI_MAGMA` (Magma Hand, x1), `ATK_ACULEI_PSICHICI` (Psychic Spikes, x1), `ATK_CARICA_UNICORNO` (Unicorn Rush, x1).
    - Lv.3: `ATK_ROVINOSO_DESTINO` (Sudden Doom, x1 — multi-hex 1/2/3 tiles!).
  - Fixed copy counts, collect costs, and ranges on existing spells:
    - `ATK_FRONDE_FATALI`: copies 3 → **4**.
    - `ATK_MANO_PESANTE`: collect cost `RED_ORB + ANY_GEM` → **`RED_ORB + RED_GEM`**.
    - `ATK_FRENESIA_FAMELICA`: collect cost `BLUE_ORB + ANY_GEM` → **`BLUE_ORB + BLUE_GEM`**.
    - `ATK_INSETTO_FULMINE`: range `R1_2` → **`R1`** (per `CS-Base-009`).
    - `ATK_SPAZIO_PERSONALE`, `ATK_BAGLIORE_DI_FENICE`, `ATK_ASSALTO_INFERNALE`: copies 2 → **1**.
- **Conversion Spells:**
  - Added 4 official Base Game spells: `CONV_CRISTALLIZZAZIONE` (Crystallization, x1), `CONV_FIORITURA_ENERGETICA` (Energy Bloom, x1), `CONV_BAGLIORE_LUMINOSO` (Luminous Glow, x1), `CONV_DUPLICAZIONE_DELLA_SFERA` (Orb Duplication, x1).
  - Adjusted existing copy counts: `CONV_MALEDIZIONE_DEL_VUOTO` (3 → **2**), `CONV_METAMORFOSI` (3 → **1**), `CONV_SINTESI_ZAFFIRO` (3 → **1**), `CONV_SINTESI_RUBINO` (3 → **1**), `CONV_DUPLICAZIONE_DELLA_GEMMA` (2 → **1**).
- **Companions:**
  - Removed 5 custom companions: `COMP_GUFO_DOMBRA`, `COMP_TARTARUGA_DI_FERRO`, `COMP_VOLPE_ARDENTE`, `COMP_LONTRA_GLACIALE`, `COMP_FALENA_DEL_VUOTO`.
  - Updated `COMP_IDRA_REPENTINA` (Hydrattle Snake) from active 1 Orb → +1 AP to its official passive **5 AP per turn instead of 4**.
  - Added 7 official Base Game companions: `COMP_TARTARUGA_FRANTUMANTE` (Crushing Tortoise), `COMP_PROCIONE_MALEDETTO` (Cursemaster Raccoon), `COMP_POLPO_OCCULTO` (Occult Octo), `COMP_PANDA_PROTETTIVO` (Protective Panda), `COMP_CORVO_CURATIVO` (Recovery Raven), `COMP_RICCIO_SPINOSO` (Sharp Hedge), `COMP_MOSTRO_PALUDE` (Swamp Monster).
- **Counterspells:**
  - Removed custom counterspells: `CTR_SCUDO_RIFLETTENTE`, `CTR_PASSO_DOMBRA`, `CTR_RISUCCHIO_ESAGONALE`.
  - Updated `CTR_CUPOLA_PROTETTIVA` (Safety Dome): copies 3 → **1**, effect `-2 DMG` → **reduce DMG to 0**.
  - Added 3 official Base Game counterspells: `CTR_API_OVUNQUE` (Bees Everywhere, x2), `CTR_SCUDO_APPUNTITO` (Pointed Shield, x4), `CTR_FUGA` (Run Away!, x3).
