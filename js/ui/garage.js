// 視覺優先（Visual-First）六大賽車部件 × 三階段雙取向研發車庫介面

import {
  getCurrentRound, getPlayerDrivers, getTeamCarOverall, getPlayerPitStopTime,
  getGridAverageMetrics, getEngineerByRole, saveGameState
} from '../state.js';
import {
  ensureUpgradesState, getMaxConcurrentProjects, getUpgradeOptionPreview,
  startUpgradeProject, equipUnlockedUpgrade, getFacilityUpgradeCost, upgradeFacility
} from '../engine/development.js?v=20261230d';
import { FACILITIES_DATA } from '../data/sponsors.js';
import { LIVERY_PATTERNS, COLOR_SWATCHES, getTeamPerformanceMetrics } from '../data/teams.js?v=20261230d';
import {
  UPGRADE_COMPONENTS, getComponentHighestStage, findUpgradeOption,
  evaluateCarSetupSynergy
} from '../data/upgrades.js?v=20261230d';
import { ENGINEER_ROLES } from '../data/engineers.js';
import { renderChibiCarGarageSVG, renderCarHexRadarSVG } from '../art/chibiCarSvg.js';
import { renderPartThumbnailSVG, renderFacilityIllustrationSVG } from '../art/partThumbSvg.js';
import { renderEngineerAvatarSVG } from '../art/chibiPortraitSvg.js';
import { sfx } from '../art/audio.js';

let previewTyre = 'S';
let garageSubTab = 'rd'; // 'rd' | 'paint' | 'fac'
let selectedCompId = 'frontWing'; // chassis | frontWing | rearWing | sidepods | floor | suspension
let showRadarInShowcase = false; // Keep Full Q-Chibi Car visible by default so players can preview appearance!
let previewOption = null; // { compId, optId }

function buildPreviewTeamState(state, compId, optId) {
  const upgrades = ensureUpgradesState(state);
  const clonedUpg = {};
  for (const [k, v] of Object.entries(upgrades)) {
    clonedUpg[k] = {
      unlocked: [...(v.unlocked || [])],
      equipped: v.equipped,
      customRolls: { ...(v.customRolls || {}) }
    };
  }
  if (!clonedUpg[compId]) clonedUpg[compId] = { unlocked: [], equipped: null, customRolls: {} };
  clonedUpg[compId].equipped = optId;

  // Also preview this upgrade's visual silhouette right on the Full Q-Chibi Car!
  const clonedBodyParts = { ...(state.playerTeam.bodyParts || {}) };
  const found = findUpgradeOption(compId, optId, upgrades);
  if (found?.comp?.visualSlot && found?.opt?.visualId) {
    clonedBodyParts[found.comp.visualSlot] = found.opt.visualId;
  }
  // If previewing Floor stage, ensure underfloor visual reflects preview stage too
  if (compId === 'floor' && found?.stage && clonedUpg.floor.unlocked.length < found.stage) {
    clonedUpg.floor.unlocked = [...clonedUpg.floor.unlocked, optId];
  }
  return { ...state.playerTeam, upgrades: clonedUpg, bodyParts: clonedBodyParts };
}

function resolveDefaultPreviewOption(state, upgrades, compId) {
  if (previewOption && previewOption.compId === compId) {
    const exists = findUpgradeOption(compId, previewOption.optId, upgrades);
    if (exists) return previewOption;
  }
  return null;
}

const BONUS_CHIPS = {
  topSpeed: { icon: '⚡', color: '#ff6b81' },
  accel: { icon: '🚀', color: '#ff9f1c' },
  downforce: { icon: '🔽', color: '#00e5ff' },
  cornering: { icon: '↩️', color: '#ffd43b' },
  tyreCare: { icon: '🛞', color: '#22e584' },
  aeroEff: { icon: '💨', color: '#c084fc' }
};

function renderBonusPills(bonuses) {
  return Object.entries(bonuses || {})
    .filter(([, v]) => v > 0)
    .map(([k, v]) => {
      const m = BONUS_CHIPS[k];
      return `<span class="stat-pill-mini" style="color:${m.color}; border-color:${m.color}44;">${m.icon}+${v}</span>`;
    })
    .join('');
}

export function renderGarage(container, state, actions) {
  const drivers = getPlayerDrivers(state);
  const upgrades = ensureUpgradesState(state);
  const maxSlots = getMaxConcurrentProjects(state);
  const myMetrics = getTeamPerformanceMetrics(state.playerTeam);
  const gridAvg = getGridAverageMetrics(state);
  const nextCircuit = getCurrentRound(state);
  const curSynergy = evaluateCarSetupSynergy(state.playerTeam, nextCircuit, myMetrics);

  // Determine live Car Appearance & Radar Preview target (when in R&D tab)
  const activePreview = garageSubTab === 'rd' ? resolveDefaultPreviewOption(state, upgrades, selectedCompId) : null;
  let previewTeam = null;
  let previewMetrics = null;
  let previewSynergy = null;
  let previewLabel = '';
  if (activePreview) {
    const found = findUpgradeOption(activePreview.compId, activePreview.optId, upgrades);
    const isAlreadyEquipped = upgrades[activePreview.compId]?.equipped === activePreview.optId;
    if (found && !isAlreadyEquipped) {
      previewTeam = buildPreviewTeamState(state, activePreview.compId, activePreview.optId);
      // Only show stat polygon preview if fixed part or already-rolled random part!
      const hasKnownBonuses = !found.opt.isRandom || Boolean(upgrades[activePreview.compId]?.customRolls?.[activePreview.optId]);
      if (hasKnownBonuses) {
        previewMetrics = getTeamPerformanceMetrics(previewTeam);
        previewSynergy = evaluateCarSetupSynergy(previewTeam, nextCircuit, previewMetrics);
      }
      previewLabel = `${found.comp.icon}${found.opt.name}`;
    }
  }

  const displayRadar = garageSubTab === 'paint' ? false : showRadarInShowcase;
  const synColor = curSynergy.matchTier === 'perfect' ? '#22e584'
    : curSynergy.matchTier === 'mismatch' ? '#ff6b81'
      : curSynergy.matchTier === 'good' ? '#00e5ff' : '#94a3b8';
  const synDeltaTxt = curSynergy.lapDeltaSec === 0
    ? '±0.0s/圈'
    : `${curSynergy.lapDeltaSec > 0 ? '+' : ''}${curSynergy.lapDeltaSec.toFixed(2)}s/圈`;
  const prevDeltaDiff = previewSynergy && Math.abs(previewSynergy.lapDeltaSec - curSynergy.lapDeltaSec) >= 0.03
    ? ` → <strong style="color:${previewSynergy.lapDeltaSec < curSynergy.lapDeltaSec ? '#22e584' : '#ff6b81'};">${previewSynergy.lapDeltaSec > 0 ? '+' : ''}${previewSynergy.lapDeltaSec.toFixed(2)}s/圈</strong>`
    : '';

  container.innerHTML = `
    <div class="page-scroll" style="gap:9px;">
      <!-- 精簡互動展示台：六維升級預覽雷達 ↔ Q版實車 + 下一站賽道契合加乘 -->
      <div class="car-showcase-box" style="gap:5px; padding:9px 10px;">
        <div class="row-between" style="width:100%;">
          <div class="row" style="gap:5px;">
            <span class="badge badge-cyan mono">OVR ${getTeamCarOverall(state.playerTeam)}${previewMetrics && previewMetrics.overall !== myMetrics.overall ? ` <span style="color:${previewMetrics.overall > myMetrics.overall ? '#22e584' : '#ff6b81'};">→${previewMetrics.overall}</span>` : ''}</span>
            <span class="badge badge-gold mono">🔧 ${getPlayerPitStopTime(state)}s</span>
          </div>
          <button id="btn-toggle-radar" class="spd-btn ${displayRadar ? 'toggle-on' : ''}" style="padding:4px 8px;">
            ${displayRadar ? '🏎️ 看實車' : '📊 六維雷達'}
          </button>
        </div>

        ${displayRadar ? `
          <div style="width:100%; padding:1px 0;">
            ${renderCarHexRadarSVG(myMetrics, {
              size: 204,
              color: state.playerTeam.colors.accent || '#00e5ff',
              benchmark: gridAvg,
              previewMetrics,
              highlightAxes: curSynergy.trackProfile.targetAxes
            })}
            <div class="row" style="justify-content:center; gap:10px; font-size:9.5px; flex-wrap:wrap;">
              <span class="text-cyan">● 現況</span>
              ${previewMetrics ? `<span style="color:#22e584; font-weight:800;">┄ 預覽：${previewLabel}</span>` : ''}
              <span class="text-gold">★ 下一站關鍵項</span>
            </div>
          </div>
        ` : `
          ${renderChibiCarGarageSVG(previewTeam || state.playerTeam, {
            tyre: previewTyre,
            helmet: drivers[0]?.helmet,
            number: drivers[0]?.number || '11',
            width: 282,
            height: 112
          })}
          ${previewTeam ? `
            <div class="row-between" style="width:100%; background:rgba(34,229,132,0.12); border:1px solid rgba(34,229,132,0.45); border-radius:7px; padding:3px 8px; font-size:10px;">
              <span style="color:#22e584; font-weight:900;">👁 外觀預覽：${previewLabel}</span>
              <button type="button" id="btn-clear-preview" style="background:none; border:none; color:#94a3b8; font-size:10px; font-weight:800; cursor:pointer;">✕ 恢復目前實車</button>
            </div>
          ` : ''}
          <div class="row-between" style="width:100%; gap:6px;">
            <div class="row" style="gap:4px;">
              ${['S', 'M', 'H', 'I', 'W'].map(t => `
                <button class="tyre-dot sm ${'tyre-' + t}" data-prev-tyre="${t}" style="cursor:pointer; transform:${previewTyre === t ? 'scale(1.16)' : 'scale(0.9)'}; opacity:${previewTyre === t ? 1 : 0.5};">${t}</button>
              `).join('')}
            </div>
            <div class="row" style="gap:3px; flex-wrap:wrap; justify-content:flex-end;">
              ${UPGRADE_COMPONENTS.map(c => {
                const st = getComponentHighestStage(upgrades, c.id);
                return `<button class="spec-chip ${selectedCompId === c.id && garageSubTab === 'rd' ? 'active' : ''}" data-sel-comp="${c.id}">${c.name}S${st}</button>`;
              }).join('')}
            </div>
          </div>
        `}

        ${nextCircuit ? `
          <div style="width:100%; background:#0c111c; border:1px solid ${synColor}55; border-radius:9px; padding:5px 8px; display:flex; align-items:center; justify-content:space-between; gap:6px; font-size:10px;">
            <div style="min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
              <span>${nextCircuit.flag} <strong>${nextCircuit.name}</strong></span>
              <span class="text-gold" style="margin-left:4px;">${curSynergy.trackProfile.icon}${curSynergy.trackProfile.label}</span>
            </div>
            <div class="mono" style="flex-shrink:0; font-weight:900; color:${synColor};">
              ${curSynergy.packageIcon}${curSynergy.matchLabel} ${synDeltaTxt}${prevDeltaDiff}
            </div>
          </div>
        ` : ''}
      </div>

      <!-- 三大精簡頁籤 -->
      <div class="seg-tabs">
        <button class="seg-tab ${garageSubTab === 'rd' ? 'active' : ''}" data-gtab="rd">🔬 六大部件研發</button>
        <button class="seg-tab ${garageSubTab === 'paint' ? 'active' : ''}" data-gtab="paint">🎨 塗裝配色</button>
        <button class="seg-tab ${garageSubTab === 'fac' ? 'active' : ''}" data-gtab="fac">🏭 車隊設施</button>
      </div>

      ${garageSubTab === 'rd' ? renderSixComponentUpgradeTree(state, upgrades, maxSlots, activePreview) : ''}
      ${garageSubTab === 'paint' ? renderPaintSection(state) : ''}
      ${garageSubTab === 'fac' ? renderVisualFacilities(state) : ''}
    </div>
  `;

  // Showcase toggles
  container.querySelector('#btn-toggle-radar')?.addEventListener('click', () => {
    sfx.playClick();
    showRadarInShowcase = !showRadarInShowcase;
    renderGarage(container, state, actions);
  });

  container.querySelector('#btn-clear-preview')?.addEventListener('click', () => {
    sfx.playClick();
    previewOption = null;
    renderGarage(container, state, actions);
  });

  container.querySelectorAll('[data-prev-tyre]').forEach(b => {
    b.addEventListener('click', () => {
      sfx.playClick();
      previewTyre = b.dataset.prevTyre;
      renderGarage(container, state, actions);
    });
  });

  container.querySelectorAll('[data-gtab]').forEach(b => {
    b.addEventListener('click', () => {
      sfx.playClick();
      garageSubTab = b.dataset.gtab;
      renderGarage(container, state, actions);
    });
  });

  // Select component in 3x2 grid or top chips (ALWAYS keeps current Full Car vs Radar view!)
  container.querySelectorAll('[data-sel-comp]').forEach(b => {
    b.addEventListener('click', () => {
      sfx.playClick();
      selectedCompId = b.dataset.selComp;
      previewOption = null;
      garageSubTab = 'rd';
      renderGarage(container, state, actions);
    });
  });

  // Clicking a branch card body previews its exact visual appearance on the Full Car (NEVER jumps to radar!)
  container.querySelectorAll('[data-preview-opt]').forEach(cardEl => {
    cardEl.addEventListener('click', (e) => {
      // If user clicked an explicit CTA button inside, let CTA handler execute!
      if (e.target.closest('[data-upg-cta]')) return;
      sfx.playClick();
      const compId = cardEl.dataset.upgComp;
      const optId = cardEl.dataset.previewOpt;
      if (previewOption && previewOption.compId === compId && previewOption.optId === optId) {
        previewOption = null;
      } else {
        previewOption = { compId, optId };
      }
      renderGarage(container, state, actions);
    });
  });

  // Explicit CTA button inside each branch card executes R&D, Re-Roll, or free equip immediately!
  container.querySelectorAll('[data-upg-cta]').forEach(b => {
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      const compId = b.dataset.upgComp;
      const optId = b.dataset.upgOpt;
      const mode = b.dataset.upgAction; // 'equip' | 'research' | 'reroll' | 'locked' | 'equipped' | 'busy'
      sfx.playClick();

      if (mode === 'equip') {
        const res = equipUnlockedUpgrade(state, compId, optId);
        actions.toast(res.msg, res.ok ? 'success' : 'warn');
        previewOption = null;
        renderGarage(container, state, actions);
      } else if (mode === 'research' || mode === 'reroll') {
        const res = startUpgradeProject(state, compId, optId);
        actions.toast(res.msg, res.ok ? 'success' : 'warn');
        if (res.capWarning) actions.toast(res.capWarning, 'danger');
        previewOption = { compId, optId };
        actions.rerender();
      } else if (mode === 'locked') {
        previewOption = { compId, optId };
        actions.toast('🔒 請先完成前一階段研發（已於上方賽車圖預覽外觀）', 'warn');
        renderGarage(container, state, actions);
      }
    });
  });

  // Paint & Livery
  container.querySelectorAll('[data-edit-pattern]').forEach(b => {
    b.addEventListener('click', () => {
      sfx.playClick();
      state.playerTeam.pattern = b.dataset.editPattern;
      saveGameState(state);
      renderGarage(container, state, actions);
    });
  });

  container.querySelectorAll('[data-edit-cslot]').forEach(b => {
    b.addEventListener('click', () => {
      sfx.playClick();
      state.playerTeam.colors[b.dataset.editCslot] = b.dataset.editColor;
      saveGameState(state);
      actions.rerender();
    });
  });

  // Facilities
  container.querySelectorAll('[data-up-fac]').forEach(b => {
    b.addEventListener('click', () => {
      const res = upgradeFacility(state, b.dataset.upFac);
      sfx.playClick();
      actions.toast(res.msg, res.ok ? 'success' : 'warn');
      if (res.capWarning) actions.toast(res.capWarning, 'danger');
      actions.rerender();
    });
  });
}

// ==================== 1. 六大部件 3×2 視覺選單 ＋ 三階段雙取向樹 ====================
function renderSixComponentUpgradeTree(state, upgrades, maxSlots, activePreview) {
  const activeHtml = state.activeProjects.length > 0 ? `
    <div class="card col" style="gap:5px; padding:8px 10px;">
      <div class="row-between">
        <span style="font-size:11px; font-weight:800;">🔬 研發佇列</span>
        <span class="badge ${state.activeProjects.length >= maxSlots ? 'badge-red' : 'badge-cyan'} mono">${state.activeProjects.length}/${maxSlots}</span>
      </div>
      ${state.activeProjects.map(p => `
        <div class="row-between" style="gap:8px; background:#0d121d; border-radius:8px; padding:5px 8px;">
          <div style="flex:1; min-width:0;">
            <div class="row-between" style="font-size:10.5px; margin-bottom:3px;">
              <strong>${p.partName}</strong>
              <span class="mono text-gold">剩 ${p.remainingRaces} 站</span>
            </div>
            <div class="bar-track" style="height:4.5px;">
              <div class="bar-fill" style="width:${Math.round(((p.totalRaces - p.remainingRaces + 0.35) / p.totalRaces) * 100)}%; background:var(--f1-cyan);"></div>
            </div>
          </div>
          ${p.tag ? `<span class="badge badge-gold" style="font-size:9px;">${p.tag}</span>` : ''}
        </div>
      `).join('')}
    </div>
  ` : '';

  const comp = UPGRADE_COMPONENTS.find(c => c.id === selectedCompId) || UPGRADE_COMPONENTS[0];
  const eng = getEngineerByRole(state, comp.engineerRole);
  const roleInfo = ENGINEER_ROLES.find(r => r.id === comp.engineerRole);
  const rec = upgrades[comp.id] || { unlocked: [], equipped: null, customRolls: {} };
  const eqInfo = rec.equipped ? findUpgradeOption(comp.id, rec.equipped, upgrades) : null;

  return `
    ${activeHtml}

    <!-- 3×2 六大部件視覺選擇格 -->
    <div class="grid-3" style="gap:6px;">
      ${UPGRADE_COMPONENTS.map(c => {
        const isSel = c.id === comp.id;
        const stg = getComponentHighestStage(upgrades, c.id);
        const isBusy = state.activeProjects.some(p => p.compId === c.id);
        const eqId = upgrades[c.id]?.equipped;
        const eqOpt = eqId ? findUpgradeOption(c.id, eqId, upgrades)?.opt : null;
        const thumbId = eqOpt?.visualId || (c.id === 'floor' ? `s${stg}` : state.playerTeam.bodyParts?.[c.visualSlot] || 'box');

        return `
          <button class="comp-grid-tile ${isSel ? 'selected' : ''} ${isBusy ? 'busy' : ''}" data-sel-comp="${c.id}">
            <div class="row-between" style="width:100%;">
              <span style="font-size:11px; font-weight:900; color:#fff;">${c.icon}${c.name}</span>
              <span class="mono" style="font-size:9.5px; font-weight:900; color:${stg > 0 ? c.color : '#64748b'};">S${stg}/3</span>
            </div>
            <div style="width:100%; height:40px; overflow:hidden; display:flex; align-items:center;">
              ${renderPartThumbnailSVG(c.id, thumbId, state.playerTeam.colors, false)}
            </div>
            <div class="row" style="gap:4px; justify-content:center; width:100%;">
              ${[1, 2, 3].map(n => `<span class="stage-dot ${n <= stg ? 'on' : ''}" style="${n <= stg ? `background:${c.color};` : ''}"></span>`).join('')}
            </div>
          </button>
        `;
      }).join('')}
    </div>

    <!-- 選定部件：三階段 ×（雙固定取向 ＋ 隨機特研組件）卡片 -->
    <div class="card col" style="gap:8px; padding:10px; border-top:2px solid ${comp.color};">
      <div class="row-between">
        <div class="row" style="gap:6px; min-width:0;">
          <span style="font-size:14px; font-weight:900; white-space:nowrap;">${comp.icon} ${comp.name}研發路線</span>
          <span class="badge" style="color:${comp.color}; border:1px solid ${comp.color}55; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${eqInfo ? `S${eqInfo.stage}・${eqInfo.opt.name}` : '原廠基礎'}</span>
        </div>
        <div class="row" style="gap:4px; flex-shrink:0;" title="${roleInfo?.name || ''}：${eng?.name || ''}（能力 ${eng?.rating || 68}）">
          ${renderEngineerAvatarSVG(eng, 22)}
          <span class="mono text-gold" style="font-size:10px; font-weight:900;">${eng?.rating || 68}分</span>
        </div>
      </div>

      ${comp.stages.map(stObj => {
        const unlockedThisStage = stObj.stage <= getComponentHighestStage(upgrades, comp.id) + 1;
        const fixedOpts = stObj.options.filter(o => !o.isRandom);
        const randomOpt = stObj.options.find(o => o.isRandom);

        const renderRandomCard = () => {
          if (!randomOpt) return '';
          const prev = getUpgradeOptionPreview(state, comp.id, randomOpt.id);
          const action = prev.isInProgress
            ? 'busy'
            : prev.isEquipped
              ? 'equipped'
              : prev.isUnlocked
                ? 'equip'
                : prev.stageUnlocked
                  ? 'research'
                  : 'locked';
          const isPreviewing = activePreview && activePreview.compId === comp.id && activePreview.optId === randomOpt.id;
          const rInfo = prev.rollInfo;
          const range = prev.rollRange;
          const gradeCls = rInfo ? `grade-${rInfo.grade}` : '';

          return `
            <div class="branch-card random-exp ${action}" data-upg-comp="${comp.id}" data-preview-opt="${randomOpt.id}"
              style="${isPreviewing ? 'border-color:#22e584; box-shadow:0 0 0 1.5px rgba(34,229,132,0.55);' : ''}">
              <div class="row-between" style="width:100%; gap:5px;">
                <div class="row" style="gap:5px; min-width:0;">
                  <span class="branch-tag random-tag">${rInfo ? rInfo.tag : '🎲 隨機特研'}</span>
                  ${rInfo
                    ? `<span class="grade-badge ${gradeCls}">${rInfo.gradeLabel}</span>`
                    : `<span class="badge" style="font-size:9px; color:#c084fc; border:1px solid rgba(192,132,252,0.45);">依${roleInfo?.name || '主管'}能力隨機生成</span>`}
                </div>
                ${prev.isEquipped
                  ? '<span style="font-size:9px; color:#22e584; font-weight:900; flex-shrink:0;">✓ 裝配中</span>'
                  : isPreviewing
                    ? '<span style="font-size:8.5px; color:#22e584; font-weight:900; flex-shrink:0;">👁 外觀預覽</span>'
                    : ''}
              </div>

              <div class="row-between" style="width:100%; gap:6px; margin-top:2px;">
                <div style="font-size:11.5px; font-weight:900; color:${action === 'locked' ? '#94a3b8' : '#fff'};">
                  ${action === 'locked' ? '🔒 ' : ''}${randomOpt.name}
                  ${rInfo ? `<span class="mono text-dim" style="font-size:9.5px; margin-left:4px;">第${rInfo.rollCount || 1}次・${rInfo.totalPts}pt</span>` : ''}
                </div>
                <span class="mono" style="font-size:9.5px; color:#ffd43b; font-weight:800; flex-shrink:0;">
                  ${eng?.name || '主管'}(${eng?.rating || 68}) 預估 ${range.minPts}~${range.maxPts}pt
                </span>
              </div>

              ${rInfo ? `
                <div class="row-between" style="width:100%; gap:6px; margin:2px 0;">
                  <div class="row" style="gap:3px; flex-wrap:wrap;">
                    ${renderBonusPills(prev.scaledBonuses)}
                  </div>
                  <span class="text-dim" style="font-size:9px; flex-shrink:0;">由 ${rInfo.rolledBy}(${rInfo.engRating}) 打造</span>
                </div>
              ` : `
                <div class="text-dim" style="font-size:9.5px; text-align:left; width:100%; margin:1px 0;">
                  🎲 完工時依現任「${roleInfo?.name || '主管'}」能力值隨機擲出 2~3 項六維強化，後續可無限重新研發刷新數值！
                </div>
              `}

              ${prev.isUnlocked && !prev.isInProgress ? `
                <div class="random-cta-row">
                  <button type="button" class="branch-cta ${prev.isEquipped ? 'equipped' : 'equip'}" data-upg-cta="1" data-upg-comp="${comp.id}" data-upg-opt="${randomOpt.id}" data-upg-action="${prev.isEquipped ? 'equipped' : 'equip'}" style="border:none; cursor:pointer; font-family:var(--font-sans);">
                    ${prev.isEquipped ? '✓ 裝配中' : '🔄 免費換裝'}
                  </button>
                  <button type="button" class="branch-cta reroll" data-upg-cta="1" data-upg-comp="${comp.id}" data-upg-opt="${randomOpt.id}" data-upg-action="reroll" style="border:none; cursor:pointer; font-family:var(--font-sans);">
                    🎲 重新研發刷新 $${prev.cost}M・${prev.totalRaces}站
                  </button>
                </div>
              ` : `
                <button type="button" class="branch-cta ${action === 'research' ? 'reroll' : action}" data-upg-cta="1" data-upg-comp="${comp.id}" data-upg-opt="${randomOpt.id}" data-upg-action="${action}" style="border:none; cursor:pointer; font-family:var(--font-sans);">
                  ${action === 'busy'
                    ? '🎲 實驗研發中...'
                    : action === 'locked'
                      ? `🔒 需完成 S${stObj.stage - 1}`
                      : `🎲 啟動隨機特研 $${prev.cost}M・${prev.totalRaces}站`
                  }
                </button>
              `}
            </div>
          `;
        };

        return `
          <div class="col" style="gap:5px;">
            <div class="row-between" style="padding:0 2px;">
              <span class="mono" style="font-size:10.5px; font-weight:900; color:${unlockedThisStage ? '#fff' : '#64748b'};">
                STAGE ${stObj.stage} ${stObj.stage === 1 ? '初階進化' : stObj.stage === 2 ? '進階強化' : '冠軍終極'}
              </span>
              <span style="font-size:9.5px; color:${unlockedThisStage ? 'var(--f1-cyan)' : '#64748b'};">
                ${unlockedThisStage ? '雙固定取向 ＋ 隨機特研組件' : `🔒 需完成階段 ${stObj.stage - 1}`}
              </span>
            </div>

            <div class="grid-2" style="gap:7px;">
              ${fixedOpts.map(opt => {
                const prev = getUpgradeOptionPreview(state, comp.id, opt.id);
                const action = prev.isEquipped
                  ? 'equipped'
                  : prev.isUnlocked
                    ? 'equip'
                    : prev.isInProgress
                      ? 'busy'
                      : prev.stageUnlocked
                        ? 'research'
                        : 'locked';
                const isPreviewing = activePreview && activePreview.compId === comp.id && activePreview.optId === opt.id;

                return `
                  <div class="branch-card ${action}" data-upg-comp="${comp.id}" data-preview-opt="${opt.id}"
                    style="${isPreviewing ? 'border-color:#22e584; box-shadow:0 0 0 1.5px rgba(34,229,132,0.55);' : ''}">
                    <div class="row-between" style="width:100%;">
                      <span class="branch-tag">${opt.tag}</span>
                      ${prev.isEquipped
                        ? '<span style="font-size:9px; color:#22e584; font-weight:900;">✓ 裝配中</span>'
                        : isPreviewing
                          ? '<span style="font-size:8.5px; color:#22e584; font-weight:900;">👁 預覽中</span>'
                          : ''}
                    </div>
                    <div style="font-size:11.5px; font-weight:900; color:${action === 'locked' ? '#94a3b8' : '#fff'}; text-align:left; margin:2px 0;">
                      ${action === 'locked' ? '🔒 ' : ''}${opt.name}
                    </div>
                    <div class="row" style="gap:3px; flex-wrap:wrap; width:100%;">
                      ${renderBonusPills(prev.scaledBonuses)}
                    </div>
                    <button type="button" class="branch-cta ${action}" data-upg-cta="1" data-upg-comp="${comp.id}" data-upg-opt="${opt.id}" data-upg-action="${action}" style="border:none; cursor:pointer; font-family:var(--font-sans);">
                      ${action === 'equipped'
                        ? '目前裝配使用中'
                        : action === 'equip'
                          ? '🔄 免費換裝'
                          : action === 'busy'
                            ? '🛠️ 設計製造中...'
                            : action === 'locked'
                              ? `🔒 需完成 S${stObj.stage - 1}`
                              : `🔬 研發 $${prev.cost}M・${prev.totalRaces}站`
                      }
                    </button>
                  </div>
                `;
              }).join('')}
            </div>

            ${renderRandomCard()}
          </div>
        `;
      }).join('')}
    </div>
  `;
}

// ==================== 2. 塗裝與配色 ====================
function renderPaintSection(state) {
  return `
    <div class="card col" style="gap:10px;">
      <div>
        <div class="text-dim" style="margin-bottom:5px;">塗裝花紋</div>
        <div class="pattern-grid">
          ${LIVERY_PATTERNS.map(p => `
            <button class="pattern-btn ${state.playerTeam.pattern === p.id ? 'selected' : ''}" data-edit-pattern="${p.id}">${p.name}</button>
          `).join('')}
        </div>
      </div>
      <div>
        <div class="text-dim" style="margin-bottom:5px;">車身主色</div>
        <div class="swatch-grid">
          ${COLOR_SWATCHES.map(c => `
            <button class="swatch ${state.playerTeam.colors.primary === c ? 'selected' : ''}" data-edit-cslot="primary" data-edit-color="${c}" style="background:${c}"></button>
          `).join('')}
        </div>
      </div>
      <div>
        <div class="text-dim" style="margin-bottom:5px;">拉花點綴色</div>
        <div class="swatch-grid">
          ${COLOR_SWATCHES.map(c => `
            <button class="swatch ${state.playerTeam.colors.accent === c ? 'selected' : ''}" data-edit-cslot="accent" data-edit-color="${c}" style="background:${c}"></button>
          `).join('')}
        </div>
      </div>
    </div>
  `;
}

// ==================== 3. 插畫式設施升級頁 ====================
function renderVisualFacilities(state) {
  const shortEffect = {
    windTunnel: lvl => `升級效果 +${(lvl - 1) * 10}%${lvl >= 3 ? '・3研發槽' : '・Lv3解鎖3槽'}`,
    pitGym: lvl => `換胎縮短 -${((lvl - 1) * 0.14).toFixed(2)}s`,
    simulator: lvl => `車手成長 +${(lvl - 1) * 8}XP・排位穩定`
  };

  return `
    <div class="col" style="gap:9px;">
      ${FACILITIES_DATA.map(f => {
        const lvl = state.facilities[f.id] || 1;
        const cost = getFacilityUpgradeCost(state, f.id);
        const maxed = lvl >= f.maxLevel;
        const pips = Array.from({ length: f.maxLevel }, (_, i) =>
          `<span class="lvl-pip ${i < lvl ? 'on' : ''}"></span>`
        ).join('');

        return `
          <div class="card row" style="gap:10px; padding:9px 10px;">
            ${renderFacilityIllustrationSVG(f.id, lvl)}
            <div class="col" style="flex:1; gap:4px; min-width:0;">
              <div class="row-between">
                <strong style="font-size:13px;">${f.name}</strong>
                <span class="mono text-cyan" style="font-size:11px; font-weight:800;">Lv.${lvl}/${f.maxLevel}</span>
              </div>
              <div class="row" style="gap:4px;">${pips}</div>
              <div class="text-dim" style="font-size:10.5px;">${shortEffect[f.id](lvl)}</div>
            </div>
            <button class="btn btn-sm ${maxed ? 'btn-ghost' : 'btn-cyan'}" data-up-fac="${f.id}" ${maxed ? 'disabled' : ''} style="flex-shrink:0; padding:8px 9px;">
              ${maxed ? 'MAX' : `$${cost}M`}
            </button>
          </div>
        `;
      }).join('')}
    </div>
  `;
}
