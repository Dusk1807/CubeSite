// Einfache, kindgerechte SVG-Zeichnungen (viewBox 0 0 200 200).
// Eigene Motive: einfach eine neue ID mit SVG-Inhalt ergänzen
// und in config.js unter MUELL eintragen.

const L = '#3b2f2f'; // Linienfarbe
const S = `stroke="${L}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
const S3 = `stroke="${L}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"`;

export const ICONS = {
  // ---------------- Papier ----------------
  zeitung: `
    <g transform="rotate(-8 100 100)">
      <rect x="35" y="42" width="130" height="118" fill="#f6f2e8" ${S}/>
      <rect x="50" y="56" width="100" height="18" rx="2" fill="#4a4a4a"/>
      <path d="M50 92h42M50 106h42M50 120h42M50 134h42M50 148h100" stroke="#9a9a9a" stroke-width="5" stroke-linecap="round"/>
      <rect x="104" y="86" width="46" height="50" fill="#9cc6ec" ${S3}/>
      <circle cx="120" cy="104" r="7" fill="#ffd54f"/>
    </g>`,
  karton: `
    <path d="M40 82 L22 58 L82 44 L100 62Z" fill="#e0b47a" ${S}/>
    <path d="M160 82 L178 58 L118 44 L100 62Z" fill="#e0b47a" ${S}/>
    <path d="M40 82 L100 62 L160 82 L160 148 L100 170 L40 148Z" fill="#c99257" ${S}/>
    <path d="M40 82 L100 104 L160 82 M100 104 L100 170" fill="none" ${S}/>
    <path d="M62 120 l22 8" stroke="#8d6237" stroke-width="5" stroke-linecap="round"/>`,
  eierkarton: `
    <path d="M30 98 L46 56 L154 56 L170 98Z" fill="#d6cbb8" ${S}/>
    <rect x="25" y="98" width="150" height="52" rx="8" fill="#bfb29c" ${S}/>
    <path d="M30 102 q18 -38 36 0 q18 -38 36 0 q18 -38 36 0 q18 -38 34 0" fill="#e6dccb" ${S}/>`,
  papiertuete: `
    <path d="M78 72 q22 -46 44 0" fill="none" stroke="${L}" stroke-width="7" stroke-linecap="round"/>
    <path d="M52 70 L148 70 L158 170 L42 170Z" fill="#c9a06b" ${S}/>
    <path d="M52 70 L60 90 L140 90 L148 70" fill="#b78a55" ${S3}/>
    <circle cx="100" cy="128" r="18" fill="#7cb342" ${S3}/>`,
  brief: `
    <rect x="28" y="55" width="144" height="96" rx="6" fill="#f8f4ea" ${S}/>
    <path d="M30 60 L100 112 L170 60" fill="none" ${S}/>
    <rect x="138" y="66" width="22" height="26" fill="#ef6c6c" ${S3}/>
    <path d="M44 134h40" stroke="#9a9a9a" stroke-width="5" stroke-linecap="round"/>`,
  heft: `
    <rect x="50" y="34" width="104" height="134" rx="6" fill="#5aa9ef" ${S}/>
    <path d="M64 34 L64 168" ${S}/>
    <rect x="76" y="58" width="62" height="28" rx="3" fill="#ffffff" ${S3}/>
    <path d="M84 68h46M84 77h30" stroke="#9a9a9a" stroke-width="4" stroke-linecap="round"/>
    <path d="M80 132 l40 -20" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/>`,

  // ---------------- Gelbe Tonne ----------------
  joghurt: `
    <path d="M60 62 L140 62 L128 166 L72 166Z" fill="#ffffff" ${S}/>
    <path d="M64 96 L136 96 L132 132 L68 132Z" fill="#f48fb1"/>
    <circle cx="100" cy="114" r="11" fill="#e53950" ${S3}/>
    <path d="M100 103 l-5 -7 M100 103 l5 -7" stroke="#43a047" stroke-width="4" stroke-linecap="round"/>
    <rect x="52" y="48" width="96" height="15" rx="4" fill="#cfd8dc" ${S}/>`,
  dose: `
    <rect x="60" y="52" width="80" height="112" rx="8" fill="#b0bec5" ${S}/>
    <rect x="60" y="78" width="80" height="60" fill="#ef5350" ${S}/>
    <circle cx="100" cy="108" r="15" fill="#ffca28" ${S3}/>
    <ellipse cx="100" cy="53" rx="40" ry="9" fill="#dfe6ea" ${S}/>`,
  milch: `
    <rect x="80" y="28" width="40" height="12" fill="#bbdefb" ${S}/>
    <path d="M60 72 L80 40 L120 40 L140 72Z" fill="#bbdefb" ${S}/>
    <rect x="60" y="72" width="80" height="98" fill="#e8f3fd" ${S}/>
    <rect x="60" y="104" width="80" height="34" fill="#1e88e5"/>
    <text x="100" y="129" font-size="21" font-weight="bold" text-anchor="middle" font-family="Arial, sans-serif" fill="#fff">MILCH</text>
    <path d="M60 72 L140 72" ${S}/>`,
  chips: `
    <path d="M56 42 L144 42 L138 100 L150 162 L50 162 L62 100Z" fill="#ffca28" ${S}/>
    <path d="M56 42 l8 -8 l8 8 l8 -8 l8 8 l8 -8 l8 8 l8 -8 l8 8 l8 -8 l8 8 l8 -8 l8 8" fill="none" ${S3}/>
    <ellipse cx="100" cy="108" rx="28" ry="20" fill="#ffe9a8" ${S3}/>
    <rect x="70" y="58" width="60" height="18" rx="4" fill="#e53935"/>`,
  shampoo: `
    <rect x="78" y="30" width="44" height="16" rx="4" fill="#00838f" ${S}/>
    <rect x="86" y="46" width="28" height="24" fill="#4dd0e1" ${S}/>
    <rect x="62" y="70" width="76" height="100" rx="20" fill="#80deea" ${S}/>
    <rect x="76" y="100" width="48" height="40" rx="6" fill="#ffffff" ${S3}/>
    <circle cx="152" cy="60" r="9" fill="#e1f5fe" ${S3}/><circle cx="160" cy="88" r="6" fill="#e1f5fe" ${S3}/>`,

  // ---------------- Restmüll ----------------
  windel: `
    <path d="M38 62 L162 62 L150 102 Q100 172 50 102Z" fill="#ffffff" ${S}/>
    <path d="M62 92 Q100 118 138 92" fill="none" stroke="#90caf9" stroke-width="5" stroke-linecap="round"/>
    <rect x="30" y="56" width="28" height="20" rx="4" fill="#81d4fa" ${S3}/>
    <rect x="142" y="56" width="28" height="20" rx="4" fill="#81d4fa" ${S3}/>
    <circle cx="100" cy="122" r="7" fill="#ffd54f"/>`,
  tasse: `
    <path d="M152 88 q34 6 0 46" fill="none" stroke="${L}" stroke-width="14" stroke-linecap="round"/>
    <path d="M152 88 q34 6 0 46" fill="none" stroke="#ef9a9a" stroke-width="6" stroke-linecap="round"/>
    <path d="M44 72 L92 72 L102 96 L88 116 L96 162 L58 162 Q46 162 46 150Z" fill="#ef9a9a" ${S}/>
    <path d="M112 72 L154 72 L154 150 Q154 162 142 162 L108 162 L100 118 L114 96Z" fill="#ef9a9a" ${S}/>
    <circle cx="70" cy="110" r="8" fill="#fff" opacity=".8"/>`,
  staubsauger: `
    <rect x="56" y="58" width="88" height="110" rx="16" fill="#a1887f" ${S}/>
    <rect x="44" y="40" width="112" height="30" rx="5" fill="#ffcc80" ${S}/>
    <circle cx="100" cy="55" r="9" fill="#5d4037"/>
    <circle cx="40" cy="150" r="10" fill="#cfcfcf"/><circle cx="28" cy="135" r="7" fill="#dddddd"/>
    <circle cx="162" cy="160" r="9" fill="#cfcfcf"/>`,
  taschentuch: `
    <path d="M50 82 Q58 50 90 60 Q110 38 136 60 Q168 64 156 96 Q172 122 146 142 Q130 166 100 152 Q68 166 54 140 Q28 116 50 82Z" fill="#fafafa" ${S}/>
    <path d="M78 80 Q96 96 88 118 M118 76 Q110 100 128 118 M80 136 Q100 128 118 140" fill="none" stroke="#b0bec5" stroke-width="4" stroke-linecap="round"/>`,
  kaugummi: `
    <g transform="rotate(-14 70 140)"><rect x="34" y="124" width="76" height="30" rx="4" fill="#4fc3f7" ${S}/></g>
    <path d="M74 92 Q62 60 96 62 Q122 44 138 70 Q164 86 144 112 Q132 134 102 124 Q72 128 74 92Z" fill="#f48fb1" ${S}/>
    <path d="M96 82 q10 -8 20 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>`,
  zahnbuerste: `
    <g transform="rotate(-35 100 100)">
      <rect x="16" y="92" width="130" height="18" rx="9" fill="#7e57c2" ${S}/>
      <path d="M128 92 L128 66 M138 92 L138 64 M148 92 L148 66 M158 92 L158 68 M168 92 L168 72" stroke="#b2ebf2" stroke-width="7" stroke-linecap="round"/>
      <path d="M128 92 L128 66 M138 92 L138 64 M148 92 L148 66 M158 92 L158 68 M168 92 L168 72" stroke="${L}" stroke-width="2" stroke-linecap="round" opacity=".5"/>
      <rect x="120" y="90" width="56" height="20" rx="8" fill="#7e57c2" ${S}/>
    </g>`,

  // ---------------- Biomüll ----------------
  apfel: `
    <path d="M100 40 L104 22" ${S}/>
    <path d="M104 30 q22 -14 30 4 q-18 8 -30 -4Z" fill="#7cb342" ${S3}/>
    <path d="M82 58 Q100 66 118 58 Q104 82 110 104 Q104 126 118 146 Q100 138 82 146 Q96 126 90 104 Q96 82 82 58Z" fill="#fff6dc" ${S}/>
    <path d="M66 52 Q100 30 134 52 Q100 68 66 52Z" fill="#e53935" ${S}/>
    <path d="M66 150 Q100 132 134 150 Q100 174 66 150Z" fill="#e53935" ${S}/>
    <ellipse cx="96" cy="98" rx="4" ry="7" fill="#5d4037"/><ellipse cx="106" cy="112" rx="4" ry="7" fill="#5d4037"/>`,
  banane: `
    <path d="M60 58 Q66 148 156 140 Q164 134 158 126 Q88 128 78 52Z" fill="#ffe14d" ${S}/>
    <path d="M70 56 Q52 28 36 40 Q56 46 60 64Z" fill="#fdd835" ${S}/>
    <path d="M72 54 Q88 26 100 38 Q84 46 78 64Z" fill="#fdd835" ${S}/>
    <circle cx="96" cy="120" r="4" fill="#6d4c41"/><circle cx="120" cy="128" r="3.5" fill="#6d4c41"/><circle cx="80" cy="96" r="3" fill="#6d4c41"/>
    <path d="M156 140 l10 4" ${S}/>`,
  eierschale: `
    <path d="M34 118 Q34 168 80 168 Q124 168 124 118 L112 128 L100 112 L88 130 L76 112 L62 128 L50 112Z" fill="#fff3e0" ${S}/>
    <g transform="rotate(160 130 80)">
      <path d="M96 90 Q96 130 130 130 Q164 130 164 90 L154 98 L144 86 L134 100 L122 86 L112 98 L104 86Z" fill="#ffe0b2" ${S}/>
    </g>`,
  salat: `
    <path d="M100 170 Q38 150 44 92 Q48 60 70 50 Q86 28 106 40 Q132 28 146 56 Q168 76 156 112 Q150 150 100 170Z" fill="#9ccc65" ${S}/>
    <path d="M100 164 L100 56 M100 122 L70 96 M100 100 L132 80 M100 142 L136 116 M100 80 L78 68" fill="none" stroke="#558b2f" stroke-width="4" stroke-linecap="round"/>`,
  teebeutel: `
    <path d="M100 80 L100 40" stroke="#8d8d8d" stroke-width="3"/>
    <rect x="84" y="20" width="32" height="24" rx="3" fill="#66bb6a" ${S3}/>
    <rect x="64" y="80" width="72" height="86" rx="8" fill="#f3ecda" ${S}/>
    <circle cx="86" cy="118" r="5" fill="#8d6e63"/><circle cx="108" cy="134" r="5" fill="#8d6e63"/><circle cx="114" cy="104" r="4" fill="#8d6e63"/><circle cx="90" cy="148" r="4" fill="#8d6e63"/>`,
};

// Symbole für die Front der Tonnen
const TONNEN_SYMBOL = {
  papier: `<rect x="84" y="122" width="32" height="38" fill="#fff" ${S3}/><path d="M90 133h20M90 142h20M90 151h14" stroke="#1556a8" stroke-width="3.5" stroke-linecap="round"/>`,
  gelb: `<g fill="none" stroke="#3b2f2f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
           <path d="M100 120 L118 152 L82 152Z"/><path d="M92 126 l8 -6 l2 10"/></g>`,
  rest: `<path d="M86 126 l28 28 M114 126 l-28 28" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`,
  bio: `<path d="M84 158 Q80 122 118 120 Q122 156 84 158Z" fill="#8bc34a" ${S3}/><path d="M86 156 L110 128" stroke="#3b2f2f" stroke-width="3" stroke-linecap="round"/>`,
};

export function tonneSvg(id, t) {
  return `
    <path d="M52 66 L148 66 L138 168 L62 168Z" fill="${t.farbe}" ${S}/>
    <path d="M70 80 L76 156 M130 80 L124 156" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity=".25"/>
    <circle cx="68" cy="172" r="11" fill="#333" ${S3}/><circle cx="132" cy="172" r="11" fill="#333" ${S3}/>
    <rect x="40" y="50" width="120" height="18" rx="6" fill="${t.deckel}" ${S}/>
    <rect x="84" y="38" width="32" height="12" rx="4" fill="${t.deckel}" ${S3}/>
    <circle cx="84" cy="94" r="11" fill="#fff" ${S3}/><circle cx="116" cy="94" r="11" fill="#fff" ${S3}/>
    <circle cx="86" cy="96" r="5" fill="#222"/><circle cx="118" cy="96" r="5" fill="#222"/>
    <path d="M90 108 q10 8 20 0" fill="none" stroke="#222" stroke-width="4" stroke-linecap="round"/>
    ${TONNEN_SYMBOL[id] || ''}`;
}

export function wrapSvg(inner) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="400" height="400">${inner}</svg>`;
}
