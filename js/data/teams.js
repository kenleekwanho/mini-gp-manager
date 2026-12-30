// 10 支現實風格對手車隊 + 可研發解鎖之賽車組件（影響造型與六維工程能力）
import { getEquippedUpgradeBonuses } from './upgrades.js?v=20261230d';

export const LIVERY_PATTERNS = [
  { id: 'stripes', name: '經典條紋' },
  { id: 'bolt', name: '閃電拉花' },
  { id: 'split', name: '雙色切分' },
  { id: 'checker', name: '方格旗紋' },
  { id: 'carbon', name: '極簡碳纖' },
  { id: 'wings', name: '飛翼流線' }
];

// 四大空力組件：Spec 1 為開局基礎，Spec 2~4 透過對應部門研發升級解鎖！
// bonuses 影響六維性能: topSpeed(極速), accel(加速力), downforce(下壓力), cornering(過彎), tyreCare(保胎), aeroEff(空力效率)
export const CAR_BODY_OPTIONS = {
  rearWing: [
    {
      id: 'box', spec: 1, name: '高下壓力方翼', devPart: 'aero',
      desc: '基礎入門尾翼，阻力偏大但穩定',
      bonuses: { topSpeed: 0, accel: 0, downforce: 1, cornering: 0, tyreCare: 0, aeroEff: 0 }
    },
    {
      id: 'stepped', spec: 2, name: '階梯切角尾翼', devPart: 'aero',
      desc: '優化氣流分離，強化下壓力與 DRS 效率',
      bonuses: { topSpeed: 1, accel: 1, downforce: 3, cornering: 1, tyreCare: 0, aeroEff: 3 }
    },
    {
      id: 'curved', spec: 3, name: '流線圓弧尾翼', devPart: 'aero',
      desc: '雙曲面導流端板，兼顧極速與高速彎咬地',
      bonuses: { topSpeed: 3, accel: 2, downforce: 5, cornering: 2, tyreCare: 1, aeroEff: 4 }
    },
    {
      id: 'swept', spec: 4, name: '後掠極速尾翼', devPart: 'aero',
      desc: '冠軍級低阻高壓尾翼，直線極速與過彎全面爆發',
      bonuses: { topSpeed: 6, accel: 3, downforce: 6, cornering: 3, tyreCare: 1, aeroEff: 6 }
    }
  ],
  chassis: [
    {
      id: 'bulky_intake', spec: 1, name: '高進氣箱基礎車身', devPart: 'chassis',
      desc: '新軍基礎車殼，重心與側箱體積較厚實',
      bonuses: { topSpeed: 0, accel: 0, downforce: 0, cornering: 1, tyreCare: 0, aeroEff: 0 }
    },
    {
      id: 'aero_sleek', spec: 2, name: '流線斜背車身', devPart: 'chassis',
      desc: '低風阻斜背引擎蓋，提升直線極速與加速反應',
      bonuses: { topSpeed: 3, accel: 2, downforce: 1, cornering: 2, tyreCare: 1, aeroEff: 3 }
    },
    {
      id: 'wave_pod', spec: 3, name: '波浪雕塑側箱', devPart: 'chassis',
      desc: '下洗氣流側箱，大幅強化低中速彎靈活度',
      bonuses: { topSpeed: 2, accel: 3, downforce: 4, cornering: 5, tyreCare: 2, aeroEff: 4 }
    },
    {
      id: 'sculpted', spec: 4, name: '窄腰下切側箱', devPart: 'chassis',
      desc: '冠軍級深下切地面效應車身，下壓力與過彎極致化',
      bonuses: { topSpeed: 4, accel: 4, downforce: 6, cornering: 6, tyreCare: 3, aeroEff: 5 }
    }
  ],
  frontWing: [
    {
      id: 'low_blade', spec: 1, name: '低平基礎頭翼', devPart: 'engine',
      desc: '單片入門鼻翼，維持基本前軸導流',
      bonuses: { topSpeed: 1, accel: 0, downforce: 0, cornering: 0, tyreCare: 0, aeroEff: 0 }
    },
    {
      id: 'curved_scoop', spec: 2, name: '圓弧導流頭翼', devPart: 'engine',
      desc: '強化前輪煞車與導流，提升出彎加速與過彎指向',
      bonuses: { topSpeed: 1, accel: 3, downforce: 2, cornering: 3, tyreCare: 2, aeroEff: 1 }
    },
    {
      id: 'shark_nose', spec: 3, name: '俯衝流線鼻翼', devPart: 'engine',
      desc: '低阻銳利鼻錐，強化極速穿透與加速衝刺',
      bonuses: { topSpeed: 4, accel: 4, downforce: 3, cornering: 3, tyreCare: 1, aeroEff: 4 }
    },
    {
      id: 'high_step', spec: 4, name: '高立多片頭翼', devPart: 'engine',
      desc: '冠軍級多層翼片，前軸下壓力、加速與指向全面滿點',
      bonuses: { topSpeed: 4, accel: 6, downforce: 6, cornering: 5, tyreCare: 2, aeroEff: 5 }
    }
  ],
  wheels: [
    {
      id: 'star5', spec: 1, name: '經典五幅基礎框', devPart: 'tyreCare',
      desc: '標準鋁合金賽車輪框，基本散熱與剛性',
      bonuses: { topSpeed: 0, accel: 1, downforce: 0, cornering: 0, tyreCare: 0, aeroEff: 0 }
    },
    {
      id: 'twin5', spec: 2, name: '雙五幅輕量框', devPart: 'tyreCare',
      desc: '降低簧下質量，提升起步加速與過彎反應',
      bonuses: { topSpeed: 1, accel: 3, downforce: 0, cornering: 3, tyreCare: 2, aeroEff: 1 }
    },
    {
      id: 'turbo_fan', spec: 3, name: '渦輪散熱扇框', devPart: 'tyreCare',
      desc: '主動導風輪框，顯著控溫並降低輪胎磨耗',
      bonuses: { topSpeed: 2, accel: 3, downforce: 1, cornering: 3, tyreCare: 6, aeroEff: 2 }
    },
    {
      id: 'aero_disc', spec: 4, name: '現代空力輪蓋', devPart: 'tyreCare',
      desc: '頂級整流輪蓋，減少亂流阻力並極致保護輪胎壽命',
      bonuses: { topSpeed: 4, accel: 4, downforce: 2, cornering: 4, tyreCare: 7, aeroEff: 5 }
    }
  ]
};

// 新成立車隊起點：全套 Spec 1 基礎外型（隨研發升級逐步解鎖 Spec 2~4！）
export const STARTER_BODY_PARTS = {
  rearWing: 'box',
  chassis: 'bulky_intake',
  frontWing: 'low_blade',
  wheels: 'star5'
};

export const STARTER_UNLOCKED_PARTS = {
  rearWing: ['box'],
  chassis: ['bulky_intake'],
  frontWing: ['low_blade'],
  wheels: ['star5']
};

export const DEFAULT_BODY_PARTS = STARTER_BODY_PARTS;

// 依據車隊基礎 4 項研發數值 + 目前裝備之 4 大空力組件，精算六維性能（極速/加速力/下壓力/過彎/保胎/空力效率）
export function getCarPartBonusTotals(bodyParts = STARTER_BODY_PARTS) {
  const totals = { topSpeed: 0, accel: 0, downforce: 0, cornering: 0, tyreCare: 0, aeroEff: 0 };
  for (const slot of ['rearWing', 'chassis', 'frontWing', 'wheels']) {
    const id = bodyParts?.[slot] || STARTER_BODY_PARTS[slot];
    const opt = CAR_BODY_OPTIONS[slot]?.find(o => o.id === id);
    if (opt?.bonuses) {
      for (const k of Object.keys(totals)) {
        totals[k] += opt.bonuses[k] || 0;
      }
    }
  }
  return totals;
}

export function getTeamPerformanceMetrics(team) {
  const s = team.stats || { engine: 70, chassis: 70, aero: 70, tyreCare: 70 };
  const clamp = v => Math.max(40, Math.min(99, Math.round(v)));

  // If player team uses the new 6-component x 3-stage branching upgrade system, compute from equipped upgrades!
  if (team.upgrades) {
    const u = getEquippedUpgradeBonuses(team.upgrades);
    const topSpeed = clamp(s.engine * 0.77 + s.aero * 0.15 + u.topSpeed * 0.78);
    const accel = clamp(s.engine * 0.58 + s.chassis * 0.34 + u.accel * 0.78);
    const downforce = clamp(s.aero * 0.72 + s.chassis * 0.20 + u.downforce * 0.78);
    const cornering = clamp(s.chassis * 0.68 + s.aero * 0.24 + u.cornering * 0.78);
    const tyreCare = clamp(s.tyreCare * 0.80 + s.chassis * 0.12 + u.tyreCare * 0.82);
    const aeroEff = clamp(s.aero * 0.54 + s.engine * 0.30 + s.chassis * 0.08 + u.aeroEff * 0.78);
    const overall = Math.round((topSpeed + accel + downforce + cornering + tyreCare + aeroEff) / 6);
    return { topSpeed, accel, downforce, cornering, tyreCare, aeroEff, overall, partBonuses: u };
  }

  // Rival teams use bodyParts + base stats
  const b = getCarPartBonusTotals(team.bodyParts);
  const topSpeed = clamp(s.engine * 0.72 + s.aero * 0.16 + b.topSpeed * 0.95);
  const accel = clamp(s.engine * 0.56 + s.chassis * 0.30 + b.accel * 0.95);
  const downforce = clamp(s.aero * 0.68 + s.chassis * 0.18 + b.downforce * 0.95);
  const cornering = clamp(s.chassis * 0.64 + s.aero * 0.22 + b.cornering * 0.95);
  const tyreCare = clamp(s.tyreCare * 0.78 + s.chassis * 0.10 + b.tyreCare * 1.0);
  const aeroEff = clamp(s.aero * 0.52 + s.engine * 0.28 + s.chassis * 0.08 + b.aeroEff * 0.95);

  const overall = Math.round((topSpeed + accel + downforce + cornering + tyreCare + aeroEff) / 6);
  return { topSpeed, accel, downforce, cornering, tyreCare, aeroEff, overall, partBonuses: b };
}

export const COLOR_SWATCHES = [
  '#ff1e3c', '#ff6b00', '#ffd43b', '#22e584', '#00e5ff',
  '#2563eb', '#7c3aed', '#ec4899', '#f8fafc', '#1e293b',
  '#006f62', '#84cc16'
];

export const RIVAL_TEAMS = [
  {
    id: 'mclaren',
    name: 'McLaren Racing',
    zhName: '麥拉倫車隊',
    short: 'MCL',
    colors: { primary: '#FF8000', secondary: '#111317', accent: '#00C2FF', trim: '#FF8000' },
    pattern: 'livery_mclaren',
    bodyParts: { rearWing: 'curved', chassis: 'wave_pod', frontWing: 'high_step', wheels: 'aero_disc' },
    stats: { engine: 88, chassis: 90, aero: 92, tyreCare: 90 },
    pitCrew: 2.35,
    devRate: 1.08,
    reputation: 94
  },
  {
    id: 'ferrari',
    name: 'Scuderia Ferrari',
    zhName: '法拉利車隊',
    short: 'FER',
    colors: { primary: '#DC0000', secondary: '#151518', accent: '#FFF200', trim: '#FFFFFF' },
    pattern: 'livery_ferrari',
    bodyParts: { rearWing: 'swept', chassis: 'aero_sleek', frontWing: 'shark_nose', wheels: 'aero_disc' },
    stats: { engine: 90, chassis: 88, aero: 89, tyreCare: 87 },
    pitCrew: 2.42,
    devRate: 1.07,
    reputation: 98
  },
  {
    id: 'redbull',
    name: 'Red Bull Racing',
    zhName: '紅牛車隊',
    short: 'RBR',
    colors: { primary: '#162447', secondary: '#0E172E', accent: '#FFD43B', trim: '#E11D48' },
    pattern: 'livery_redbull',
    bodyParts: { rearWing: 'swept', chassis: 'sculpted', frontWing: 'high_step', wheels: 'aero_disc' },
    stats: { engine: 89, chassis: 89, aero: 90, tyreCare: 86 },
    pitCrew: 2.22,
    devRate: 1.08,
    reputation: 96
  },
  {
    id: 'mercedes',
    name: 'Mercedes-AMG',
    zhName: '賓士車隊',
    short: 'MER',
    colors: { primary: '#14191F', secondary: '#C8D0D8', accent: '#00D2BE', trim: '#E11D48' },
    pattern: 'livery_mercedes',
    bodyParts: { rearWing: 'stepped', chassis: 'sculpted', frontWing: 'shark_nose', wheels: 'twin5' },
    stats: { engine: 91, chassis: 85, aero: 86, tyreCare: 85 },
    pitCrew: 2.55,
    devRate: 1.06,
    reputation: 93
  },
  {
    id: 'aston',
    name: 'Aston Martin',
    zhName: '奧斯頓馬丁',
    short: 'AST',
    colors: { primary: '#00594F', secondary: '#072A25', accent: '#CEDC00', trim: '#FFFFFF' },
    pattern: 'livery_aston',
    bodyParts: { rearWing: 'stepped', chassis: 'wave_pod', frontWing: 'curved_scoop', wheels: 'turbo_fan' },
    stats: { engine: 83, chassis: 79, aero: 81, tyreCare: 80 },
    pitCrew: 2.68,
    devRate: 1.04,
    reputation: 80
  },
  {
    id: 'williams',
    name: 'Williams Racing',
    zhName: '威廉斯車隊',
    short: 'WIL',
    colors: { primary: '#005AFF', secondary: '#071B4B', accent: '#00C2FF', trim: '#D97706' },
    pattern: 'livery_williams',
    bodyParts: { rearWing: 'curved', chassis: 'aero_sleek', frontWing: 'low_blade', wheels: 'twin5' },
    stats: { engine: 84, chassis: 78, aero: 79, tyreCare: 79 },
    pitCrew: 2.74,
    devRate: 1.02,
    reputation: 78
  },
  {
    id: 'alpine',
    name: 'Alpine F1 Team',
    zhName: '阿爾派車隊',
    short: 'ALP',
    colors: { primary: '#0082FA', secondary: '#121822', accent: '#FF5CB8', trim: '#FFFFFF' },
    pattern: 'livery_alpine',
    bodyParts: { rearWing: 'stepped', chassis: 'bulky_intake', frontWing: 'curved_scoop', wheels: 'star5' },
    stats: { engine: 78, chassis: 78, aero: 80, tyreCare: 78 },
    pitCrew: 2.78,
    devRate: 1.0,
    reputation: 75
  },
  {
    id: 'rb',
    name: 'Racing Bulls',
    zhName: '紅牛二隊',
    short: 'VCB',
    colors: { primary: '#F8FAFC', secondary: '#1E40AF', accent: '#EF4444', trim: '#FACC15' },
    pattern: 'livery_rb',
    bodyParts: { rearWing: 'curved', chassis: 'wave_pod', frontWing: 'curved_scoop', wheels: 'twin5' },
    stats: { engine: 82, chassis: 77, aero: 78, tyreCare: 77 },
    pitCrew: 2.65,
    devRate: 1.01,
    reputation: 74
  },
  {
    id: 'haas',
    name: 'Haas F1 Team',
    zhName: '哈斯車隊',
    short: 'HAA',
    colors: { primary: '#F1F5F9', secondary: '#14161A', accent: '#E10600', trim: '#14161A' },
    pattern: 'livery_haas',
    bodyParts: { rearWing: 'box', chassis: 'aero_sleek', frontWing: 'low_blade', wheels: 'star5' },
    stats: { engine: 82, chassis: 75, aero: 76, tyreCare: 76 },
    pitCrew: 2.86,
    devRate: 0.98,
    reputation: 70
  },
  {
    id: 'sauber',
    name: 'Kick Sauber',
    zhName: '薩伯車隊',
    short: 'SAU',
    colors: { primary: '#0F1318', secondary: '#171C24', accent: '#52E252', trim: '#22C55E' },
    pattern: 'livery_sauber',
    bodyParts: { rearWing: 'box', chassis: 'bulky_intake', frontWing: 'low_blade', wheels: 'turbo_fan' },
    stats: { engine: 79, chassis: 72, aero: 73, tyreCare: 74 },
    pitCrew: 2.95,
    devRate: 0.99,
    reputation: 68
  }
];
