// 24 條現實世界 F1 賽道 3D 高低起伏剖面資料（單位：baseAltM 真實海拔公尺，zPx 2.5D 立體高度像素）
// keyframes: [frac (0..1), zPx] 週期平滑內插；signs: 經典爬坡／下坡／立體跨橋地標牌；bridges: [[startFrac, endFrac]] 立體高架跨橋段

export const CIRCUIT_ELEVATIONS = {
  bel: {
    baseAltM: 365, maxClimbM: 102,
    keyframes: [
      [0.00, 32], [0.05, 36], [0.11, 6],   // La Source 下切入 Eau Rouge 谷底
      [0.18, 74], [0.24, 126], [0.31, 134], // 標誌性歐魯茲-拉迪永陡坡直衝凱梅爾高地！
      [0.42, 108], [0.54, 62], [0.66, 26],  // Rivage → Pouhon 連續俯衝下坡
      [0.74, 14], [0.86, 26], [0.95, 34]    // Stavelot 谷底 → Blanchimont 回升至終點
    ],
    signs: [
      { frac: 0.145, label: '⛰️ EAU ROUGE ↗ +18%' },
      { frac: 0.235, label: '⛰️ RAIDILLON 468m 頂點' },
      { frac: 0.56, label: '↘ POUHON 高速下坡' }
    ],
    bridges: []
  },
  aut: {
    baseAltM: 660, maxClimbM: 65,
    keyframes: [
      [0.00, 26], [0.08, 62], [0.18, 108], [0.27, 94], // T1 → T3 Schlossgold 山頂爬坡！
      [0.40, 56], [0.56, 24], [0.72, 14], [0.88, 22]   // T4-T8 山谷下坡俯衝
    ],
    signs: [
      { frac: 0.11, label: '⛰️ T1-T3 陡坡爬升 ↗ +12%' },
      { frac: 0.42, label: '↘ T4 山谷高速下坡' }
    ],
    bridges: []
  },
  usa: {
    baseAltM: 132, maxClimbM: 41,
    keyframes: [
      [0.00, 14], [0.08, 98], [0.16, 62], [0.28, 26], // 標誌性 COTA 1號大斜坡盲頂！
      [0.44, 18], [0.58, 52], [0.74, 34], [0.90, 20]
    ],
    signs: [
      { frac: 0.06, label: '⛰️ BIG RED T1 陡坡 ↗ +11%' },
      { frac: 0.16, label: '↘ ESSES 高速俯衝' }
    ],
    bridges: []
  },
  bra: {
    baseAltM: 755, maxClimbM: 43,
    keyframes: [
      [0.00, 74], [0.08, 22], [0.22, 16], [0.40, 8],  // 塞納S彎俯衝入谷底
      [0.58, 22], [0.74, 16], [0.86, 48], [0.95, 72]  // Junção 全油門長上坡回終點！
    ],
    signs: [
      { frac: 0.06, label: '↘ 塞納S彎陡降' },
      { frac: 0.87, label: '⛰️ JUNÇÃO 長坡爬升 ↗' }
    ],
    bridges: []
  },
  jpn: {
    baseAltM: 45, maxClimbM: 40,
    keyframes: [
      [0.00, 26], [0.10, 14], [0.22, 46], [0.34, 32],
      [0.43, 4],  [0.51, 4],  [0.64, 24], [0.74, 48], // 地下道低谷 (0.43-0.51)
      [0.82, 60], [0.89, 58], [0.95, 36]              // 鈴鹿標誌性 8 字立體高架橋！(0.79-0.91)
    ],
    signs: [
      { frac: 0.20, label: '⛰️ S彎上坡爬升 ↗' },
      { frac: 0.84, label: '🌉 鈴鹿 8字立體跨橋' }
    ],
    bridges: [[0.79, 0.91]]
  },
  mon: {
    baseAltM: 3, maxClimbM: 42,
    keyframes: [
      [0.00, 6],  [0.08, 12], [0.18, 56], [0.26, 76], // 聖德沃特上坡 → 賭場廣場高點！
      [0.35, 34], [0.44, 10], [0.58, 6],  [0.82, 4]   // 髮夾彎急降 → 港口隧道海平面
    ],
    signs: [
      { frac: 0.16, label: '⛰️ BEAU RIVAGE 上坡 ↗' },
      { frac: 0.36, label: '↘ 費爾蒙髮夾下坡' }
    ],
    bridges: []
  },
  aze: {
    baseAltM: -18, maxClimbM: 27,
    keyframes: [
      [0.00, 4], [0.26, 6], [0.40, 38], [0.52, 64],   // 爬上巴庫古城城堡段！
      [0.64, 28], [0.76, 6], [0.90, 4]                // 15號彎俯衝回裡海直道
    ],
    signs: [
      { frac: 0.44, label: '⛰️ 巴庫古城上坡 ↗' },
      { frac: 0.65, label: '↘ 15號牆高速下坡' }
    ],
    bridges: []
  },
  imo: {
    baseAltM: 42, maxClimbM: 35,
    keyframes: [
      [0.00, 14], [0.18, 22], [0.34, 62], [0.48, 68], // 托薩上坡 → 皮拉泰拉高坡
      [0.64, 30], [0.78, 12], [0.92, 14]              // 阿誇礦泉彎下坡
    ],
    signs: [
      { frac: 0.34, label: '⛰️ TOSA 上坡爬升 ↗' },
      { frac: 0.64, label: '↘ ACQUE MINERALI 下坡' }
    ],
    bridges: []
  },
  ned: {
    baseAltM: 4, maxClimbM: 26,
    keyframes: [
      [0.00, 12], [0.12, 34], [0.26, 52], [0.44, 20], // 沙丘起伏＋傾斜彎
      [0.62, 46], [0.78, 18], [0.92, 26]
    ],
    signs: [
      { frac: 0.16, label: '⛰️ 傾斜大彎爬升 ↗' }
    ],
    bridges: []
  },
  hun: {
    baseAltM: 215, maxClimbM: 36,
    keyframes: [
      [0.00, 22], [0.12, 10], [0.26, 58], [0.42, 66], // 盲頂4號彎上坡
      [0.62, 34], [0.80, 16], [0.92, 20]
    ],
    signs: [
      { frac: 0.25, label: '⛰️ 4號盲頂陡坡 ↗' }
    ],
    bridges: []
  },
  esp: {
    baseAltM: 120, maxClimbM: 30,
    keyframes: [
      [0.00, 16], [0.16, 46], [0.34, 56], [0.54, 24], [0.74, 12], [0.90, 22]
    ],
    signs: [{ frac: 0.20, label: '⛰️ 3號高速長坡 ↗' }],
    bridges: []
  },
  chn: {
    baseAltM: 12, maxClimbM: 22,
    keyframes: [
      [0.00, 12], [0.14, 34], [0.30, 18], [0.52, 40], [0.74, 14], [0.90, 10]
    ],
    signs: [{ frac: 0.48, label: '⛰️ 上賽場波浪坡 ↗' }],
    bridges: []
  },
  bhr: {
    baseAltM: 18, maxClimbM: 18,
    keyframes: [
      [0.00, 12], [0.18, 28], [0.36, 36], [0.54, 10], [0.74, 22], [0.90, 14]
    ],
    signs: [{ frac: 0.52, label: '↘ 10號下坡鎖死彎' }],
    bridges: []
  },
  gbr: {
    baseAltM: 153, maxClimbM: 14,
    keyframes: [[0.00, 10], [0.25, 24], [0.50, 14], [0.75, 26], [0.92, 12]],
    signs: [], bridges: []
  },
  ita: {
    baseAltM: 184, maxClimbM: 12,
    keyframes: [[0.00, 10], [0.28, 22], [0.55, 16], [0.80, 8]],
    signs: [], bridges: []
  },
  sau: {
    baseAltM: 4, maxClimbM: 14,
    keyframes: [[0.00, 6], [0.28, 20], [0.54, 14], [0.78, 8]],
    signs: [], bridges: []
  },
  mia: {
    baseAltM: 3, maxClimbM: 16,
    keyframes: [[0.00, 6], [0.35, 12], [0.64, 26], [0.84, 8]],
    signs: [], bridges: []
  },
  aus: {
    baseAltM: 6, maxClimbM: 8,
    keyframes: [[0.00, 6], [0.35, 14], [0.70, 8]],
    signs: [], bridges: []
  },
  can: {
    baseAltM: 15, maxClimbM: 10,
    keyframes: [[0.00, 8], [0.40, 18], [0.75, 10]],
    signs: [], bridges: []
  },
  sgp: {
    baseAltM: 5, maxClimbM: 14,
    keyframes: [[0.00, 6], [0.32, 22], [0.60, 10], [0.84, 8]],
    signs: [], bridges: []
  },
  mex: {
    baseAltM: 2238, maxClimbM: 8,
    keyframes: [[0.00, 10], [0.45, 18], [0.80, 12]],
    signs: [{ frac: 0.10, label: '🏔️ 2238m 高原極速直道' }],
    bridges: []
  },
  lvg: {
    baseAltM: 610, maxClimbM: 10,
    keyframes: [[0.00, 8], [0.40, 18], [0.75, 10]],
    signs: [], bridges: []
  },
  qat: {
    baseAltM: 12, maxClimbM: 10,
    keyframes: [[0.00, 8], [0.35, 18], [0.70, 10]],
    signs: [], bridges: []
  },
  abu: {
    baseAltM: 4, maxClimbM: 16,
    keyframes: [[0.00, 8], [0.18, 26], [0.42, 12], [0.76, 18]],
    signs: [], bridges: []
  }
};

export function getCircuitElevationConfig(circuitId) {
  return CIRCUIT_ELEVATIONS[circuitId] || {
    baseAltM: 50,
    maxClimbM: 15,
    keyframes: [[0.0, 8], [0.35, 22], [0.7, 10]],
    signs: [],
    bridges: []
  };
}

// Smooth periodic cosine-interpolated elevation height (zPx) at normalized track progress (0..1)
export function sampleCircuitElevationZ(config, progress01) {
  const kf = config.keyframes;
  if (!kf || kf.length === 0) return 0;
  if (kf.length === 1) return kf[0][1];
  const p = ((progress01 % 1) + 1) % 1;

  let i0 = kf.length - 1;
  let i1 = 0;
  for (let i = 0; i < kf.length; i++) {
    if (kf[i][0] <= p) i0 = i;
    if (kf[i][0] > p) { i1 = i; break; }
  }
  const f0 = kf[i0][0];
  let f1 = kf[i1][0];
  if (f1 <= f0) f1 += 1;
  let pp = p;
  if (pp < f0) pp += 1;

  const span = Math.max(0.0001, f1 - f0);
  const t = Math.max(0, Math.min(1, (pp - f0) / span));
  // Smooth Hermite / cosine ease for authentic rolling hillside contours
  const mu = (1 - Math.cos(t * Math.PI)) * 0.5;
  return kf[i0][1] * (1 - mu) + kf[i1][1] * mu;
}

export function isBridgeProgress(config, progress01) {
  if (!config.bridges?.length) return false;
  const p = ((progress01 % 1) + 1) % 1;
  for (const [a, b] of config.bridges) {
    if (p >= a && p <= b) return true;
  }
  return false;
}
