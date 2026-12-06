import React from 'react';

/**
 * Custom original stylized SVG header art for every card in Umbra Hex.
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
      {/* ATTACK SPELLS */}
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

      {cardId === 'ATK_MANO_PESANTE' && (
        <g>
          <rect width="140" height="54" fill="#450a1e" />
          <circle cx="72" cy="27" r="28" fill="#f43f5e" opacity="0.3" />
          <path d="M40,42 C34,26 42,12 58,14 L88,12 C102,14 106,30 96,42 Z" fill="#fb7185" stroke="#881337" strokeWidth="1.5" />
          <path d="M52,22 L86,22 M54,30 L84,30" stroke="#fff1f2" strokeWidth="2" strokeLinecap="round" opacity="0.65" />
          <path d="M18,16 L32,24 M118,14 L104,22 M20,40 L34,34" stroke="#fde047" strokeWidth="2" strokeLinecap="round" />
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

      {cardId === 'ATK_INSETTO_FULMINE' && (
        <g>
          <rect width="140" height="54" fill="#4c1130" />
          <path d="M16,44 L48,24 L42,32 L78,12 L72,22 L124,10" fill="none" stroke="#fde047" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx="72" cy="30" rx="14" ry="9" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.4" />
          <ellipse cx="64" cy="18" rx="9" ry="5" fill="#ffffff" opacity="0.7" transform="rotate(-20 64 18)" />
          <ellipse cx="80" cy="18" rx="9" ry="5" fill="#ffffff" opacity="0.7" transform="rotate(20 80 18)" />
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

      {cardId === 'ATK_ONDATA_ABISSALE' && (
        <g>
          <rect width="140" height="54" fill="#082f49" />
          <path d="M0,44 Q32,12 68,26 T140,18 L140,54 L0,54 Z" fill="#0284c7" />
          <path d="M0,48 Q40,20 82,34 T140,26 L140,54 L0,54 Z" fill="#38bdf8" opacity="0.8" />
          <path d="M26,28 Q50,12 72,22" fill="none" stroke="#e0f2fe" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="96" cy="18" r="3" fill="#bae6fd" />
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

      {cardId === 'ATK_TEMPESTA_DOMBRA' && (
        <g>
          <rect width="140" height="54" fill="#170a2e" />
          <ellipse cx="70" cy="16" rx="46" ry="14" fill="#4c1d95" />
          <ellipse cx="52" cy="18" rx="22" ry="10" fill="#6d28d9" />
          <ellipse cx="90" cy="18" rx="24" ry="10" fill="#5b21b6" />
          <path d="M46,24 L38,44 M70,24 L62,48 L74,38 L68,52 M96,24 L102,44" stroke="#38bdf8" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <circle cx="70" cy="16" r="4" fill="#e879f9" />
        </g>
      )}

      {/* CONVERSION SPELLS */}
      {cardId === 'CONV_MALEDIZIONE_DEL_VUOTO' && (
        <g>
          <rect width="140" height="54" fill="#062c30" />
          <ellipse cx="70" cy="27" rx="50" ry="12" fill="none" stroke="#2dd4bf" strokeWidth="1.6" opacity="0.65" />
          <circle cx="70" cy="27" r="14" fill="#020617" stroke="#5eead4" strokeWidth="2" />
          <circle cx="70" cy="27" r="18" fill="none" stroke="#e879f9" strokeWidth="1" strokeDasharray="4 3" />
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

      {cardId === 'CONV_SINTESI_ZAFFIRO' && (
        <g>
          <rect width="140" height="54" fill="#0c3547" />
          <circle cx="44" cy="27" r="12" fill="#0ea5e9" stroke="#bae6fd" strokeWidth="1.5" />
          <polygon points="84,14 102,14 108,24 93,42 78,24" fill="#22d3ee" stroke="#cffafe" strokeWidth="1.5" />
          <path d="M60,27 L74,27" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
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

      {cardId === 'CONV_DUPLICAZIONE_DELLA_GEMMA' && (
        <g>
          <rect width="140" height="54" fill="#133a44" />
          <polygon points="36,16 54,16 60,26 45,42 30,26" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="1.4" />
          <polygon points="86,16 104,16 110,26 95,42 80,26" fill="#f472b6" stroke="#fce7f3" strokeWidth="1.4" />
          <path d="M70,10 L70,44 M62,27 L78,27" stroke="#fde047" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {/* COMPANIONS */}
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

      {cardId === 'COMP_CERVO_FOLGORANTE' && (
        <g>
          <rect width="140" height="54" fill="#231238" />
          <path d="M58,22 L46,6 M52,14 L40,12 M82,22 L94,6 M88,14 L100,12" stroke="#f0abfc" strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="70" cy="34" rx="14" ry="12" fill="#3b0764" stroke="#e879f9" strokeWidth="1.4" />
          <circle cx="65" cy="32" r="2" fill="#ffffff" />
          <circle cx="75" cy="32" r="2" fill="#ffffff" />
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

      {cardId === 'COMP_GUFO_DOMBRA' && (
        <g>
          <rect width="140" height="54" fill="#1e1233" />
          <ellipse cx="70" cy="30" rx="18" ry="16" fill="#4c1d95" stroke="#c084fc" strokeWidth="1.4" />
          <circle cx="62" cy="26" r="5.5" fill="#fde047" />
          <circle cx="78" cy="26" r="5.5" fill="#fde047" />
          <circle cx="62" cy="26" r="2.2" fill="#090711" />
          <circle cx="78" cy="26" r="2.2" fill="#090711" />
          <polygon points="67,33 73,33 70,38" fill="#fb923c" />
        </g>
      )}

      {cardId === 'COMP_TARTARUGA_DI_FERRO' && (
        <g>
          <rect width="140" height="54" fill="#231936" />
          <path d="M36,40 C38,16 52,10 70,10 C88,10 102,16 104,40 Z" fill="#581c87" stroke="#d8b4fe" strokeWidth="1.8" />
          <polygon points="60,20 80,20 86,30 54,30" fill="#7e22ce" stroke="#e9d5ff" strokeWidth="1" />
          <circle cx="106" cy="34" r="6" fill="#9333ea" />
          <circle cx="108" cy="33" r="1.5" fill="#fde047" />
        </g>
      )}

      {cardId === 'COMP_VOLPE_ARDENTE' && (
        <g>
          <rect width="140" height="54" fill="#3b0d1b" />
          <polygon points="50,24 44,6 62,16" fill="#f97316" />
          <polygon points="90,24 96,6 78,16" fill="#f97316" />
          <ellipse cx="70" cy="32" rx="18" ry="14" fill="#ea580c" stroke="#fde047" strokeWidth="1.4" />
          <circle cx="63" cy="29" r="2.2" fill="#fef08a" />
          <circle cx="77" cy="29" r="2.2" fill="#fef08a" />
        </g>
      )}

      {cardId === 'COMP_LONTRA_GLACIALE' && (
        <g>
          <rect width="140" height="54" fill="#0b2c44" />
          <ellipse cx="70" cy="32" rx="18" ry="14" fill="#0284c7" stroke="#bae6fd" strokeWidth="1.4" />
          <circle cx="54" cy="22" r="5" fill="#0369a1" />
          <circle cx="86" cy="22" r="5" fill="#0369a1" />
          <circle cx="64" cy="29" r="2.2" fill="#e0f2fe" />
          <circle cx="76" cy="29" r="2.2" fill="#e0f2fe" />
          <polygon points="24,40 32,18 40,40" fill="#67e8f9" opacity="0.55" />
          <polygon points="104,40 112,18 120,40" fill="#67e8f9" opacity="0.55" />
        </g>
      )}

      {cardId === 'COMP_FALENA_DEL_VUOTO' && (
        <g>
          <rect width="140" height="54" fill="#1d0d36" />
          <ellipse cx="46" cy="26" rx="22" ry="15" fill="#9333ea" stroke="#f0abfc" strokeWidth="1.2" opacity="0.85" />
          <ellipse cx="94" cy="26" rx="22" ry="15" fill="#9333ea" stroke="#f0abfc" strokeWidth="1.2" opacity="0.85" />
          <circle cx="44" cy="26" r="5" fill="#fde047" opacity="0.8" />
          <circle cx="96" cy="26" r="5" fill="#fde047" opacity="0.8" />
          <ellipse cx="70" cy="28" rx="5" ry="14" fill="#2e1065" />
        </g>
      )}

      {/* COUNTERSPELLS */}
      {cardId === 'CTR_CUPOLA_PROTETTIVA' && (
        <g>
          <rect width="140" height="54" fill="#451a03" />
          <circle cx="70" cy="34" r="24" fill="#f59e0b" fillOpacity="0.3" stroke="#fde047" strokeWidth="2.2" />
          <path d="M52,32 Q70,12 88,32" fill="none" stroke="#fef3c7" strokeWidth="1.8" />
        </g>
      )}

      {cardId === 'CTR_SCUDO_RIFLETTENTE' && (
        <g>
          <rect width="140" height="54" fill="#431407" />
          <path d="M70,8 L92,16 L88,38 L70,48 L52,38 L48,16 Z" fill="#d97706" stroke="#fef08a" strokeWidth="2" />
          <path d="M22,26 L44,26 M96,26 L118,26" stroke="#fb7185" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}

      {cardId === 'CTR_PASSO_DOMBRA' && (
        <g>
          <rect width="140" height="54" fill="#2e1038" />
          <circle cx="46" cy="28" r="11" fill="#a855f7" opacity="0.35" stroke="#d8b4fe" strokeWidth="1.4" strokeDasharray="3 2" />
          <circle cx="94" cy="28" r="11" fill="#f59e0b" stroke="#fef08a" strokeWidth="1.8" />
          <path d="M60,28 L80,28" stroke="#f0abfc" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}

      {cardId === 'CTR_RISUCCHIO_ESAGONALE' && (
        <g>
          <rect width="140" height="54" fill="#3b0764" />
          <polygon points="70,8 88,18 88,36 70,46 52,36 52,18" fill="none" stroke="#f59e0b" strokeWidth="2.2" />
          <polygon points="70,15 81,21 81,33 70,39 59,33 59,21" fill="#d946ef" opacity="0.6" />
          <circle cx="70" cy="27" r="4" fill="#fef08a" />
        </g>
      )}
    </svg>
  );
}
