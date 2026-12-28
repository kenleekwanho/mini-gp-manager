// 即時維修站換胎 Q 版動畫場景圖（SVG Live Pit-Stop Picture）
// 當玩家賽車進入維修區時於實時畫面呈現：車庫龍門架、紅黃綠放車燈、千斤頂頂升、4 輪換胎技師、舊胎→新胎替換與氣動扳手煙霧！

import { TYRE_COLORS } from './chibiCarSvg.js';
import { DEFAULT_BODY_PARTS } from '../data/teams.js';

/**
 * 繪製即時維修站換胎 Q 版場景 SVG
 * @param {object} car - 來自 RaceSimulator 的玩家賽車物件
 * @param {number} frac - 0..1 進站進度（0..0.20 進站停車, 0.20..0.78 頂升換胎, 0.78..1.00 綠燈放車）
 * @param {number} timeSec - 動畫時間秒數
 */
export function renderLivePitStopSVG(car, frac = 0.45, timeSec = 0) {
  const c1 = car.colors?.primary || '#00e5ff';
  const c2 = car.colors?.secondary || '#111827';
  const c3 = car.colors?.accent || '#ffd43b';
  const bp = car.bodyParts || DEFAULT_BODY_PARTS;

  const oldTyre = car.pitOldTyre || car.tyre || 'M';
  const newTyre = car.pitNextTyre || car.tyre || 'H';
  const oldCol = TYRE_COLORS[oldTyre] || '#ffd43b';
  const newCol = TYRE_COLORS[newTyre] || '#f8fafc';

  const isEntering = frac < 0.20;
  const isServicing = frac >= 0.20 && frac < 0.78;
  const isReleasing = frac >= 0.78;
  const isNewMounted = frac >= 0.50;
  const hasMishap = Boolean(car.pitMishapLabel);

  // Car horizontal slide (enters from left -> parks dead center -> launches right!)
  let carX = 0;
  if (isEntering) {
    const t = frac / 0.20;
    carX = -95 * (1 - t * t);
  } else if (isReleasing) {
    const t = (frac - 0.78) / 0.22;
    carX = 115 * (t * t);
  }

  // Car vertical lift when on front & rear jacks!
  const carLiftY = isServicing ? -6 : 0;
  const activeTyreCol = isNewMounted ? newCol : oldCol;
  const activeTyreCode = isNewMounted ? newTyre : oldTyre;

  // Crew hustle offset (mechanics rush in while servicing, step back when releasing)
  const crewIn = isServicing ? 1 : (isEntering ? Math.max(0, (frac - 0.08) / 0.12) : Math.max(0, 1 - (frac - 0.78) / 0.14));
  const gunVib = isServicing ? Math.sin(timeSec * 42) * 1.6 : 0;

  // Overhead release gantry lights
  const redOn = isEntering || (isServicing && frac < 0.68);
  const amberOn = isServicing && frac >= 0.68;
  const greenOn = isReleasing;

  // Stage label
  const phaseBadge = isEntering
    ? '🚗 減速駛入維修格...'
    : isReleasing
      ? '🟢 GREEN LIGHT! 全力出站！'
      : hasMishap
        ? `⚠️ ${car.pitMishapLabel}`
        : isNewMounted
          ? `🔧 鎖緊新 ${newTyre} 胎・準備放車`
          : `💨 氣動扳手拆卸舊 ${oldTyre} 胎`;

  const wheelOffset = isServicing && frac > 0.34 && frac < 0.52 ? 5.5 : 0; // wheels visibly detach mid-swap!

  return `
    <svg viewBox="0 0 320 128" width="100%" height="118" style="display:block; border-radius:9px; background:#0d1320;" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="pitBgGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#172235"/>
          <stop offset="66%" stop-color="#1d293e"/>
          <stop offset="66%" stop-color="#303846"/>
          <stop offset="100%" stop-color="#222834"/>
        </linearGradient>
        <linearGradient id="pitLampGlow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="rgba(0,229,255,0.22)"/>
          <stop offset="100%" stop-color="rgba(0,229,255,0)"/>
        </linearGradient>
      </defs>

      <!-- Garage Wall + Pit Lane Asphalt Floor -->
      <rect width="320" height="128" fill="url(#pitBgGrad)"/>
      <!-- Team Accent Stripe on Garage Back Wall -->
      <rect x="0" y="18" width="320" height="5" fill="${c1}" opacity="0.88"/>
      <rect x="0" y="23" width="320" height="2" fill="${c3}" opacity="0.9"/>

      <!-- Open Garage Interior Bays + Tyre Warmers Stack -->
      <rect x="14" y="28" width="76" height="54" rx="4" fill="#0c121e" stroke="#2c3a54" stroke-width="1.5"/>
      <rect x="230" y="28" width="76" height="54" rx="4" fill="#0c121e" stroke="#2c3a54" stroke-width="1.5"/>
      <rect x="98" y="28" width="124" height="54" rx="4" fill="#101828" stroke="${c1}" stroke-width="1.5"/>
      <!-- Garage Ceiling Spotlight Cone -->
      <polygon points="116,28 204,28 238,118 82,118" fill="url(#pitLampGlow)"/>

      <!-- Spare Tyre Rack inside left garage -->
      <g transform="translate(24,52)">
        <rect x="0" y="0" width="14" height="24" rx="3" fill="#1e293b" stroke="#090c12" stroke-width="1.2"/>
        <rect x="2" y="4" width="10" height="3" fill="${newCol}"/>
        <rect x="2" y="12" width="10" height="3" fill="${newCol}"/>
        <rect x="18" y="0" width="14" height="24" rx="3" fill="#1e293b" stroke="#090c12" stroke-width="1.2"/>
        <rect x="20" y="4" width="10" height="3" fill="${oldCol}"/>
        <rect x="20" y="12" width="10" height="3" fill="${oldCol}"/>
      </g>
      <!-- Telemetry Screens inside right garage -->
      <rect x="242" y="40" width="26" height="16" rx="2" fill="#082f49" stroke="#00e5ff" stroke-width="1"/>
      <polyline points="245,51 251,46 256,49 264,43" fill="none" stroke="#22e584" stroke-width="1.5"/>
      <rect x="274" y="40" width="22" height="16" rx="2" fill="#1e1b4b" stroke="#a855f7" stroke-width="1"/>

      <!-- Painted Yellow Pit Box Stop Markings on Floor -->
      <path d="M 62 114 L 78 88 L 242 88 L 258 114" fill="none" stroke="#ffd43b" stroke-width="2.6" stroke-dasharray="7 5" opacity="0.88"/>
      <line x1="234" y1="90" x2="245" y2="112" stroke="#ff1e3c" stroke-width="3.2"/>

      <!-- Overhead F1 Pit Gantry Boom + Pneumatic Air Hoses + Release Traffic Light -->
      <rect x="86" y="6" width="148" height="11" rx="4" fill="#141c2c" stroke="#475569" stroke-width="1.6"/>
      <text x="160" y="14" text-anchor="middle" fill="#f8fafc" font-family="monospace" font-weight="900" font-size="8.5">${car.code} PIT BOX</text>
      <!-- Air Hose Coils hanging down to front/rear wheels -->
      <path d="M 118 17 Q 108 46 ${118 + gunVib} 78" fill="none" stroke="#facc15" stroke-width="2" stroke-dasharray="3 2" opacity="${isServicing ? 0.9 : 0.35}"/>
      <path d="M 202 17 Q 212 46 ${202 - gunVib} 78" fill="none" stroke="#facc15" stroke-width="2" stroke-dasharray="3 2" opacity="${isServicing ? 0.9 : 0.35}"/>
      <!-- Overhead Release Traffic Light Pod (in front of driver) -->
      <rect x="234" y="14" width="38" height="15" rx="4" fill="#090c12" stroke="#64748b" stroke-width="1.4"/>
      <circle cx="243" cy="21.5" r="4.2" fill="${redOn ? '#ff1e3c' : '#3a141c'}"/>
      <circle cx="253" cy="21.5" r="4.2" fill="${amberOn ? '#ffd43b' : '#3d3312'}"/>
      <circle cx="263" cy="21.5" r="4.2" fill="${greenOn ? '#22e584' : '#103524'}"/>

      <!-- Rear Background Mechanics (behind car) -->
      <g transform="translate(0, ${-6 * (1 - crewIn)})" opacity="${0.35 + crewIn * 0.65}">
        <!-- Lollipop / Stabilizer Crew -->
        <rect x="148" y="61" width="14" height="18" rx="4" fill="${c1}" stroke="#090c12" stroke-width="1.6"/>
        <circle cx="155" cy="56" r="6" fill="#f8fafc" stroke="#090c12" stroke-width="1.6"/>
        <rect x="152" y="54" width="7" height="3.2" rx="1" fill="#0ea5e9"/>
      </g>

      <!-- === PLAYER Q-CHIBI F1 CAR (Sliding in -> Lifted on Jacks -> Launching out!) === -->
      <g transform="translate(${160 + carX}, ${88 + carLiftY})">
        <!-- Floor Shadow (stays on floor when car lifts!) -->
        <ellipse cx="0" cy="${15 - carLiftY}" rx="64" ry="7" fill="rgba(0,0,0,0.52)"/>

        <!-- Rear Wing -->
        <path d="M -56 -16 L -44 -16 L -40 4 L -52 4 Z" fill="${c2}" stroke="#080b10" stroke-width="2"/>
        <rect x="-57" y="-20" width="14" height="5" rx="1.5" fill="${c1}" stroke="#080b10" stroke-width="1.6"/>

        <!-- Main Sculpted Chibi Chassis -->
        <path d="M -46 6 L -44 -8 Q -18 -15 16 -8 L 54 1 Q 60 4 54 9 L -44 9 Z" fill="${c1}" stroke="#080b10" stroke-width="2.2"/>
        <!-- Sidepod Accent Stripe -->
        <path d="M -30 -2 Q 0 -6 34 2 L 32 6 L -28 5 Z" fill="${c3}"/>
        <!-- Carbon Floor -->
        <rect x="-44" y="6" width="90" height="4.5" rx="2" fill="#18202c" stroke="#080b10" stroke-width="1.4"/>
        <!-- Front Wing -->
        <path d="M 46 3 L 64 5 L 62 10 L 45 10 Z" fill="${c2}" stroke="#080b10" stroke-width="1.8"/>

        <!-- Halo + Big Cute Chibi Helmet -->
        <path d="M -12 -10 Q 4 -22 18 -7" fill="none" stroke="#111827" stroke-width="3.2" stroke-linecap="round"/>
        <circle cx="-1" cy="-15" r="10.5" fill="${car.helmet?.primary || '#ffd43b'}" stroke="#080b10" stroke-width="2"/>
        <path d="M 1 -18 L 9 -17 Q 10 -12 2 -12 Z" fill="${car.helmet?.visor || '#0ea5e9'}" stroke="#080b10" stroke-width="1.2"/>
        <circle cx="-4" cy="-19" r="2.6" fill="rgba(255,255,255,0.6)"/>

        <!-- Rear & Front Glossy Chibi Tyres (visibly slide slightly out mid-swap!) -->
        <g transform="translate(${-34 - wheelOffset * 0.5}, ${6 + wheelOffset * 0.4})">
          <circle cx="0" cy="0" r="13.5" fill="#1d2330" stroke="#080b10" stroke-width="2.2"/>
          <circle cx="0" cy="0" r="9.4" fill="none" stroke="${activeTyreCol}" stroke-width="2.6"/>
          <circle cx="0" cy="0" r="4.6" fill="#475569"/>
        </g>
        <g transform="translate(${36 + wheelOffset * 0.5}, ${7 + wheelOffset * 0.4})">
          <circle cx="0" cy="0" r="12.2" fill="#1d2330" stroke="#080b10" stroke-width="2.2"/>
          <circle cx="0" cy="0" r="8.4" fill="none" stroke="${activeTyreCol}" stroke-width="2.5"/>
          <circle cx="0" cy="0" r="4.2" fill="#475569"/>
        </g>

        <!-- Exhaust launch boost puff when Green Light hits! -->
        ${isReleasing ? `
          <polygon points="-52,2 -76,-3 -68,3 -80,8 -52,8" fill="#fb923c" opacity="0.9"/>
          <polygon points="-52,3 -66,1 -62,5 -52,7" fill="#fef08a"/>
        ` : ''}
      </g>

      <!-- === FOREGROUND ANIMATED CHIBI PIT CREW MECHANICS === -->
      <!-- Rear Jack Man (left) -->
      <g transform="translate(${94 - (1 - crewIn) * 20}, 88)">
        <line x1="8" y1="12" x2="26" y2="${isServicing ? 8 : 14}" stroke="#facc15" stroke-width="3" stroke-linecap="round"/>
        <rect x="-6" y="-4" width="14" height="18" rx="4" fill="${c1}" stroke="#090c12" stroke-width="1.8"/>
        <circle cx="1" cy="-10" r="6.5" fill="${c2}" stroke="#090c12" stroke-width="1.8"/>
        <rect x="2" y="-12" width="5.5" height="3.2" rx="1" fill="#38bdf8"/>
      </g>

      <!-- Front Jack Man (right) -->
      <g transform="translate(${230 + (1 - crewIn) * 22}, 89)">
        <line x1="-18" y1="${isServicing ? 8 : 14}" x2="0" y2="12" stroke="#facc15" stroke-width="3" stroke-linecap="round"/>
        <rect x="-5" y="-4" width="14" height="18" rx="4" fill="${c1}" stroke="#090c12" stroke-width="1.8"/>
        <circle cx="2" cy="-10" r="6.5" fill="${c2}" stroke="#090c12" stroke-width="1.8"/>
        <rect x="-3" y="-12" width="5.5" height="3.2" rx="1" fill="#38bdf8"/>
      </g>

      <!-- Rear & Front Wheel-Gun Mechanics (crouching with live pneumatic smoke & sparks!) -->
      <g transform="translate(${124 + gunVib}, ${96 + (1 - crewIn) * 14})">
        <rect x="-8" y="-2" width="16" height="15" rx="4" fill="${c1}" stroke="#090c12" stroke-width="1.8"/>
        <circle cx="0" cy="-7" r="6.2" fill="#f8fafc" stroke="#090c12" stroke-width="1.8"/>
        <rect x="-4" y="-9" width="8" height="3" rx="1" fill="#090c12"/>
        ${isServicing ? `
          <circle cx="0" cy="-12" r="${4 + (Math.sin(timeSec * 25) + 1) * 2}" fill="rgba(226,232,240,0.55)"/>
          <circle cx="5" cy="-4" r="2.2" fill="${hasMishap ? '#ff1e3c' : '#ffd43b'}"/>
        ` : ''}
      </g>
      <g transform="translate(${196 - gunVib}, ${96 + (1 - crewIn) * 14})">
        <rect x="-8" y="-2" width="16" height="15" rx="4" fill="${c1}" stroke="#090c12" stroke-width="1.8"/>
        <circle cx="0" cy="-7" r="6.2" fill="#f8fafc" stroke="#090c12" stroke-width="1.8"/>
        <rect x="-4" y="-9" width="8" height="3" rx="1" fill="#090c12"/>
        ${isServicing ? `
          <circle cx="0" cy="-12" r="${4 + (Math.cos(timeSec * 25) + 1) * 2}" fill="rgba(226,232,240,0.55)"/>
          <circle cx="-5" cy="-4" r="2.2" fill="${hasMishap ? '#ff1e3c' : '#00e5ff'}"/>
        ` : ''}
      </g>

      <!-- Tyre Swap Indicator Pill (Bottom Left) -->
      <g transform="translate(8, 102)">
        <rect x="0" y="0" width="90" height="20" rx="6" fill="rgba(9,13,22,0.88)" stroke="rgba(255,255,255,0.22)" stroke-width="1"/>
        <circle cx="14" cy="10" r="6" fill="#1e293b" stroke="${oldCol}" stroke-width="2"/>
        <text x="14" y="13" text-anchor="middle" fill="#fff" font-family="monospace" font-weight="900" font-size="8">${oldTyre}</text>
        <text x="33" y="13.5" text-anchor="middle" fill="#ffd43b" font-family="sans-serif" font-weight="900" font-size="10">➜</text>
        <circle cx="52" cy="10" r="6" fill="#1e293b" stroke="${newCol}" stroke-width="2.2"/>
        <text x="52" y="13" text-anchor="middle" fill="#fff" font-family="monospace" font-weight="900" font-size="8">${newTyre}</text>
        <text x="74" y="13" text-anchor="middle" fill="${isNewMounted ? '#22e584' : '#94a3b8'}" font-family="monospace" font-weight="900" font-size="8">${isNewMounted ? 'OK' : '...'}</text>
      </g>

      <!-- Status Caption Pill (Top Left) -->
      <g transform="translate(8, 6)">
        <rect x="0" y="0" width="72" height="14" rx="4" fill="${hasMishap ? '#d90429' : isReleasing ? '#16a34a' : '#0ea5e9'}"/>
        <text x="36" y="10" text-anchor="middle" fill="#fff" font-family="sans-serif" font-weight="900" font-size="8">${hasMishap ? '⚠️ 換胎狀況' : isReleasing ? '🟢 放車出站' : '🔧 維修站直擊'}</text>
      </g>

      <!-- Bottom Right Live Phase Text -->
      <g transform="translate(106, 102)">
        <rect x="0" y="0" width="206" height="20" rx="6" fill="rgba(9,13,22,0.88)" stroke="${hasMishap ? '#ff1e3c' : isReleasing ? '#22e584' : 'rgba(0,229,255,0.4)'}" stroke-width="1"/>
        <text x="103" y="13.5" text-anchor="middle" fill="${hasMishap ? '#ffd43b' : '#ffffff'}" font-family="sans-serif" font-weight="800" font-size="9">${phaseBadge}</text>
      </g>
    </svg>
  `;
}
