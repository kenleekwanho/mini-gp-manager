// Q版車手大頭照（個人化髮型/表情/鬍鬚/賽車服）＋ 六邊形能力雷達圖 SVG ＋ 工程師頭像

export function renderChibiDriverPortraitSVG(driver, options = {}) {
  const {
    size = 42,
    showNumber = true,
    suitColor = null
  } = options;

  const look = driver?.look || {
    skin: '#f6d2b6',
    hair: '#3b2416',
    hairStyle: 'short',
    facialHair: 'none',
    expr: 'grin',
    suit: '#ff1e3c'
  };
  const accent = driver?.helmet?.primary || '#00e5ff';
  const ringCol = suitColor || look.suit || accent;
  const suit = suitColor || look.suit || '#1e293b';
  const num = showNumber && driver?.number !== undefined ? driver.number : '';
  const uid = `drv_${Math.random().toString(36).slice(2, 7)}`;

  const hairBack = buildHairBackSVG(look.hairStyle, look.hair);
  const hairFront = buildHairFrontSVG(look.hairStyle, look.hair);
  const facialHair = buildFacialHairSVG(look.facialHair, look.hair);
  const eyesAndMouth = buildFaceExprSVG(look.expr, look.hair);

  return `
  <svg viewBox="0 0 64 64" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0; overflow:visible;">
    <defs>
      <clipPath id="${uid}_circle">
        <circle cx="32" cy="32" r="28"/>
      </clipPath>
      <radialGradient id="${uid}_bg" cx="50%" cy="35%" r="65%">
        <stop offset="0%" stop-color="${ringCol}" stop-opacity="0.42"/>
        <stop offset="100%" stop-color="#0f1522" stop-opacity="1"/>
      </radialGradient>
    </defs>

    <!-- Portrait Medallion Frame -->
    <circle cx="32" cy="32" r="29.5" fill="url(#${uid}_bg)" stroke="${ringCol}" stroke-width="2.6"/>

    <g clip-path="url(#${uid}_circle)">
      <!-- F1 Racing Suit Shoulders & Fireproof Collar -->
      <path d="M10 64 Q14 48 32 48 Q50 48 54 64 Z" fill="${suit}" stroke="#090c12" stroke-width="2.4"/>
      <path d="M22 49 L32 58 L42 49" fill="none" stroke="${accent}" stroke-width="3.2" stroke-linejoin="round"/>
      <rect x="26" y="45" width="12" height="8" rx="3" fill="${look.skin}" stroke="#090c12" stroke-width="1.8"/>
      <!-- White Suit Collar Tab -->
      <path d="M23 48 Q32 53 41 48 L41 53 Q32 57 23 53 Z" fill="#f8fafc" stroke="#090c12" stroke-width="1.6"/>

      <!-- Back Hair (for braids / mullet / wavy) -->
      ${hairBack}

      <!-- Cute Chibi Ears -->
      <circle cx="15.5" cy="32" r="4.2" fill="${look.skin}" stroke="#090c12" stroke-width="2"/>
      <circle cx="48.5" cy="32" r="4.2" fill="${look.skin}" stroke="#090c12" stroke-width="2"/>

      <!-- Big Round Q-Chibi Face -->
      <path d="M16 28 C16 15, 48 15, 48 28 C48 41, 41 48, 32 48 C23 48, 16 41, 16 28 Z"
            fill="${look.skin}" stroke="#090c12" stroke-width="2.4"/>

      <!-- Rosy Chibi Cheeks -->
      <ellipse cx="21.5" cy="36" rx="3.4" ry="2" fill="#ff6b81" opacity="0.34"/>
      <ellipse cx="42.5" cy="36" rx="3.4" ry="2" fill="#ff6b81" opacity="0.34"/>

      <!-- Facial Hair (Stubble / Beard / Bottas Mustache) -->
      ${facialHair}

      <!-- Expressive Anime/Chibi Eyes, Brows & Smile -->
      ${eyesAndMouth}

      <!-- Front Hair Bangs -->
      ${hairFront}
    </g>

    <!-- Crisp Outer Rim Shine -->
    <circle cx="32" cy="32" r="29.5" fill="none" stroke="#090c12" stroke-width="1.2"/>

    ${num !== '' ? `
      <rect x="38" y="45" width="23" height="15" rx="5.5" fill="#090c12" stroke="${accent}" stroke-width="1.6"/>
      <text x="49.5" y="55.8" text-anchor="middle" fill="#ffffff" font-size="9.5" font-weight="900" font-family="monospace">${num}</text>
    ` : ''}
  </svg>`;
}

function buildHairBackSVG(style, color) {
  if (style === 'braids') {
    return `
      <g fill="${color}" stroke="#090c12" stroke-width="1.8">
        <rect x="11" y="24" width="6" height="22" rx="3"/>
        <rect x="47" y="24" width="6" height="22" rx="3"/>
        <rect x="14" y="28" width="5" height="20" rx="2.5"/>
        <rect x="45" y="28" width="5" height="20" rx="2.5"/>
      </g>`;
  }
  if (style === 'mullet') {
    return `<path d="M12 28 Q10 46 18 50 L46 50 Q54 46 52 28 Z" fill="${color}" stroke="#090c12" stroke-width="2"/>`;
  }
  if (style === 'wavy' || style === 'curly') {
    return `<circle cx="32" cy="24" r="19" fill="${color}" stroke="#090c12" stroke-width="2"/>`;
  }
  return '';
}

function buildHairFrontSVG(style, color) {
  if (style === 'curly') {
    return `
      <g fill="${color}" stroke="#090c12" stroke-width="2">
        <circle cx="20" cy="18" r="6.5"/>
        <circle cx="28" cy="14.5" r="7"/>
        <circle cx="37" cy="15" r="7"/>
        <circle cx="44.5" cy="19" r="6"/>
        <path d="M15 26 Q18 16 26 20 Q32 14 39 20 Q46 17 49 26 Q46 21 38 22 Q32 18 25 22 Q19 20 15 26 Z" stroke="none"/>
      </g>`;
  }
  if (style === 'braids') {
    return `
      <g fill="${color}" stroke="#090c12" stroke-width="1.9">
        <path d="M15 25 Q16 10 32 10 Q48 10 49 25 Q40 19 32 20 Q24 19 15 25 Z"/>
        <line x1="23" y1="12" x2="21" y2="21" stroke="#334155" stroke-width="1.2"/>
        <line x1="32" y1="10" x2="32" y2="20" stroke="#334155" stroke-width="1.2"/>
        <line x1="41" y1="12" x2="43" y2="21" stroke="#334155" stroke-width="1.2"/>
      </g>`;
  }
  if (style === 'spiky') {
    return `
      <path d="M15 27 L14 17 L21 20 L24 10 L30 17 L36 9 L40 18 L48 13 L49 27 Q42 20 32 21 Q22 20 15 27 Z"
            fill="${color}" stroke="#090c12" stroke-width="2.1" stroke-linejoin="round"/>`;
  }
  if (style === 'slick') {
    return `
      <path d="M15 27 Q14 11 33 10 Q49 11 49 26 Q43 19 30 21 Q20 22 15 27 Z"
            fill="${color}" stroke="#090c12" stroke-width="2.1"/>
      <path d="M22 15 Q32 12 42 16" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" opacity="0.35"/>`;
  }
  if (style === 'wavy') {
    return `
      <path d="M14 28 Q13 11 32 10 Q51 11 50 28 Q44 20 37 22 Q30 18 23 23 Q18 21 14 28 Z"
            fill="${color}" stroke="#090c12" stroke-width="2.1"/>`;
  }
  if (style === 'parted') {
    return `
      <path d="M15 27 Q15 11 32 11 Q49 11 49 27 Q43 20 36 22 L33 17 L29 22 Q21 20 15 27 Z"
            fill="${color}" stroke="#090c12" stroke-width="2.1"/>`;
  }
  // short / mullet top
  return `
    <path d="M15 26 Q16 11 32 11 Q48 11 49 26 Q41 19 32 20 Q23 19 15 26 Z"
          fill="${color}" stroke="#090c12" stroke-width="2.1"/>`;
}

function buildFacialHairSVG(type, hairCol) {
  if (type === 'beard') {
    return `
      <path d="M17 34 Q18 47 32 48 Q46 47 47 34 Q42 40 32 40 Q22 40 17 34 Z" fill="${hairCol}" opacity="0.88"/>
      <path d="M25 38 Q32 36 39 38" fill="none" stroke="${hairCol}" stroke-width="2.6" stroke-linecap="round"/>`;
  }
  if (type === 'mustache') {
    // Bottas iconic bold mustache!
    return `
      <path d="M23 39 Q27 35 32 38 Q37 35 41 39 Q37 42 32 40 Q27 42 23 39 Z" fill="${hairCol}" stroke="#090c12" stroke-width="1.2"/>`;
  }
  if (type === 'stubble') {
    return `<path d="M18 36 Q20 47 32 47.5 Q44 47 46 36 Q41 42 32 42 Q23 42 18 36 Z" fill="${hairCol}" opacity="0.28"/>`;
  }
  return '';
}

function buildFaceExprSVG(expr, hairCol) {
  const browStroke = hairCol || '#1e1b18';
  const brows = expr === 'fierce'
    ? `<path d="M20 26 L28 28.5" stroke="${browStroke}" stroke-width="2.3" stroke-linecap="round"/>
       <path d="M44 26 L36 28.5" stroke="${browStroke}" stroke-width="2.3" stroke-linecap="round"/>`
    : expr === 'smirk'
      ? `<path d="M20 27 Q24 24.5 28 26.5" fill="none" stroke="${browStroke}" stroke-width="2.1" stroke-linecap="round"/>
         <path d="M36 26 Q40 23.5 44 26" fill="none" stroke="${browStroke}" stroke-width="2.1" stroke-linecap="round"/>`
      : `<path d="M20 26.5 Q24 24.5 28 26.5" fill="none" stroke="${browStroke}" stroke-width="2.1" stroke-linecap="round"/>
         <path d="M36 26.5 Q40 24.5 44 26.5" fill="none" stroke="${browStroke}" stroke-width="2.1" stroke-linecap="round"/>`;

  const mouth = expr === 'grin'
    ? `<path d="M26 39 Q32 45 38 39 Z" fill="#ffffff" stroke="#090c12" stroke-width="1.7" stroke-linejoin="round"/>`
    : expr === 'fierce'
      ? `<path d="M27 40.5 Q32 38.5 37 40.5" fill="none" stroke="#090c12" stroke-width="2.2" stroke-linecap="round"/>`
      : expr === 'smirk'
        ? `<path d="M27 40 Q33 43 38 38.5" fill="none" stroke="#090c12" stroke-width="2.1" stroke-linecap="round"/>`
        : `<path d="M27 40 Q32 43 37 40" fill="none" stroke="#090c12" stroke-width="2.1" stroke-linecap="round"/>`;

  return `
    ${brows}
    <!-- Glossy Big Q-Chibi Eyes -->
    <ellipse cx="24.5" cy="32" rx="3.2" ry="3.7" fill="#0b0e14"/>
    <ellipse cx="39.5" cy="32" rx="3.2" ry="3.7" fill="#0b0e14"/>
    <circle cx="25.6" cy="30.6" r="1.25" fill="#ffffff"/>
    <circle cx="40.6" cy="30.6" r="1.25" fill="#ffffff"/>
    <circle cx="23.6" cy="33.5" r="0.6" fill="#ffffff" opacity="0.7"/>
    <circle cx="38.6" cy="33.5" r="0.6" fill="#ffffff" opacity="0.7"/>
    ${mouth}
  `;
}

// 六邊形車手能力雷達圖 SVG（速度 / 保胎 / 攻防 / 雨戰 / 穩定 / 反應）
export function renderDriverHexRadarSVG(driver, options = {}) {
  const {
    size = 186,
    color = '#00e5ff'
  } = options;

  const starts = driver.starts ?? Math.round((driver.pace + driver.racecraft) / 2);
  const axes = [
    { label: '速度', val: driver.pace, color: '#ff1e3c' },
    { label: '保胎', val: driver.tyreMgmt, color: '#22e584' },
    { label: '攻防', val: driver.racecraft, color: '#00e5ff' },
    { label: '雨戰', val: driver.wetSkill, color: '#3b82f6' },
    { label: '穩定', val: driver.consistency, color: '#ffd43b' },
    { label: '反應', val: starts, color: '#c084fc' }
  ];

  const cx = 100;
  const cy = 92;
  const maxR = 54;
  const uid = `hex_${Math.random().toString(36).slice(2, 7)}`;

  const ptAt = (idx, ratio) => {
    const a = (-90 + idx * 60) * Math.PI / 180;
    return [cx + Math.cos(a) * maxR * ratio, cy + Math.sin(a) * maxR * ratio];
  };

  const polyForRatio = ratio => axes.map((_, i) => ptAt(i, ratio).map(v => v.toFixed(1)).join(',')).join(' ');

  // Map 40..100 cleanly onto 0.25..1.0 so differences between 74 and 97 pop visually!
  const valRatio = v => Math.max(0.18, Math.min(1, (v - 35) / 65));
  const dataPts = axes.map((ax, i) => ptAt(i, valRatio(ax.val)));
  const dataPoly = dataPts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ');

  const spokes = axes.map((_, i) => {
    const [x, y] = ptAt(i, 1);
    return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="rgba(255,255,255,0.12)" stroke-width="1"/>`;
  }).join('');

  const dots = dataPts.map((p, i) =>
    `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.4" fill="${axes[i].color}" stroke="#090c12" stroke-width="1.3"/>`
  ).join('');

  const labels = axes.map((ax, i) => {
    const a = (-90 + i * 60) * Math.PI / 180;
    const lx = cx + Math.cos(a) * (maxR + 22);
    const ly = cy + Math.sin(a) * (maxR + 17);
    const anchor = Math.abs(Math.cos(a)) < 0.2 ? 'middle' : Math.cos(a) > 0 ? 'start' : 'end';
    const dx = anchor === 'start' ? -6 : anchor === 'end' ? 6 : 0;
    return `
      <text x="${(lx + dx).toFixed(1)}" y="${(ly - 2).toFixed(1)}" text-anchor="${anchor}" fill="#94a3b8" font-size="9.5" font-weight="700" font-family="sans-serif">${ax.label}</text>
      <text x="${(lx + dx).toFixed(1)}" y="${(ly + 9).toFixed(1)}" text-anchor="${anchor}" fill="${ax.color}" font-size="10.5" font-weight="900" font-family="monospace">${ax.val}</text>
    `;
  }).join('');

  return `
  <svg viewBox="0 0 200 184" width="${size}" height="${Math.round(size * 0.92)}" xmlns="http://www.w3.org/2000/svg" style="display:block; margin:0 auto;">
    <defs>
      <linearGradient id="${uid}_fill" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${color}" stop-opacity="0.48"/>
        <stop offset="100%" stop-color="#ff1e3c" stop-opacity="0.32"/>
      </linearGradient>
    </defs>

    <!-- Concentric Hexagon Grid -->
    <polygon points="${polyForRatio(1.0)}" fill="rgba(15, 23, 42, 0.72)" stroke="rgba(255,255,255,0.2)" stroke-width="1.2"/>
    <polygon points="${polyForRatio(0.68)}" fill="none" stroke="rgba(255,255,255,0.11)" stroke-width="1" stroke-dasharray="3 2"/>
    <polygon points="${polyForRatio(0.38)}" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>
    ${spokes}

    <!-- Driver Stat Polygon -->
    <polygon points="${dataPoly}" fill="url(#${uid}_fill)" stroke="${color}" stroke-width="2.2" stroke-linejoin="round"/>
    ${dots}
    ${labels}
  </svg>`;
}

// Keep helmet helper exported if needed anywhere
export function renderChibiHelmetSVG(helmet, number = '', size = 38) {
  const p = helmet?.primary || '#ff1e3c';
  const s = helmet?.secondary || '#111827';
  const v = helmet?.visor || '#00e5ff';

  return `
  <svg viewBox="0 0 48 48" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0;">
    <circle cx="24" cy="25" r="19" fill="${p}" stroke="#090c12" stroke-width="3"/>
    <path d="M9 17 Q24 6 39 17 L37 22 Q24 13 11 22 Z" fill="${s}"/>
    <path d="M17 19 Q34 17 41 25 Q37 33 18 32 Q14 25 17 19 Z" fill="${v}" stroke="#090c12" stroke-width="2.4"/>
    <ellipse cx="26" cy="23" rx="5.5" ry="2.2" fill="#fff" opacity="0.82" transform="rotate(-12 26 23)"/>
    ${number !== '' ? `
      <rect x="4" y="31" width="16" height="12" rx="4" fill="#090c12" stroke="#fff" stroke-width="1"/>
      <text x="12" y="40" text-anchor="middle" fill="#fff" font-size="8.5" font-weight="900" font-family="monospace">${number}</text>
    ` : ''}
  </svg>`;
}

export function renderEngineerAvatarSVG(eng, size = 40) {
  const col = eng?.color || '#00e5ff';
  return `
  <svg viewBox="0 0 48 48" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0;">
    <circle cx="24" cy="24" r="21" fill="#182235" stroke="${col}" stroke-width="2.5"/>
    <circle cx="24" cy="26" r="11" fill="#fde0c2" stroke="#090c12" stroke-width="2"/>
    <path d="M12 21 Q24 10 36 21 Z" fill="${col}" stroke="#090c12" stroke-width="2"/>
    <rect x="24" y="18" width="14" height="4" rx="2" fill="${col}" stroke="#090c12" stroke-width="1.6"/>
    <circle cx="20" cy="27" r="1.8" fill="#090c12"/>
    <circle cx="28" cy="27" r="1.8" fill="#090c12"/>
    <path d="M21 31 Q24 34 27 31" fill="none" stroke="#090c12" stroke-width="1.8" stroke-linecap="round"/>
    <rect x="10" y="22" width="4.5" height="9" rx="2" fill="#334155" stroke="#090c12" stroke-width="1.5"/>
    <path d="M12 29 Q16 35 22 33" fill="none" stroke="#94a3b8" stroke-width="1.6"/>
  </svg>`;
}
