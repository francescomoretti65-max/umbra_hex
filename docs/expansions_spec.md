# Casting Shadows — Official Expansions Specification (Umbra Hex)

Scraped and verified from the **Unstable Games Wiki** (`https://www.unstablegameswiki.com/index.php?title=Casting_Shadows`) and the official expansion rulebook PDFs:
- **Ice Storm Rules PDF:** `https://www.unstablegameswiki.com/images/e/ee/CS-Ice_Storm-Rules-Wiki-1.pdf`
- **Molten Rock Rules PDF:** `https://www.unstablegameswiki.com/images/1/18/CS_Molten_Rock_Rules-1.pdf`

---

## 1. Deck & Seat Scaling Summary

| Configuration | Max Players | Active Hexes | Characters | Main Deck | Companions | Counterspells | Total Cards |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Gioco Base** | 4 | 7 | 4 | 52 | 10 | 10 | **72** |
| **Base + Tempesta di Ghiaccio** (`ICE_STORM`) | 6 | 9 | 6 | 76 (+24) | 14 (+4) | 14 (+4) | **104 (+32)** |
| **Base + Roccia Fusa** (`MOLTEN_ROCK`) | 6 | 9 | 6 | 76 (+24) | 14 (+4) | 14 (+4) | **104 (+32)** |
| **Base + Entrambe le Espansioni** | 8 | 11 | 8 | 100 (+48) | 18 (+8) | 18 (+8) | **136 (+64)** |

> [!NOTE]
> Each physical expansion box also contains 1 optional extra center hex tile (*Mushroom Bog* in Ice Storm, *Sacred Falls* in Molten Rock) for a 10-hex tabletop variant. Umbra Hex preserves *Runa Antica* `(0,0)` as the single center tile and adds each expansion's **2 Character Home Hexes** symmetrically on the outer flanks (`7 → 9 → 11` hexes) so every board size stays 3 rows tall, fully connected, and cleanly readable on `1280×720` screens.

---

## 2. Dynamic Axial Hex Board Layouts (Pointy-Top `(q, r)`)

Axial distance formula: `dist = (|dq| + |dq + dr| + |dr|) / 2`.

### Base Game — 7 Hexes (`2–3–2` rows)
| Hex ID | Italian Name | Axial `(q, r)` | Market Slot? | Passive / Role |
| --- | --- | :---: | :---: | --- |
| `RUNA_ANTICA` | Runa Antica | `(0, 0)` | No (Center) | Inizio turno: recupera +2 PS. |
| `DESERTO_POLVEROSO` | Deserto Polveroso | `(-1, 0)` | Counterspell Deck | Raccogli 1 Controincantesimo coperto (1 Gemma + 1 Sfera). |
| `VULCANO_SOTTERRANEO` | Vulcano Sotterraneo | `(1, 0)` | Yes | Inizio turno: +1 Frammento Ombra. |
| `LAGUNA_BOLLA` | Laguna Bolla | `(0, 1)` | Yes | Casa di Frill. Inizio turno: +1 Sfera Blu. |
| `PICCHI_DAUTUNNO` | Picchi d'Autunno | `(-1, 1)` | Yes | Casa di Kit. Unico occupante: immune agli Incantesimi di Attacco. |
| `BOSCO_DEI_ROVI` | Bosco dei Rovi | `(0, -1)` | Yes | Casa di Nuzzle. Inizio turno: +1 Sfera Rossa. |
| `CAVERNA_DI_CRISTALLO` | Caverna di Cristallo | `(1, -1)` | Yes | Casa di Haze. Riduci di 1 i DANNI da Attacco (>1). |

### Expansion Flanks — 9 Hexes (1 Expansion) & 11 Hexes (2 Expansions, `4–3–4` rows)
| Hex ID | Expansion | Italian Name (English) | Axial `(q, r)` | Adjacent Base Hexes | Market Slot? | Passive Effect |
| --- | --- | --- | :---: | --- | :---: | --- |
| `GHIACCIAIO_DESOLATO` | `ICE_STORM` | Ghiacciaio Desolato (*Desolate Glacier*) | `(-1, -1)` | `DESERTO_POLVEROSO`, `BOSCO_DEI_ROVI` | Yes | Casa di Frost. Quando infliggi DANNI da questa tessera, puoi spendere 1 Sfera Blu per **Congelare** quell'avversario. |
| `TEMPIO_FLUTTUANTE` | `ICE_STORM` | Tempio Fluttuante (*Floating Temple*) | `(1, 1)` | `VULCANO_SOTTERRANEO`, `LAGUNA_BOLLA` | Yes | Casa di Talon. Quando infliggi DANNI da questa tessera, puoi spendere 1 Sfera Rossa per **Stordire** quell'avversario. |
| `PRATI_INFUOCATI` | `MOLTEN_ROCK` | Prati Infuocati (*Fiery Meadows*) | `(2, -1)` | `VULCANO_SOTTERRANEO`, `CAVERNA_DI_CRISTALLO` | Yes | Casa di Ashe. Quando infliggi DANNI da questa tessera, puoi spendere 1 Cristallo Maledetto per **Bruciare** la tessera di quell'avversario. |
| `BAIA_DI_CIOTTOLI` | `MOLTEN_ROCK` | Baia di Ciottoli (*Cobble Cove*) | `(-2, 1)` | `DESERTO_POLVEROSO`, `PICCHI_DAUTUNNO` | Yes | Casa di Dread. Quando infliggi DANNI da questa tessera, puoi spendere 1 Frammento Ombra per **Fortificarti**. |

Every expansion hex sits on `r ∈ {-1, +1}` with degree 2, keeping the 11-hex board a symmetric `4–3–4` cluster with zero vertical height increase.

---

## 3. Expansion Status Effects

### Ice Storm (`ICE_STORM`)
- **Congelato (`frozen`):** Max 1 segnalino per giocatore. Se inizi il turno Congelato (o vieni Congelato durante il tuo turno), **non puoi usare Viaggiare** in quel turno. Se hai iniziato il turno Congelato, il segnalino viene rimosso alla fine del turno.
- **Stordito (`stunned`):** Max 1 segnalino per giocatore. Se inizi il turno Stordito, tiri solo **4 dadi Risorsa invece di 5** (rimuovendo 1 dado Viola o l'ultimo dado) e rimuovi il segnalino alla fine del turno. Se vieni Stordito *durante* il tuo turno, chi ti stordisce rimuove 1 Risorsa dalla tua Riserva.

### Molten Rock (`MOLTEN_ROCK`)
- **Bruciatura (`scorchedHexes[hexId] = 2 | 1`):** Quando **Bruci** una tessera esagono:
  1. Infliggi **1 DANNO** a ogni avversario su quella tessera (se giocando anche con *Tempesta di Ghiaccio* un giocatore Congelato si trova lì, rimuove invece il segnalino Congelato al posto di subire 1 DANNO!).
  2. Aggiungi 1 segnalino **Bruciatura (2 cariche)** sulla tessera (max 1 per tessera).
  3. Ogni volta che un giocatore **Viaggia su** una tessera Bruciata o **termina il turno su** una tessera Bruciata, subisce **1 DANNO** e il segnalino scende `2 → 1 → rimosso`.
- **Fortificazione (`fortifyCharges = 0 | 1 | 2`):** Max 1 segnalino (2 cariche) per giocatore. Quando subisci DANNI mentre sei Fortificato, riduci quei DANNI di **1** e la Fortificazione scende `2 → 1 → rimosso`.

---

## 4. Expansion Characters (4 New Characters)

| ID | Expansion | Base Name | Shadow Name | Home Hex | Shadow Ability (Cost) |
| --- | --- | --- | --- | --- | --- |
| `FROST` | `ICE_STORM` | Frost Zampapolare (*Frost Polarpaw*) | Frost lo Spietato (*Frost The Merciless*) | `GHIACCIAIO_DESOLATO` | **Presa Glaciale (4 Ombra):** Scegli una tessera esagono adiacente e **Congela** ogni avversario su di essa. |
| `TALON` | `ICE_STORM` | Talon Piumalieve (*Talon Lightfeather*) | Talon Tempesta Oscura (*Talon The Dark Storm*) | `TEMPIO_FLUTTUANTE` | **Onda d'Urto (4 Ombra):** **Stordisci** ogni avversario sulla tua tessera esagono attuale. |
| `ASHE` | `MOLTEN_ROCK` | Ashe Crestadifuoco (*Ashe Firecrest*) | Ashe l'Inferno (*Ashe the Inferno*) | `PRATI_INFUOCATI` | **Eruzione (2 Ombra):** **Brucia** una tessera esagono adiacente. *(Passiva 1×/partita: se raggiungi 0 PS in Forma Ombra con >=1 Energia Ombra, spendila tutta per sopravvivere con altrettanti PS!)* |
| `DREAD` | `MOLTEN_ROCK` | Dread Guscioterra (*Dread Terrashell*) | Dread il Corazzato (*Dread the Ironclad*) | `BAIA_DI_CIOTTOLI` | **Bastione (2 Ombra):** **Fortificati** (2 cariche). *(Passiva: in Forma Ombra, quando subisci DANNI da un avversario, puoi spendere Energia Ombra per ridurre ulteriormente il danno.)* |

---

## 5. Ice Storm Card List (+32 Cards)

### Attack Spells (9 unique, 15 copies)
| Engine ID | English → Italian | Lv. | Copies | Collect Cost | Range | Target | Cast Cost & Effect |
| --- | --- | :---: | :---: | --- | :---: | --- | --- |
| `ATK_VITICCI_DRENANTI` | Draining Vines → Viticci Drenanti | 2 | 1 | Lv.1 + 1 Gemma Rossa, 1 Gemma Blu | `R1` | 1 Nemico | 2 Gemme → **5 DANNI**, poi recupera **+1 PS**. |
| `ATK_FRANTUMATERRA` | Earth Shatter → Frantumaterra | 2 | 1 | Lv.1 + 1 Sfera Rossa, 1 Sfera Blu | `R0_1` | 1 Nemico | 2 Gemme → **5 DANNI** (non riducibili!). |
| `ATK_TURBINE_ELETTRICO` | Electric Twister → Turbine Elettrico | 1 | 3 | 1 Frammento Ombra, 1 Sfera Rossa | `R0_1` | 1 Nemico | 1 Frammento Ombra → **3 DANNI** + **Stordisci**. |
| `ATK_STORMO_GLACIALE` | Frozen Flock → Stormo Glaciale | 1 | 3 | 1 Frammento Ombra, 1 Sfera Blu | `R0_1` | 1 Nemico | 1 Frammento Ombra → **3 DANNI** + **Congela**. |
| `ATK_COLPO_GLACIALE` | Glacial Strike → Colpo Glaciale | 2 | 1 | Lv.1 + 1 Frammento Ombra, 1 Sfera Blu | `R0_1` | 1 Nemico | 1 Frammento Ombra + 1 Gemma Blu → **5 DANNI** + **Congela**. |
| `ATK_SPACCASUOLO` | Groundbreaker → Spaccasuolo | 2 | 3 | Lv.1 + 1 Frammento Ombra, 1 Gemma qualsiasi | `R1` | 1 Nemico | 2 Frammenti Ombra → **1 DANNO** + scarta 1 carta scoperta dal Libro del bersaglio. |
| `ATK_SCIAME_DOMBRA` | Shadow Swarm → Sciame d'Ombra | 1 | 1 | 1 Frammento Ombra, 1 Sfera qualsiasi | `R1` | 1 Nemico | 1/2/3 Gemme Blu → **1/2/3 DANNI** (**raddoppiati** se il bersaglio è in Forma Ombra!). |
| `ATK_GIOIELLO_SOVRACCARICO` | Supercharged Jewel → Gioiello Sovraccarico | 2 | 1 | Lv.1 + 1 Frammento Ombra, 1 Sfera Rossa | `R0_1` | 1 Nemico | 1 Frammento Ombra + 1 Gemma Rossa → **5 DANNI** + **Stordisci**. |
| `ATK_VORT_ESAGONO` | Vort-Hex → Vort-Esagono | 3 | 1 | Lv.2 + 1 Frammento Ombra, 1 Gemma Rossa | `R1_2` | Esagono | 2 Gemme Rosse → **5 DANNI** a un esagono + ogni avversario colpito scarta 1 carta dal Libro. |

### Conversion Spells (5 unique, 5 copies)
| Engine ID | English → Italian | Lv. | Copies | Collect Cost | Effect |
| --- | --- | :---: | :---: | --- | --- |
| `CONV_DUPLICAZIONE_OSCURA` | Dark Duplication → Duplicazione Oscura | 2 | 1 | Lv.1 + 1 Frammento Ombra | 1 Frammento Ombra → 2 Frammenti Ombra. |
| `CONV_MUTAZIONE_GEMMA` | Gem Mutation → Mutazione Gemma | 1 | 1 | 1 Frammento Ombra, 1 Gemma qualsiasi | 2 Gemme → 1 Frammento Ombra. |
| `CONV_GEMMERAZIONE` | Gemeration → Gemmerazione | 1 | 1 | 1 Frammento Ombra, 2 Gemme qualsiasi | 1 Frammento Ombra → 2 Gemme (Rosse o Blu). |
| `CONV_ASSORBIMENTO_SFERA` | Orb Absorption → Assorbimento Sfera | 1 | 1 | 1 Frammento Ombra, 1 Sfera qualsiasi | 2 Sfere → 1 Frammento Ombra. |
| `CONV_SFEROLENZA` | Orbulence → Sferolenza | 1 | 1 | 1 Frammento Ombra, 2 Sfere qualsiasi | 1 Frammento Ombra → 2 Sfere (Rosse o Blu). |

### Resource Cards (1 unique, 4 copies)
- `RES_SHADOW_FRAGMENT` (*Frammento Ombra*, x4): Muovi nella pila degli scarti → +1 Frammento Ombra nella Riserva.

### Companions (4 unique, 4 copies)
- `COMP_SCIMMIA_MASCHERATA` (*Masked Monkey*): Ogni volta che Viaggi, puoi rimuovere 1 Cristallo Maledetto dalla tua Riserva.
- `COMP_GRANCHIO_SPECCHIO` (*Mirror Crab*): Ogni volta che un avversario prova a Congelarti o Stordirti, rifletti quell'effetto su quell'avversario!
- `COMP_GUARITORE_ABISSALE` (*Undersea Healer*): Ogni volta che usi la stessa Azione 3 volte in un singolo turno, recupera +2 PS.
- `COMP_ALCHIMISTA_SQUAMATO` (*Scaled Alchemist*): Ogni volta che Raccogli una Carta Risorsa, recupera +2 PS.

### Counterspells (4 unique, 4 copies)
- `CTR_PUGNI_GELIDI` (*Icy Fists*): Rivela quando subisci un Incantesimo di Attacco da un avversario adiacente → **Congela** quell'avversario.
- `CTR_FURTO_CONOSCENZA` (*Knowledge Theft*): Rivela quando subisci un Incantesimo di Attacco da un avversario sulla tua tessera → ruba o riduci: *(in combattimento diretto: riduci 1 DANNO e ottieni +1 Energia Ombra / ruba incantesimo di conversione se presente)*.
- `CTR_VIBRAZIONI_POSITIVE` (*Positive Vibes*): Rivela quando subisci un Incantesimo di Attacco → recupera **+2 PS**.
- `CTR_ONDE_FOLGORANTI` (*Shocking Waves*): Rivela quando subisci un Incantesimo di Attacco da un avversario adiacente → **Stordisci** quell'avversario.

---

## 6. Molten Rock Card List (+32 Cards)

### Attack Spells (8 unique, 14 copies)
| Engine ID | English → Italian | Lv. | Copies | Collect Cost | Range | Target | Cast Cost & Effect |
| --- | --- | :---: | :---: | --- | :---: | --- | --- |
| `ATK_ESPLOSIONE_COMBUSTIONE` | Combustion Blast → Esplosione di Combustione | 1 | 3 | 1 Frammento Ombra, 1 Sfera Blu | `R1` | Esagono | 1 Gemma Blu → **2 DANNI** a un esagono; spendi 2 Gemme Blu per anche **Bruciare** l'esagono. |
| `ATK_TEMPESTA_COMETE` | Comet Storm → Tempesta di Comete | 1 | 3 | 1 Sfera Rossa, 1 Frammento Ombra | `R1` | Esagono | 1 Gemma Rossa → **2 DANNI** a un esagono; spendi 2 Gemme Rosse per anche **Bruciare** l'esagono. |
| `ATK_FOCUS_FRAMMENTATO` | Fragmented Focus → Focus Frammentato | 1 | 2 | 3 Sfere qualsiasi | `R0` | 1 Nemico | Gratis → **3 DANNI** sulla tua tessera (+1 dado non Maledetto ritirato gratis). |
| `ATK_AZZARDO_GRAVITAZIONALE` | Gravity Gambit → Azzardo Gravitazionale | 2 | 1 | Lv.1 + 3 Sfere qualsiasi | `R0` | 1 Nemico | Gratis → **4 DANNI** sulla tua tessera (+fino a 2 dadi non Maledetti ritirati gratis). |
| `ATK_FRECCIA_OSSIDIANA` | Obsidian Arrow → Freccia d'Ossidiana | 2 | 1 | Lv.1 + 1 Frammento Ombra, 1 Gemma Blu | `R1_2` | 1 Nemico | 2 Gemme Blu → **4 DANNI**. |
| `ATK_GUARDIA_PILASTRO` | Pillar Guard → Guardia del Pilastro | 2 | 1 | Lv.1 + 1 Frammento Ombra, 1 Gemma Rossa | `R1_2` | 1 Nemico | 3 Gemme Rosse → **4 DANNI**, poi **Fortificati**. |
| `ATK_DARDI_ROVENTI` | Scorching Bolts → Dardi Roventi | 2 | 2 | Lv.1 + 1 Sfera Rossa, 1 Sfera Blu | `R1_2` | 1–2 Esagoni | 2/3 Gemme qualsiasi → **Brucia** 1/2 tessere esagono entro gittata (1 DANNO + segnalino Bruciatura). |
| `ATK_TRANSITO_CREPUSCOLARE` | Twilight Transit → Transito Crepuscolare | 3 | 1 | Lv.2 + 2 Gemme qualsiasi | `R1` | Esagono | 3 Gemme qualsiasi → **5 DANNI** a un esagono + sposta un avversario colpito su un esagono adiacente. |

### Conversion Spells (4 unique, 10 copies)
| Engine ID | English → Italian | Lv. | Copies | Collect Cost | Effect |
| --- | --- | :---: | :---: | --- | --- |
| `CONV_FORGIA_SENZA_FIAMMA` | Flameless Forge → Forgia Senza Fiamma | 2 | 2 | Lv.1 + 1 Sfera qualsiasi, 1 Frammento Ombra | 1 Frammento Ombra → 1 Gemma (Rossa o Blu) e rimuovi Bruciatura dalla tua tessera. |
| `CONV_RIFUGIO_RADIANTE` | Radiant Refuge → Rifugio Radiante | 1 | 3 | 2 Sfere qualsiasi, 1 Gemma qualsiasi | 2 Sfere → 1 Gemma (Rossa o Blu), poi **Fortificati**. |
| `CONV_SANTUARIO_OMBRA` | Shadow Sanctuary → Santuario d'Ombra | 2 | 2 | Lv.1 + 1 Frammento Ombra, 1 Gemma qualsiasi | 1 Frammento Ombra → 1 Gemma (Rossa o Blu), poi **Fortificati**. |
| `CONV_ONDATA_FRANTUMANTE` | Shatter Surge → Ondata Frantumante | 1 | 3 | 2 Gemme qualsiasi, 1 Sfera qualsiasi | 1 Gemma → 1 Sfera dello stesso colore e rimuovi Bruciatura da una tessera adiacente. |

### Companions (4 unique, 4 copies)
- `COMP_TORO_CARBONIZZATO` (*Char Bull*): Ogni volta che un avversario Brucia una tessera esagono, infliggi 1 DANNO a quell'avversario.
- `COMP_RAPTOR_BRACE` (*Ember Raptor*): All'inizio del tuo turno, Brucia automaticamente una tessera adiacente occupata da avversari (o rimuovi una Bruciatura adiacente).
- `COMP_FURETTO_PREDATORE` (*Ferret Prowler*): Ogni volta che Viaggi su una tessera Bruciata, recupera +1 PS.
- `COMP_CRICETO_RACCOLTO` (*Harvest Hamster*): Ogni volta che termini il turno Fortificato, recupera +1 PS.

### Counterspells (4 unique, 4 copies)
- `CTR_VARCO_ARCANO` (*Arcane Wormhole*): Rivela quando subisci un Incantesimo di Attacco → **Brucia** la tessera dell'attaccante!
- `CTR_SCUDO_TERMICO` (*Burn Buffer*): Rivela quando subisci un Incantesimo di Attacco → **Fortificati** (2 cariche)!
- `CTR_FIAMMA_CURATIVA` (*Healing Flame*): Rivela quando subisci un Incantesimo di Attacco → rimuovi la Bruciatura dalla tua tessera (se presente) e recupera **+2 PS**.
- `CTR_SFASAMENTO` (*Phase Shift*): Rivela quando subisci un Incantesimo di Attacco → riduci quei DANNI di **1**, poi **Fortificati**!
