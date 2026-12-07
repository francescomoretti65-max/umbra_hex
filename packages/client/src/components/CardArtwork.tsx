import React from 'react';
import { getCardDef } from '@umbra-hex/engine';

const KNOWN_BASE_ART_IDS = new Set([
  'ATK_BOLLE_PERICOLOSE', 'ATK_MANTO_LETALE', 'ATK_FRONDE_FATALI', 'ATK_FRENESIA_FAMELICA',
  'ATK_ONDATA_DI_CALORE', 'ATK_MANO_PESANTE', 'ATK_ASSALTO_INFERNALE', 'ATK_ONDA_CINETICA',
  'ATK_INSETTO_FULMINE', 'ATK_ONDA_PSICHICA', 'ATK_LUCE_ACCECANTE', 'ATK_BAGLIORE_DI_FENICE',
  'ATK_FIAMMATA_SOLARE', 'ATK_ONDA_MORTALE', 'ATK_PUGNO_INFERNALE', 'ATK_SCIAME_OMBRA',
  'ATK_PIOGGIA_DI_METEORE', 'CONV_MALEDIZIONE_DEL_VUOTO', 'CONV_CRISTALLIZZAZIONE',
  'CONV_FIORITURA_ENERGETICA', 'CONV_DUPLICAZIONE_DELLA_GEMMA', 'CONV_BAGLIORE_LUMINOSO',
  'CONV_DUPLICAZIONE_DELLA_SFERA', 'CONV_RISUCCHIO_ENERGIA', 'CONV_SCAMBIO_DI_SFERE',
  'CONV_SOVRACCO_BLU', 'CONV_SOVRACCO_ROSSO', 'RES_RED_GEM', 'RES_BLUE_GEM',
  'RES_RED_ORB', 'RES_BLUE_ORB', 'COMP_CERVO_FOLGORANTE', 'COMP_CORVO_CURATIVO',
  'COMP_TOPO_SAETTA', 'COMP_PROCIONE_MALEDETTO', 'COMP_MOSTRO_PALUDE', 'COMP_POLPO_OCCULTO',
  'COMP_IDRA_REPENTINA', 'COMP_TARTARUGA_FRANTUMANTE', 'COMP_SCOIATTOLO_OMBRA',
  'COMP_LUPO_SELVAGGIO', 'CTR_API_OVUNQUE', 'CTR_SCUDO_APPUNTITO', 'CTR_FUGA',
  'CTR_CUPOLA_PROTETTIVA',
]);

/**
 * Custom original stylized SVG header art for every Base Game card in Umbra Hex.
 * Gives each Attack Spell, Conversion Spell, Companion, Counterspell, and Resource Card
 * an immediately recognizable visual silhouette inspired by dark-cute tabletop art.
 */
export function CardArtwork({ cardId }: { cardId: string }) {
  return (
    <svg
      viewBox="0 0 140 54"
      preserveAspectRatio="xMidYMid slice"
      className="w-full h-full block"
      aria-hidden="true"
    >
      {/* ATTACK SPELLS (17) */}
      {cardId === 'ATK_BOLLE_PERICOLOSE' && (
        <g>
          <rect width="140" height="54" fill="#082f49" />
          <circle cx="44" cy="30" r="14" fill="#38bdf8" fillOpacity="0.45" stroke="#bae6fd" strokeWidth="1.6" />
          <circle cx="76" cy="24" r="18" fill="#06b6d4" fillOpacity="0.45" stroke="#e0f2fe" strokeWidth="1.8" />
          <circle cx="106" cy="34" r="10" fill="#22d3ee" fillOpacity="0.5" stroke="#cffafe" strokeWidth="1.4" />
          <circle cx="70" cy="18" r="3" fill="#ffffff" opacity="0.85" />
          <circle cx="40" cy="25" r="2.2" fill="#ffffff" opacity="0.8" />
        </g>
      )}

      {cardId === 'ATK_MANTO_LETALE' && (
        <g>
          <rect width="140" height="54" fill="#180826" />
          <ellipse cx="70" cy="28" rx="48" ry="20" fill="#581c87" opacity="0.5" />
          <path d="M36,50 C38,16 54,8 70,8 C86,8 102,16 104,50 Q86,40 70,48 Q54,40 36,50 Z" fill="#090711" stroke="#d946ef" strokeWidth="1.6" />
          <circle cx="62" cy="24" r="3" fill="#fde047" />
          <circle cx="78" cy="24" r="3" fill="#fde047" />
        </g>
      )}

      {cardId === 'ATK_FRONDE_FATALI' && (
        <g>
          <rect width="140" height="54" fill="#1b3a2d" />
          <circle cx="95" cy="24" r="32" fill="#22c55e" opacity="0.22" />
          <path d="M12,44 Q46,12 108,16 Q72,38 12,44 Z" fill="#4ade80" stroke="#14532d" strokeWidth="1.4" />
          <path d="M36,48 Q78,24 126,34 Q82,48 36,48 Z" fill="#86efac" stroke="#166534" strokeWidth="1.2" />
          <path d="M22,38 L94,19" stroke="#dcfce7" strokeWidth="1.2" opacity="0.8" />
          <circle cx="114" cy="14" r="2.2" fill="#fef08a" />
        </g>
      )}

      {cardId === 'ATK_FRENESIA_FAMELICA' && (
        <g>
          <rect width="140" height="54" fill="#0c2a44" />
          <ellipse cx="70" cy="28" rx="46" ry="20" fill="#06b6d4" opacity="0.25" />
          <path d="M20,26 Q54,6 96,22 L118,12 L108,28 L118,44 L96,34 Q54,48 20,26 Z" fill="#67e8f9" stroke="#0e7490" strokeWidth="1.5" />
          <circle cx="42" cy="22" r="3" fill="#083344" />
          <path d="M26,30 L38,34 L46,30 L54,34" fill="none" stroke="#ffffff" strokeWidth="1.8" />
        </g>
      )}

      {cardId === 'ATK_ONDATA_DI_CALORE' && (
        <g>
          <rect width="140" height="54" fill="#431407" />
          <path d="M0,44 Q35,14 70,30 T140,20 L140,54 L0,54 Z" fill="#ea580c" />
          <path d="M0,48 Q42,22 82,36 T140,28 L140,54 L0,54 Z" fill="#facc15" opacity="0.75" />
          <circle cx="70" cy="18" r="10" fill="#fef08a" opacity="0.9" />
        </g>
      )}

      {cardId === 'ATK_MANO_PESANTE' && (
        <g>
          <rect width="140" height="54" fill="#450a1e" />
          <circle cx="72" cy="27" r="28" fill="#f43f5e" opacity="0.3" />
          <path d="M40,42 C34,26 42,12 58,14 L88,12 C102,14 106,30 96,42 Z" fill="#fb7185" stroke="#881337" strokeWidth="1.5" />
          <path d="M52,22 L86,22 M54,30 L84,30" stroke="#fff1f2" strokeWidth="2" strokeLinecap="round" opacity="0.65" />
          <path d="M18,16 L32,24 M118,14 L104,22 M20,40 L34,34" stroke="#fde047" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {cardId === 'ATK_ASSALTO_INFERNALE' && (
        <g>
          <rect width="140" height="54" fill="#1a0514" />
          <path d="M10,50 Q48,4 70,26 T130,8" fill="none" stroke="#f43f5e" strokeWidth="8" opacity="0.5" />
          <path d="M16,46 Q52,14 70,28 T126,14" fill="none" stroke="#fb923c" strokeWidth="3.5" />
          <circle cx="70" cy="26" r="15" fill="#090711" stroke="#f43f5e" strokeWidth="2" />
          <circle cx="64" cy="24" r="3" fill="#fde047" />
          <circle cx="76" cy="24" r="3" fill="#fde047" />
        </g>
      )}

      {cardId === 'ATK_ONDA_CINETICA' && (
        <g>
          <rect width="140" height="54" fill="#082f49" />
          <path d="M16,44 Q70,4 124,44" fill="none" stroke="#38bdf8" strokeWidth="4" />
          <path d="M28,48 Q70,14 112,48" fill="none" stroke="#a5f3fc" strokeWidth="2.5" />
          <circle cx="70" cy="28" r="9" fill="#0284c7" stroke="#e0f2fe" strokeWidth="1.5" />
        </g>
      )}

      {cardId === 'ATK_INSETTO_FULMINE' && (
        <g>
          <rect width="140" height="54" fill="#4c1130" />
          <path d="M16,44 L48,24 L42,32 L78,12 L72,22 L124,10" fill="none" stroke="#fde047" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx="72" cy="30" rx="14" ry="9" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.4" />
          <ellipse cx="64" cy="18" rx="9" ry="5" fill="#ffffff" opacity="0.7" transform="rotate(-20 64 18)" />
          <ellipse cx="80" cy="18" rx="9" ry="5" fill="#ffffff" opacity="0.7" transform="rotate(20 80 18)" />
        </g>
      )}

      {cardId === 'ATK_MANO_DI_MAGMA' && (
        <g>
          <rect width="140" height="54" fill="#2c0b0e" />
          <path d="M44,50 L44,24 L54,12 L62,24 L68,8 L76,24 L84,12 L94,26 L94,50 Z" fill="#f97316" stroke="#fde047" strokeWidth="1.5" />
          <circle cx="70" cy="36" r="7" fill="#fef08a" opacity="0.85" />
        </g>
      )}

      {cardId === 'ATK_SPAZIO_PERSONALE' && (
        <g>
          <rect width="140" height="54" fill="#171238" />
          <circle cx="70" cy="27" r="24" fill="none" stroke="#38bdf8" strokeWidth="2.5" opacity="0.75" />
          <circle cx="70" cy="27" r="16" fill="#6366f1" opacity="0.35" stroke="#c084fc" strokeWidth="1.5" />
          <circle cx="70" cy="27" r="7" fill="#f472b6" />
          <circle cx="30" cy="14" r="4" fill="#38bdf8" opacity="0.8" />
          <circle cx="112" cy="38" r="5" fill="#a855f7" opacity="0.75" />
          <ellipse cx="112" cy="38" rx="11" ry="3" fill="none" stroke="#f0abfc" strokeWidth="1" transform="rotate(-18 112 38)" />
        </g>
      )}

      {cardId === 'ATK_BAGLIORE_DI_FENICE' && (
        <g>
          <rect width="140" height="54" fill="#500724" />
          <path d="M70,4 L82,20 L124,12 L92,30 L118,48 L70,38 L22,48 L48,30 L16,12 L58,20 Z" fill="#f97316" opacity="0.78" />
          <path d="M70,10 L78,22 L106,18 L84,30 L98,42 L70,34 L42,42 L56,30 L34,18 L62,22 Z" fill="#fde047" />
          <circle cx="70" cy="27" r="6" fill="#ffffff" />
        </g>
      )}

      {cardId === 'ATK_ACULEI_PSICHICI' && (
        <g>
          <rect width="140" height="54" fill="#2e1065" />
          <polygon points="32,48 44,10 56,48" fill="#e879f9" stroke="#f5d0fe" strokeWidth="1.2" />
          <polygon points="58,50 70,6 82,50" fill="#f43f5e" stroke="#fecdd3" strokeWidth="1.4" />
          <polygon points="84,48 96,10 108,48" fill="#c084fc" stroke="#f3e8ff" strokeWidth="1.2" />
        </g>
      )}

      {cardId === 'ATK_STRIDO_SINISTRO' && (
        <g>
          <rect width="140" height="54" fill="#1e1b4b" />
          <path d="M18,27 Q36,8 54,27 Q36,46 18,27 Z" fill="none" stroke="#e879f9" strokeWidth="2" opacity="0.6" />
          <path d="M86,27 Q104,8 122,27 Q104,46 86,27 Z" fill="none" stroke="#e879f9" strokeWidth="2" opacity="0.6" />
          <circle cx="70" cy="27" r="14" fill="#312e81" stroke="#f43f5e" strokeWidth="2" />
          <path d="M62,31 Q70,22 78,31" fill="none" stroke="#fde047" strokeWidth="2.2" />
          <circle cx="64" cy="22" r="2.2" fill="#f43f5e" />
          <circle cx="76" cy="22" r="2.2" fill="#f43f5e" />
        </g>
      )}

      {cardId === 'ATK_SCHIAFFO_SPETTRALE' && (
        <g>
          <rect width="140" height="54" fill="#2e1042" />
          <circle cx="72" cy="26" r="26" fill="#ec4899" opacity="0.28" />
          <path d="M50,48 C48,20 56,8 72,8 C88,8 96,20 94,48 L84,41 L72,48 L60,41 Z" fill="#fdf2f8" stroke="#be185d" strokeWidth="1.4" />
          <circle cx="64" cy="24" r="3" fill="#831843" />
          <circle cx="80" cy="24" r="3" fill="#831843" />
          <ellipse cx="72" cy="32" rx="4" ry="2.5" fill="#ec4899" />
          <circle cx="30" cy="18" r="2.2" fill="#f9a8d4" />
          <circle cx="110" cy="22" r="2" fill="#c084fc" />
        </g>
      )}

      {cardId === 'ATK_ROVINOSO_DESTINO' && (
        <g>
          <rect width="140" height="54" fill="#0f0728" />
          <circle cx="70" cy="27" r="22" fill="#1d4ed8" opacity="0.35" />
          <path d="M30,10 L44,28 L38,28 L52,48 M70,6 L62,26 L74,26 L66,48 M110,10 L96,28 L104,28 L90,48" fill="none" stroke="#38bdf8" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="70" cy="27" r="6" fill="#e0f2fe" />
        </g>
      )}

      {cardId === 'ATK_CARICA_UNICORNO' && (
        <g>
          <rect width="140" height="54" fill="#172554" />
          <polygon points="70,4 78,24 62,24" fill="#fde047" stroke="#fef9c3" strokeWidth="1.2" />
          <ellipse cx="70" cy="34" rx="22" ry="13" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="1.5" />
          <circle cx="62" cy="32" r="2.2" fill="#0f172a" />
          <circle cx="78" cy="32" r="2.2" fill="#0f172a" />
        </g>
      )}

      {/* CONVERSION SPELLS (9) */}
      {cardId === 'CONV_CRISTALLIZZAZIONE' && (
        <g>
          <rect width="140" height="54" fill="#0f3d3e" />
          <polygon points="36,14 54,14 60,24 45,42 30,24" fill="#ef4444" stroke="#fecdd3" strokeWidth="1.4" />
          <path d="M64,27 L78,27" stroke="#fef08a" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="96" cy="27" r="12" fill="#f43f5e" stroke="#fff1f2" strokeWidth="1.5" />
        </g>
      )}

      {cardId === 'CONV_MALEDIZIONE_DEL_VUOTO' && (
        <g>
          <rect width="140" height="54" fill="#062c30" />
          <ellipse cx="70" cy="27" rx="50" ry="12" fill="none" stroke="#2dd4bf" strokeWidth="1.6" opacity="0.65" />
          <circle cx="70" cy="27" r="14" fill="#020617" stroke="#5eead4" strokeWidth="2" />
          <circle cx="70" cy="27" r="18" fill="none" stroke="#e879f9" strokeWidth="1" strokeDasharray="4 3" />
        </g>
      )}

      {cardId === 'CONV_FIORITURA_ENERGETICA' && (
        <g>
          <rect width="140" height="54" fill="#133a44" />
          <polygon points="34,16 52,16 58,26 43,42 28,26" fill="#06b6d4" stroke="#cffafe" strokeWidth="1.4" />
          <polygon points="88,16 106,16 112,26 97,42 82,26" fill="#ef4444" stroke="#fecdd3" strokeWidth="1.4" />
          <path d="M60,20 Q70,10 80,20 M80,34 Q70,44 60,34" fill="none" stroke="#fde047" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {cardId === 'CONV_DUPLICAZIONE_DELLA_GEMMA' && (
        <g>
          <rect width="140" height="54" fill="#133a44" />
          <polygon points="36,16 54,16 60,26 45,42 30,26" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="1.4" />
          <polygon points="86,16 104,16 110,26 95,42 80,26" fill="#f472b6" stroke="#fce7f3" strokeWidth="1.4" />
          <path d="M70,10 L70,44 M62,27 L78,27" stroke="#fde047" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {cardId === 'CONV_BAGLIORE_LUMINOSO' && (
        <g>
          <rect width="140" height="54" fill="#164e63" />
          <circle cx="44" cy="27" r="12" fill="#0ea5e9" stroke="#e0f2fe" strokeWidth="1.5" />
          <path d="M62,27 L76,27" stroke="#fde047" strokeWidth="2.4" strokeLinecap="round" />
          <polygon points="84,14 102,14 108,24 93,42 78,24" fill="#22d3ee" stroke="#cffafe" strokeWidth="1.5" />
        </g>
      )}

      {cardId === 'CONV_METAMORFOSI' && (
        <g>
          <rect width="140" height="54" fill="#0f3d3e" />
          <circle cx="48" cy="27" r="14" fill="#0ea5e9" opacity="0.85" />
          <circle cx="92" cy="27" r="14" fill="#f43f5e" opacity="0.85" />
          <path d="M56,18 Q70,8 84,18 M84,36 Q70,46 56,36" fill="none" stroke="#f8fafc" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {cardId === 'CONV_DUPLICAZIONE_DELLA_SFERA' && (
        <g>
          <rect width="140" height="54" fill="#083344" />
          <circle cx="45" cy="27" r="13" fill="#0ea5e9" stroke="#bae6fd" strokeWidth="1.5" />
          <circle cx="95" cy="27" r="13" fill="#a855f7" stroke="#f3e8ff" strokeWidth="1.5" />
          <path d="M70,12 L70,42 M62,27 L78,27" stroke="#fde047" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {cardId === 'CONV_SINTESI_RUBINO' && (
        <g>
          <rect width="140" height="54" fill="#3f1126" />
          <circle cx="44" cy="27" r="12" fill="#f43f5e" stroke="#fecdd3" strokeWidth="1.5" />
          <polygon points="84,14 102,14 108,24 93,42 78,24" fill="#ef4444" stroke="#fca5a5" strokeWidth="1.5" />
          <path d="M60,27 L74,27" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}

      {cardId === 'CONV_SINTESI_ZAFFIRO' && (
        <g>
          <rect width="140" height="54" fill="#0c3547" />
          <circle cx="44" cy="27" r="12" fill="#0ea5e9" stroke="#bae6fd" strokeWidth="1.5" />
          <polygon points="84,14 102,14 108,24 93,42 78,24" fill="#22d3ee" stroke="#cffafe" strokeWidth="1.5" />
          <path d="M60,27 L74,27" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}

      {/* COMPANIONS (10) */}
      {cardId === 'COMP_CERVO_FOLGORANTE' && (
        <g>
          <rect width="140" height="54" fill="#231238" />
          <path d="M58,22 L46,6 M52,14 L40,12 M82,22 L94,6 M88,14 L100,12" stroke="#f0abfc" strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="70" cy="34" rx="14" ry="12" fill="#3b0764" stroke="#e879f9" strokeWidth="1.4" />
          <circle cx="65" cy="32" r="2" fill="#ffffff" />
          <circle cx="75" cy="32" r="2" fill="#ffffff" />
        </g>
      )}

      {cardId === 'COMP_TARTARUGA_FRANTUMANTE' && (
        <g>
          <rect width="140" height="54" fill="#231936" />
          <path d="M36,40 C38,16 52,10 70,10 C88,10 102,16 104,40 Z" fill="#581c87" stroke="#d8b4fe" strokeWidth="1.8" />
          <polygon points="60,20 80,20 86,30 54,30" fill="#7e22ce" stroke="#e9d5ff" strokeWidth="1" />
          <circle cx="106" cy="34" r="6" fill="#9333ea" />
          <circle cx="108" cy="33" r="1.5" fill="#fde047" />
        </g>
      )}

      {cardId === 'COMP_PROCIONE_MALEDETTO' && (
        <g>
          <rect width="140" height="54" fill="#1e1233" />
          <polygon points="48,22 44,8 60,16" fill="#64748b" />
          <polygon points="92,22 96,8 80,16" fill="#64748b" />
          <ellipse cx="70" cy="30" rx="20" ry="14" fill="#475569" stroke="#e879f9" strokeWidth="1.4" />
          <ellipse cx="62" cy="28" rx="6" ry="4" fill="#0f172a" />
          <ellipse cx="78" cy="28" rx="6" ry="4" fill="#0f172a" />
          <circle cx="62" cy="28" r="2" fill="#fde047" />
          <circle cx="78" cy="28" r="2" fill="#fde047" />
        </g>
      )}

      {cardId === 'COMP_IDRA_REPENTINA' && (
        <g>
          <rect width="140" height="54" fill="#27123a" />
          <path d="M44,48 Q40,26 50,18 M70,48 Q70,22 70,14 M96,48 Q100,26 90,18" stroke="#a855f7" strokeWidth="6" strokeLinecap="round" fill="none" />
          <circle cx="50" cy="16" r="5" fill="#e879f9" />
          <circle cx="70" cy="12" r="5.5" fill="#f0abfc" />
          <circle cx="90" cy="16" r="5" fill="#e879f9" />
        </g>
      )}

      {cardId === 'COMP_POLPO_OCCULTO' && (
        <g>
          <rect width="140" height="54" fill="#2e1042" />
          <circle cx="70" cy="22" r="14" fill="#9333ea" stroke="#f0abfc" strokeWidth="1.4" />
          <path d="M46,46 Q54,32 62,36 M60,48 Q66,34 70,36 M80,48 Q74,34 70,36 M94,46 Q86,32 78,36" fill="none" stroke="#c084fc" strokeWidth="3" strokeLinecap="round" />
          <circle cx="65" cy="22" r="2.3" fill="#fde047" />
          <circle cx="75" cy="22" r="2.3" fill="#fde047" />
        </g>
      )}

      {cardId === 'COMP_PANDA_PROTETTIVO' && (
        <g>
          <rect width="140" height="54" fill="#1e1b4b" />
          <circle cx="54" cy="16" r="7" fill="#0f172a" />
          <circle cx="86" cy="16" r="7" fill="#0f172a" />
          <ellipse cx="70" cy="30" rx="18" ry="15" fill="#f8fafc" stroke="#c084fc" strokeWidth="1.6" />
          <ellipse cx="62" cy="28" rx="4.5" ry="3.5" fill="#0f172a" />
          <ellipse cx="78" cy="28" rx="4.5" ry="3.5" fill="#0f172a" />
          <circle cx="62" cy="28" r="1.4" fill="#ffffff" />
          <circle cx="78" cy="28" r="1.4" fill="#ffffff" />
        </g>
      )}

      {cardId === 'COMP_CORVO_CURATIVO' && (
        <g>
          <rect width="140" height="54" fill="#132a2e" />
          <path d="M22,26 Q46,10 68,26 Q94,10 118,26 Q94,36 70,34 Q46,36 22,26 Z" fill="#1e1b4b" stroke="#5eead4" strokeWidth="1.4" />
          <circle cx="70" cy="26" r="9" fill="#0f172a" />
          <polygon points="67,29 73,29 70,35" fill="#facc15" />
          <circle cx="67" cy="24" r="1.8" fill="#2dd4bf" />
          <circle cx="73" cy="24" r="1.8" fill="#2dd4bf" />
        </g>
      )}

      {cardId === 'COMP_RICCIO_SPINOSO' && (
        <g>
          <rect width="140" height="54" fill="#3b0d1b" />
          <path d="M40,40 L34,20 L50,24 L56,8 L70,20 L84,8 L90,24 L106,20 L100,40 Z" fill="#9f1239" stroke="#fda4af" strokeWidth="1.3" />
          <ellipse cx="70" cy="36" rx="16" ry="10" fill="#fb7185" />
          <circle cx="64" cy="34" r="2" fill="#0f172a" />
          <circle cx="76" cy="34" r="2" fill="#0f172a" />
        </g>
      )}

      {cardId === 'COMP_TOPO_SAETTA' && (
        <g>
          <rect width="140" height="54" fill="#2b1742" />
          <circle cx="52" cy="18" r="10" fill="#a855f7" />
          <circle cx="88" cy="18" r="10" fill="#a855f7" />
          <ellipse cx="70" cy="30" rx="16" ry="13" fill="#4c1d95" stroke="#e879f9" strokeWidth="1.4" />
          <circle cx="64" cy="28" r="2.2" fill="#fde047" />
          <circle cx="76" cy="28" r="2.2" fill="#fde047" />
          <path d="M98,38 L118,22 L112,28 L128,16" fill="none" stroke="#fde047" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}

      {cardId === 'COMP_MOSTRO_PALUDE' && (
        <g>
          <rect width="140" height="54" fill="#052e16" />
          <ellipse cx="70" cy="34" rx="28" ry="16" fill="#15803d" stroke="#86efac" strokeWidth="1.5" />
          <circle cx="58" cy="24" r="5" fill="#4ade80" stroke="#14532d" strokeWidth="1.2" />
          <circle cx="82" cy="24" r="5" fill="#4ade80" stroke="#14532d" strokeWidth="1.2" />
          <circle cx="58" cy="24" r="2" fill="#052e16" />
          <circle cx="82" cy="24" r="2" fill="#052e16" />
          <path d="M54,36 L60,40 L66,36 L74,40 L80,36 L86,40" fill="none" stroke="#fef08a" strokeWidth="1.6" />
        </g>
      )}

      {/* COUNTERSPELLS (4) */}
      {cardId === 'CTR_API_OVUNQUE' && (
        <g>
          <rect width="140" height="54" fill="#422006" />
          <ellipse cx="44" cy="22" rx="9" ry="6" fill="#facc15" stroke="#1c1917" strokeWidth="1.4" />
          <ellipse cx="72" cy="32" rx="11" ry="7" fill="#facc15" stroke="#1c1917" strokeWidth="1.5" />
          <ellipse cx="100" cy="20" rx="9" ry="6" fill="#facc15" stroke="#1c1917" strokeWidth="1.4" />
          <path d="M68,26 L68,38 M75,26 L75,38" stroke="#1c1917" strokeWidth="2.2" />
        </g>
      )}

      {cardId === 'CTR_SCUDO_APPUNTITO' && (
        <g>
          <rect width="140" height="54" fill="#431407" />
          <path d="M70,8 L92,16 L88,38 L70,48 L52,38 L48,16 Z" fill="#d97706" stroke="#fef08a" strokeWidth="2" />
          <polygon points="70,18 76,30 64,30" fill="#fef3c7" />
        </g>
      )}

      {cardId === 'CTR_FUGA' && (
        <g>
          <rect width="140" height="54" fill="#2e1038" />
          <circle cx="46" cy="28" r="11" fill="#a855f7" opacity="0.35" stroke="#d8b4fe" strokeWidth="1.4" strokeDasharray="3 2" />
          <circle cx="94" cy="28" r="11" fill="#f59e0b" stroke="#fef08a" strokeWidth="1.8" />
          <path d="M60,28 L80,28" stroke="#f0abfc" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}

      {cardId === 'CTR_CUPOLA_PROTETTIVA' && (
        <g>
          <rect width="140" height="54" fill="#451a03" />
          <circle cx="70" cy="34" r="24" fill="#f59e0b" fillOpacity="0.3" stroke="#fde047" strokeWidth="2.2" />
          <path d="M52,32 Q70,12 88,32" fill="none" stroke="#fef3c7" strokeWidth="1.8" />
        </g>
      )}

      {/* EXPANSION CARDS THEMATIC ARTWORK (ICE STORM & MOLTEN ROCK) */}
      {!KNOWN_BASE_ART_IDS.has(cardId) && (() => {
        const def = getCardDef(cardId);
        const isIce = def.expansion === 'ICE_STORM';
        const isMolten = def.expansion === 'MOLTEN_ROCK';
        const bg = isIce ? '#082f49' : isMolten ? '#431407' : '#1e1033';
        const primary = isIce ? '#38bdf8' : isMolten ? '#f97316' : '#d946ef';
        const secondary = isIce ? '#e0f2fe' : isMolten ? '#fde047' : '#f0abfc';

        if (def.kind === 'ATTACK_SPELL') {
          return (
            <g>
              <rect width="140" height="54" fill={bg} />
              <circle cx="70" cy="27" r="32" fill={primary} opacity="0.22" />
              {isIce ? (
                <>
                  <polygon points="36,46 58,8 70,46" fill="#0284c7" stroke={secondary} strokeWidth="1.3" />
                  <polygon points="62,48 82,6 102,48" fill="#38bdf8" stroke="#ffffff" strokeWidth="1.4" opacity="0.88" />
                  <path d="M24,20 L34,20 M29,15 L29,25 M106,18 L116,18 M111,13 L111,23" stroke="#ffffff" strokeWidth="1.3" />
                </>
              ) : (
                <>
                  <path d="M10,50 Q42,10 70,26 T130,10 L130,54 L10,54 Z" fill="#ea580c" opacity="0.7" />
                  <path d="M36,48 C30,26 52,10 70,6 C88,10 110,26 104,48 Z" fill={primary} stroke={secondary} strokeWidth="1.6" opacity="0.9" />
                  <circle cx="70" cy="28" r="9" fill={secondary} opacity="0.9" />
                </>
              )}
            </g>
          );
        }

        if (def.kind === 'CONVERSION_SPELL') {
          return (
            <g>
              <rect width="140" height="54" fill={isIce ? '#0c2d48' : '#2c1215'} />
              <circle cx="48" cy="27" r="14" fill={primary} fillOpacity="0.35" stroke={secondary} strokeWidth="1.6" />
              <circle cx="92" cy="27" r="14" fill={secondary} fillOpacity="0.35" stroke={primary} strokeWidth="1.6" />
              <path d="M58,20 Q70,10 82,20 M82,34 Q70,44 58,34" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
            </g>
          );
        }

        if (def.kind === 'COMPANION') {
          return (
            <g>
              <rect width="140" height="54" fill={isIce ? '#102446' : '#351412'} />
              <circle cx="70" cy="28" r="24" fill={primary} opacity="0.22" />
              <polygon points="50,24 54,10 64,20" fill={primary} />
              <polygon points="90,24 86,10 76,20" fill={primary} />
              <ellipse cx="70" cy="30" rx="18" ry="14" fill={primary} stroke={secondary} strokeWidth="1.5" />
              <circle cx="63" cy="28" r="2.6" fill="#090711" />
              <circle cx="77" cy="28" r="2.6" fill="#090711" />
              <path d="M66,34 q4,3 8,0" fill="none" stroke="#090711" strokeWidth="1.5" strokeLinecap="round" />
            </g>
          );
        }

        if (def.kind === 'COUNTERSPELL') {
          return (
            <g>
              <rect width="140" height="54" fill={isIce ? '#0a2540' : '#3b1506'} />
              <path d="M70,7 L94,16 L90,38 L70,48 L50,38 L46,16 Z" fill={primary} fillOpacity="0.55" stroke={secondary} strokeWidth="2" />
              <circle cx="70" cy="27" r="7" fill={secondary} opacity="0.9" />
            </g>
          );
        }

        // Resource Card (e.g. RES_SHADOW_FRAGMENT)
        return (
          <g>
            <rect width="140" height="54" fill="#1e0b36" />
            <circle cx="70" cy="27" r="22" fill="#d946ef" opacity="0.28" />
            <path d="M70,7 C60,18 54,24 54,34 C54,43 61,49 70,49 C79,49 86,43 86,34 C86,24 80,18 70,7 Z" fill="#d946ef" stroke="#f5d0fe" strokeWidth="1.8" />
          </g>
        );
      })()}
    </svg>
  );
}
