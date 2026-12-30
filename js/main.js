// Mini GP Manager — 主程式入口、導覽列、Modal/Toast 與硬核破產/解僱結算控制

import {
  loadGameState, createNewCareer, clearGameState, startNextSeason
} from './state.js?v=20261230g';
import { renderOnboarding } from './ui/onboarding.js';
import { renderDashboard } from './ui/dashboard.js?v=20261230g';
import { renderGarage } from './ui/garage.js?v=20261230d';
import { renderStaff } from './ui/staff.js?v=20261230g';
import { renderFinanceView } from './ui/financeView.js';
import { renderCalendarView } from './ui/calendarView.js';
import { mountRaceWeekend } from './ui/raceView.js?v=20261230e';
import { sfx } from './art/audio.js';

const appEl = document.getElementById('app');
const modalRoot = document.getElementById('modal-root');
const toastRoot = document.getElementById('toast-root');

let state = loadGameState();
let currentTab = 'dashboard'; // dashboard | garage | staff | finance | calendar
let inRaceWeekend = false;
let cleanupRaceWeekend = null;
let onModalCloseCb = null;

function showToast(msg, type = 'info') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  toastRoot.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(-6px)';
    el.style.transition = 'all 0.2s';
    setTimeout(() => el.remove(), 220);
  }, 2600);
}

function openModal(html, opts = false, onClose = null) {
  const centered = typeof opts === 'boolean' ? opts : Boolean(opts?.centered);
  const pitMode = typeof opts === 'object' && Boolean(opts?.pitMode);
  onModalCloseCb = onClose;
  modalRoot.innerHTML = `
    <div class="modal-backdrop ${centered ? 'centered' : ''} ${pitMode ? 'pit-mode' : ''}" id="modal-backdrop">
      <div class="modal-sheet">${html}</div>
    </div>
  `;
  modalRoot.querySelector('#modal-backdrop').addEventListener('click', e => {
    if (e.target.id === 'modal-backdrop') closeModal();
  });
}

function closeModal() {
  modalRoot.innerHTML = '';
  if (onModalCloseCb) {
    const cb = onModalCloseCb;
    onModalCloseCb = null;
    cb();
  }
}

const actions = {
  toast: showToast,
  openModal,
  closeModal,
  rerender: () => renderApp(),
  switchTab: tab => {
    currentTab = tab;
    renderApp();
  },
  openRaceWeekend: () => {
    inRaceWeekend = true;
    renderApp();
  },
  exitRaceWeekend: () => {
    if (cleanupRaceWeekend) {
      cleanupRaceWeekend();
      cleanupRaceWeekend = null;
    }
    inRaceWeekend = false;
    currentTab = 'dashboard';
    renderApp();
  },
  advanceSeason: () => {
    const res = startNextSeason(state);
    if (!res.fired) {
      showToast(`🏆 領取賽季分紅 +$${res.seasonPrize.toFixed(1)}M，第 ${state.season} 賽季開跑！`, 'success');
    }
    renderApp();
    if (!res.fired && res.sillySeasonLogs?.length > 0) {
      openModal(`
        <div class="col" style="gap:9px;">
          <div class="row-between">
            <div class="card-title">📰 第 ${state.season} 賽季・休賽季合約與轉會快報</div>
            <button class="icon-btn" id="m-close">✕</button>
          </div>
          <div class="col" style="gap:5px;">
            ${res.sillySeasonLogs.map(line => `
              <div style="background:#0e1420; border:1px solid var(--border); border-radius:9px; padding:7px 9px; font-size:11.5px; line-height:1.45;">
                ${line}
              </div>
            `).join('')}
          </div>
          <button id="m-ok" class="btn btn-primary btn-block" style="padding:11px;">🏁 確認名單・展開新賽季</button>
        </div>
      `, true);
      document.getElementById('m-close')?.addEventListener('click', closeModal);
      document.getElementById('m-ok')?.addEventListener('click', closeModal);
    }
  }
};

function renderGameOverOverlay() {
  const go = state.gameOver;
  appEl.innerHTML = `
    <div class="onboarding-wrap" style="justify-content:center; align-items:center; text-align:center;">
      <div class="card col" style="width:100%; padding:22px 16px; border:2px solid var(--f1-red); gap:12px; background:linear-gradient(160deg, rgba(255,30,60,0.18), #111622);">
        <div style="font-size:44px;">${go.reason === 'bankruptcy' ? '💸' : '📋'}</div>
        <div style="font-size:22px; font-weight:900; color:#ff6b81;">${go.title}</div>
        <div class="text-dim" style="font-size:13px; line-height:1.6;">${go.desc}</div>
        <div class="divider"></div>
        <div class="grid-2" style="text-align:center;">
          <div class="metric-chip col" style="padding:8px;">
            <span class="text-dim">執掌賽季</span>
            <strong class="mono">第 ${state.season} 季</strong>
          </div>
          <div class="metric-chip col" style="padding:8px;">
            <span class="text-dim">奪冠次數</span>
            <strong class="mono text-gold">${state.history.filter(h => h.wonWcc || h.wonWdc).length} 座</strong>
          </div>
        </div>
        <button id="go-restart" class="btn btn-primary btn-block" style="margin-top:6px; padding:14px;">🔄 東山再起・建立新車隊</button>
      </div>
    </div>
  `;
  appEl.querySelector('#go-restart').addEventListener('click', () => {
    sfx.playClick();
    clearGameState();
    state = null;
    inRaceWeekend = false;
    renderApp();
  });
}

function openSettingsModal() {
  openModal(`
    <div class="col" style="gap:10px;">
      <div class="row-between">
        <div class="card-title">⚙️ 遊戲設定與存檔</div>
        <button class="icon-btn" id="set-close">✕</button>
      </div>
      <div class="text-dim">遊戲會於每次研發、簽約與完賽後自動儲存至本機。</div>
      <button id="set-mute" class="btn btn-ghost btn-block">${sfx.muted ? '🔇 音效目前關閉（點擊開啟）' : '🔊 音效目前開啟（點擊靜音）'}</button>
      <button id="set-reset" class="btn btn-primary btn-block">🗑️ 清除存檔並重新自創車隊</button>
    </div>
  `, true);

  document.getElementById('set-close')?.addEventListener('click', closeModal);
  document.getElementById('set-mute')?.addEventListener('click', () => {
    const muted = sfx.toggleMute();
    showToast(muted ? '🔇 已靜音' : '🔊 已開啟音效');
    closeModal();
    renderApp();
  });
  document.getElementById('set-reset')?.addEventListener('click', () => {
    clearGameState();
    state = null;
    inRaceWeekend = false;
    closeModal();
    renderApp();
  });
}

function renderApp() {
  if (!state) {
    renderOnboarding(appEl, config => {
      state = createNewCareer(config);
      currentTab = 'dashboard';
      showToast(`🏎️ 歡迎來到 F1！${state.playerTeam.name} 正式成立！`, 'success');
      renderApp();
    });
    return;
  }

  if (state.gameOver) {
    renderGameOverOverlay();
    return;
  }

  if (inRaceWeekend) {
    if (cleanupRaceWeekend) cleanupRaceWeekend();
    cleanupRaceWeekend = mountRaceWeekend(appEl, state, actions);
    return;
  }

  const cashBad = state.finance.cash < 2.0;
  const confBad = state.board.confidence < 30;

  appEl.innerHTML = `
    <div class="top-bar">
      <div class="team-pill">
        <div class="team-color-dot" style="background:${state.playerTeam.colors.primary}; color:${state.playerTeam.colors.accent};"></div>
        <div class="team-title-block">
          <div class="team-name-sm">${state.playerTeam.name}</div>
          <div class="season-sub">S${state.season}・R${Math.min(state.currentRoundIndex + 1, state.calendar.length)}/${state.calendar.length}</div>
        </div>
      </div>

      <div class="top-metrics">
        <div class="metric-chip mono ${cashBad ? 'danger' : 'good'}">$${state.finance.cash.toFixed(1)}M</div>
        <div class="metric-chip mono ${confBad ? 'danger' : ''}" title="董事會信任度">🏛️${state.board.confidence}%</div>
        <button class="icon-btn" id="btn-settings" title="設定">⚙️</button>
      </div>
    </div>

    <div id="tab-content" style="flex:1; display:flex; flex-direction:column; min-height:0; overflow:hidden;"></div>

    <nav class="bottom-nav">
      <button class="nav-item ${currentTab === 'dashboard' ? 'active' : ''}" data-nav="dashboard">
        <span class="nav-icon">🏁</span><span>總部</span>
      </button>
      <button class="nav-item ${currentTab === 'garage' ? 'active' : ''}" data-nav="garage">
        <span class="nav-icon">🔧</span><span>研發</span>
      </button>
      <button class="nav-item ${currentTab === 'staff' ? 'active' : ''}" data-nav="staff">
        <span class="nav-icon">🧑‍🚀</span><span>車手</span>
      </button>
      <button class="nav-item ${currentTab === 'finance' ? 'active' : ''}" data-nav="finance">
        <span class="nav-icon">💰</span><span>財務</span>
      </button>
      <button class="nav-item ${currentTab === 'calendar' ? 'active' : ''}" data-nav="calendar">
        <span class="nav-icon">🏆</span><span>賽程</span>
      </button>
    </nav>
  `;

  appEl.querySelector('#btn-settings').addEventListener('click', () => {
    sfx.playClick();
    openSettingsModal();
  });

  appEl.querySelectorAll('[data-nav]').forEach(btn => {
    btn.addEventListener('click', () => {
      sfx.playClick();
      currentTab = btn.dataset.nav;
      renderApp();
    });
  });

  const contentEl = appEl.querySelector('#tab-content');
  if (currentTab === 'dashboard') renderDashboard(contentEl, state, actions);
  else if (currentTab === 'garage') renderGarage(contentEl, state, actions);
  else if (currentTab === 'staff') renderStaff(contentEl, state, actions);
  else if (currentTab === 'finance') renderFinanceView(contentEl, state, actions);
  else if (currentTab === 'calendar') renderCalendarView(contentEl, state);
}

renderApp();
