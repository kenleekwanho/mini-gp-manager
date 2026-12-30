// 共用元件：總部與分站準備介面之「一鍵賽車設定導向」面板（僅針對已解鎖升級部件免費即時切換）

import {
  SETUP_PRESETS, getUnlockedUpgradeStats, previewQuickSetupPreset,
  applyQuickSetupPreset, equipUnlockedUpgrade, ensureUpgradesState
} from '../engine/development.js?v=20261230d';
import { UPGRADE_COMPONENTS, findUpgradeOption, evaluateCarSetupSynergy } from '../data/upgrades.js?v=20261230d';
import { getTeamPerformanceMetrics } from '../data/teams.js?v=20261230d';
import { sfx } from '../art/audio.js';

// Remembers expanded state of the 6-part fine-tune drawer across re-renders
let expandedPartsMap = { dashboard: false, briefing: false };

function formatDeltaShort(sec) {
  if (Math.abs(sec) < 0.005) return '±0.0s';
  return `${sec > 0 ? '+' : ''}${sec.toFixed(2)}s`;
}

function getSynergyTone(tier) {
  if (tier === 'perfect') return '#22e584';
  if (tier === 'mismatch') return '#ff6b81';
  if (tier === 'good') return '#00e5ff';
  return '#94a3b8';
}

export function renderQuickSetupPanelHTML(state, circuit, contextKey = 'dashboard') {
  const stats = getUnlockedUpgradeStats(state);
  const upgrades = ensureUpgradesState(state);
  const myMetrics = getTeamPerformanceMetrics(state.playerTeam);
  const curSynergy = evaluateCarSetupSynergy(state.playerTeam, circuit, myMetrics);
  const synTone = getSynergyTone(curSynergy.matchTier);
  const isExpanded = Boolean(expandedPartsMap[contextKey]);

  // Empty state: player hasn't unlocked any upgrade options yet
  if (stats.totalUnlocked === 0) {
    return `
      <div class="quick-setup-box" data-qs-root="${contextKey}">
        <div class="row-between" style="gap:6px;">
          <div style="font-size:11.5px; font-weight:900; color:#fff;">⚙️ 一鍵賽車設定導向</div>
          <span class="badge" style="color:#94a3b8;">已解鎖 0 部件</span>
        </div>
        <div class="row-between" style="margin-top:5px; gap:8px;">
          <div class="text-dim" style="font-size:10.5px; line-height:1.35;">
            本站為 <strong style="color:#ffd43b;">${curSynergy.trackProfile.icon}${curSynergy.trackProfile.label}</strong>，完成車庫研發後即可於此一鍵切換部件導向。
          </div>
          <button type="button" class="btn btn-sm btn-ghost" data-qs-goto-garage="1" style="flex-shrink:0; padding:5px 8px; font-size:10.5px;">
            🔬 前往研發
          </button>
        </div>
      </div>
    `;
  }

  const autoPrev = previewQuickSetupPreset(state, 'auto', circuit);
  const dirPresets = SETUP_PRESETS.filter(p => p.id !== 'auto');
  const dirPreviews = dirPresets.map(p => ({
    preset: p,
    preview: previewQuickSetupPreset(state, p.id, circuit)
  }));

  const autoTone = getSynergyTone(autoPrev.synergy.matchTier);
  const autoApplied = autoPrev.isAlreadyExact;
  const tyreStr = curSynergy.tyreWearMult < 0.99 ? `・胎耗-${Math.round((1 - curSynergy.tyreWearMult) * 100)}%` : '';

  return `
    <div class="quick-setup-box" data-qs-root="${contextKey}" style="border-color:${synTone}55;">
      <!-- 頂部狀態列 -->
      <div class="row-between" style="gap:6px;">
        <div class="row" style="gap:5px; min-width:0;">
          <span style="font-size:11.5px; font-weight:900; color:#fff; white-space:nowrap;">⚙️ 一鍵賽車設定導向</span>
          <span class="badge mono" style="font-size:9px; padding:1px 6px;">${stats.unlockedComps}/6部件</span>
        </div>
        <span class="mono" style="font-size:10.5px; font-weight:900; color:${synTone}; white-space:nowrap;">
          ${curSynergy.matchLabel} ${formatDeltaShort(curSynergy.lapDeltaSec)}/圈${tyreStr}
        </span>
      </div>

      <!-- 賽道需求 vs 目前套件摘要 -->
      <div class="row-between" style="font-size:10px; color:var(--text-dim); margin:4px 0 6px; gap:6px;">
        <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
          本站：<strong style="color:#ffd43b;">${curSynergy.trackProfile.icon}${curSynergy.trackProfile.label}</strong>
        </span>
        <span style="flex-shrink:0;">
          目前：<strong style="color:#fff;">${curSynergy.packageIcon}${curSynergy.packageName}</strong>
        </span>
      </div>

      <!-- 一鍵套用本站最佳導向 -->
      <button type="button" class="qs-auto-btn ${autoApplied ? 'applied' : ''}" data-qs-preset="auto">
        <span class="row" style="gap:5px;">
          <span>${autoApplied ? '✅' : '✨'}</span>
          <span>${autoApplied ? '已處於本站最佳設定' : `一鍵套用本站最佳（${autoPrev.synergy.packageIcon}${autoPrev.synergy.packageName}）`}</span>
        </span>
        <span class="mono" style="font-size:10.5px; font-weight:900; color:${autoApplied ? '#22e584' : autoTone};">
          ${autoApplied ? `OVR ${autoPrev.metrics.overall}` : `${formatDeltaShort(autoPrev.synergy.lapDeltaSec)}/圈・換${autoPrev.changedCount}件`}
        </span>
      </button>

      <!-- 四大導向快速切換鈕 -->
      <div class="qs-preset-grid">
        ${dirPreviews.map(({ preset, preview }) => {
          const isActive = preview.isAlreadyExact;
          const isBestForTrack = preset.id === curSynergy.trackProfile.id;
          const pTone = getSynergyTone(preview.synergy.matchTier);
          return `
            <button type="button" class="qs-preset-btn ${isActive ? 'active' : ''} ${isBestForTrack ? 'track-rec' : ''}" data-qs-preset="${preset.id}">
              <div class="qs-preset-top">
                <span>${preset.icon}${preset.shortName}</span>
                ${isBestForTrack ? '<span class="qs-star" title="本站推薦取向">★</span>' : ''}
              </div>
              <div class="qs-preset-sub mono" style="color:${pTone};">
                ${isActive ? '✓ 使用中' : formatDeltaShort(preview.synergy.lapDeltaSec)}
              </div>
            </button>
          `;
        }).join('')}
      </div>

      <!-- 可收合：單一已升級部件微調清單 -->
      <button type="button" class="qs-expand-toggle" data-qs-toggle-parts="1">
        <span>${isExpanded ? '▾ 收合 6 大部件微調清單' : `▸ 微調單一已升級部件（共已解鎖 ${stats.totalUnlocked} 項）`}</span>
        <span class="mono text-cyan" style="font-size:9.5px;">${stats.swappableComps > 0 ? `${stats.swappableComps} 項可多選` : '點此檢視'}</span>
      </button>

      ${isExpanded ? `
        <div class="qs-parts-drawer">
          ${UPGRADE_COMPONENTS.map(comp => {
            const rec = upgrades[comp.id] || { unlocked: [], equipped: null };
            const unlockedList = rec.unlocked || [];
            return `
              <div class="qs-part-row">
                <span class="qs-part-label">${comp.icon}${comp.name}</span>
                <div class="qs-part-chips">
                  ${unlockedList.length === 0 ? `<span class="text-dim" style="font-size:9.5px;">尚未研發</span>` : unlockedList.map(optId => {
                    const found = findUpgradeOption(comp.id, optId, upgrades);
                    if (!found) return '';
                    const eq = rec.equipped === optId;
                    const shortTag = (found.opt.tag || '').split(' ')[0] || '';
                    return `
                      <button type="button" class="qs-part-chip ${eq ? 'equipped' : ''}" data-qs-equip-comp="${comp.id}" data-qs-equip-opt="${optId}" title="${found.opt.name} (${found.opt.tag})">
                        <span>S${found.stage}${shortTag}</span>
                        <span class="qs-chip-name">${found.opt.name.slice(0, 4)}</span>
                      </button>
                    `;
                  }).join('')}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      ` : ''}
    </div>
  `;
}

export function bindQuickSetupPanelEvents(container, state, circuit, opts = {}) {
  const {
    contextKey = 'dashboard',
    onUpdated = () => {},
    onToast = () => {},
    onGoToGarage = () => {}
  } = opts;

  const root = container.querySelector(`[data-qs-root="${contextKey}"]`);
  if (!root) return;

  root.querySelector('[data-qs-goto-garage]')?.addEventListener('click', () => {
    sfx.playClick();
    onGoToGarage();
  });

  root.querySelectorAll('[data-qs-preset]').forEach(btn => {
    btn.addEventListener('click', () => {
      const presetId = btn.dataset.qsPreset;
      sfx.playClick();
      const res = applyQuickSetupPreset(state, presetId, circuit);
      onToast(res.msg, res.ok ? (res.changedCount > 0 ? 'success' : 'info') : 'warn');
      onUpdated();
    });
  });

  root.querySelector('[data-qs-toggle-parts]')?.addEventListener('click', () => {
    sfx.playClick();
    expandedPartsMap[contextKey] = !expandedPartsMap[contextKey];
    onUpdated();
  });

  root.querySelectorAll('[data-qs-equip-comp]').forEach(btn => {
    btn.addEventListener('click', () => {
      const compId = btn.dataset.qsEquipComp;
      const optId = btn.dataset.qsEquipOpt;
      sfx.playClick();
      const res = equipUnlockedUpgrade(state, compId, optId);
      onToast(res.msg, res.ok ? 'success' : 'warn');
      onUpdated();
    });
  });
}
