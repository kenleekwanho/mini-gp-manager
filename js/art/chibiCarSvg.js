// Q版實車畫風 F1 賽車向量繪圖引擎
// 結合厚塗漫畫描邊 Q 版比例（大頭立體安全帽、大寬胎、T-Cam、碳纖底板高光）＋ 4×4×4×4 模組化組件（尾翼／車身／頭翼／輪框）

import { DEFAULT_BODY_PARTS } from '../data/teams.js';

export const TYRE_COLORS = {
  S: '#ff2e43',
  M: '#ffd43b',
  H: '#eef2f6',
  I: '#22c55e',
  W: '#3b82f6'
};

export function renderChibiCarGarageSVG(team, options = {}) {
  const {
    tyre = 'S',
    helmet = { primary: '#ffd43b', secondary: '#111827', visor: '#00e5ff' },
    number = '11',
    width = 290,
    height = 128
  } = options;

  const c1 = team.colors?.primary || '#1e3264';
  const c2 = team.colors?.secondary || '#12182b';
  const c3 = team.colors?.accent || '#ffd43b';
  const c4 = team.colors?.trim || c3;
  const pattern = team.pattern || 'bolt';
  const bp = { ...DEFAULT_BODY_PARTS, ...(team.bodyParts || {}) };
  const tyreCol = TYRE_COLORS[tyre] || TYRE_COLORS.S;
  const uid = `f1_${Math.random().toString(36).slice(2, 8)}`;

  // 1. Rear Wing Shapes (4 distinct real-inspired profiles, facing RIGHT)
  const rearWingMarkup = buildRearWingSVG(bp.rearWing, c1, c2, c3, c4);

  // 2. Chassis + Engine Cover + Sidepod Path (4 distinct silhouettes)
  const { bodyPath, sidepodCut, airboxExtra } = buildChassisPaths(bp.chassis, c1, c2, c3, c4);

  // 3. Front Wing + Nosecone (4 distinct profiles)
  const frontWingMarkup = buildFrontWingSVG(bp.frontWing, c1, c2, c3, c4);

  // 4. Livery Pattern Decal clipped inside chassis body
  const liveryDecal = buildLiveryDecalSVG(pattern, c1, c2, c3, c4);

  // 5. Rear & Front Oversized Chibi Wheels (McLaren gets iconic 4-color Google Chrome wheel rim accents!)
  const wheelStyle = pattern === 'livery_mclaren' ? 'chrome_mclaren' : bp.wheels;
  const rearWheel = buildChibiWheelSVG(78, 92, 27, tyreCol, c3, c2, wheelStyle);
  const frontWheel = buildChibiWheelSVG(226, 96, 23, tyreCol, c3, c2, wheelStyle);

  return `
  <svg viewBox="0 0 320 132" width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg" style="overflow:visible;">
    <defs>
      <clipPath id="${uid}_clip">
        <path d="${bodyPath}"/>
      </clipPath>
      <linearGradient id="${uid}_shine" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.34"/>
        <stop offset="32%" stop-color="#ffffff" stop-opacity="0.06"/>
        <stop offset="68%" stop-color="#000000" stop-opacity="0.06"/>
        <stop offset="100%" stop-color="#000000" stop-opacity="0.42"/>
      </linearGradient>
      <linearGradient id="${uid}_visor" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.85"/>
        <stop offset="35%" stop-color="${helmet.visor || '#00e5ff'}" stop-opacity="1"/>
        <stop offset="100%" stop-color="#091326" stop-opacity="0.95"/>
      </linearGradient>
    </defs>

    <!-- Ground contact shadow & comic speed floor line -->
    <ellipse cx="164" cy="119" rx="134" ry="7" fill="#000" opacity="0.48"/>
    <line x1="18" y1="119" x2="306" y2="119" stroke="rgba(255,255,255,0.22)" stroke-width="1.5" stroke-linecap="round"/>

    <!-- Rear Suspension & Diffuser Underfloor (Evolves with Floor R&D!) -->
    <path d="M52 103 L244 105 L246 112 L68 112 L48 108 Z" fill="#18202c" stroke="#080b10" stroke-width="2.4"/>
    <path d="M98 106 L205 107 L202 111 L96 111 Z" fill="${(team.upgrades?.floor?.unlocked?.length || 0) >= 2 ? c3 : '#334155'}" opacity="${(team.upgrades?.floor?.unlocked?.length || 0) >= 2 ? '0.85' : '1'}"/>
    ${(team.upgrades?.floor?.unlocked?.length || 0) >= 1 ? `
      <polygon points="104,104 128,104 124,111 100,111" fill="${c3}" opacity="0.75"/>
      <polygon points="184,105 208,105 204,111 180,111" fill="${c3}" opacity="0.75"/>
    ` : ''}

    <!-- Rear Wing Assembly (Modular!) -->
    ${rearWingMarkup}

    <!-- T-Cam Antenna perched on airbox -->
    <g transform="translate(132, 34)">
      <rect x="4" y="5" width="4" height="9" fill="#1e293b" stroke="#080b10" stroke-width="1.5"/>
      <rect x="-2" y="1" width="16" height="5" rx="2.5" fill="${c3}" stroke="#080b10" stroke-width="1.8"/>
    </g>

    <!-- Oversized Expressive Chibi F1 Helmet (Comic Cel-Shaded!) -->
    <g transform="translate(142, 22)">
      <!-- Helmet Base & Rear Aero Spoiler -->
      <path d="M12 14 C16 2, 38 1, 46 12 C51 20, 50 32, 43 39 C35 45, 16 45, 9 36 C4 29, 7 19, 12 14 Z"
            fill="${helmet.primary}" stroke="#080b10" stroke-width="2.8"/>
      <!-- Rear Helmet Aero Fin -->
      <path d="M5 17 L16 11 L17 20 L6 23 Z" fill="${helmet.secondary}" stroke="#080b10" stroke-width="2"/>
      <!-- Bold Racing Graphic Stripe across helmet crown -->
      <path d="M12 13 Q28 4 44 13 L42 19 Q28 11 10 19 Z" fill="${helmet.secondary}"/>
      <path d="M14 27 Q26 30 38 35 L33 41 Q20 39 11 33 Z" fill="${c3}" opacity="0.9"/>
      <!-- Large Angled Reflective Visor -->
      <path d="M23 18 Q41 16 48 22 Q48 31 38 34 L22 31 Q19 25 23 18 Z"
            fill="url(#${uid}_visor)" stroke="#080b10" stroke-width="2.4"/>
      <!-- Visor Top Strip & Specular Shine -->
      <path d="M24 19 Q38 17 46 21" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" opacity="0.9"/>
      <polygon points="27,23 34,22 30,30 24,30" fill="#ffffff" opacity="0.55"/>
    </g>

    <!-- Sleek Modern F1 Halo -->
    <path d="M145 64 Q174 47 204 64" fill="none" stroke="#080b10" stroke-width="7.2" stroke-linecap="round"/>
    <path d="M145 64 Q174 47 204 64" fill="none" stroke="${c2}" stroke-width="4.4" stroke-linecap="round"/>
    <path d="M150 61 Q174 49 198 61" fill="none" stroke="${c3}" stroke-width="1.5" stroke-linecap="round" opacity="0.9"/>

    <!-- Main Chassis Body (Modular!) -->
    <path d="${bodyPath}" fill="${c1}" stroke="#080b10" stroke-width="2.8"/>

    <!-- Clipped Livery Decal + Sidepod Undercut + Cel-Shade Gloss -->
    <g clip-path="url(#${uid}_clip)">
      ${liveryDecal}
      ${sidepodCut}
      <rect x="30" y="32" width="280" height="82" fill="url(#${uid}_shine)"/>
      <!-- Crisp comic white highlight streak along upper bodywork -->
      <path d="M98 52 Q128 45 148 58" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" opacity="0.5"/>
      <path d="M196 67 Q226 71 258 83" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" opacity="0.45"/>
    </g>

    <!-- Crisp Comic Ink Outline Re-stroke -->
    <path d="${bodyPath}" fill="none" stroke="#080b10" stroke-width="2.8" stroke-linejoin="round"/>
    ${airboxExtra}

    <!-- Racing Number Badge on Engine Cover / Nose -->
    <rect x="114" y="72" width="24" height="15" rx="5" fill="#080b10" opacity="0.86" stroke="${c3}" stroke-width="1.2"/>
    <text x="126" y="83" text-anchor="middle" fill="#ffffff" font-size="10" font-weight="900" font-family="monospace">${number}</text>

    <!-- Sidepod Team Accent Tag -->
    <rect x="150" y="79" width="38" height="7" rx="3.5" fill="${c3}" opacity="0.92"/>
    <rect x="155" y="81" width="18" height="3" rx="1.5" fill="#080b10" opacity="0.65"/>

    <!-- Front Wing Assembly (Modular!) -->
    ${frontWingMarkup}

    <!-- Rear & Front Oversized Chibi Racing Wheels (Modular Rims!) -->
    ${rearWheel}
    ${frontWheel}
  </svg>`;
}

function buildRearWingSVG(style, c1, c2, c3, c4) {
  if (style === 'box') {
    // Tall square high-downforce Ferrari/Image-1 Car 1 style
    return `
      <g>
        <!-- DRS pod -->
        <path d="M46 46 Q52 38 60 46" fill="none" stroke="#080b10" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M22 42 L56 42 Q61 42 61 48 L58 84 L38 92 L22 72 Z" fill="${c1}" stroke="#080b10" stroke-width="2.6" stroke-linejoin="round"/>
        <rect x="24" y="45" width="34" height="9" rx="2" fill="${c2}" opacity="0.88"/>
        <rect x="44" y="56" width="12" height="12" rx="2" fill="${c3}"/>
        <path d="M22 70 L56 76 L54 84 L32 88 Z" fill="#334155" opacity="0.9"/>
      </g>`;
  }
  if (style === 'stepped') {
    // Stepped angular Mercedes/Image-1 Car 2 style
    return `
      <g>
        <path d="M26 42 L56 42 L59 56 L55 86 L34 90 L18 76 L26 62 Z" fill="${c2}" stroke="#080b10" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M28 45 L55 45 L57 62 L32 62 Z" fill="${c1}"/>
        <rect x="33" y="48" width="21" height="4.5" rx="2" fill="${c3}"/>
        <path d="M20 74 L52 74 L48 86 L32 88 Z" fill="${c1}" opacity="0.45"/>
      </g>`;
  }
  if (style === 'curved') {
    // Swooping rounded twin-tone McLaren/Image-1 Car 4 style
    return `
      <g>
        <path d="M18 52 Q22 38 46 40 Q60 42 58 60 L54 86 L34 90 Q18 78 18 52 Z" fill="${c3}" stroke="#080b10" stroke-width="2.6"/>
        <path d="M20 62 Q38 50 56 56 L54 84 L34 88 Q20 78 20 62 Z" fill="${c1}" stroke="#080b10" stroke-width="2"/>
        <path d="M22 65 Q38 55 55 60" fill="none" stroke="${c2}" stroke-width="4"/>
      </g>`;
  }
  // 'swept' (default: Red Bull Image-2 & Image-1 Car 3 swept speed wing!)
  return `
    <g>
      <!-- Swan-neck DRS actuator -->
      <path d="M52 54 Q58 38 66 50" fill="none" stroke="#080b10" stroke-width="4.2" stroke-linecap="round"/>
      <path d="M52 54 Q58 38 66 50" fill="none" stroke="#475569" stroke-width="2" stroke-linecap="round"/>
      <path d="M16 44 L50 48 Q58 50 58 59 L54 86 L36 90 L22 72 Z" fill="${c1}" stroke="#080b10" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M19 47 L52 51 L51 59 L22 55 Z" fill="${c3}"/>
      <path d="M23 57 L53 61 L52 72 L28 69 Z" fill="${c2}" opacity="0.88"/>
      <rect x="30" y="62" width="16" height="4" rx="2" fill="${c4}"/>
    </g>`;
}

function buildChassisPaths(style, c1, c2, c3, c4) {
  if (style === 'aero_sleek') {
    // Smooth low-drag sweeping Ferrari silhouette (Image 1 Car 1)
    return {
      bodyPath: 'M62 84 Q88 52 132 48 L152 52 L162 63 L204 64 Q246 72 284 94 L276 105 L64 105 Z',
      sidepodCut: `
        <path d="M98 96 Q146 84 204 94 L208 106 L94 106 Z" fill="${c2}" opacity="0.72"/>
        <path d="M110 86 Q155 78 200 88" fill="none" stroke="${c3}" stroke-width="3.2" stroke-linecap="round"/>`,
      airboxExtra: `<ellipse cx="144" cy="56" rx="4" ry="5" fill="#080b10"/>`
    };
  }
  if (style === 'bulky_intake') {
    // High rounded turbo airbox + stepped sidepod (Image 1 Car 3)
    return {
      bodyPath: 'M62 84 L92 66 Q106 42 138 42 Q152 43 158 58 L200 66 Q244 74 282 95 L276 105 L64 105 Z',
      sidepodCut: `
        <path d="M96 76 Q142 68 188 82 L188 105 L94 105 Z" fill="${c4}" opacity="0.82"/>
        <path d="M100 94 L196 94 L196 106 L96 106 Z" fill="${c2}" opacity="0.82"/>`,
      airboxExtra: `<circle cx="136" cy="51" r="5" fill="${c2}" stroke="#080b10" stroke-width="2"/>`
    };
  }
  if (style === 'wave_pod') {
    // Wavy arched sidepod & sculpted nose (Image 1 Car 4)
    return {
      bodyPath: 'M60 84 Q96 58 134 52 Q150 51 160 64 L198 63 Q240 68 282 95 L274 105 L64 105 Z',
      sidepodCut: `
        <path d="M96 104 Q142 74 196 98 L196 106 L96 106 Z" fill="${c2}" opacity="0.85"/>
        <path d="M96 98 Q144 72 198 94" fill="none" stroke="${c3}" stroke-width="4.2" stroke-linecap="round"/>`,
      airboxExtra: `<rect x="135" y="54" width="9" height="6" rx="2" fill="#080b10"/>`
    };
  }
  // 'sculpted' (default: Red Bull Image-2 & Image-1 Car 2 sharp shark-fin & deep undercut!)
  return {
    bodyPath: 'M62 82 L94 60 L132 45 L146 46 L156 62 L202 64 Q242 71 284 94 L276 105 L64 105 Z',
    sidepodCut: `
      <path d="M98 98 Q144 76 206 94 L208 106 L94 106 Z" fill="${c2}" opacity="0.88"/>
      <path d="M104 92 Q150 72 204 88" fill="none" stroke="${c3}" stroke-width="4.5" stroke-linecap="round"/>`,
    airboxExtra: `
      <path d="M132 46 L146 46 L149 58 L131 58 Z" fill="${c3}" stroke="#080b10" stroke-width="1.8"/>
      <rect x="138" y="49" width="5" height="6" rx="1.5" fill="#080b10"/>`
  };
}

function buildFrontWingSVG(style, c1, c2, c3, c4) {
  if (style === 'low_blade') {
    // Sleek low-profile flat nose wing (Image 1 Car 1)
    return `
      <g>
        <path d="M254 96 L305 97 Q312 100 309 109 L250 109 Z" fill="${c1}" stroke="#080b10" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M254 103 L309 104 L308 109 L250 109 Z" fill="#475569"/>
        <rect x="268" y="98" width="28" height="3.2" rx="1.5" fill="${c3}"/>
      </g>`;
  }
  if (style === 'curved_scoop') {
    // Chunky rounded scoop front wing (Image 1 Car 3)
    return `
      <g>
        <path d="M256 91 Q288 86 308 98 Q312 104 307 110 L254 110 Z" fill="${c3}" stroke="#080b10" stroke-width="2.6"/>
        <path d="M255 98 Q284 99 308 105 L306 110 L254 110 Z" fill="${c2}" opacity="0.9"/>
        <line x1="266" y1="94" x2="294" y2="96" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.65"/>
      </g>`;
  }
  if (style === 'shark_nose') {
    // Swooping low dome wing (Image 1 Car 4)
    return `
      <g>
        <path d="M250 106 Q278 86 308 100 Q312 106 306 110 L250 110 Z" fill="${c1}" stroke="#080b10" stroke-width="2.6"/>
        <path d="M258 104 Q280 94 304 104" fill="none" stroke="${c3}" stroke-width="3.2" stroke-linecap="round"/>
        <rect x="252" y="106" width="54" height="4" rx="2" fill="${c2}"/>
      </g>`;
  }
  // 'high_step' (default: tall aggressive multi-element wing like Image-2 Red Bull & Image-1 Car 2!)
  return `
    <g>
      <path d="M256 104 L268 86 Q282 86 308 100 Q312 105 307 110 L254 110 Z" fill="${c2}" stroke="#080b10" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M268 89 Q284 91 304 101 L296 105 L264 98 Z" fill="${c1}"/>
      <path d="M270 90 L298 101" fill="none" stroke="${c3}" stroke-width="2.8" stroke-linecap="round"/>
      <rect x="266" y="105" width="38" height="3.2" rx="1.5" fill="${c4}"/>
    </g>`;
}

function buildLiveryDecalSVG(pattern, c1, c2, c3, c4) {
  // ===== 10 REAL-WORLD 2025 F1 TEAM ICONIC LIVERIES (現實車隊專屬拉花) =====
  if (pattern === 'livery_mclaren') {
    // McLaren MCL39: Papaya front/sidepod + diagonal exposed Carbon Black rear + cyan swoosh!
    return `
      <path d="M54 44 L150 44 L118 108 L54 108 Z" fill="#111317"/>
      <path d="M138 66 L216 96 L204 108 L116 108 Z" fill="#111317" opacity="0.96"/>
      <path d="M144 46 L156 46 L124 108 L112 108 Z" fill="#FF8000"/>
      <path d="M158 76 Q198 78 242 94 L236 100 Q196 84 154 83 Z" fill="#00C2FF" opacity="0.95"/>
      <path d="M242 84 L286 96 L282 104 L238 92 Z" fill="#111317"/>`;
  }
  if (pattern === 'livery_ferrari') {
    // Scuderia Ferrari SF-25: Glossy Rosso Corsa + iconic 2025 slanted WHITE HP engine stripe + Modena yellow pinstripes + yellow shield!
    return `
      <path d="M104 44 L132 44 L156 108 L128 108 Z" fill="#FFFFFF" opacity="0.96"/>
      <path d="M131 44 L137 44 L161 108 L155 108 Z" fill="#0096D6" opacity="0.9"/>
      <path d="M64 88 L266 96 L264 100 L64 92 Z" fill="#FFF200"/>
      <path d="M64 93 L264 101 L262 104 L64 96 Z" fill="#FFFFFF" opacity="0.92"/>
      <polygon points="216,74 228,74 226,84 222,87 218,84" fill="#FFF200" stroke="#080b10" stroke-width="1.2"/>
      <rect x="64" y="100" width="218" height="8" fill="#151518"/>`;
  }
  if (pattern === 'livery_redbull') {
    // Red Bull RB21: Matte Navy + iconic YELLOW nose tip & airbox sun + charging RED BULL slash + white ORACLE bar!
    return `
      <path d="M116 44 L156 44 L158 68 Q134 72 114 66 Z" fill="#FFD43B"/>
      <path d="M84 82 Q112 58 148 64 L138 78 Q114 74 96 90 Z" fill="#E11D48"/>
      <polygon points="104,70 132,58 144,68 124,74" fill="#E11D48"/>
      <path d="M246 82 L288 94 L278 106 L236 94 Z" fill="#FFD43B"/>
      <path d="M148 80 L216 86 L214 93 L146 87 Z" fill="#FFFFFF" opacity="0.94"/>
      <path d="M64 96 L254 100 L252 108 L64 108 Z" fill="#0A1020"/>
      <path d="M150 96 L230 98 L228 102 L148 100 Z" fill="#E11D48"/>`;
  }
  if (pattern === 'livery_mercedes') {
    // Mercedes W16: Silver Arrow front nose fading into Carbon Black + flowing Petronas Teal ribbon + INEOS Crimson airbox + Silver stars!
    return `
      <path d="M186 58 L288 90 L280 108 L174 108 Z" fill="#C8D0D8"/>
      <path d="M168 64 L196 64 L182 108 L154 108 Z" fill="#94A3B8" opacity="0.6"/>
      <path d="M126 44 L152 44 L155 58 L124 58 Z" fill="#E11D48"/>
      <path d="M62 86 Q154 74 274 97 L270 103 Q154 81 62 93 Z" fill="#00D2BE"/>
      <circle cx="94" cy="68" r="2.2" fill="#E2E8F0" opacity="0.85"/>
      <circle cx="108" cy="62" r="2.6" fill="#E2E8F0" opacity="0.9"/>
      <circle cx="118" cy="74" r="2.0" fill="#E2E8F0" opacity="0.8"/>
      <circle cx="84" cy="76" r="1.8" fill="#E2E8F0" opacity="0.75"/>`;
  }
  if (pattern === 'livery_aston') {
    // Aston Martin AMR25: Metallic British Racing Green + razor-sharp Volt Lime aero line + white Aramco stripe!
    return `
      <path d="M60 94 Q152 82 276 99 L274 104 Q152 88 60 99 Z" fill="#CEDC00"/>
      <path d="M112 52 L152 52 L154 57 L110 57 Z" fill="#CEDC00"/>
      <path d="M144 76 L212 82 L210 89 L142 83 Z" fill="#FFFFFF" opacity="0.92"/>
      <path d="M60 100 L276 102 L274 108 L60 108 Z" fill="#072A25"/>`;
  }
  if (pattern === 'livery_williams') {
    // Williams FW47: Royal Blue + Deep Navy geometric rear + UNMISTAKABLE Duracell Copper-Gold airbox!
    return `
      <path d="M54 44 L144 44 L116 108 L54 108 Z" fill="#071B4B"/>
      <path d="M126 44 L152 44 L154 56 L124 56 Z" fill="#D97706"/>
      <path d="M124 56 L154 56 L155 64 L123 64 Z" fill="#111827"/>
      <path d="M132 76 L254 92 L250 97 L128 81 Z" fill="#00C2FF" opacity="0.9"/>
      <path d="M130 83 L248 98 L246 101 L128 86 Z" fill="#FFFFFF" opacity="0.92"/>
      <path d="M128 87 L244 102 L242 104 L126 89 Z" fill="#E11D48" opacity="0.9"/>`;
  }
  if (pattern === 'livery_alpine') {
    // Alpine A525: Metallic Alpine Blue + unmistakable BWT Hot Pink nosecone & sweeping diagonal sidepod!
    return `
      <path d="M196 62 L288 92 L280 108 L184 108 Z" fill="#FF5CB8"/>
      <path d="M114 78 L194 74 L182 96 L104 96 Z" fill="#FF5CB8" opacity="0.94"/>
      <path d="M60 94 L276 98 L274 108 L60 108 Z" fill="#121822"/>
      <path d="M112 76 L198 72 L196 76 L110 80 Z" fill="#FFFFFF" opacity="0.9"/>`;
  }
  if (pattern === 'livery_rb') {
    // Racing Bulls VCARB 02: Iconic 2025 ALL-WHITE + Cobalt Blue rear/bull motif + Yellow/Red nose bull badge!
    return `
      <path d="M58 58 L138 46 L118 106 L58 106 Z" fill="#1E40AF"/>
      <polygon points="88,82 126,56 146,68 118,86" fill="#3B82F6"/>
      <path d="M110 72 L144 62 L138 78 L108 82 Z" fill="#EF4444" opacity="0.92"/>
      <path d="M236 82 L274 92 L268 100 L230 90 Z" fill="#FACC15"/>
      <path d="M244 85 L268 92 L264 97 L240 90 Z" fill="#EF4444"/>
      <path d="M64 98 L274 100 L272 108 L64 108 Z" fill="#1E3A8A"/>`;
  }
  if (pattern === 'livery_haas') {
    // Haas VF-25: Crisp White upper + Matte Black lower & sidepods + sharp Haas Crimson Red speed stripe!
    return `
      <path d="M56 76 L248 92 L244 108 L56 108 Z" fill="#14161A"/>
      <path d="M60 72 L262 90 L258 97 L58 79 Z" fill="#E10600"/>
      <path d="M114 48 L152 48 L154 62 L112 62 Z" fill="#14161A"/>
      <path d="M118 52 L148 52 L149 56 L117 56 Z" fill="#E10600"/>`;
  }
  if (pattern === 'livery_sauber') {
    // Kick Sauber C45: Stealth Carbon Black rear + Electric Neon Fluo Green bold diagonal front & sidepod slash!
    return `
      <path d="M158 46 L288 90 L280 108 L134 108 Z" fill="#52E252"/>
      <path d="M138 56 L166 50 L142 108 L114 108 Z" fill="#22C55E" opacity="0.88"/>
      <path d="M110 86 L154 76 L146 92 L102 98 Z" fill="#52E252" opacity="0.92"/>
      <path d="M210 92 L278 100 L274 108 L206 108 Z" fill="#0F1318"/>`;
  }

  // ===== 6 PLAYER CUSTOMIZABLE LIVERY PATTERNS =====
  if (pattern === 'stripes') {
    return `
      <path d="M72 78 L254 88 L250 96 L70 86 Z" fill="${c3}" opacity="0.95"/>
      <path d="M88 68 L220 76 L216 82 L84 74 Z" fill="${c2}" opacity="0.78"/>`;
  }
  if (pattern === 'bolt') {
    return `
      <polygon points="84,88 136,54 128,70 198,62 154,90 162,76 102,94" fill="${c3}" opacity="0.96"/>
      <path d="M214 73 L274 92 L264 101 L204 82 Z" fill="${c4}" opacity="0.92"/>`;
  }
  if (pattern === 'split') {
    return `
      <path d="M54 44 L158 44 L132 108 L54 108 Z" fill="${c2}" opacity="0.9"/>
      <path d="M152 44 L164 44 L138 108 L126 108 Z" fill="${c3}"/>`;
  }
  if (pattern === 'checker') {
    let rects = '';
    for (let i = 0; i < 6; i++) {
      rects += `<rect x="${92 + i * 24}" y="72" width="12" height="10" fill="${c2}"/>`;
      rects += `<rect x="${104 + i * 24}" y="82" width="12" height="10" fill="${c2}"/>`;
      rects += `<rect x="${92 + i * 24}" y="82" width="12" height="10" fill="${c3}" opacity="0.7"/>`;
    }
    return rects;
  }
  if (pattern === 'carbon') {
    return `
      <path d="M64 84 L274 92 L270 106 L62 106 Z" fill="${c2}" opacity="0.9"/>
      <path d="M98 74 L236 82 L232 88 L94 80 Z" fill="${c3}"/>`;
  }
  // wings
  return `
    <path d="M78 90 Q148 56 246 88 L236 96 Q146 68 82 96 Z" fill="${c3}" opacity="0.95"/>
    <path d="M64 74 Q118 60 158 76 L148 84 Q114 70 64 82 Z" fill="${c2}" opacity="0.82"/>`;
}

function buildChibiWheelSVG(cx, cy, r, tyreCol, accentCol, rimDark, style) {
  let innerRim = '';
  const rr = r * 0.54;

  if (style === 'star5') {
    // Classic 5-spoke racing star rim (Image 1!)
    let spokes = '';
    for (let i = 0; i < 5; i++) {
      const a = (i * 72 - 90) * Math.PI / 180;
      const x2 = Math.cos(a) * (rr - 1);
      const y2 = Math.sin(a) * (rr - 1);
      spokes += `<line x1="0" y1="0" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${accentCol}" stroke-width="3.6" stroke-linecap="round"/>`;
    }
    innerRim = `
      <circle r="${rr.toFixed(1)}" fill="#1e293b" stroke="#080b10" stroke-width="2"/>
      ${spokes}
      <circle r="4.2" fill="#080b10" stroke="${accentCol}" stroke-width="1.5"/>
    `;
  } else if (style === 'twin5') {
    let spokes = '';
    for (let i = 0; i < 10; i++) {
      const a = (i * 36) * Math.PI / 180;
      const x2 = Math.cos(a) * (rr - 1);
      const y2 = Math.sin(a) * (rr - 1);
      spokes += `<line x1="0" y1="0" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#e2e8f0" stroke-width="2" stroke-linecap="round"/>`;
    }
    innerRim = `
      <circle r="${rr.toFixed(1)}" fill="#0f172a" stroke="#080b10" stroke-width="2"/>
      ${spokes}
      <circle r="4.5" fill="${accentCol}" stroke="#080b10" stroke-width="1.4"/>
    `;
  } else if (style === 'turbo_fan') {
    let blades = '';
    for (let i = 0; i < 8; i++) {
      const a = (i * 45) * Math.PI / 180;
      const x1 = Math.cos(a) * 3;
      const y1 = Math.sin(a) * 3;
      const x2 = Math.cos(a + 0.35) * (rr - 1);
      const y2 = Math.sin(a + 0.35) * (rr - 1);
      blades += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#94a3b8" stroke-width="2.6" stroke-linecap="round"/>`;
    }
    innerRim = `
      <circle r="${rr.toFixed(1)}" fill="#1e293b" stroke="${accentCol}" stroke-width="2"/>
      ${blades}
      <circle r="4.2" fill="${tyreCol}" stroke="#080b10" stroke-width="1.4"/>
    `;
  } else if (style === 'chrome_mclaren') {
    // McLaren Iconic 4-Color Google Chrome Wheel Covers!
    innerRim = `
      <circle r="${rr.toFixed(1)}" fill="#111317" stroke="#080b10" stroke-width="2.2"/>
      <circle r="${(rr * 0.72).toFixed(1)}" fill="none" stroke="#EA4335" stroke-width="3" stroke-dasharray="${(rr * 1.1).toFixed(1)} 99" transform="rotate(-45)"/>
      <circle r="${(rr * 0.72).toFixed(1)}" fill="none" stroke="#FBBC05" stroke-width="3" stroke-dasharray="${(rr * 1.1).toFixed(1)} 99" transform="rotate(45)"/>
      <circle r="${(rr * 0.72).toFixed(1)}" fill="none" stroke="#34A853" stroke-width="3" stroke-dasharray="${(rr * 1.1).toFixed(1)} 99" transform="rotate(135)"/>
      <circle r="${(rr * 0.72).toFixed(1)}" fill="none" stroke="#4285F4" stroke-width="3" stroke-dasharray="${(rr * 1.1).toFixed(1)} 99" transform="rotate(225)"/>
      <circle r="4.2" fill="#080b10" stroke="#FF8000" stroke-width="1.8"/>
    `;
  } else {
    // 'aero_disc' — Modern glossy F1 wheel cover with Image-2 comic shine!
    innerRim = `
      <circle r="${rr.toFixed(1)}" fill="${rimDark || '#151c28'}" stroke="#080b10" stroke-width="2.2"/>
      <path d="M${(-rr * 0.65).toFixed(1)} ${(-rr * 0.35).toFixed(1)} A${(rr * 0.72).toFixed(1)} ${(rr * 0.72).toFixed(1)} 0 0 1 ${(rr * 0.65).toFixed(1)} ${(-rr * 0.35).toFixed(1)}" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" opacity="0.45"/>
      <circle r="${(rr * 0.45).toFixed(1)}" fill="none" stroke="#475569" stroke-width="1.5"/>
      <circle r="4.4" fill="#080b10" stroke="${accentCol}" stroke-width="2"/>
      <circle r="1.8" fill="${accentCol}"/>
    `;
  }

  return `
    <g transform="translate(${cx}, ${cy})">
      <!-- Outer Chunky Tyre Rubber -->
      <circle r="${r}" fill="#171b24" stroke="#080b10" stroke-width="3.2"/>
      <!-- Comic Top Specular Highlight Arc on Rubber (Image 2 signature!) -->
      <path d="M${(-r * 0.68).toFixed(1)} ${(-r * 0.56).toFixed(1)} A${(r * 0.88).toFixed(1)} ${(r * 0.88).toFixed(1)} 0 0 1 ${(r * 0.68).toFixed(1)} ${(-r * 0.56).toFixed(1)}"
            fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" opacity="0.58"/>
      <!-- Glowing Pirelli Compound Sidewall Ring -->
      <circle r="${(r * 0.74).toFixed(1)}" fill="none" stroke="${tyreCol}" stroke-width="3.4" stroke-dasharray="${(r * 1.15).toFixed(1)} 5.5"/>
      ${innerRim}
    </g>
  `;
}

// Shared Real-World 2025 F1 Livery Top-Down Decal Drawer (used by Tactical Map, 2.5D Track & Close-Up Cutaways!)
export function drawCanvasTopLivery(ctx, pattern, colors, xMin, xMax, halfY) {
  const c2 = colors?.secondary || '#111827';
  const c3 = colors?.accent || '#ffd43b';
  const c4 = colors?.trim || c3;
  const span = xMax - xMin;
  const rx = (f) => xMin + span * f;

  if (pattern === 'livery_mclaren') {
    // Papaya front + Carbon Black rear V-split + cyan sidepod accent!
    ctx.fillStyle = '#111317';
    ctx.fillRect(rx(0.02), -halfY * 0.88, span * 0.44, halfY * 1.76);
    ctx.fillStyle = '#FF8000';
    ctx.fillRect(rx(0.18), -halfY * 0.28, span * 0.36, halfY * 0.56);
    ctx.fillStyle = '#00C2FF';
    ctx.fillRect(rx(0.46), -halfY * 0.78, span * 0.24, halfY * 0.26);
    ctx.fillRect(rx(0.46), halfY * 0.52, span * 0.24, halfY * 0.26);
    return;
  }
  if (pattern === 'livery_ferrari') {
    // Rosso Corsa + bold 2025 WHITE HP engine band + Modena Yellow nose shield & pinstripes!
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(rx(0.14), -halfY * 0.78, span * 0.14, halfY * 1.56);
    ctx.fillStyle = '#0096D6';
    ctx.fillRect(rx(0.27), -halfY * 0.74, span * 0.04, halfY * 1.48);
    ctx.fillStyle = '#FFF200';
    ctx.fillRect(rx(0.32), -halfY * 0.72, span * 0.46, halfY * 0.18);
    ctx.fillRect(rx(0.32), halfY * 0.54, span * 0.46, halfY * 0.18);
    ctx.fillRect(rx(0.78), -halfY * 0.22, span * 0.14, halfY * 0.44);
    return;
  }
  if (pattern === 'livery_redbull') {
    // Matte Navy + Yellow Airbox Sun + Crimson Red Bull slash + Yellow Nose Tip!
    ctx.fillStyle = '#FFD43B';
    ctx.fillRect(rx(0.80), -halfY * 0.34, span * 0.18, halfY * 0.68);
    ctx.fillRect(rx(0.16), -halfY * 0.36, span * 0.24, halfY * 0.72);
    ctx.fillStyle = '#E11D48';
    ctx.fillRect(rx(0.06), -halfY * 0.58, span * 0.26, halfY * 0.28);
    ctx.fillRect(rx(0.06), halfY * 0.30, span * 0.26, halfY * 0.28);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(rx(0.42), -halfY * 0.66, span * 0.26, halfY * 0.20);
    ctx.fillRect(rx(0.42), halfY * 0.46, span * 0.26, halfY * 0.20);
    return;
  }
  if (pattern === 'livery_mercedes') {
    // Silver Arrow front nose + Carbon Black rear + Petronas Teal dual ribbons + INEOS red airbox!
    ctx.fillStyle = '#C8D0D8';
    ctx.fillRect(rx(0.56), -halfY * 0.58, span * 0.42, halfY * 1.16);
    ctx.fillStyle = '#E11D48';
    ctx.fillRect(rx(0.24), -halfY * 0.28, span * 0.16, halfY * 0.56);
    ctx.fillStyle = '#00D2BE';
    ctx.fillRect(rx(0.06), -halfY * 0.74, span * 0.80, halfY * 0.20);
    ctx.fillRect(rx(0.06), halfY * 0.54, span * 0.80, halfY * 0.20);
    return;
  }
  if (pattern === 'livery_aston') {
    // British Racing Green + Volt Lime full-length edge stripes + white sidepod trim!
    ctx.fillStyle = '#CEDC00';
    ctx.fillRect(rx(0.06), -halfY * 0.80, span * 0.84, halfY * 0.20);
    ctx.fillRect(rx(0.06), halfY * 0.60, span * 0.84, halfY * 0.20);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(rx(0.32), -halfY * 0.22, span * 0.42, halfY * 0.44);
    return;
  }
  if (pattern === 'livery_williams') {
    // Royal Blue + Deep Navy rear + Duracell Copper-Gold airbox + cyan accents!
    ctx.fillStyle = '#071B4B';
    ctx.fillRect(rx(0.02), -halfY * 0.82, span * 0.38, halfY * 1.64);
    ctx.fillStyle = '#D97706';
    ctx.fillRect(rx(0.22), -halfY * 0.30, span * 0.18, halfY * 0.60);
    ctx.fillStyle = '#00C2FF';
    ctx.fillRect(rx(0.42), -halfY * 0.72, span * 0.44, halfY * 0.20);
    ctx.fillRect(rx(0.42), halfY * 0.52, span * 0.44, halfY * 0.20);
    return;
  }
  if (pattern === 'livery_alpine') {
    // Alpine Blue + BWT Hot Pink nosecone & sidepod blocks!
    ctx.fillStyle = '#FF5CB8';
    ctx.fillRect(rx(0.60), -halfY * 0.52, span * 0.38, halfY * 1.04);
    ctx.fillRect(rx(0.18), -halfY * 0.80, span * 0.30, halfY * 0.32);
    ctx.fillRect(rx(0.18), halfY * 0.48, span * 0.30, halfY * 0.32);
    return;
  }
  if (pattern === 'livery_rb') {
    // 2025 Pure Racing White + Cobalt Blue rear bull + Yellow/Red nose bull!
    ctx.fillStyle = '#1E40AF';
    ctx.fillRect(rx(0.02), -halfY * 0.80, span * 0.34, halfY * 1.60);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(rx(0.20), -halfY * 0.34, span * 0.18, halfY * 0.68);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(rx(0.76), -halfY * 0.28, span * 0.18, halfY * 0.56);
    return;
  }
  if (pattern === 'livery_haas') {
    // Racing White + Matte Black sidepods + bold Haas Crimson Red dual stripes!
    ctx.fillStyle = '#14161A';
    ctx.fillRect(rx(0.06), -halfY * 0.82, span * 0.58, halfY * 0.34);
    ctx.fillRect(rx(0.06), halfY * 0.48, span * 0.58, halfY * 0.34);
    ctx.fillStyle = '#E10600';
    ctx.fillRect(rx(0.12), -halfY * 0.48, span * 0.72, halfY * 0.18);
    ctx.fillRect(rx(0.12), halfY * 0.30, span * 0.72, halfY * 0.18);
    return;
  }
  if (pattern === 'livery_sauber') {
    // Stealth Carbon Black rear + Electric Neon Fluo Green front half & sidepod slashes!
    ctx.fillStyle = '#52E252';
    ctx.fillRect(rx(0.46), -halfY * 0.64, span * 0.52, halfY * 1.28);
    ctx.fillRect(rx(0.18), -halfY * 0.78, span * 0.30, halfY * 0.28);
    ctx.fillRect(rx(0.18), halfY * 0.50, span * 0.30, halfY * 0.28);
    return;
  }

  // Player custom patterns
  ctx.fillStyle = c3;
  ctx.fillRect(rx(0.10), -halfY * 0.28, span * 0.72, halfY * 0.56);
  if (pattern === 'split') {
    ctx.fillStyle = c2;
    ctx.fillRect(rx(0.02), -halfY * 0.75, span * 0.36, halfY * 1.50);
  } else if (pattern === 'bolt') {
    ctx.fillStyle = c4;
    ctx.fillRect(rx(0.72), -halfY * 0.34, span * 0.22, halfY * 0.68);
  }
}

// 俯視 2D Q 版賽車（Canvas 比賽畫面，也會依車隊的頭翼／尾翼／車身形狀變化輪廓！）
export function drawChibiCarTopDown(ctx, x, y, angle, car, scale = 1, opts = {}) {
  const { isPlayer = false, isSelected = false, wetness = 0 } = opts;
  const c1 = car.colors.primary;
  const c2 = car.colors.secondary;
  const c3 = car.colors.accent;
  const bp = car.bodyParts || DEFAULT_BODY_PARTS;
  const tyreCol = TYRE_COLORS[car.tyre] || '#fff';

  ctx.save();
  ctx.translate(x, y);

  // Rain water spray behind car
  if (wetness > 25 && !car.dnf && !car.inPit) {
    ctx.save();
    ctx.rotate(angle);
    const sprayAlpha = Math.min(0.45, (wetness / 100) * 0.45);
    const grad = ctx.createLinearGradient(-10 * scale, 0, -34 * scale, 0);
    grad.addColorStop(0, `rgba(186, 230, 253, ${sprayAlpha})`);
    grad.addColorStop(1, 'rgba(186, 230, 253, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-8 * scale, -5 * scale);
    ctx.lineTo(-34 * scale, -11 * scale);
    ctx.lineTo(-34 * scale, 11 * scale);
    ctx.lineTo(-8 * scale, 5 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Player / Selected outer halo ring
  if (isPlayer || isSelected) {
    ctx.beginPath();
    ctx.arc(0, 0, (isPlayer ? 17 : 15) * scale, 0, Math.PI * 2);
    ctx.strokeStyle = isSelected ? '#ffd43b' : '#00e5ff';
    ctx.lineWidth = (isPlayer ? 2.6 : 2) * scale;
    ctx.stroke();
  }

  // ERS Overtake purple glow
  if (car.ersMode === 'overtake' && car.ers > 5 && !car.dnf) {
    ctx.beginPath();
    ctx.arc(0, 0, 14 * scale, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(192, 132, 252, 0.28)';
    ctx.fill();
  }

  ctx.save();
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  // Chunky Chibi Wheels (4 corners, rear wider than front)
  const wheels = [
    [-7.8, -8.2, 6.6, 4.1],
    [-7.8, 4.1, 6.6, 4.1],
    [5.2, -7.5, 5.6, 3.5],
    [5.2, 4.0, 5.6, 3.5]
  ];
  for (const [wx, wy, ww, wh] of wheels) {
    ctx.fillStyle = '#11151d';
    roundRect(ctx, wx, wy, ww, wh, 1.5);
    ctx.fill();
    ctx.fillStyle = tyreCol;
    ctx.fillRect(wx + 1, wy < 0 ? wy : wy + wh - 1.1, ww - 2, 1.1);
  }

  // Modular Top-Down Rear Wing
  ctx.fillStyle = car.drsActive ? '#00e5ff' : c2;
  const rwWidth = bp.rearWing === 'box' ? 4.4 : bp.rearWing === 'swept' ? 3.2 : 3.8;
  const rwSpan = bp.rearWing === 'curved' ? 14.4 : 13.4;
  roundRect(ctx, -12.8, -rwSpan / 2, rwWidth, rwSpan, bp.rearWing === 'curved' ? 2.2 : 1.2);
  ctx.fill();
  ctx.strokeStyle = '#090c12';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Modular Top-Down Main Chibi Body / Sidepod width
  const podHalf = bp.chassis === 'bulky_intake' ? 6.8 : bp.chassis === 'wave_pod' ? 6.4 : bp.chassis === 'sculpted' ? 5.6 : 6.0;
  ctx.fillStyle = c1;
  ctx.beginPath();
  ctx.moveTo(-10, -4.8);
  ctx.quadraticCurveTo(-1, -podHalf, 11.5, -2.5);
  ctx.quadraticCurveTo(14.8, 0, 11.5, 2.5);
  ctx.quadraticCurveTo(-1, podHalf, -10, 4.8);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.clip();
  // Real-World Team Livery Top-Down Decal!
  drawCanvasTopLivery(ctx, car.pattern, car.colors, -10, 14, podHalf * 0.92);
  ctx.restore();
  ctx.strokeStyle = '#090c12';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Modular Top-Down Front Wing
  ctx.fillStyle = c2;
  const fwSpan = bp.frontWing === 'high_step' ? 14.2 : 13.0;
  if (bp.frontWing === 'shark_nose' || bp.frontWing === 'curved_scoop') {
    ctx.beginPath();
    ctx.moveTo(10.5, -fwSpan / 2);
    ctx.quadraticCurveTo(14.8, 0, 10.5, fwSpan / 2);
    ctx.lineTo(13.2, fwSpan / 2);
    ctx.quadraticCurveTo(16.6, 0, 13.2, -fwSpan / 2);
    ctx.closePath();
    ctx.fill();
  } else if (style === 'chrome_mclaren') {
    // McLaren Iconic 4-Color Google Chrome Wheel Covers!
    innerRim = `
      <circle r="${rr.toFixed(1)}" fill="#111317" stroke="#080b10" stroke-width="2.2"/>
      <circle r="${(rr * 0.72).toFixed(1)}" fill="none" stroke="#EA4335" stroke-width="3" stroke-dasharray="${(rr * 1.1).toFixed(1)} 99" transform="rotate(-45)"/>
      <circle r="${(rr * 0.72).toFixed(1)}" fill="none" stroke="#FBBC05" stroke-width="3" stroke-dasharray="${(rr * 1.1).toFixed(1)} 99" transform="rotate(45)"/>
      <circle r="${(rr * 0.72).toFixed(1)}" fill="none" stroke="#34A853" stroke-width="3" stroke-dasharray="${(rr * 1.1).toFixed(1)} 99" transform="rotate(135)"/>
      <circle r="${(rr * 0.72).toFixed(1)}" fill="none" stroke="#4285F4" stroke-width="3" stroke-dasharray="${(rr * 1.1).toFixed(1)} 99" transform="rotate(225)"/>
      <circle r="4.2" fill="#080b10" stroke="#FF8000" stroke-width="1.8"/>
    `;
  } else {
    roundRect(ctx, 10.5, -fwSpan / 2, 3.4, fwSpan, 1.3);
    ctx.fill();
  }
  ctx.fillStyle = c3;
  ctx.fillRect(12.2, -fwSpan / 2 + 1.2, 1.2, fwSpan - 2.4);

  // Big Cute Chibi Helmet in Cockpit
  ctx.beginPath();
  ctx.arc(-0.5, 0, 4.4, 0, Math.PI * 2);
  ctx.fillStyle = car.helmet.primary;
  ctx.fill();
  ctx.strokeStyle = '#090c12';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Helmet Visor
  ctx.beginPath();
  ctx.arc(1.3, 0, 2.3, -Math.PI * 0.45, Math.PI * 0.45);
  ctx.fillStyle = car.helmet.visor;
  ctx.fill();

  ctx.restore();

  // Label Tag for player or selected car (or zoomed follow-cam)
  if (isPlayer || isSelected || scale >= 1.35) {
    const tag = car.code;
    ctx.font = `900 ${Math.max(8, Math.round(8.5 * Math.min(scale, 1.25)))}px monospace`;
    const tw = ctx.measureText(tag).width + 8;
    const ty = -18 * scale;
    ctx.fillStyle = isPlayer ? 'rgba(9, 12, 18, 0.92)' : 'rgba(15, 23, 42, 0.85)';
    roundRect(ctx, -tw / 2, ty - 7, tw, 12, 4);
    ctx.fill();
    ctx.strokeStyle = isPlayer ? '#00e5ff' : c1;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tag, 0, ty - 0.5);
  }

  // Cute Q版 Emotion Bubble!
  if (car.bubble && car.bubbleTimer > 0) {
    const by = -31 * scale;
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0b0e14';
    ctx.lineWidth = 1.6;
    roundRect(ctx, -11, by - 9, 22, 17, 7);
    ctx.fill();
    ctx.stroke();
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(car.bubble, 0, by);
    ctx.restore();
  }

  ctx.restore();
}

export function drawSafetyCarTopDown(ctx, x, y, angle, timeSec, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  ctx.fillStyle = '#006f62';
  roundRect(ctx, -11, -6.5, 22, 13, 4.5);
  ctx.fill();
  ctx.strokeStyle = '#ffd43b';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  roundRect(ctx, -3, -4.5, 8, 9, 2);
  ctx.fill();

  const flash = Math.floor(timeSec * 6) % 2 === 0;
  ctx.fillStyle = flash ? '#ffd43b' : '#22e584';
  ctx.fillRect(-1.5, -5.5, 3, 5.2);
  ctx.fillStyle = flash ? '#22e584' : '#ffd43b';
  ctx.fillRect(-1.5, 0.3, 3, 5.2);

  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.strokeStyle = flash ? 'rgba(255, 212, 59, 0.85)' : 'rgba(255, 159, 28, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.restore();

  ctx.save();
  ctx.translate(x, y - 16 * scale);
  ctx.fillStyle = '#ffd43b';
  roundRect(ctx, -12, -6, 24, 12, 4);
  ctx.fill();
  ctx.fillStyle = '#090c12';
  ctx.font = '900 8px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SC', 0, 0.5);
  ctx.restore();
}

export function renderCircuitMiniSVG(circuit, accent = '#00e5ff', width = 120, height = 84) {
  const pts = circuit.points;
  const d = buildRealTrackPathSVG(pts);
  const start = pts[0];
  return `
  <svg viewBox="0 0 100 100" width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
    <path d="${d}" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="6.2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${d}" fill="none" stroke="${accent}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="${start[0]}" cy="${start[1]}" r="3.6" fill="#ff1e3c" stroke="#fff" stroke-width="1.4"/>
  </svg>`;
}

function buildRealTrackPathSVG(pts) {
  if (!pts || !pts.length) return '';
  let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)} `;
  for (let i = 1; i < pts.length; i++) {
    d += `L ${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)} `;
  }
  return d + 'Z';
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

// 賽車六邊形性能雷達圖 SVG（極速 / 加速力 / 下壓力 / 過彎 / 保胎 / 空力效率，支援聯盟均值虛線＋研發升級即時預覽差值疊加！）
export function renderCarHexRadarSVG(metrics, options = {}) {
  const {
    size = 216,
    color = '#00e5ff',
    benchmark = null,
    previewMetrics = null,
    highlightAxes = [] // e.g. circuit targetAxes ['topSpeed', 'aeroEff']
  } = options;

  const axes = [
    { key: 'topSpeed', label: '極速', val: metrics.topSpeed, color: '#ff1e3c' },
    { key: 'accel', label: '加速力', val: metrics.accel, color: '#ff9f1c' },
    { key: 'downforce', label: '下壓力', val: metrics.downforce, color: '#00e5ff' },
    { key: 'cornering', label: '過彎', val: metrics.cornering, color: '#ffd43b' },
    { key: 'tyreCare', label: '保胎', val: metrics.tyreCare, color: '#22e584' },
    { key: 'aeroEff', label: '空力效', val: metrics.aeroEff, color: '#c084fc' }
  ];

  const cx = 114;
  const cy = 96;
  const maxR = 52;
  const uid = `chex_${Math.random().toString(36).slice(2, 7)}`;

  const ptAt = (idx, ratio) => {
    const a = (-90 + idx * 60) * Math.PI / 180;
    return [cx + Math.cos(a) * maxR * ratio, cy + Math.sin(a) * maxR * ratio];
  };

  const polyForRatio = ratio => axes.map((_, i) => ptAt(i, ratio).map(v => v.toFixed(1)).join(',')).join(' ');
  const valRatio = v => Math.max(0.18, Math.min(1, (v - 40) / 60));

  const dataPts = axes.map((ax, i) => ptAt(i, valRatio(ax.val)));
  const dataPoly = dataPts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ');

  let benchMarkup = '';
  if (benchmark) {
    const bPoly = axes.map((ax, i) => ptAt(i, valRatio(benchmark[ax.key] || 75)).map(v => v.toFixed(1)).join(',')).join(' ');
    benchMarkup = `<polygon points="${bPoly}" fill="rgba(255,212,59,0.05)" stroke="rgba(255,212,59,0.52)" stroke-width="1.3" stroke-dasharray="3.5 2.5"/>`;
  }

  // Projected Upgrade Preview Polygon (Glowing Emerald-Green overlay directly showing where the hexagon expands!)
  let previewMarkup = '';
  if (previewMetrics) {
    const pPts = axes.map((ax, i) => ptAt(i, valRatio(previewMetrics[ax.key] ?? ax.val)));
    const pPoly = pPts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ');
    const pDots = pPts.map((p, i) => {
      const diff = (previewMetrics[axes[i].key] ?? axes[i].val) - axes[i].val;
      if (diff === 0) return '';
      const dotCol = diff > 0 ? '#22e584' : '#ff6b81';
      return `
        <line x1="${dataPts[i][0].toFixed(1)}" y1="${dataPts[i][1].toFixed(1)}" x2="${p[0].toFixed(1)}" y2="${p[1].toFixed(1)}" stroke="${dotCol}" stroke-width="2.2" stroke-linecap="round"/>
        <circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4.6" fill="${dotCol}" opacity="0.28"/>
        <circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.2" fill="${dotCol}" stroke="#090c12" stroke-width="1.2"/>
      `;
    }).join('');
    previewMarkup = `
      <polygon points="${pPoly}" fill="rgba(34, 229, 132, 0.22)" stroke="#22e584" stroke-width="2.1" stroke-dasharray="4 2" stroke-linejoin="round"/>
      ${pDots}
    `;
  }

  const spokes = axes.map((ax, i) => {
    const [x, y] = ptAt(i, 1);
    const isTarget = highlightAxes.includes(ax.key);
    return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${isTarget ? 'rgba(255,212,59,0.45)' : 'rgba(255,255,255,0.12)'}" stroke-width="${isTarget ? '1.6' : '1'}"/>`;
  }).join('');

  const dots = dataPts.map((p, i) =>
    `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.2" fill="${axes[i].color}" stroke="#090c12" stroke-width="1.2"/>`
  ).join('');

  const labels = axes.map((ax, i) => {
    const a = (-90 + i * 60) * Math.PI / 180;
    const lx = cx + Math.cos(a) * (maxR + 24);
    const ly = cy + Math.sin(a) * (maxR + 19);
    const anchor = Math.abs(Math.cos(a)) < 0.2 ? 'middle' : Math.cos(a) > 0 ? 'start' : 'end';
    const dx = anchor === 'start' ? -6 : anchor === 'end' ? 6 : 0;
    const isTarget = highlightAxes.includes(ax.key);
    const diff = previewMetrics ? ((previewMetrics[ax.key] ?? ax.val) - ax.val) : 0;
    const diffSpan = diff !== 0
      ? `<tspan fill="${diff > 0 ? '#22e584' : '#ff6b81'}" font-size="9.5" font-weight="900"> ${diff > 0 ? '+' : ''}${diff}</tspan>`
      : '';
    return `
      <text x="${(lx + dx).toFixed(1)}" y="${(ly - 2.5).toFixed(1)}" text-anchor="${anchor}" fill="${isTarget ? '#ffd43b' : '#94a3b8'}" font-size="9.5" font-weight="${isTarget ? '900' : '700'}" font-family="sans-serif">${isTarget ? '★' : ''}${ax.label}</text>
      <text x="${(lx + dx).toFixed(1)}" y="${(ly + 9.5).toFixed(1)}" text-anchor="${anchor}" fill="${ax.color}" font-size="10.5" font-weight="900" font-family="monospace">${ax.val}${diffSpan}</text>
    `;
  }).join('');

  return `
  <svg viewBox="0 0 228 192" width="${size}" height="${Math.round(size * 0.84)}" xmlns="http://www.w3.org/2000/svg" style="display:block; margin:0 auto;">
    <defs>
      <linearGradient id="${uid}_fill" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${color}" stop-opacity="0.46"/>
        <stop offset="100%" stop-color="#ff1e3c" stop-opacity="0.28"/>
      </linearGradient>
    </defs>

    <polygon points="${polyForRatio(1.0)}" fill="rgba(15, 23, 42, 0.72)" stroke="rgba(255,255,255,0.2)" stroke-width="1.2"/>
    <polygon points="${polyForRatio(0.68)}" fill="none" stroke="rgba(255,255,255,0.11)" stroke-width="1" stroke-dasharray="3 2"/>
    <polygon points="${polyForRatio(0.38)}" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>
    ${spokes}
    ${benchMarkup}
    <polygon points="${dataPoly}" fill="url(#${uid}_fill)" stroke="${color}" stroke-width="2.2" stroke-linejoin="round"/>
    ${previewMarkup}
    ${dots}
    ${labels}
  </svg>`;
}
