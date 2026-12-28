// 六大賽車部件 × 三階段 × 雙取向分支研發系統 + 設施升級

import { getEngineerByRole, saveGameState } from '../state.js';
import { FACILITIES_DATA } from '../data/sponsors.js';
import {
  UPGRADE_COMPONENTS, createEmptyUpgradesState,
  findUpgradeOption, getComponentHighestStage
} from '../data/upgrades.js';
import { recordSpend } from './finance.js';

export function ensureUpgradesState(state) {
  if (!state.playerTeam.upgrades) {
    state.playerTeam.upgrades = createEmptyUpgradesState();
  }
  return state.playerTeam.upgrades;
}

export function getMaxConcurrentProjects(state) {
  return (state.facilities.windTunnel || 1) >= 3 ? 3 : 2;
}

export function getUpgradeOptionPreview(state, compId, optId) {
  const found = findUpgradeOption(compId, optId);
  if (!found) return null;
  const { comp, stage, opt } = found;
  const upgrades = ensureUpgradesState(state);
  const rec = upgrades[compId] || { unlocked: [], equipped: null };
  const eng = getEngineerByRole(state, comp.engineerRole);
  const wtLvl = state.facilities.windTunnel || 1;

  // Engineer discount & speed bonus
  const engDiscount = 1 - Math.max(0, ((eng?.rating || 65) - 65) * 0.006);
  const cost = +(opt.cost * engDiscount).toFixed(2);
  const totalRaces = (eng && eng.stars >= 4) ? 1 : opt.races;

  // Wind tunnel scales bonuses cleanly (shown & applied to base stats on unlock)
  const wtMult = 1 + (wtLvl - 1) * 0.10;
  const scaledBonuses = {};
  for (const [k, v] of Object.entries(opt.bonuses || {})) {
    scaledBonuses[k] = Math.round(v * wtMult);
  }

  const highestStage = getComponentHighestStage(upgrades, compId);
  const isUnlocked = rec.unlocked.includes(optId);
  const isEquipped = rec.equipped === optId;
  const isInProgress = state.activeProjects.some(p => p.compId === compId && p.optId === optId);
  const compBusy = state.activeProjects.some(p => p.compId === compId);
  const stageUnlocked = stage <= highestStage + 1;

  return {
    comp,
    stage,
    opt,
    eng,
    cost,
    totalRaces,
    scaledBonuses,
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
  if (prev.isUnlocked) return { ok: false, msg: '此升級已完成解鎖，可直接點擊換裝！' };
  if (!prev.stageUnlocked) return { ok: false, msg: `請先完成「${prev.comp.name}」階段 ${prev.stage - 1} 的任一取向升級！` };
  if (prev.compBusy) return { ok: false, msg: `「${prev.comp.name}」已有進行中的研發專案！` };

  const maxSlots = getMaxConcurrentProjects(state);
  if (state.activeProjects.length >= maxSlots) {
    return { ok: false, msg: `同時最多進行 ${maxSlots} 項研發（升級風洞 Lv.3 解鎖第 3 槽）` };
  }

  const spendRes = recordSpend(
    state,
    prev.cost,
    `研發 ${prev.comp.name} S${prev.stage}：${prev.opt.name}`,
    true
  );

  state.activeProjects.push({
    id: `upg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    compId,
    optId,
    stage: prev.stage,
    partName: `${prev.comp.name} S${prev.stage}・${prev.opt.name}`,
    visualSlot: prev.comp.visualSlot || null,
    visualId: prev.opt.visualId || null,
    tag: prev.opt.tag,
    totalRaces: prev.totalRaces,
    remainingRaces: prev.totalRaces,
    cost: prev.cost
  });

  saveGameState(state);
  return {
    ok: true,
    msg: `已啟動【${prev.comp.name} 階段${prev.stage}】${prev.opt.name}（${prev.totalRaces} 站後完工）`,
    capWarning: spendRes.capWarning
  };
}

export function equipUnlockedUpgrade(state, compId, optId) {
  const upgrades = ensureUpgradesState(state);
  const rec = upgrades[compId];
  if (!rec || !rec.unlocked.includes(optId)) {
    return { ok: false, msg: '此取向尚未研發解鎖！' };
  }
  const found = findUpgradeOption(compId, optId);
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
      // Handle new 6-component branching upgrade project
      if (proj.compId && proj.optId) {
        const found = findUpgradeOption(proj.compId, proj.optId);
        if (found) {
          const rec = upgrades[proj.compId];
          if (!rec.unlocked.includes(proj.optId)) {
            rec.unlocked.push(proj.optId);
          }
          rec.equipped = proj.optId;

          // Update visual part silhouette immediately!
          if (found.comp.visualSlot && found.opt.visualId) {
            state.playerTeam.bodyParts[found.comp.visualSlot] = found.opt.visualId;
          }

          // Also add small permanent engineering mastery (+1~+2) to matching base stat (scaled by Wind Tunnel)
          const wtBonus = (state.facilities.windTunnel || 1) >= 3 ? 2 : 1;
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
            unlockedPart: `${found.opt.name}（${found.opt.tag}）`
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
