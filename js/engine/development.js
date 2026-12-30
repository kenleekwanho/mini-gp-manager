// 六大賽車部件 × 三階段 × 雙取向分支研發系統 + 設施升級

import { getEngineerByRole, saveGameState } from '../state.js';
import { FACILITIES_DATA } from '../data/sponsors.js';
import {
  UPGRADE_COMPONENTS, createEmptyUpgradesState,
  findUpgradeOption, getComponentHighestStage,
  evaluateCarSetupSynergy, getRandomRollRange, rollRandomUpgradeStats
} from '../data/upgrades.js?v=20261230d';
import { getTeamPerformanceMetrics } from '../data/teams.js?v=20261230d';
import { recordSpend } from './finance.js';

export function ensureUpgradesState(state) {
  if (!state.playerTeam.upgrades) {
    state.playerTeam.upgrades = createEmptyUpgradesState();
  }
  for (const comp of UPGRADE_COMPONENTS) {
    if (!state.playerTeam.upgrades[comp.id]) {
      state.playerTeam.upgrades[comp.id] = { unlocked: [], equipped: null, customRolls: {} };
    } else if (!state.playerTeam.upgrades[comp.id].customRolls) {
      state.playerTeam.upgrades[comp.id].customRolls = {};
    }
  }
  return state.playerTeam.upgrades;
}

export function getMaxConcurrentProjects(state) {
  return (state.facilities.windTunnel || 1) >= 3 ? 3 : 2;
}

export function getUpgradeOptionPreview(state, compId, optId) {
  const upgrades = ensureUpgradesState(state);
  const found = findUpgradeOption(compId, optId, upgrades);
  if (!found) return null;
  const { comp, stage, opt } = found;
  const rec = upgrades[compId] || { unlocked: [], equipped: null, customRolls: {} };
  const eng = getEngineerByRole(state, comp.engineerRole);
  const wtLvl = state.facilities.windTunnel || 1;

  // Engineer discount & speed bonus
  const engDiscount = 1 - Math.max(0, ((eng?.rating || 65) - 65) * 0.006);
  const cost = +(opt.cost * engDiscount).toFixed(2);
  const totalRaces = (eng && eng.stars >= 4) ? 1 : opt.races;

  const isRandom = Boolean(opt.isRandom);
  const rollInfo = isRandom ? (rec.customRolls?.[optId] || null) : null;
  const rollRange = isRandom ? getRandomRollRange(stage, eng?.rating || 68, wtLvl) : null;

  // Fixed options scale cleanly with Wind Tunnel; random options already include engRating & wtLvl in rollInfo.bonuses!
  const wtMult = 1 + (wtLvl - 1) * 0.10;
  const scaledBonuses = {};
  if (isRandom) {
    for (const [k, v] of Object.entries(rollInfo?.bonuses || {})) {
      scaledBonuses[k] = v;
    }
  } else {
    for (const [k, v] of Object.entries(opt.bonuses || {})) {
      scaledBonuses[k] = Math.round(v * wtMult);
    }
  }

  const highestStage = getComponentHighestStage(upgrades, compId);
  const isUnlocked = rec.unlocked.includes(optId);
  const isEquipped = rec.equipped === optId;
  const isInProgress = state.activeProjects.some(p => p.compId === compId && p.optId === optId);
  const compBusy = state.activeProjects.some(p => p.compId === compId);
  const stageUnlocked = stage <= highestStage + 1;
  const canReroll = isRandom && isUnlocked && !isInProgress && !compBusy;

  return {
    comp,
    stage,
    opt,
    eng,
    cost,
    totalRaces,
    scaledBonuses,
    isRandom,
    rollInfo,
    rollRange,
    canReroll,
    isUnlocked,
    isEquipped,
    isInProgress,
    compBusy,
    stageUnlocked
  };
}

export function startUpgradeProject(state, compId, optId) {
  const prev = getUpgradeOptionPreview(state, compId, optId);
  if (!prev) return { ok: false, msg: '找不到此升級項目' };
  if (prev.isUnlocked && !prev.isRandom) return { ok: false, msg: '此升級已完成解鎖，可直接點擊換裝！' };
  if (!prev.stageUnlocked) return { ok: false, msg: `請先完成「${prev.comp.name}」階段 ${prev.stage - 1} 的任一取向升級！` };
  if (prev.compBusy) return { ok: false, msg: `「${prev.comp.name}」已有進行中的研發專案！` };

  const maxSlots = getMaxConcurrentProjects(state);
  if (state.activeProjects.length >= maxSlots) {
    return { ok: false, msg: `同時最多進行 ${maxSlots} 項研發（升級風洞 Lv.3 解鎖第 3 槽）` };
  }

  const isReroll = Boolean(prev.isRandom && prev.isUnlocked);
  const spendRes = recordSpend(
    state,
    prev.cost,
    `${isReroll ? '刷新特研' : '研發'} ${prev.comp.name} S${prev.stage}：${prev.opt.name}`,
    true
  );

  state.activeProjects.push({
    id: `upg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    compId,
    optId,
    stage: prev.stage,
    isRandom: Boolean(prev.isRandom),
    isReroll,
    partName: `${prev.comp.name} S${prev.stage}・${prev.opt.name}${isReroll ? '（刷新）' : ''}`,
    visualSlot: prev.comp.visualSlot || null,
    visualId: prev.opt.visualId || null,
    tag: isReroll ? '🎲 刷新性能' : prev.opt.tag,
    totalRaces: prev.totalRaces,
    remainingRaces: prev.totalRaces,
    cost: prev.cost
  });

  saveGameState(state);
  return {
    ok: true,
    msg: isReroll
      ? `🎲 已啟動【${prev.comp.name} S${prev.stage}】重新隨機特研（由 ${prev.eng?.name || '主管'} 操刀，${prev.totalRaces} 站後刷新性能）`
      : `已啟動【${prev.comp.name} 階段${prev.stage}】${prev.opt.name}（${prev.totalRaces} 站後完工）`,
    capWarning: spendRes.capWarning
  };
}

export function equipUnlockedUpgrade(state, compId, optId) {
  const upgrades = ensureUpgradesState(state);
  const rec = upgrades[compId];
  if (!rec || !rec.unlocked.includes(optId)) {
    return { ok: false, msg: '此取向尚未研發解鎖！' };
  }
  const found = findUpgradeOption(compId, optId, upgrades);
  if (!found) return { ok: false, msg: '無效的升級項目' };

  rec.equipped = optId;
  if (found.comp.visualSlot && found.opt.visualId) {
    state.playerTeam.bodyParts[found.comp.visualSlot] = found.opt.visualId;
  }
  saveGameState(state);
  return { ok: true, msg: `✅ 已換裝【${found.comp.name} S${found.stage}】${found.opt.name}！` };
}

export function tickDevelopmentAfterRace(state) {
  const completedLogs = [];
  const stillActive = [];
  const upgrades = ensureUpgradesState(state);

  for (const proj of state.activeProjects) {
    proj.remainingRaces -= 1;
    if (proj.remainingRaces <= 0) {
      // Handle new 6-component branching + random experimental upgrade project
      if (proj.compId && proj.optId) {
        const found = findUpgradeOption(proj.compId, proj.optId, upgrades);
        if (found) {
          const rec = upgrades[proj.compId];
          if (!rec.customRolls) rec.customRolls = {};
          const wasUnlocked = rec.unlocked.includes(proj.optId);
          if (!wasUnlocked) {
            rec.unlocked.push(proj.optId);
          }

          let unlockedPartDesc = `${found.opt.name}（${found.opt.tag}）`;
          let finalVisualId = found.opt.visualId;

          // If Random Experimental Component: roll fresh performance based on CURRENT Department Head's rating!
          if (found.opt.isRandom) {
            const curEng = getEngineerByRole(state, found.comp.engineerRole);
            const wtLvl = state.facilities.windTunnel || 1;
            const prevRoll = rec.customRolls[proj.optId];
            const rolled = rollRandomUpgradeStats(found.comp, found.stage, found.opt, curEng, wtLvl);
            rolled.rollCount = (prevRoll?.rollCount || 0) + 1;
            rec.customRolls[proj.optId] = rolled;
            finalVisualId = rolled.visualId || finalVisualId;
            unlockedPartDesc = prevRoll
              ? `🎲 特研刷新第${rolled.rollCount}次：${prevRoll.totalPts}pt → ${rolled.totalPts}pt【${rolled.gradeLabel}】（${rolled.rolledBy} ${rolled.engRating}分）`
              : `🎲 特研完工：${rolled.totalPts}pt【${rolled.gradeLabel}】（${rolled.rolledBy} ${rolled.engRating}分）`;
          }

          rec.equipped = proj.optId;

          // Update visual part silhouette immediately!
          if (found.comp.visualSlot && finalVisualId) {
            state.playerTeam.bodyParts[found.comp.visualSlot] = finalVisualId;
          }

          // Permanent engineering mastery (+1~+2 on first unlock; +1 on re-roll capped softly)
          const wtBonus = wasUnlocked ? 1 : ((state.facilities.windTunnel || 1) >= 3 ? 2 : 1);
          const baseStatMap = {
            chassis: 'chassis',
            frontWing: 'aero',
            rearWing: 'aero',
            sidepods: 'engine',
            floor: 'aero',
            suspension: 'tyreCare'
          };
          const statKey = baseStatMap[proj.compId] || 'aero';
          state.playerTeam.stats[statKey] = Math.min(99, (state.playerTeam.stats[statKey] || 70) + wtBonus);

          completedLogs.push({
            part: `${found.comp.icon} ${found.comp.name} 階段 ${found.stage}`,
            gain: wtBonus,
            failed: false,
            newVal: `S${found.stage}`,
            unlockedPart: unlockedPartDesc
          });
        }
      } else if (proj.part && state.playerTeam.stats[proj.part] !== undefined) {
        // Legacy project fallback for in-progress saves from previous version
        const gain = proj.bonusMin || 2;
        state.playerTeam.stats[proj.part] = Math.min(99, state.playerTeam.stats[proj.part] + gain);
        completedLogs.push({
          part: proj.partName || proj.part,
          gain,
          failed: false,
          newVal: state.playerTeam.stats[proj.part],
          unlockedPart: null
        });
      }
    } else {
      stillActive.push(proj);
    }
  }
  state.activeProjects = stillActive;

  // Rival AI subtle progression across the season
  for (const t of state.rivalTeams) {
    if (Math.random() < 0.34 * (t.devRate || 1)) {
      const keys = ['engine', 'chassis', 'aero', 'tyreCare'];
      const k = keys[Math.floor(Math.random() * keys.length)];
      t.stats[k] = Math.min(99, t.stats[k] + 1);
    }
  }

  return completedLogs;
}

export function getFacilityUpgradeCost(state, facId) {
  const f = FACILITIES_DATA.find(x => x.id === facId);
  const lvl = state.facilities[facId] || 1;
  return +(f.baseCost * (1 + (lvl - 1) * 0.65)).toFixed(2);
}

export function upgradeFacility(state, facId) {
  const f = FACILITIES_DATA.find(x => x.id === facId);
  const lvl = state.facilities[facId] || 1;
  if (!f || lvl >= f.maxLevel) return { ok: false, msg: '已達最高等級！' };

  const cost = getFacilityUpgradeCost(state, facId);
  const spendRes = recordSpend(state, cost, `設施升級：${f.name} Lv.${lvl + 1}`, true);
  state.facilities[facId] = lvl + 1;
  saveGameState(state);
  return { ok: true, msg: `${f.name} 已升至 Lv.${lvl + 1}！`, capWarning: spendRes.capWarning };
}

// ==================== 一鍵賽車設定導向（僅針對已解鎖部件快速切換） ====================
export const SETUP_PRESETS = [
  { id: 'auto', icon: '✨', shortName: '本站最佳', name: '本站最佳導向' },
  { id: 'topSpeed', icon: '⚡', shortName: '極速', name: '極速低阻導向' },
  { id: 'downforce', icon: '🌪️', shortName: '下壓', name: '極致高下壓導向' },
  { id: 'tyreCare', icon: '🛞', shortName: '保胎', name: '耐久保胎導向' },
  { id: 'accel', icon: '🚀', shortName: '加速', name: '敏捷加速導向' }
];

export function getUnlockedUpgradeStats(state) {
  const upgrades = ensureUpgradesState(state);
  let totalUnlocked = 0;
  let unlockedComps = 0;
  let swappableComps = 0;
  for (const comp of UPGRADE_COMPONENTS) {
    const cnt = upgrades[comp.id]?.unlocked?.length || 0;
    totalUnlocked += cnt;
    if (cnt >= 1) unlockedComps++;
    if (cnt >= 2) swappableComps++;
  }
  return { totalUnlocked, unlockedComps, swappableComps };
}

function scoreOptionForDirection(found, direction, circuit = null) {
  const b = found.opt.bonuses || {};
  const totalBonus = Object.values(b).reduce((s, v) => s + (v || 0), 0);
  const stageTie = found.stage * 1.45 + totalBonus * 0.12;

  if (direction === 'topSpeed') {
    return (b.topSpeed || 0) * 2.5 + (b.aeroEff || 0) * 1.85 + (b.accel || 0) * 0.55 + stageTie;
  }
  if (direction === 'downforce') {
    return (b.downforce || 0) * 2.5 + (b.cornering || 0) * 1.85 + (b.tyreCare || 0) * 0.45 + stageTie;
  }
  if (direction === 'tyreCare') {
    return (b.tyreCare || 0) * 2.9 + (b.cornering || 0) * 1.1 + (b.aeroEff || 0) * 0.55 + stageTie;
  }
  if (direction === 'accel') {
    return (b.accel || 0) * 2.5 + (b.cornering || 0) * 1.55 + (b.topSpeed || 0) * 0.55 + stageTie;
  }
  // Circuit-weighted direct optimization fallback
  const w = circuit?.weights || { engine: 0.34, aero: 0.34, chassis: 0.32 };
  const wear = circuit?.tyreWear || 1.0;
  return (
    ((b.topSpeed || 0) * 0.55 + (b.accel || 0) * 0.45) * w.engine * 6 +
    ((b.downforce || 0) * 0.65 + (b.aeroEff || 0) * 0.35) * w.aero * 6 +
    ((b.cornering || 0) * 0.72 + (b.accel || 0) * 0.28) * w.chassis * 6 +
    (b.tyreCare || 0) * wear * 1.2 +
    stageTie
  );
}

function buildDirectionalLoadout(upgrades, direction, circuit = null) {
  const loadout = {};
  for (const comp of UPGRADE_COMPONENTS) {
    const rec = upgrades[comp.id] || { unlocked: [], equipped: null };
    const unlocked = rec.unlocked || [];
    if (unlocked.length === 0) {
      loadout[comp.id] = null;
      continue;
    }
    let bestOptId = unlocked[0];
    let bestScore = -Infinity;
    for (const optId of unlocked) {
      const found = findUpgradeOption(comp.id, optId, upgrades);
      if (!found) continue;
      const sc = scoreOptionForDirection(found, direction, circuit);
      if (sc > bestScore) {
        bestScore = sc;
        bestOptId = optId;
      }
    }
    loadout[comp.id] = bestOptId;
  }
  return loadout;
}

function evaluateLoadoutForCircuit(state, loadout, circuit) {
  const upgrades = ensureUpgradesState(state);
  const simUpgrades = {};
  let changedCount = 0;

  for (const comp of UPGRADE_COMPONENTS) {
    const rec = upgrades[comp.id] || { unlocked: [], equipped: null };
    const nextEq = loadout[comp.id] !== undefined ? loadout[comp.id] : rec.equipped;
    if (nextEq !== rec.equipped) changedCount++;
    simUpgrades[comp.id] = {
      unlocked: [...(rec.unlocked || [])],
      equipped: nextEq,
      customRolls: rec.customRolls || {}
    };
  }

  const simTeam = { ...state.playerTeam, upgrades: simUpgrades };
  const metrics = getTeamPerformanceMetrics(simTeam);
  const synergy = evaluateCarSetupSynergy(simTeam, circuit, metrics);

  const w = circuit?.weights || { engine: 0.34, aero: 0.34, chassis: 0.32 };
  const wear = circuit?.tyreWear || 1.0;
  const powerScore = metrics.topSpeed * 0.55 + metrics.accel * 0.45;
  const aeroScore = metrics.downforce * 0.65 + metrics.aeroEff * 0.35;
  const chassisScore = metrics.cornering * 0.72 + metrics.accel * 0.28;
  const carPerf = powerScore * w.engine + aeroScore * w.aero + chassisScore * w.chassis;

  // Lower score = faster projected race lap time on this exact circuit
  const basePerfDelta = (90 - carPerf) * 0.165 * 0.62;
  const tyreAdvantage = -(metrics.tyreCare - 70) * 0.006 * wear - (1 - synergy.tyreWearMult) * 1.15 * wear;
  const projectedPaceScore = basePerfDelta + synergy.lapDeltaSec + tyreAdvantage;

  return {
    loadout,
    changedCount,
    isAlreadyExact: changedCount === 0,
    synergy,
    metrics,
    projectedPaceScore
  };
}

export function previewQuickSetupPreset(state, presetId, circuit) {
  const upgrades = ensureUpgradesState(state);

  if (presetId !== 'auto') {
    const loadout = buildDirectionalLoadout(upgrades, presetId, circuit);
    return evaluateLoadoutForCircuit(state, loadout, circuit);
  }

  // 'auto': evaluate current + all 4 direction builds + circuit-weighted build, pick strictly fastest!
  const currentLoadout = {};
  for (const comp of UPGRADE_COMPONENTS) {
    currentLoadout[comp.id] = upgrades[comp.id]?.equipped || null;
  }
  const currentEval = evaluateLoadoutForCircuit(state, currentLoadout, circuit);

  const candidateDirs = ['topSpeed', 'downforce', 'tyreCare', 'accel', 'circuitWeighted'];
  let bestEval = currentEval;

  for (const dir of candidateDirs) {
    const candLoadout = buildDirectionalLoadout(upgrades, dir, circuit);
    const candEval = evaluateLoadoutForCircuit(state, candLoadout, circuit);
    // Require meaningful improvement (>0.015s/lap) over current to avoid lateral churn
    const threshold = bestEval === currentEval ? 0.015 : 0.001;
    if (candEval.projectedPaceScore < bestEval.projectedPaceScore - threshold) {
      bestEval = candEval;
    }
  }
  return bestEval;
}

export function applyQuickSetupPreset(state, presetId, circuit) {
  const stats = getUnlockedUpgradeStats(state);
  if (stats.totalUnlocked === 0) {
    return { ok: false, changedCount: 0, msg: '尚未研發任何升級部件，請先前往車庫研發！' };
  }

  const preset = SETUP_PRESETS.find(p => p.id === presetId) || SETUP_PRESETS[0];
  const preview = previewQuickSetupPreset(state, presetId, circuit);
  const upgrades = ensureUpgradesState(state);
  const changedParts = [];

  for (const comp of UPGRADE_COMPONENTS) {
    const rec = upgrades[comp.id];
    const targetOptId = preview.loadout[comp.id];
    if (!rec || !targetOptId || !rec.unlocked.includes(targetOptId)) continue;
    if (rec.equipped !== targetOptId) {
      rec.equipped = targetOptId;
      const found = findUpgradeOption(comp.id, targetOptId, upgrades);
      if (found) {
        if (found.comp.visualSlot && found.opt.visualId) {
          state.playerTeam.bodyParts[found.comp.visualSlot] = found.opt.visualId;
        }
        changedParts.push(`${comp.name}→${found.opt.name}`);
      }
    }
  }

  if (changedParts.length > 0) {
    saveGameState(state);
  }

  const deltaTxt = preview.synergy.lapDeltaSec === 0
    ? '±0.00s/圈'
    : `${preview.synergy.lapDeltaSec > 0 ? '+' : ''}${preview.synergy.lapDeltaSec.toFixed(2)}s/圈`;

  if (changedParts.length === 0) {
    const hint = stats.swappableComps === 0
      ? '（研發其他取向分支後即可多方向切換）'
      : '';
    return {
      ok: true,
      changedCount: 0,
      changedParts,
      preset,
      synergy: preview.synergy,
      msg: `✅ 目前已處於【${preset.name}】最佳配置（${deltaTxt}）${hint}`
    };
  }

  return {
    ok: true,
    changedCount: changedParts.length,
    changedParts,
    preset,
    synergy: preview.synergy,
    msg: `${preset.icon} 已套用【${preset.name}】：切換 ${changedParts.length} 個已升級部件（${preview.synergy.matchLabel} ${deltaTxt}）`
  };
}
