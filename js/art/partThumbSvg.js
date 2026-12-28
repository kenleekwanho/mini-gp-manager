// 賽車 16 款空力組件特寫縮圖 SVG（尾翼/車身/頭翼/輪框）＋ 3 大研發設施插圖 SVG

import { TYRE_COLORS } from './chibiCarSvg.js';

export function renderPartThumbnailSVG(slot, partId, colors = {}, locked = false) {
  const c1 = colors.primary || '#ff1e3c';
  const c2 = colors.secondary || '#141923';
  const c3 = colors.accent || '#00e5ff';
  const c4 = colors.trim || c3;

  let inner = '';
  if (slot === 'rearWing') {
    inner = thumbRearWing(partId, c1, c2, c3, c4);
  } else if (slot === 'chassis') {
    inner = thumbMonocoque(c1, c2, c3);
  } else if (slot === 'sidepods') {
    inner = thumbChassis(partId, c1, c2, c3, c4);
  } else if (slot === 'frontWing') {
    inner = thumbFrontWing(partId, c1, c2, c3, c4);
  } else if (slot === 'floor') {
    inner = thumbFloor(partId, c1, c2, c3);
  } else if (slot === 'suspension') {
    inner = thumbSuspension(partId, c1, c2, c3, TYRE_COLORS.S);
  } else {
    inner = thumbWheel(partId, c1, c2, c3, TYRE_COLORS.S);
  }

  return `
  <svg viewBox="0 0 110 64" width="100%" height="58" xmlns="http://www.w3.org/2000/svg" style="display:block;">
    <defs>
      <radialGradient id="ptbg_${slot}_${partId}" cx="50%" cy="50%" r="60%">
        <stop offset="0%" stop-color="${locked ? '#334155' : c3}" stop-opacity="${locked ? '0.12' : '0.22'}"/>
        <stop offset="100%" stop-color="#0b101b" stop-opacity="0.9"/>
      </radialGradient>
    </defs>
    <rect x="1" y="1" width="108" height="62" rx="9" fill="url(#ptbg_${slot}_${partId})" stroke="${locked ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.14)'}" stroke-width="1"/>
    <!-- Blueprint grid lines -->
    <line x1="1" y1="32" x2="109" y2="32" stroke="rgba(255,255,255,0.05)" stroke-width="1" stroke-dasharray="3 3"/>
    <line x1="55" y1="1" x2="55" y2="63" stroke="rgba(255,255,255,0.05)" stroke-width="1" stroke-dasharray="3 3"/>
    <g opacity="${locked ? '0.45' : '1'}" filter="${locked ? 'grayscale(0.7)' : ''}">
      ${inner}
    </g>
    ${locked ? `
      <g transform="translate(83, 7)">
        <rect x="0" y="0" width="20" height="20" rx="6" fill="rgba(9,12,18,0.88)" stroke="rgba(255,255,255,0.22)" stroke-width="1.2"/>
        <text x="10" y="14" text-anchor="middle" font-size="11">🔒</text>
      </g>
    ` : ''}
  </svg>`;
}

function thumbRearWing(id, c1, c2, c3, c4) {
  if (id === 'box') {
    return `
      <g transform="translate(18, 6)">
        <path d="M16 8 L60 8 Q66 8 66 15 L62 50 L38 54 L16 38 Z" fill="${c1}" stroke="#080b10" stroke-width="2.6" stroke-linejoin="round"/>
        <rect x="19" y="11" width="42" height="10" rx="2" fill="${c2}"/>
        <rect x="44" y="24" width="14" height="14" rx="2.5" fill="${c3}"/>
        <path d="M16 37 L60 43 L58 50 L36 53 Z" fill="#475569"/>
      </g>`;
  }
  if (id === 'stepped') {
    return `
      <g transform="translate(18, 6)">
        <path d="M22 6 L58 6 L62 22 L57 52 L32 54 L12 40 L22 26 Z" fill="${c2}" stroke="#080b10" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M24 9 L56 9 L59 27 L29 27 Z" fill="${c1}"/>
        <rect x="29" y="13" width="26" height="5" rx="2" fill="${c3}"/>
        <path d="M15 39 L53 39 L49 50 L32 52 Z" fill="${c1}" opacity="0.5"/>
      </g>`;
  }
  if (id === 'curved') {
    return `
      <g transform="translate(18, 6)">
        <path d="M14 20 Q18 4 46 6 Q64 8 62 28 L57 52 L32 55 Q14 44 14 20 Z" fill="${c3}" stroke="#080b10" stroke-width="2.6"/>
        <path d="M16 30 Q38 17 60 23 L57 50 L32 53 Q16 44 16 30 Z" fill="${c1}" stroke="#080b10" stroke-width="2"/>
        <path d="M18 33 Q38 22 59 27" fill="none" stroke="${c2}" stroke-width="4.5"/>
      </g>`;
  }
  // swept
  return `
    <g transform="translate(18, 6)">
      <path d="M52 20 Q60 2 70 16" fill="none" stroke="#94a3b8" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M10 10 L50 14 Q60 16 60 27 L55 53 L34 55 L18 38 Z" fill="${c1}" stroke="#080b10" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M14 14 L53 18 L52 26 L18 22 Z" fill="${c3}"/>
      <path d="M19 25 L54 29 L53 40 L24 37 Z" fill="${c2}"/>
      <rect x="28" y="30" width="20" height="4.5" rx="2" fill="${c4}"/>
    </g>`;
}

function thumbChassis(id, c1, c2, c3, c4) {
  if (id === 'aero_sleek') {
    return `
      <g transform="translate(6, 7)">
        <path d="M8 44 Q28 12 62 10 L78 18 L94 36 L90 48 L8 48 Z" fill="${c1}" stroke="#080b10" stroke-width="2.5"/>
        <path d="M22 44 Q52 28 84 42 L86 48 L20 48 Z" fill="${c2}"/>
        <path d="M24 34 Q54 22 86 35" fill="none" stroke="${c3}" stroke-width="3.5" stroke-linecap="round"/>
        <ellipse cx="62" cy="18" rx="4" ry="4.5" fill="#080b10"/>
      </g>`;
  }
  if (id === 'wave_pod') {
    return `
      <g transform="translate(6, 7)">
        <path d="M8 44 Q32 18 62 12 Q74 12 80 24 L94 38 L88 48 L8 48 Z" fill="${c1}" stroke="#080b10" stroke-width="2.5"/>
        <path d="M18 47 Q50 18 86 44 L86 48 L18 48 Z" fill="${c2}"/>
        <path d="M18 42 Q50 16 86 40" fill="none" stroke="${c3}" stroke-width="4" stroke-linecap="round"/>
        <rect x="61" y="15" width="8" height="5" rx="2" fill="#080b10"/>
      </g>`;
  }
  if (id === 'sculpted') {
    return `
      <g transform="translate(6, 7)">
        <path d="M8 42 L34 20 L62 8 L74 9 L80 24 L94 38 L88 48 L8 48 Z" fill="${c1}" stroke="#080b10" stroke-width="2.5"/>
        <path d="M20 45 Q52 24 88 40 L88 48 L18 48 Z" fill="${c2}"/>
        <path d="M22 38 Q54 20 86 34" fill="none" stroke="${c3}" stroke-width="4.2" stroke-linecap="round"/>
        <path d="M61 9 L74 9 L76 19 L60 19 Z" fill="${c3}" stroke="#080b10" stroke-width="1.6"/>
      </g>`;
  }
  // bulky_intake
  return `
    <g transform="translate(6, 7)">
      <path d="M8 44 L28 28 Q40 6 66 6 Q76 8 80 22 L94 38 L88 48 L8 48 Z" fill="${c1}" stroke="#080b10" stroke-width="2.5"/>
      <path d="M18 28 Q50 22 82 34 L82 48 L18 48 Z" fill="${c4}" opacity="0.8"/>
      <path d="M18 40 L86 40 L86 48 L18 48 Z" fill="${c2}"/>
      <circle cx="63" cy="14" r="4.5" fill="${c2}" stroke="#080b10" stroke-width="1.8"/>
    </g>`;
}

function thumbFrontWing(id, c1, c2, c3, c4) {
  if (id === 'low_blade') {
    return `
      <g transform="translate(10, 14)">
        <path d="M8 22 L80 24 Q90 28 86 40 L8 40 Z" fill="${c1}" stroke="#080b10" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M12 31 L86 32 L85 40 L8 40 Z" fill="#475569"/>
        <rect x="26" y="25" width="44" height="4.5" rx="2" fill="${c3}"/>
      </g>`;
  }
  if (id === 'curved_scoop') {
    return `
      <g transform="translate(10, 10)">
        <path d="M12 24 Q54 14 86 30 Q91 37 85 44 L10 44 Z" fill="${c3}" stroke="#080b10" stroke-width="2.6"/>
        <path d="M11 32 Q50 32 85 39 L84 44 L10 44 Z" fill="${c2}"/>
        <line x1="26" y1="25" x2="66" y2="28" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" opacity="0.7"/>
      </g>`;
  }
  if (id === 'shark_nose') {
    return `
      <g transform="translate(10, 10)">
        <path d="M10 40 Q48 12 86 32 Q90 39 84 44 L10 44 Z" fill="${c1}" stroke="#080b10" stroke-width="2.6"/>
        <path d="M22 36 Q52 24 80 37" fill="none" stroke="${c3}" stroke-width="4" stroke-linecap="round"/>
        <rect x="12" y="39" width="72" height="5" rx="2.5" fill="${c2}"/>
      </g>`;
  }
  // high_step
  return `
    <g transform="translate(10, 8)">
      <path d="M12 40 L28 14 Q48 14 86 34 Q90 40 84 46 L10 46 Z" fill="${c2}" stroke="#080b10" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M29 19 Q52 22 80 35 L70 40 L24 31 Z" fill="${c1}"/>
      <path d="M31 20 L72 35" fill="none" stroke="${c3}" stroke-width="3.6" stroke-linecap="round"/>
      <rect x="24" y="40" width="56" height="4" rx="2" fill="${c4}"/>
    </g>`;
}

function thumbWheel(id, c1, c2, c3, tyreCol) {
  const r = 24;
  const rr = 13.5;
  let inner = '';

  if (id === 'star5') {
    let sp = '';
    for (let i = 0; i < 5; i++) {
      const a = (i * 72 - 90) * Math.PI / 180;
      sp += `<line x1="0" y1="0" x2="${(Math.cos(a) * (rr - 1)).toFixed(1)}" y2="${(Math.sin(a) * (rr - 1)).toFixed(1)}" stroke="${c3}" stroke-width="3.5" stroke-linecap="round"/>`;
    }
    inner = `<circle r="${rr}" fill="#1e293b" stroke="#080b10" stroke-width="2"/>${sp}<circle r="4" fill="#080b10" stroke="${c3}" stroke-width="1.5"/>`;
  } else if (id === 'twin5') {
    let sp = '';
    for (let i = 0; i < 10; i++) {
      const a = (i * 36) * Math.PI / 180;
      sp += `<line x1="0" y1="0" x2="${(Math.cos(a) * (rr - 1)).toFixed(1)}" y2="${(Math.sin(a) * (rr - 1)).toFixed(1)}" stroke="#e2e8f0" stroke-width="2" stroke-linecap="round"/>`;
    }
    inner = `<circle r="${rr}" fill="#0f172a" stroke="#080b10" stroke-width="2"/>${sp}<circle r="4.5" fill="${c3}" stroke="#080b10" stroke-width="1.5"/>`;
  } else if (id === 'turbo_fan') {
    let sp = '';
    for (let i = 0; i < 8; i++) {
      const a = (i * 45) * Math.PI / 180;
      sp += `<line x1="${(Math.cos(a) * 3).toFixed(1)}" y1="${(Math.sin(a) * 3).toFixed(1)}" x2="${(Math.cos(a + 0.35) * (rr - 1)).toFixed(1)}" y2="${(Math.sin(a + 0.35) * (rr - 1)).toFixed(1)}" stroke="#94a3b8" stroke-width="2.6" stroke-linecap="round"/>`;
    }
    inner = `<circle r="${rr}" fill="#1e293b" stroke="${c3}" stroke-width="2"/>${sp}<circle r="4.2" fill="${tyreCol}" stroke="#080b10" stroke-width="1.4"/>`;
  } else {
    inner = `
      <circle r="${rr}" fill="${c2}" stroke="#080b10" stroke-width="2"/>
      <path d="M-8 -4 A9 9 0 0 1 8 -4" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity="0.5"/>
      <circle r="6" fill="none" stroke="#475569" stroke-width="1.4"/>
      <circle r="4" fill="#080b10" stroke="${c3}" stroke-width="2"/>`;
  }

  return `
    <g transform="translate(55, 32)">
      <circle r="${r}" fill="#171b24" stroke="#080b10" stroke-width="3"/>
      <path d="M-16 -13 A21 21 0 0 1 16 -13" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" opacity="0.55"/>
      <circle r="18" fill="none" stroke="${tyreCol}" stroke-width="3.2" stroke-dasharray="24 5"/>
      ${inner}
    </g>`;
}

// 單體殼底盤骨架與座艙特寫縮圖（與側箱做出明確區隔）
function thumbMonocoque(c1, c2, c3) {
  return `
    <g transform="translate(8, 10)">
      <!-- Carbon Survival Cell / Monocoque Tub -->
      <path d="M10 38 L22 18 L52 16 L88 28 L86 38 Z" fill="#1e293b" stroke="#080b10" stroke-width="2.4" stroke-linejoin="round"/>
      <!-- Cockpit Halo Arch -->
      <path d="M32 18 Q48 6 64 19" fill="none" stroke="${c3}" stroke-width="3.2" stroke-linecap="round"/>
      <!-- Internal Structural Cross-Bracing -->
      <line x1="22" y1="35" x2="36" y2="20" stroke="${c1}" stroke-width="2.4"/>
      <line x1="36" y1="20" x2="52" y2="35" stroke="${c1}" stroke-width="2.4"/>
      <line x1="52" y1="35" x2="68" y2="24" stroke="${c1}" stroke-width="2.4"/>
      <rect x="26" y="29" width="38" height="4.5" rx="2" fill="${c3}" opacity="0.85"/>
    </g>`;
}

// 車底地面效應與擴散器特寫縮圖
function thumbFloor(stageOrId, c1, c2, c3) {
  const isAdvanced = String(stageOrId).includes('2') || String(stageOrId).includes('3');
  const isMax = String(stageOrId).includes('3');
  return `
    <g transform="translate(10, 12)">
      <!-- Carbon Underfloor Plate -->
      <path d="M6 26 L86 24 L92 34 L12 36 Z" fill="#1e293b" stroke="#080b10" stroke-width="2.4" stroke-linejoin="round"/>
      <!-- Venturi Tunnel Glowing Airflow -->
      <path d="M12 20 Q46 14 86 20" fill="none" stroke="${c3}" stroke-width="2.2" stroke-linecap="round" opacity="0.85"/>
      <path d="M16 32 Q50 38 86 30" fill="none" stroke="${isMax ? '#ffd43b' : '#c084fc'}" stroke-width="2" stroke-linecap="round" stroke-dasharray="5 3"/>
      <!-- Rear Diffuser Vanes -->
      <path d="M8 22 L18 14 L22 28 L10 34 Z" fill="${c1}" stroke="#080b10" stroke-width="1.8"/>
      ${isAdvanced ? `<rect x="34" y="26" width="38" height="4" rx="2" fill="${c3}"/>` : ''}
      ${isMax ? `<polygon points="72,18 90,14 88,24 70,25" fill="#ffd43b" stroke="#080b10" stroke-width="1.5"/>` : ''}
    </g>`;
}

// 懸掛推桿／拉桿＋輪框特寫縮圖
function thumbSuspension(visualId, c1, c2, c3, tyreCol) {
  return `
    <g>
      <!-- Wishbone Pushrod Arms -->
      <line x1="12" y1="22" x2="48" y2="30" stroke="#94a3b8" stroke-width="3.5" stroke-linecap="round"/>
      <line x1="12" y1="42" x2="48" y2="34" stroke="#94a3b8" stroke-width="3.5" stroke-linecap="round"/>
      <line x1="20" y1="16" x2="44" y2="40" stroke="${c3}" stroke-width="2.6" stroke-linecap="round"/>
      <!-- Coilover Damper -->
      <rect x="14" y="27" width="16" height="10" rx="3" fill="${c1}" stroke="#080b10" stroke-width="1.8"/>
      <!-- Wheel Assembly -->
      <g transform="translate(22, 0)">
        ${thumbWheel(visualId || 'star5', c1, c2, c3, tyreCol)}
      </g>
    </g>`;
}

export function renderFacilityIllustrationSVG(facId, level = 1) {
  const glow = level >= 4 ? '#ffd43b' : '#00e5ff';

  if (facId === 'windTunnel') {
    return `
    <svg viewBox="0 0 74 64" width="68" height="58" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0;">
      <rect x="2" y="2" width="70" height="60" rx="11" fill="#0e1624" stroke="${glow}" stroke-width="1.6"/>
      <!-- Airflow streamlines -->
      <path d="M6 18 Q32 14 68 18" fill="none" stroke="#00e5ff" stroke-width="2" stroke-linecap="round" opacity="0.8"/>
      <path d="M6 27 Q28 22 44 26 Q58 30 68 26" fill="none" stroke="#38bdf8" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M6 48 L68 48" fill="none" stroke="#334155" stroke-width="2"/>
      <!-- Mini wind-tunnel F1 silhouette -->
      <path d="M16 44 L22 34 L38 30 L56 36 L60 44 Z" fill="#ff1e3c" stroke="#090c12" stroke-width="1.8"/>
      <circle cx="24" cy="44" r="5" fill="#111827" stroke="#ff2e43" stroke-width="1.8"/>
      <circle cx="50" cy="44" r="4.5" fill="#111827" stroke="#ff2e43" stroke-width="1.8"/>
      <path d="M58 14 L65 18 L58 22" fill="none" stroke="${glow}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;
  }

  if (facId === 'pitGym') {
    return `
    <svg viewBox="0 0 74 64" width="68" height="58" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0;">
      <rect x="2" y="2" width="70" height="60" rx="11" fill="#0e1624" stroke="#ff9f1c" stroke-width="1.6"/>
      <!-- Pit gantry green/amber lights -->
      <rect x="14" y="8" width="46" height="9" rx="4" fill="#1e293b" stroke="#090c12" stroke-width="1.5"/>
      <circle cx="24" cy="12.5" r="2.6" fill="#22e584"/>
      <circle cx="37" cy="12.5" r="2.6" fill="#22e584"/>
      <circle cx="50" cy="12.5" r="2.6" fill="#ffd43b"/>
      <!-- Racing Slick Tyre & Stopwatch spark -->
      <circle cx="30" cy="39" r="15" fill="#171b24" stroke="#090c12" stroke-width="2.4"/>
      <circle cx="30" cy="39" r="10.5" fill="none" stroke="#ff2e43" stroke-width="2.8" stroke-dasharray="15 4"/>
      <circle cx="30" cy="39" r="5" fill="#334155"/>
      <!-- Wheel Gun Icon -->
      <path d="M46 31 L62 31 L62 38 L52 38 L49 48 L43 48 Z" fill="#ffd43b" stroke="#090c12" stroke-width="1.8" stroke-linejoin="round"/>
    </svg>`;
  }

  // simulator
  return `
  <svg viewBox="0 0 74 64" width="68" height="58" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0;">
    <rect x="2" y="2" width="70" height="60" rx="11" fill="#0e1624" stroke="#c084fc" stroke-width="1.6"/>
    <!-- Curved Triple Monitor Rig -->
    <path d="M10 14 Q37 8 64 14 L61 34 Q37 29 13 34 Z" fill="#111b2e" stroke="#00e5ff" stroke-width="2"/>
    <!-- Horizon & Track on screen -->
    <path d="M28 31 L35 17 L39 17 L46 31 Z" fill="#334155"/>
    <line x1="37" y1="18" x2="37" y2="30" stroke="#ffd43b" stroke-width="1.6" stroke-dasharray="3 2"/>
    <!-- F1 Steering Wheel -->
    <rect x="25" y="40" width="24" height="14" rx="5" fill="#1e293b" stroke="#c084fc" stroke-width="2"/>
    <rect x="31" y="43" width="12" height="5" rx="1.5" fill="#00e5ff"/>
    <circle cx="29" cy="49" r="1.5" fill="#ff1e3c"/>
    <circle cx="45" cy="49" r="1.5" fill="#22e584"/>
  </svg>`;
}
