// 六大賽車升級系統（底盤、前翼、尾翼、側箱、車底、懸掛）
// 每項分為 3 個階段（Stage 1~3），每階段均有 2 項不同取向的升級（共 36 項工程升級）

export const UPGRADE_COMPONENTS = [
  {
    id: 'chassis',
    name: '底盤',
    icon: '🔩',
    engineerRole: 'chassis',
    color: '#ffd43b',
    stages: [
      {
        stage: 1,
        options: [
          {
            id: 'ch_1a', name: '輕量化單體殼', tag: '🚀 加速輕量',
            cost: 2.2, races: 1,
            bonuses: { accel: 4, cornering: 3 }
          },
          {
            id: 'ch_1b', name: '強化抗扭車架', tag: '🛞 穩定保胎',
            cost: 2.2, races: 1,
            bonuses: { cornering: 3, tyreCare: 4 }
          }
        ]
      },
      {
        stage: 2,
        options: [
          {
            id: 'ch_2a', name: '超輕碳纖前車體', tag: '⚡ 極速爆發',
            cost: 3.6, races: 2,
            bonuses: { topSpeed: 4, accel: 5, aeroEff: 2 }
          },
          {
            id: 'ch_2b', name: '低重心油箱佈局', tag: '↩️ 過彎下壓',
            cost: 3.6, races: 2,
            bonuses: { cornering: 5, downforce: 4, accel: 2 }
          }
        ]
      },
      {
        stage: 3,
        options: [
          {
            id: 'ch_3a', name: '極致輕量冠軍底盤', tag: '🚀 極速加速',
            cost: 5.4, races: 2,
            bonuses: { accel: 7, topSpeed: 5, cornering: 5 }
          },
          {
            id: 'ch_3b', name: '全能平衡地面底盤', tag: '🔽 下壓保胎',
            cost: 5.4, races: 2,
            bonuses: { downforce: 6, cornering: 6, tyreCare: 5 }
          }
        ]
      }
    ]
  },
  {
    id: 'frontWing',
    name: '前翼',
    icon: '🦅',
    engineerRole: 'aero',
    color: '#ff1e3c',
    visualSlot: 'frontWing',
    stages: [
      {
        stage: 1,
        options: [
          {
            id: 'fw_1a', name: '低阻切風前翼', tag: '⚡ 極速減阻',
            cost: 2.1, races: 1, visualId: 'low_blade',
            bonuses: { topSpeed: 4, aeroEff: 3 }
          },
          {
            id: 'fw_1b', name: '圓弧導流前翼', tag: '↩️ 過彎指向',
            cost: 2.1, races: 1, visualId: 'curved_scoop',
            bonuses: { cornering: 4, downforce: 3 }
          }
        ]
      },
      {
        stage: 2,
        options: [
          {
            id: 'fw_2a', name: '俯衝外洗鼻翼', tag: '💨 加速效率',
            cost: 3.5, races: 2, visualId: 'shark_nose',
            bonuses: { accel: 5, aeroEff: 5, topSpeed: 2 }
          },
          {
            id: 'fw_2b', name: '雙層高咬地前翼', tag: '🔽 前軸下壓',
            cost: 3.5, races: 2, visualId: 'curved_scoop',
            bonuses: { downforce: 6, cornering: 4, tyreCare: 2 }
          }
        ]
      },
      {
        stage: 3,
        options: [
          {
            id: 'fw_3a', name: '極速穿透鼻翼', tag: '⚡ 直線極速',
            cost: 5.2, races: 2, visualId: 'shark_nose',
            bonuses: { topSpeed: 7, accel: 6, aeroEff: 5 }
          },
          {
            id: 'fw_3b', name: '高立多片冠軍前翼', tag: '🔽 極致下壓',
            cost: 5.2, races: 2, visualId: 'high_step',
            bonuses: { downforce: 8, cornering: 7, tyreCare: 3 }
          }
        ]
      }
    ]
  },
  {
    id: 'rearWing',
    name: '尾翼',
    icon: '🦋',
    engineerRole: 'aero',
    color: '#00e5ff',
    visualSlot: 'rearWing',
    stages: [
      {
        stage: 1,
        options: [
          {
            id: 'rw_1a', name: '低阻階梯尾翼', tag: '⚡ 極速DRS',
            cost: 2.2, races: 1, visualId: 'stepped',
            bonuses: { topSpeed: 4, aeroEff: 3 }
          },
          {
            id: 'rw_1b', name: '高下壓力方翼', tag: '🔽 高壓抓地',
            cost: 2.2, races: 1, visualId: 'box',
            bonuses: { downforce: 5, cornering: 2 }
          }
        ]
      },
      {
        stage: 2,
        options: [
          {
            id: 'rw_2a', name: '雙曲面高速尾翼', tag: '💨 極速效率',
            cost: 3.6, races: 2, visualId: 'curved',
            bonuses: { topSpeed: 5, aeroEff: 6, accel: 2 }
          },
          {
            id: 'rw_2b', name: '階梯咬地尾翼', tag: '🔽 下壓出彎',
            cost: 3.6, races: 2, visualId: 'stepped',
            bonuses: { downforce: 6, accel: 4, cornering: 3 }
          }
        ]
      },
      {
        stage: 3,
        options: [
          {
            id: 'rw_3a', name: '後掠極速 DRS 尾翼', tag: '⚡ 極速王者',
            cost: 5.4, races: 2, visualId: 'swept',
            bonuses: { topSpeed: 8, aeroEff: 8, accel: 3 }
          },
          {
            id: 'rw_3b', name: '圓弧高壓冠軍尾翼', tag: '🔽 彎道王者',
            cost: 5.4, races: 2, visualId: 'curved',
            bonuses: { downforce: 9, cornering: 6, tyreCare: 3 }
          }
        ]
      }
    ]
  },
  {
    id: 'sidepods',
    name: '側箱',
    icon: '🌬️',
    engineerRole: 'engine',
    color: '#ff9f1c',
    visualSlot: 'chassis',
    stages: [
      {
        stage: 1,
        options: [
          {
            id: 'sp_1a', name: '流線斜背側箱', tag: '⚡ 散熱極速',
            cost: 2.3, races: 1, visualId: 'aero_sleek',
            bonuses: { topSpeed: 4, accel: 3 }
          },
          {
            id: 'sp_1b', name: '導流波浪側箱', tag: '🔽 側流下壓',
            cost: 2.3, races: 1, visualId: 'wave_pod',
            bonuses: { downforce: 4, cornering: 3 }
          }
        ]
      },
      {
        stage: 2,
        options: [
          {
            id: 'sp_2a', name: '下洗低阻側箱', tag: '💨 極速空力',
            cost: 3.8, races: 2, visualId: 'aero_sleek',
            bonuses: { topSpeed: 5, aeroEff: 5, accel: 3 }
          },
          {
            id: 'sp_2b', name: '窄腰下切側箱', tag: '↩️ 彎道下切',
            cost: 3.8, races: 2, visualId: 'sculpted',
            bonuses: { downforce: 6, cornering: 5, accel: 2 }
          }
        ]
      },
      {
        stage: 3,
        options: [
          {
            id: 'sp_3a', name: '極窄低阻極速側箱', tag: '⚡ 極速爆發',
            cost: 5.6, races: 2, visualId: 'aero_sleek',
            bonuses: { topSpeed: 7, aeroEff: 7, accel: 5 }
          },
          {
            id: 'sp_3b', name: '深下切冠軍側箱', tag: '🔽 全能下壓',
            cost: 5.6, races: 2, visualId: 'sculpted',
            bonuses: { downforce: 8, cornering: 7, accel: 4 }
          }
        ]
      }
    ]
  },
  {
    id: 'floor',
    name: '車底',
    icon: '📐',
    engineerRole: 'chassis',
    color: '#c084fc',
    stages: [
      {
        stage: 1,
        options: [
          {
            id: 'fl_1a', name: '平滑低阻底板', tag: '💨 減阻效率',
            cost: 2.3, races: 1,
            bonuses: { topSpeed: 3, aeroEff: 4 }
          },
          {
            id: 'fl_1b', name: '邊緣渦流導片', tag: '🔽 地面下壓',
            cost: 2.3, races: 1,
            bonuses: { downforce: 5, cornering: 2 }
          }
        ]
      },
      {
        stage: 2,
        options: [
          {
            id: 'fl_2a', name: '高速文氏管通道', tag: '💨 高速效率',
            cost: 3.9, races: 2,
            bonuses: { downforce: 5, aeroEff: 6, topSpeed: 2 }
          },
          {
            id: 'fl_2b', name: '雙層擴散器車底', tag: '🔽 強效吸地',
            cost: 3.9, races: 2,
            bonuses: { downforce: 7, accel: 4, cornering: 2 }
          }
        ]
      },
      {
        stage: 3,
        options: [
          {
            id: 'fl_3a', name: '極速地面效應底板', tag: '⚡ 高速空力',
            cost: 5.8, races: 2,
            bonuses: { topSpeed: 6, aeroEff: 8, downforce: 5 }
          },
          {
            id: 'fl_3b', name: '真空吸地冠軍底板', tag: '🔽 極致下壓',
            cost: 5.8, races: 2,
            bonuses: { downforce: 10, cornering: 6, tyreCare: 3 }
          }
        ]
      }
    ]
  },
  {
    id: 'suspension',
    name: '懸掛',
    icon: '🛞',
    engineerRole: 'strategy',
    color: '#22e584',
    visualSlot: 'wheels',
    stages: [
      {
        stage: 1,
        options: [
          {
            id: 'su_1a', name: '輕量雙五幅拉桿', tag: '🚀 加速過彎',
            cost: 2.0, races: 1, visualId: 'twin5',
            bonuses: { accel: 4, cornering: 3 }
          },
          {
            id: 'su_1b', name: '溫和保胎幾何', tag: '🛞 長距保胎',
            cost: 2.0, races: 1, visualId: 'star5',
            bonuses: { tyreCare: 5, cornering: 2 }
          }
        ]
      },
      {
        stage: 2,
        options: [
          {
            id: 'su_2a', name: '防俯衝競技懸掛', tag: '↩️ 過彎穩定',
            cost: 3.4, races: 2, visualId: 'twin5',
            bonuses: { cornering: 5, downforce: 4, accel: 3 }
          },
          {
            id: 'su_2b', name: '渦輪散熱保胎懸掛', tag: '🛞 控溫保胎',
            cost: 3.4, races: 2, visualId: 'turbo_fan',
            bonuses: { tyreCare: 7, cornering: 3, aeroEff: 2 }
          }
        ]
      },
      {
        stage: 3,
        options: [
          {
            id: 'su_3a', name: '極限機械抓地懸掛', tag: '🚀 加速彎道',
            cost: 5.0, races: 2, visualId: 'aero_disc',
            bonuses: { accel: 7, cornering: 7, downforce: 4 }
          },
          {
            id: 'su_3b', name: '空力輪蓋超保胎懸掛', tag: '🛞 保胎王者',
            cost: 5.0, races: 2, visualId: 'aero_disc',
            bonuses: { tyreCare: 10, aeroEff: 5, topSpeed: 3 }
          }
        ]
      }
    ]
  }
];

export function createEmptyUpgradesState() {
  return {
    chassis: { unlocked: [], equipped: null },
    frontWing: { unlocked: [], equipped: null },
    rearWing: { unlocked: [], equipped: null },
    sidepods: { unlocked: [], equipped: null },
    floor: { unlocked: [], equipped: null },
    suspension: { unlocked: [], equipped: null }
  };
}

export function findUpgradeOption(compId, optId) {
  const comp = UPGRADE_COMPONENTS.find(c => c.id === compId);
  if (!comp) return null;
  for (const st of comp.stages) {
    const opt = st.options.find(o => o.id === optId);
    if (opt) return { comp, stage: st.stage, opt };
  }
  return null;
}

export function getComponentHighestStage(upgradesState, compId) {
  const rec = upgradesState?.[compId];
  if (!rec || !rec.unlocked?.length) return 0;
  let maxStage = 0;
  for (const oid of rec.unlocked) {
    const found = findUpgradeOption(compId, oid);
    if (found && found.stage > maxStage) maxStage = found.stage;
  }
  return maxStage;
}

export function getEquippedUpgradeBonuses(upgradesState) {
  const totals = { topSpeed: 0, accel: 0, downforce: 0, cornering: 0, tyreCare: 0, aeroEff: 0 };
  if (!upgradesState) return totals;
  for (const comp of UPGRADE_COMPONENTS) {
    const eqId = upgradesState[comp.id]?.equipped;
    if (!eqId) continue;
    const found = findUpgradeOption(comp.id, eqId);
    if (found?.opt?.bonuses) {
      for (const [k, v] of Object.entries(found.opt.bonuses)) {
        totals[k] = (totals[k] || 0) + v;
      }
    }
  }
  return totals;
}

// 依據現實賽道權重與胎耗特性，判定該站「賽道特性取向」
export function getCircuitSetupProfile(circuit) {
  if (!circuit) {
    return { id: 'balanced', icon: '⚖️', label: '全能綜合型', targetAxes: ['accel', 'downforce', 'topSpeed'], hint: '各項均衡提升皆具穩定加乘' };
  }
  const w = circuit.weights || { engine: 0.34, aero: 0.34, chassis: 0.32 };
  const wear = circuit.tyreWear || 1.0;

  if (w.engine >= 0.40) {
    return {
      id: 'topSpeed', icon: '⚡', label: '高極速直道型',
      targetAxes: ['topSpeed', 'aeroEff'],
      hint: '裝配「極速／低阻」取向組件可獲得大幅直線速度加乘'
    };
  }
  if (w.aero >= 0.38 || w.chassis >= 0.36) {
    return {
      id: 'downforce', icon: '🌪️', label: '高下壓彎道型',
      targetAxes: ['downforce', 'cornering'],
      hint: '裝配「高下壓／過彎」取向組件可獲得彎道抓地力加乘'
    };
  }
  if (wear >= 1.15) {
    return {
      id: 'tyreCare', icon: '🛞', label: '高胎耗耐久型',
      targetAxes: ['tyreCare', 'cornering'],
      hint: '裝配「保胎／穩定」取向組件可大幅減緩胎耗並提升圈速'
    };
  }
  return {
    id: 'balanced', icon: '⚖️', label: '全能綜合型',
    targetAxes: ['accel', 'downforce', 'topSpeed'],
    hint: '均衡套件或加速出彎取向皆能穩定發揮戰力'
  };
}

function classifyOptionDirection(bonuses = {}) {
  const speedScore = (bonuses.topSpeed || 0) * 1.2 + (bonuses.aeroEff || 0) * 0.9;
  const dfScore = (bonuses.downforce || 0) * 1.2 + (bonuses.cornering || 0) * 0.9;
  const tyreScore = (bonuses.tyreCare || 0) * 1.45;
  const accelScore = (bonuses.accel || 0) * 1.15 + (bonuses.cornering || 0) * 0.45;

  const scores = [
    ['topSpeed', speedScore],
    ['downforce', dfScore],
    ['tyreCare', tyreScore],
    ['accel', accelScore]
  ].sort((a, b) => b[1] - a[1]);
  return scores[0][1] > 0 ? scores[0][0] : 'balanced';
}

// 評估車隊目前裝配的「升級取向組合套件」與「指定賽道特性」的協同速度加乘！
export function evaluateCarSetupSynergy(team, circuit, metrics = null) {
  const trackProfile = getCircuitSetupProfile(circuit);
  const counts = { topSpeed: 0, downforce: 0, tyreCare: 0, accel: 0 };
  let equippedCount = 0;

  if (team?.upgrades) {
    for (const comp of UPGRADE_COMPONENTS) {
      const eqId = team.upgrades[comp.id]?.equipped;
      if (!eqId) continue;
      const found = findUpgradeOption(comp.id, eqId);
      if (!found?.opt?.bonuses) continue;
      equippedCount++;
      const dir = classifyOptionDirection(found.opt.bonuses);
      if (counts[dir] !== undefined) counts[dir] += found.stage * 0.5 + 0.5;
    }
  } else if (metrics) {
    // Rival teams infer setup archetype from their 6-axis bias
    const avg = (metrics.topSpeed + metrics.accel + metrics.downforce + metrics.cornering + metrics.tyreCare + metrics.aeroEff) / 6;
    counts.topSpeed = Math.max(0, (metrics.topSpeed + metrics.aeroEff) / 2 - avg + 2);
    counts.downforce = Math.max(0, (metrics.downforce + metrics.cornering) / 2 - avg + 2);
    counts.tyreCare = Math.max(0, metrics.tyreCare - avg + 2);
    counts.accel = Math.max(0, metrics.accel - avg + 2);
    equippedCount = 4;
  }

  // Determine dominant Setup Package
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const [topDir, topVal] = sorted[0];
  const secondVal = sorted[1][1];
  const hasPackage = equippedCount >= 2 && topVal >= 2.0 && (topVal - secondVal >= 0.75 || topVal >= 3.5);

  const PKG_META = {
    topSpeed: { icon: '⚡', name: '極速低阻套件' },
    downforce: { icon: '🌪️', name: '極致高下壓套件' },
    tyreCare: { icon: '🛞', name: '耐久保胎套件' },
    accel: { icon: '🚀', name: '敏捷加速套件' },
    balanced: { icon: '⚖️', name: '均衡全能調校' }
  };

  const packageId = hasPackage ? topDir : 'balanced';
  const pkg = PKG_META[packageId];

  // Strength factor scales with how committed the build is (0.45 .. 1.0)
  const strength = Math.min(1.0, Math.max(0.45, topVal / 6.5));

  let matchTier = 'neutral'; // 'perfect' | 'good' | 'neutral' | 'mismatch'
  let matchLabel = '一般契合';
  let lapDeltaSec = 0;
  let tyreWearMult = 1.0;

  if (equippedCount === 0) {
    matchTier = 'neutral';
    matchLabel = '尚未裝配升級';
    lapDeltaSec = 0;
  } else if (packageId === trackProfile.id) {
    // PERFECT TRACK-SETUP SYNERGY!
    matchTier = 'perfect';
    matchLabel = '🔥 完美契合';
    lapDeltaSec = -(0.52 + strength * 0.63); // -0.80s to -1.15s/lap!
    if (packageId === 'tyreCare') tyreWearMult = 0.88;
  } else if (trackProfile.id === 'balanced') {
    matchTier = 'good';
    matchLabel = '✨ 良好契合';
    lapDeltaSec = -(0.28 + strength * 0.32); // -0.42s to -0.60s/lap
    if (packageId === 'tyreCare') tyreWearMult = 0.93;
  } else if (packageId === 'balanced') {
    matchTier = 'good';
    matchLabel = '✅ 穩定均衡';
    lapDeltaSec = -(0.22 + Math.min(0.28, equippedCount * 0.05));
  } else if (
    (trackProfile.id === 'topSpeed' && packageId === 'downforce') ||
    (trackProfile.id === 'downforce' && packageId === 'topSpeed')
  ) {
    // Classic F1 Extreme Setup Mismatch (e.g. Monaco wings at Monza, or Monza wings at Monaco!)
    matchTier = 'mismatch';
    matchLabel = '⚠️ 取向相反';
    lapDeltaSec = +(0.24 + strength * 0.18); // +0.32s to +0.42s drag/grip penalty!
  } else {
    // Complementary setup (e.g. accel or tyreCare on downforce/topSpeed track)
    matchTier = 'good';
    matchLabel = '✅ 副項加乘';
    lapDeltaSec = -(0.18 + strength * 0.22);
    if (packageId === 'tyreCare') tyreWearMult = 0.91;
  }

  return {
    trackProfile,
    packageId,
    packageIcon: pkg.icon,
    packageName: pkg.name,
    matchTier,
    matchLabel,
    lapDeltaSec: +lapDeltaSec.toFixed(2),
    tyreWearMult: +tyreWearMult.toFixed(2),
    counts,
    equippedCount
  };
}
