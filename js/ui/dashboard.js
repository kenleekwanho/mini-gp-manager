// 車隊總部主頁 Dashboard

import {
  getCurrentRound, getPlayerDrivers, getWCCStandings, getWDCStandings,
  getTeamCarOverall, getPlayerPitStopTime, getGridAverageMetrics, getTeamById
} from '../state.js?v=20261230g';
import { getTeamPerformanceMetrics } from '../data/teams.js?v=20261230d';
import { getActiveSponsor } from '../engine/finance.js';
import { renderChibiCarGarageSVG, renderCircuitMiniSVG, renderCarHexRadarSVG } from '../art/chibiCarSvg.js';
import { renderChibiDriverPortraitSVG } from '../art/chibiPortraitSvg.js';
import { getDriverOverall } from '../data/drivers.js';
import { renderQuickSetupPanelHTML, bindQuickSetupPanelEvents } from './quickSetupPanel.js?v=20261230d';
import { sfx } from '../art/audio.js';

export function renderDashboard(container, state, actions) {
  const nextRound = getCurrentRound(state);
  const drivers = getPlayerDrivers(state);
  const wcc = getWCCStandings(state);
  const wdc = getWDCStandings(state);
  const myWccPos = wcc.findIndex(x => x.team.id === 'player') + 1;
  const topCar = Math.max(...wcc.map(x => x.overall));
  const myCar = getTeamCarOverall(state.playerTeam);
  const myMetrics = getTeamPerformanceMetrics(state.playerTeam);
  const gridAvg = getGridAverageMetrics(state);
  const pitSec = getPlayerPitStopTime(state);
  const sponsor = getActiveSponsor(state);
  const capPct = Math.min(100, Math.round((state.finance.costCapSpent / state.finance.costCapLimit) * 100));

  container.innerHTML = `
    <div class="page-scroll">
      ${nextRound ? `
        <div class="card card-accent" style="background:linear-gradient(145deg, #1d263b 0%, #121826 100%);">
          <div class="row-between">
            <div>
              <span class="badge badge-red">第 ${nextRound.seasonRound}/${state.calendar.length} 站</span>
              <div style="font-size:17px; font-weight:900; margin-top:4px;">${nextRound.flag} ${nextRound.name}</div>
              <div class="text-dim">${nextRound.circuit}・${nextRound.laps} 圈</div>
            </div>
            <div>${renderCircuitMiniSVG(nextRound, state.playerTeam.colors.accent, 92, 66)}</div>
          </div>

          <div class="row" style="flex-wrap:wrap; gap:5px; margin:8px 0 9px;">
            ${(nextRound.hazardTags || []).map(t => `<span class="badge badge-gold">${t}</span>`).join('')}
            <span class="badge">🌧️ 雨 ${Math.round(nextRound.rainChance * 100)}%</span>
            <span class="badge">🚨 SC ${Math.round(nextRound.scProb * 100)}%</span>
            <span class="badge">🔧 進站 ~${nextRound.pitLossSec}s</span>
          </div>

          ${renderQuickSetupPanelHTML(state, nextRound, 'dashboard')}

          <button id="dash-start-race" class="btn btn-primary btn-block" style="font-size:14px; padding:12px; margin-top:9px;">
            🏁 出征本站大獎賽週末
          </button>
        </div>
      ` : `
        <div class="card" style="border:2px solid var(--f1-gold); background:linear-gradient(145deg, rgba(255,212,59,0.16), #141b2b);">
          <div style="font-size:18px; font-weight:900; color:var(--f1-gold);">🏆 第 ${state.season} 賽季全數完賽！</div>
          <div class="text-dim" style="margin:6px 0 10px;">
            車隊最終排名：第 <strong style="color:#fff;">${myWccPos}</strong> 名（${state.teamPoints.player || 0} 分）<br/>
            車手總冠軍：${wdc[0]?.zhName || '-'} (${wdc[0]?.seasonPoints || 0} 分)<br/>
            車隊總冠軍：${wcc[0]?.team.zhName || '-'} (${wcc[0]?.points || 0} 分)
          </div>
          ${drivers.some(d => (d.contractYears ?? 1) <= 1 && !d.leavingToTeamId) ? `
            <div style="background:rgba(255,30,60,0.16); border:1px solid rgba(255,212,59,0.55); border-radius:9px; padding:7px 9px; margin-bottom:9px; font-size:11px; color:#fde68a;">
              ⚠️ <strong>合約到期警示：</strong>${drivers.filter(d => (d.contractYears ?? 1) <= 1 && !d.leavingToTeamId).map(d => d.zhName).join('、')} 合約即將到期，請先至「車手」安排續約，否則進入新賽季將會離隊！
              <button class="btn btn-sm btn-gold" data-goto="staff" style="margin-top:6px; width:100%;">📝 立即前往安排續約</button>
            </div>
          ` : ''}
          <button id="dash-next-season" class="btn btn-gold btn-block">🎉 領取賽季分紅・開啟第 ${state.season + 1} 賽季</button>
        </div>
      `}

      <!-- Q版賽車與實力速覽 -->
      <div class="card">
        <div class="row-between">
          <div class="card-title">🏎️ ${state.playerTeam.name} 戰車總覽</div>
          <span class="badge badge-cyan mono">評分 ${myCar} / 領先者 ${topCar}</span>
        </div>
        <div style="display:flex; justify-content:center; margin:4px 0;">
          ${renderChibiCarGarageSVG(state.playerTeam, {
            tyre: 'S',
            helmet: drivers[0]?.helmet,
            number: drivers[0]?.number || '11',
            width: 280,
            height: 118
          })}
        </div>
        <!-- 賽車六邊形性能雷達圖（含聯盟均值虛線） -->
        <div style="background:#0d121d; border:1px solid var(--border); border-radius:12px; padding:6px 4px 4px; margin-top:4px;">
          <div class="row-between" style="padding:0 8px 2px; font-size:10px;">
            <span class="text-cyan">● 我方賽車六維評分</span>
            <span class="text-gold">┄ 聯盟均值參考</span>
            <span class="text-dim mono">換胎 ${pitSec}s</span>
          </div>
          ${renderCarHexRadarSVG(myMetrics, { size: 204, color: state.playerTeam.colors.accent || '#00e5ff', benchmark: gridAvg })}
        </div>
        ${state.activeProjects.length > 0 ? `
          <div class="divider" style="margin:8px 0;"></div>
          <div class="text-dim" style="margin-bottom:4px;">🔬 進行中研發專案（${state.activeProjects.length}）</div>
          ${state.activeProjects.map(p => `
            <div class="row-between" style="font-size:11px; padding:3px 0;">
              <span>${p.partName} ${p.tag ? `<span class="badge badge-gold">${p.tag}</span>` : ''}</span>
              <span class="mono text-gold">剩 ${p.remainingRaces} 站完工</span>
            </div>
          `).join('')}
        ` : `
          <div class="row-between" style="margin-top:8px;">
            <span class="text-dim">目前研發槽閒置中</span>
            <button class="btn btn-sm btn-ghost" data-goto="garage">前往設計研發 →</button>
          </div>
        `}
      </div>

      <!-- 董事會信任與預算帽快覽 -->
      <div class="card col" style="gap:8px;">
        <div class="row-between">
          <div class="card-title">📋 董事會目標與 F1 預算帽</div>
          <span class="badge ${state.board.confidence >= 55 ? 'badge-green' : state.board.confidence >= 30 ? 'badge-gold' : 'badge-red'}">信任 ${state.board.confidence}%</span>
        </div>
        <div class="text-dim">${state.board.targetDesc}（目前 WCC 第 <strong style="color:#fff;">${myWccPos}</strong> 名・${state.teamPoints.player || 0} 分）</div>

        <div class="stat-row" style="margin-bottom:0;">
          <span class="stat-label">F1 預算帽</span>
          <div class="bar-track">
            <div class="bar-fill" style="width:${capPct}%; background:${capPct > 95 ? '#ff1e3c' : capPct > 78 ? '#ffd43b' : '#00e5ff'};"></div>
          </div>
          <span class="stat-val mono" style="width:76px;">$${state.finance.costCapSpent.toFixed(1)}/${state.finance.costCapLimit}M</span>
        </div>
        <div class="row-between text-dim">
          <span>贊助目標：${sponsor.goalDesc} (+$${sponsor.goalBonus}M)</span>
          <span>聲望 ${state.playerTeam.reputation}</span>
        </div>
      </div>

      <!-- 雙車手卡片 -->
      <div class="card">
        <div class="row-between" style="margin-bottom:6px;">
          <div class="card-title">🧑‍🚀 現役雙車手</div>
          <button class="btn btn-sm btn-ghost" data-goto="staff">續約 / 轉會 →</button>
        </div>
        ${drivers.some(d => (d.contractYears ?? 1) <= 1 || d.leavingToTeamId) ? `
          <div style="background:rgba(255,212,59,0.12); border:1px solid rgba(255,212,59,0.45); border-radius:8px; padding:5px 8px; margin-bottom:7px; font-size:10px; color:#fde68a; display:flex; align-items:center; justify-content:space-between; gap:6px;">
            <span>⚠️ 有車手合約進入最終季，請留意續約！</span>
            <button class="btn btn-sm btn-gold" data-goto="staff" style="padding:3px 7px; font-size:9.5px;">續約</button>
          </div>
        ` : ''}
        <div class="grid-2">
          ${drivers.map((d, idx) => {
            const yrs = d.contractYears ?? 1;
            const lvTeam = d.leavingToTeamId ? getTeamById(state, d.leavingToTeamId) : null;
            const cLabel = lvTeam ? `🚪轉${lvTeam.short}` : yrs <= 1 ? '⚠️剩1季' : `📄${yrs}季`;
            const cColor = lvTeam ? '#ff4d6d' : yrs <= 1 ? '#ffd43b' : 'var(--text-dim)';
            return `
            <div style="background:#0f1420; border:1px solid ${yrs <= 1 || lvTeam ? 'rgba(255,212,59,0.45)' : 'var(--border)'}; border-radius:10px; padding:8px;">
              <div class="row" style="gap:7px;">
                ${renderChibiDriverPortraitSVG(d, { size: 42, showNumber: true, suitColor: state.playerTeam.colors.primary })}
                <div style="min-width:0;">
                  <div style="font-size:12px; font-weight:800; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${d.zhName}</div>
                  <div class="text-dim mono">Car ${idx + 1}・OVR ${getDriverOverall(d)}</div>
                </div>
              </div>
              <div class="row-between text-dim" style="margin-top:6px;">
                <span>積分 <strong style="color:#fff;">${d.seasonPoints}</strong></span>
                <span class="mono" style="color:${cColor}; font-weight:800;">${cLabel}</span>
              </div>
            </div>
          `;
          }).join('')}
        </div>
      </div>
    </div>
  `;

  if (nextRound) {
    bindQuickSetupPanelEvents(container, state, nextRound, {
      contextKey: 'dashboard',
      onUpdated: () => renderDashboard(container, state, actions),
      onToast: (msg, type) => actions.toast(msg, type),
      onGoToGarage: () => actions.switchTab('garage')
    });
  }

  const startBtn = container.querySelector('#dash-start-race');
  if (startBtn) {
    startBtn.addEventListener('click', () => {
      sfx.playClick();
      actions.openRaceWeekend();
    });
  }

  const nextSeasonBtn = container.querySelector('#dash-next-season');
  if (nextSeasonBtn) {
    nextSeasonBtn.addEventListener('click', () => {
      sfx.playFanfare();
      actions.advanceSeason();
    });
  }

  container.querySelectorAll('[data-goto]').forEach(b => {
    b.addEventListener('click', () => {
      sfx.playClick();
      actions.switchTab(b.dataset.goto);
    });
  });
}
