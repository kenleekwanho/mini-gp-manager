// 每站五步標準流程 + 電視轉播分割即時比賽畫面 (9:16)
// Step 1: 賽前情報 -> Step 2: 一鍵排位 Q1-Q3 -> Step 3: 起步選胎 -> Step 4: 即時正賽指揮 -> Step 5: 頒獎台與賽後結算

import {
  getCurrentRound, getPlayerDrivers, getPlayerPitStopTime, saveGameState
} from '../state.js';
import {
  WEATHER_STATES, generateWeekendWeather, runQuickQualifying, formatLapTime
} from '../engine/qualifying.js';
import {
  RaceSimulator, TYRE_SPECS, PIT_STRATEGY_PLANS,
  getStrategyChiefProfile, estimateStrategyStintPlan,
  estimateTyreLaps, getTyrePaceEffect
} from '../engine/raceSim.js?v=20261230e';
import { getActiveSponsor, settleRaceFinances } from '../engine/finance.js';
import { tickDevelopmentAfterRace } from '../engine/development.js?v=20261230d';
import { evaluateCarSetupSynergy } from '../data/upgrades.js?v=20261230d';
import { getTeamPerformanceMetrics } from '../data/teams.js?v=20261230d';
import {
  renderCircuitMiniSVG, drawChibiCarTopDown, drawSafetyCarTopDown, TYRE_COLORS
} from '../art/chibiCarSvg.js';
import { Race2DRenderer } from '../art/race2dRenderer.js?v=20261230c';
import { IncidentCutawayRenderer } from '../art/incidentCutaway.js';
import { renderLivePitStopSVG } from '../art/pitStopSvg.js';
import { getCircuitTheme } from '../data/circuitThemes.js';
import { renderChibiDriverPortraitSVG, renderEngineerAvatarSVG } from '../art/chibiPortraitSvg.js';
import { renderQuickSetupPanelHTML, bindQuickSetupPanelEvents } from './quickSetupPanel.js?v=20261230d';
import { sfx } from '../art/audio.js';

export function mountRaceWeekend(rootContainer, state, actions) {
  const circuit = getCurrentRound(state);
  if (!circuit) {
    actions.exitRaceWeekend();
    return () => {};
  }

  const playerDrivers = getPlayerDrivers(state);
  const weekendWeather = generateWeekendWeather(circuit);
  const startWeather = WEATHER_STATES[weekendWeather.phases[0]];
  const defaultTyre = startWeather.targetWetness >= 60 ? 'W' : startWeather.targetWetness >= 22 ? 'I' : 'M';

  const ctxState = {
    step: 'briefing', // briefing | qualifying | grid | live | debrief
    qualiResult: null,
    startTyres: [defaultTyre, defaultTyre === 'M' ? 'S' : defaultTyre],
    startStrategies: [defaultTyre === 'S' ? 'two_stop' : 'one_stop', defaultTyre === 'M' ? 'two_stop' : 'one_stop'],
    startAutoModes: [false, false],
    sim: null,
    summary: null,
    financeReport: null,
    devLogs: [],

    // Live UI state
    paused: false,
    speed: 1, // 1 | 2 | 4
    preferredSpeed: 1, // Remembers user's selected speed across auto-pause, event slowdowns, and pit drawer
    eventRestoreTimer: null,
    autoPauseEvent: false,
    viewMode: 'scenic2d', // 'scenic2d' (Mini Motor Racing 2D live view) | 'tactical' (Full overview telemetry map)
    followTarget: null, // carId | 'leader' | 'auto'
    autoDirectorCarId: null, // active car chosen by TV Auto-Director
    autoDirectorTimer: 0,
    camSnapNeeded: false, // instant camera cut when user or director switches followed driver!
    camMode: 'overview', // used in tactical mode: 'overview' | carId
    trackExpanded: false, // true = 100% full-width expanded track viewport
    manualZoom: 1.0, // 1.0 .. 3.0 interactive track zoom
    panX: 0,
    panY: 0,
    showTurns: true,
    incidentCam: null, // Active F1 TV live incident close-up cutaway
    preIncidentViewMode: null,
    directorCutEnabled: true, // Auto-cut to dramatic incidents!
    radioLimit: 3, // 3 or 5 visible recent radio messages
    gapDisplayMode: 'interval', // 'interval' (INT 前車差) | 'leader' (LDR 落後領先)
    selectedCarId: null,
    pitDrawerCarId: null,
    pitLiveDismissed: new Set(),
    startSequenceDone: false,
    lastRadio: null,
    rafId: null,
    destroyed: false
  };

  function cleanup() {
    ctxState.destroyed = true;
    if (ctxState.rafId) cancelAnimationFrame(ctxState.rafId);
    if (ctxState.eventRestoreTimer) clearTimeout(ctxState.eventRestoreTimer);
  }

  function clearEventRestoreTimer() {
    if (ctxState.eventRestoreTimer) {
      clearTimeout(ctxState.eventRestoreTimer);
      ctxState.eventRestoreTimer = null;
    }
  }

  function restorePreferredSpeed() {
    clearEventRestoreTimer();
    if (ctxState.destroyed || ctxState.pitDrawerCarId) return;
    if (ctxState.speed !== ctxState.preferredSpeed) {
      ctxState.speed = ctxState.preferredSpeed;
      updateSpeedButtonsUI();
    }
  }

  function renderStep() {
    if (ctxState.destroyed) return;
    if (ctxState.step === 'briefing') renderBriefing();
    else if (ctxState.step === 'qualifying') renderQualifying();
    else if (ctxState.step === 'grid') renderGridSetup();
    else if (ctxState.step === 'live') mountLiveRace();
    else if (ctxState.step === 'debrief') renderDebrief();
  }

  // ==================== STEP 1: 賽前情報 ====================
  function renderBriefing() {
    const sponsor = getActiveSponsor(state);
    const phases = weekendWeather.phases;
    const phaseLaps = weekendWeather.phaseLaps;
    const myMetrics = getTeamPerformanceMetrics(state.playerTeam);
    const synergy = evaluateCarSetupSynergy(state.playerTeam, circuit, myMetrics);
    const synTone = synergy.matchTier === 'perfect' ? '#22e584'
      : synergy.matchTier === 'mismatch' ? '#ff6b81'
        : synergy.matchTier === 'good' ? '#00e5ff' : '#94a3b8';
    const synDeltaStr = synergy.lapDeltaSec === 0
      ? '±0.00s/圈'
      : `${synergy.lapDeltaSec > 0 ? '+' : ''}${synergy.lapDeltaSec.toFixed(2)}s/圈`;
    const tyreBonusStr = synergy.tyreWearMult < 0.99 ? `・胎耗 -${Math.round((1 - synergy.tyreWearMult) * 100)}%` : '';

    rootContainer.innerHTML = `
      <div class="race-screen">
        <div class="top-bar">
          <div class="row">
            <button class="icon-btn" id="rw-back">←</button>
            <div>
              <div class="team-name-sm">${circuit.flag} ${circuit.name}</div>
              <div class="season-sub">步驟 1/5・賽前情報簡報</div>
            </div>
          </div>
          <span class="badge badge-red">R${circuit.seasonRound}/${state.calendar.length}</span>
        </div>

        <div class="page-scroll">
          <div class="card" style="background:linear-gradient(155deg, #1a2438 0%, #101522 100%);">
            <div class="row-between">
              <div>
                <div style="font-size:17px; font-weight:900;">${circuit.circuit}</div>
                <div class="text-dim" style="margin-top:2px;">正賽總圈數 <strong style="color:#fff;">${circuit.laps} 圈</strong>・標準單圈 ~${circuit.baseLapSec}s</div>
              </div>
              ${renderCircuitMiniSVG(circuit, '#00e5ff', 105, 74)}
            </div>

            <div class="divider" style="margin:10px 0;"></div>
            <div class="card-title" style="margin-bottom:6px;">📊 賽道性能權重</div>
            ${weightBar('⚡ 引擎動力', Math.round(circuit.weights.engine * 100), '#ff1e3c')}
            ${weightBar('🌬️ 空氣動力', Math.round(circuit.weights.aero * 100), '#00e5ff')}
            ${weightBar('🔩 車身底盤', Math.round(circuit.weights.chassis * 100), '#ffd43b')}

            <div style="margin-top:9px; background:#0d1320; border:1px solid ${synTone}66; border-left:3.5px solid ${synTone}; border-radius:10px; padding:8px 10px;">
              <div class="row-between">
                <span style="font-size:11.5px; font-weight:900; color:#fff;">${synergy.trackProfile.icon} ${synergy.trackProfile.label} × ${synergy.packageIcon}${synergy.packageName}</span>
                <span class="mono" style="font-size:11.5px; font-weight:900; color:${synTone};">${synergy.matchLabel} ${synDeltaStr}${tyreBonusStr}</span>
              </div>
              <div class="text-dim" style="font-size:10px; margin-top:3px;">
                ${synergy.matchTier === 'mismatch'
                  ? `⚠️ 目前賽車套件與本站特性相反，可直接在下方「一鍵賽車設定導向」免費切換已解鎖部件！`
                  : synergy.trackProfile.hint}
              </div>
            </div>

            <div class="grid-3" style="margin-top:10px;">
              <div class="metric-chip col" style="align-items:center; padding:7px;">
                <span class="text-dim">輪胎磨耗</span>
                <span class="mono" style="color:${circuit.tyreWear >= 1.2 ? '#ff6b81' : '#22e584'};">${circuit.tyreWear >= 1.2 ? '高磨耗' : circuit.tyreWear <= 0.85 ? '低磨耗' : '標準'}</span>
              </div>
              <div class="metric-chip col" style="align-items:center; padding:7px;">
                <span class="text-dim">進站損耗</span>
                <span class="mono text-gold">~${circuit.pitLossSec}s</span>
              </div>
              <div class="metric-chip col" style="align-items:center; padding:7px;">
                <span class="text-dim">安全車率</span>
                <span class="mono text-cyan">${Math.round(circuit.scProb * 100)}%</span>
              </div>
            </div>

            ${circuit.hazardTags?.length ? `
              <div class="row" style="flex-wrap:wrap; gap:5px; margin-top:9px;">
                ${circuit.hazardTags.map(t => `<span class="badge badge-gold">${t}</span>`).join('')}
              </div>
            ` : ''}
            ${getCircuitTheme(circuit.id).landmarkTags?.length ? `
              <div class="row" style="flex-wrap:wrap; gap:5px; margin-top:6px;">
                ${getCircuitTheme(circuit.id).landmarkTags.map(t => `<span class="badge badge-cyan">${t}</span>`).join('')}
              </div>
            ` : ''}
          </div>

          <!-- 動態天氣預報時間軸 -->
          <div class="card col" style="gap:8px;">
            <div class="row-between">
              <div class="card-title">🌦️ 氣象雷達預報（正賽演變）</div>
              <span class="badge">排位：${WEATHER_STATES[weekendWeather.qualiWeather].icon} ${WEATHER_STATES[weekendWeather.qualiWeather].label}</span>
            </div>
            <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:6px;">
              ${phases.map((p, i) => {
                const ws = WEATHER_STATES[p];
                return `
                  <div style="background:#0e1420; border:1px solid var(--border); border-radius:10px; padding:7px 4px; text-align:center;">
                    <div class="text-dim mono">L${phaseLaps[i]}+</div>
                    <div style="font-size:20px; margin:3px 0;">${ws.icon}</div>
                    <div style="font-size:10px; font-weight:800;">${ws.label}</div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <!-- 贊助任務與車隊進站資訊 -->
          <div class="card row-between">
            <div>
              <div class="card-title">🤝 本站贊助達標任務</div>
              <div class="text-dim" style="margin-top:3px;">${sponsor.name}：${sponsor.goalDesc}</div>
            </div>
            <span class="badge badge-gold mono">+$${sponsor.goalBonus}M</span>
          </div>

          <!-- 出征前一鍵賽車設定導向 -->
          ${renderQuickSetupPanelHTML(state, circuit, 'briefing')}

          <button id="rw-to-quali" class="btn btn-primary btn-block" style="padding:14px; font-size:15px;">
            ⏱️ 開始一鍵快速排位賽 (Q1 → Q3)
          </button>
        </div>
      </div>
    `;

    bindQuickSetupPanelEvents(rootContainer, state, circuit, {
      contextKey: 'briefing',
      onUpdated: () => renderBriefing(),
      onToast: (msg, type) => actions.toast(msg, type),
      onGoToGarage: () => {
        actions.exitRaceWeekend();
        actions.switchTab('garage');
      }
    });

    rootContainer.querySelector('#rw-back').addEventListener('click', () => {
      sfx.playClick();
      actions.exitRaceWeekend();
    });
    rootContainer.querySelector('#rw-to-quali').addEventListener('click', () => {
      sfx.playRadioChime();
      ctxState.qualiResult = runQuickQualifying(state, circuit, weekendWeather);
      ctxState.step = 'qualifying';
      renderStep();
    });
  }

  // ==================== STEP 2: 一鍵快速排位 (Q1→Q3) ====================
  function renderQualifying() {
    const q = ctxState.qualiResult;
    const myGrid = q.grid.filter(g => g.team.id === 'player');

    rootContainer.innerHTML = `
      <div class="race-screen">
        <div class="top-bar">
          <div>
            <div class="team-name-sm">${circuit.flag} ${circuit.name}・排位賽成績</div>
            <div class="season-sub">步驟 2/5・${q.isWet ? '🌧️ 雨地排位' : '☀️ 乾地排位'}・桿位 ${formatLapTime(q.poleTime)}</div>
          </div>
          <span class="badge badge-cyan">Q1 → Q3</span>
        </div>

        <div class="page-scroll">
          <!-- 自家雙車起跑位置摘要 -->
          <div class="grid-2">
            ${myGrid.map(g => `
              <div class="card" style="border:1.5px solid var(--f1-cyan); background:rgba(0,229,255,0.08); padding:9px;">
                <div class="row-between">
                  <span class="badge badge-cyan">${g.session}</span>
                  <span class="mono" style="font-size:18px; font-weight:900; color:#ffd43b;">P${g.gridPos}</span>
                </div>
                <div class="row" style="margin-top:6px;">
                  ${renderChibiDriverPortraitSVG(g.driver, { size: 38, showNumber: true, suitColor: state.playerTeam.colors.primary })}
                  <div>
                    <div style="font-size:12px; font-weight:800;">${g.driver.zhName}</div>
                    <div class="text-dim mono">+${g.gapToPole.toFixed(3)}s</div>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>

          <!-- 完整 22 車發車格 -->
          <div class="card col" style="gap:3px; padding:9px;">
            <div class="card-title" style="margin-bottom:4px;">📋 22 車正式起跑順位</div>
            ${q.grid.map(g => {
              const isMe = g.team.id === 'player';
              return `
                <div class="row-between" style="padding:4px 7px; border-radius:7px; font-size:11px; background:${isMe ? 'rgba(0,229,255,0.18)' : g.gridPos <= 10 ? 'rgba(255,255,255,0.03)' : 'transparent'};">
                  <div class="row" style="gap:6px;">
                    <span class="mono" style="width:20px; font-weight:900; color:${g.gridPos === 1 ? '#c084fc' : g.gridPos <= 3 ? '#ffd43b' : 'var(--text-dim)'};">P${g.gridPos}</span>
                    <span style="width:4px; height:16px; border-radius:2px; background:${g.team.colors.primary};"></span>
                    <strong>${g.driver.zhName}</strong>
                    <span class="text-dim mono">${g.driver.code}</span>
                  </div>
                  <div class="row" style="gap:6px;">
                    <span class="badge" style="font-size:9px;">${g.session}</span>
                    <span class="mono text-dim" style="width:52px; text-align:right;">${g.gridPos === 1 ? 'POLE' : `+${g.gapToPole.toFixed(3)}`}</span>
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <button id="rw-to-grid" class="btn btn-primary btn-block" style="padding:14px; font-size:15px;">
            🛞 下一步：設定雙車起步輪胎與策略
          </button>
        </div>
      </div>
    `;

    rootContainer.querySelector('#rw-to-grid').addEventListener('click', () => {
      sfx.playClick();
      ctxState.step = 'grid';
      renderStep();
    });
  }

  // ==================== STEP 3: 發車格與雙車起步選胎＋換胎策略指示 ====================
  function renderGridSetup() {
    const phases = weekendWeather.phases;
    const phaseLaps = weekendWeather.phaseLaps;
    const startW = WEATHER_STATES[phases[0]];
    const willRain = phases.some(p => p === 'LIGHT_RAIN' || p === 'HEAVY_RAIN');
    const chief = getStrategyChiefProfile(state);

    rootContainer.innerHTML = `
      <div class="race-screen">
        <div class="top-bar">
          <div>
            <div class="team-name-sm">${circuit.flag} 起步輪胎與換胎策略</div>
            <div class="season-sub">步驟 3/5・起跑天氣：${startW.icon} ${startW.label}（濕度 ${startW.targetWetness}%）</div>
          </div>
          <span class="badge badge-gold">${circuit.laps} 圈</span>
        </div>

        <div class="page-scroll" style="gap:9px;">
          <!-- 天氣簡要條 -->
          <div class="card" style="padding:8px 10px;">
            <div class="row-between" style="margin-bottom:5px;">
              <span class="card-title">🌦️ 賽程天氣演變</span>
              <span class="badge ${willRain ? 'badge-cyan' : 'badge-green'}">${willRain ? '⚠️ 本場有降雨可能' : '☀️ 全程乾地（需用滿2種乾胎）'}</span>
            </div>
            <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:5px; text-align:center;">
              ${phases.map((p, i) => `
                <div style="background:#0d121d; border-radius:8px; padding:3px;">
                  <div class="text-dim mono" style="font-size:9.5px;">L${phaseLaps[i]}</div>
                  <div style="font-size:15px;">${WEATHER_STATES[p].icon}</div>
                </div>
              `).join('')}
            </div>
          </div>

          <!-- 現任策略與換胎主管能力簡報（決定「🤖自動」臨場決策水準） -->
          <div class="card col" style="padding:9px 10px; gap:6px; border-left:3.5px solid ${chief.tierColor}; background:linear-gradient(155deg, #161f32 0%, #0e1422 100%);">
            <div class="row-between">
              <div class="row" style="gap:8px; min-width:0;">
                ${renderEngineerAvatarSVG(chief.eng, 34)}
                <div style="min-width:0;">
                  <div style="font-size:12px; font-weight:900; color:#fff;">
                    🧠 策略主管：${chief.name} <span class="text-gold">${'★'.repeat(chief.stars)}</span>
                  </div>
                  <div class="text-dim" style="font-size:10px;">能力 ${chief.rating}・自動策略臨場判斷等級：<strong style="color:${chief.tierColor};">${chief.tierLabel}</strong></div>
                </div>
              </div>
              <span class="badge mono" style="color:${chief.tierColor}; border:1px solid ${chief.tierColor}66;">${chief.rating}分</span>
            </div>
            <div class="row" style="flex-wrap:wrap; gap:4px; font-size:9.5px;">
              <span class="badge">⚡ 反應 ~${chief.reactCooldownSec}s</span>
              <span class="badge">🚨 SC把握 ${Math.round(chief.scReactChance * 100)}%</span>
              <span class="badge ${chief.trafficAware ? 'badge-cyan' : ''}">${chief.trafficAware ? '✅ 防亂流Undercut' : '⚠️ 無亂流預判'}</span>
              <span class="badge ${chief.weatherPreempt ? 'badge-green' : ''}">${chief.weatherPreempt ? '✅ 氣象轉折預判' : '⚠️ 雨勢反應較慢'}</span>
            </div>
          </div>

          <!-- 雙車起步選胎＋換胎策略指示卡 -->
          ${playerDrivers.map((drv, slot) => {
            const g = ctxState.qualiResult.grid.find(x => x.driver.id === drv.id);
            const selected = ctxState.startTyres[slot];
            const stratId = ctxState.startStrategies[slot] || 'one_stop';
            const autoOn = Boolean(ctxState.startAutoModes[slot]);
            const stintHint = estimateStrategyStintPlan(selected, stratId, circuit, state.playerTeam.stats.tyreCare, drv.tyreMgmt, willRain);
            return `
              <div class="card col" style="gap:7px; padding:10px;">
                <div class="row-between">
                  <div class="row" style="gap:8px; min-width:0;">
                    ${renderChibiDriverPortraitSVG(drv, { size: 40, showNumber: true, suitColor: state.playerTeam.colors.primary })}
                    <div style="min-width:0;">
                      <div style="font-size:13px; font-weight:900;">Car ${slot + 1}・${drv.zhName} <span class="mono text-cyan">${drv.code}</span></div>
                      <div class="text-dim">起跑 <strong class="text-gold">P${g?.gridPos || 18}</strong>・保胎 ${drv.tyreMgmt}</div>
                    </div>
                  </div>
                  <div class="row" style="gap:6px;">
                    <button type="button" class="strat-auto-toggle ${autoOn ? 'on' : ''}" data-start-auto="${slot}" title="開賽時自動由策略主管依指示指揮">
                      ${autoOn ? '🤖 開賽自動' : '🎮 開賽手動'}
                    </button>
                    <span class="tyre-dot lg tyre-${selected}">${selected}</span>
                  </div>
                </div>

                <!-- 起步輪胎 5 選 1 -->
                <div style="display:grid; grid-template-columns:repeat(5,1fr); gap:4px;">
                  ${['S', 'M', 'H', 'I', 'W'].map(code => {
                    const est = estimateTyreLaps(code, circuit, state.playerTeam.stats.tyreCare, drv.tyreMgmt);
                    const active = selected === code;
                    return `
                      <button type="button" data-start-slot="${slot}" data-start-tyre="${code}"
                        style="background:${active ? 'rgba(0,229,255,0.2)' : '#0e1420'}; border:1.5px solid ${active ? TYRE_COLORS[code] : 'var(--border)'}; border-radius:9px; padding:5px 2px; cursor:pointer; color:#fff; display:flex; flex-direction:column; align-items:center; gap:2px;">
                        <span class="tyre-dot sm tyre-${code}">${code}</span>
                        <span style="font-size:9px; font-weight:800;">${code === 'S' ? '軟胎' : code === 'M' ? '中性' : code === 'H' ? '硬胎' : code === 'I' ? '半雨' : '全雨'}</span>
                        <span class="mono text-dim" style="font-size:9px;">~${est}圈</span>
                      </button>
                    `;
                  }).join('')}
                </div>

                <!-- 換胎策略指示（給自動策略主管執行） -->
                <div class="col" style="gap:4px; margin-top:2px;">
                  <div class="row-between" style="font-size:10px;">
                    <span style="font-weight:800; color:#cbd5e1;">📋 換胎策略指示（供 🤖 自動策略主管執行）</span>
                  </div>
                  <div class="strat-plan-grid">
                    ${PIT_STRATEGY_PLANS.map(p => `
                      <button type="button" class="strat-plan-btn ${stratId === p.id ? 'active' : ''}" data-strat-slot="${slot}" data-strat-id="${p.id}" title="${p.desc}">
                        <span>${p.icon}</span>
                        <span>${p.name}</span>
                      </button>
                    `).join('')}
                  </div>
                  <div class="strat-stint-preview mono">🛣️ ${stintHint}</div>
                </div>
              </div>
            `;
          }).join('')}

          <button id="rw-lights-out" class="btn btn-primary btn-block" style="padding:14px; font-size:15px;">
            🚦 進入發車格・五紅燈起跑！
          </button>
        </div>
      </div>
    `;

    rootContainer.querySelectorAll('[data-start-tyre]').forEach(btn => {
      btn.addEventListener('click', () => {
        sfx.playClick();
        ctxState.startTyres[Number(btn.dataset.startSlot)] = btn.dataset.startTyre;
        renderGridSetup();
      });
    });

    rootContainer.querySelectorAll('[data-strat-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        sfx.playClick();
        ctxState.startStrategies[Number(btn.dataset.stratSlot)] = btn.dataset.stratId;
        renderGridSetup();
      });
    });

    rootContainer.querySelectorAll('[data-start-auto]').forEach(btn => {
      btn.addEventListener('click', () => {
        sfx.playClick();
        const s = Number(btn.dataset.startAuto);
        ctxState.startAutoModes[s] = !ctxState.startAutoModes[s];
        renderGridSetup();
      });
    });

    rootContainer.querySelector('#rw-lights-out').addEventListener('click', () => {
      ctxState.step = 'live';
      renderStep();
    });
  }

  // ==================== STEP 4: 即時正賽指揮（電視轉播分割配置）====================
  function mountLiveRace() {
    const sim = new RaceSimulator(
      state,
      circuit,
      ctxState.qualiResult,
      weekendWeather,
      ctxState.startTyres,
      {
        onRadio: item => {
          ctxState.lastRadio = item;
          if (item.level === 'alert' || item.level === 'success') sfx.playRadioChime();
          updateRadioUI();
        },
        onFlagChange: (flagType) => {
          if (flagType === 'RED') {
            sfx.playFlagAlert(true);
            clearEventRestoreTimer();
            ctxState.paused = true;
            updateSpeedButtonsUI();
            updateHudUI();
          } else if (flagType === 'SC' || flagType === 'VSC' || flagType === 'YELLOW' || flagType === 'WEATHER') {
            sfx.playFlagAlert(flagType === 'SC');
            clearEventRestoreTimer();
            // Auto-pause (preserving preferredSpeed) OR temporary auto-slow to 1x with auto-restore!
            if (ctxState.autoPauseEvent) {
              ctxState.paused = true;
            } else if (ctxState.speed > 1) {
              ctxState.speed = 1;
              // Automatically restore previous speed after 4.5s reaction window
              ctxState.eventRestoreTimer = setTimeout(() => {
                if (!ctxState.paused && !ctxState.pitDrawerCarId) {
                  restorePreferredSpeed();
                }
              }, 4500);
            }
            updateSpeedButtonsUI();
          } else if (flagType === 'GREEN') {
            if (!ctxState.paused && !ctxState.pitDrawerCarId) {
              restorePreferredSpeed();
            }
          } else if (flagType === 'FINISH') {
            clearEventRestoreTimer();
            sfx.playFanfare();
          }
        },
        onRedFlag: reason => {
          ctxState.pendingRedFlagReason = reason;
          // Defer 80ms so synchronous triggerIncidentFocus() plays the 3.8s cutaway first, then modal opens automatically!
          setTimeout(() => {
            if (!ctxState.destroyed && !ctxState.incidentCam && sim.flag === 'RED') {
              const r = ctxState.pendingRedFlagReason;
              ctxState.pendingRedFlagReason = null;
              openRedFlagModal(r);
            }
          }, 80);
        },
        onPitComplete: (_car, phase) => {
          if (phase === 'enter') sfx.playPitGun();
        },
        onIncidentFocus: payload => {
          if (!ctxState.directorCutEnabled || ctxState.pitDrawerCarId) return;
          if (ctxState.viewMode !== 'scenic2d' && !ctxState.preIncidentViewMode) {
            ctxState.preIncidentViewMode = ctxState.viewMode;
            ctxState.viewMode = 'scenic2d';
          }
          ctxState.incidentCam = {
            ...payload,
            uid: `${Date.now()}-${Math.random()}`,
            timer: 3.8,
            maxTimer: 3.8,
            burstDone: false
          };
          updateIncidentOverlayUI();
        },
        onFinish: summary => {
          finalizeAndGoDebrief(summary);
        }
      },
      {
        strategies: [...ctxState.startStrategies],
        autoStart: [...ctxState.startAutoModes]
      }
    );
    ctxState.sim = sim;
    ctxState.paused = true; // wait until 5-red-lights-out finishes!
    ctxState.speed = 1;
    ctxState.preferredSpeed = 1;
    clearEventRestoreTimer();
    ctxState.viewMode = 'scenic2d';
    ctxState.camMode = 'overview';
    ctxState.pitDrawerCarId = null;

    const pCars = sim.cars.filter(c => c.isPlayer).sort((a, b) => a.playerSlot - b.playerSlot);
    ctxState.followTarget = pCars[0]?.id || 'leader';
    const scenicRenderer = new Race2DRenderer(sim);
    const cutawayRenderer = new IncidentCutawayRenderer(sim);

    rootContainer.innerHTML = `
      <div class="race-screen" id="live-race-root">
        <!-- Top Telemetry & Flag Strip -->
        <div class="race-top-strip">
          <div class="race-top-row">
            <div class="row" style="gap:6px;">
              <span class="lap-counter mono" id="live-lap">LAP 1/${circuit.laps}</span>
              <span class="weather-pill" id="live-weather">${startWeather.icon} 0%</span>
            </div>
            <div class="speed-controls">
              <button class="spd-btn" id="btn-pause" title="暫停/繼續">⏸</button>
              <button class="spd-btn active" data-spd="1">1x</button>
              <button class="spd-btn" data-spd="2">2x</button>
              <button class="spd-btn" data-spd="4">4x</button>
              <button class="spd-btn" data-spd="8">8x</button>
              <button class="spd-btn" id="btn-autopause" title="突發事件自動暫停">🛑</button>
              <button class="spd-btn" id="btn-skip-race" title="直接跳過比賽至結果" style="color:#ffd43b;">⏭</button>
            </div>
          </div>
          <div class="flag-banner flag-GREEN" id="live-flag-banner">
            <span id="live-flag-text">🟢 GREEN FLAG — 正常競速</span>
            <span class="mono" id="live-flag-sub">${circuit.name}</span>
          </div>
        </div>

        <!-- Middle TV-Broadcast Split: Left Timing Tower (36%) + Right Track Canvas (64%, expandable to 100%) -->
        <div class="race-middle-split" id="race-middle-split">
          <div class="timing-tower" id="live-timing-tower"></div>

          <div class="track-viewport">
            <!-- 現時賽道名稱水印徽章（左上） -->
            <div class="track-title-badge">
              <div class="track-title-main">${circuit.flag} ${circuit.name}</div>
              <div class="track-title-sub">${circuit.circuit}</div>
            </div>

            <!-- 視角與鏡頭切換列（右上） -->
            <div class="cam-toolbar">
              <button class="cam-pill active" id="btn-view-mode" title="切換 2D 實景 / 戰術全覽圖">🏎️實景</button>
              <button class="cam-pill" data-cam="auto" title="導播自動切換精彩車手鏡頭">📺自動</button>
              ${pCars.map((c, idx) => `<button class="cam-pill ${idx === 0 ? 'active' : ''}" data-cam="${c.id}">${c.code}</button>`).join('')}
              <button class="cam-pill" data-cam="leader" title="跟拍全場領跑 / 全覽">👑領跑</button>
            </div>

            <!-- 賽道放大 / 縮放 / 彎道號碼列（右下，拇指好按） -->
            <div class="zoom-toolbar">
              <button class="cam-pill" id="btn-track-expand" title="滿版放大賽道">⛶放大</button>
              <button class="cam-pill" id="btn-zoom-in" title="拉近賽道">🔍+</button>
              <button class="cam-pill" id="btn-zoom-out" title="拉遠賽道">🔍-</button>
              <button class="cam-pill active" id="btn-toggle-turns" title="顯示/隱藏彎道號碼">T#</button>
            </div>

            <!-- 現場事故特寫轉播覆蓋層（突發意外時自動切鏡顯示） -->
            <div class="incident-cutaway-overlay" id="incident-cutaway-overlay" style="display:none;">
              <div class="inc-top-row">
                <span class="inc-live-pill" id="inc-live-badge">🔴 LIVE 現場特寫</span>
                <button class="inc-skip-btn" id="btn-skip-incident">✕ 返回跟拍</button>
              </div>
              <div class="inc-lower-third">
                <div class="row" style="gap:7px;">
                  <span id="inc-icon" style="font-size:20px; line-height:1;">💥</span>
                  <div style="min-width:0; flex:1;">
                    <div id="inc-title" style="font-size:12px; font-weight:900; color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;"></div>
                    <div id="inc-sub" style="font-size:10px; color:#ffd43b; font-weight:700;"></div>
                  </div>
                </div>
                <div class="bar-track" style="height:3px; margin-top:5px;">
                  <div class="bar-fill" id="inc-timer-bar" style="width:100%; background:#ff1e3c; transition:none;"></div>
                </div>
              </div>
            </div>

            <!-- 維修站實時換胎 Q 版直擊卡片（玩家賽車進站時自動彈出！） -->
            <div class="pitstop-live-overlay" id="pitstop-live-overlay" style="display:none;">
              <div class="pitstop-live-head">
                <span class="pitstop-live-badge" id="pitstop-live-title">🔧 維修站實時換胎</span>
                <div class="row" style="gap:5px;">
                  <span class="mono" id="pitstop-live-timer" style="font-size:11px; font-weight:900; color:#ffd43b;">0.0s</span>
                  <button class="inc-skip-btn" id="btn-close-pitlive" style="padding:1px 6px;">✕</button>
                </div>
              </div>
              <div id="pitstop-live-svg"></div>
            </div>

            <canvas id="race-canvas"></canvas>
            <div class="weather-forecast-mini" id="live-mini-forecast"></div>
          </div>
        </div>

        <!-- Bottom Pit Wall Command Deck -->
        <div class="pitwall-deck">
          <div class="radio-panel" id="live-radio-panel">
            <div class="radio-head">
              <div class="row" style="gap:5px;">
                <span style="font-size:11px; font-weight:900; color:var(--f1-cyan);">📻 TEAM RADIO</span>
                <button class="radio-size-btn" id="btn-radio-limit" title="切換顯示 3 條或 5 條電台訊息">3條</button>
              </div>
              <div class="row" style="gap:4px;">
                <button class="btn btn-sm btn-gold" id="btn-swap-cars" style="display:none; padding:2px 6px; font-size:9.5px;">🤝 互換位置</button>
                <button class="btn btn-sm btn-primary" id="btn-quick-pit" style="display:none; padding:2px 6px; font-size:9.5px;">🔧 快進站</button>
              </div>
            </div>
            <div class="radio-feed" id="live-radio-feed">
              <div class="radio-item info"><span class="radio-lap mono">L1</span><span>準備五紅燈起跑...</span></div>
            </div>
          </div>
          <div class="dual-car-grid" id="live-dual-cards">
            ${pCars.map(c => buildCarCommandCardShell(c)).join('')}
          </div>
        </div>

        <!-- 5 Red Lights Start Overlay -->
        <div class="start-lights-overlay" id="start-lights-overlay">
          <div style="font-size:14px; font-weight:900; letter-spacing:1px; color:var(--text-dim);">${circuit.flag} ${circuit.name.toUpperCase()}</div>
          <div class="gantry">
            <div class="light-pod" id="lp-0"></div>
            <div class="light-pod" id="lp-1"></div>
            <div class="light-pod" id="lp-2"></div>
            <div class="light-pod" id="lp-3"></div>
            <div class="light-pod" id="lp-4"></div>
          </div>
          <div id="lights-caption" style="font-size:18px; font-weight:900; color:#fff;">暖胎圈完畢・準備起跑</div>
        </div>
      </div>
    `;

    // Wire speed & pause controls
    const rootEl = rootContainer.querySelector('#live-race-root');
    rootEl.querySelector('#btn-pause').addEventListener('click', () => {
      sfx.playClick();
      clearEventRestoreTimer();
      ctxState.paused = !ctxState.paused;
      if (!ctxState.paused) {
        // Always restore the user's preferred speed when resuming from pause / auto-pause!
        ctxState.speed = ctxState.preferredSpeed;
      }
      updateSpeedButtonsUI();
    });
    rootEl.querySelectorAll('[data-spd]').forEach(b => {
      b.addEventListener('click', () => {
        sfx.playClick();
        clearEventRestoreTimer();
        const chosen = Number(b.dataset.spd);
        ctxState.preferredSpeed = chosen;
        ctxState.speed = chosen;
        ctxState.paused = false;
        updateSpeedButtonsUI();
      });
    });
    rootEl.querySelector('#btn-autopause').addEventListener('click', () => {
      sfx.playClick();
      ctxState.autoPauseEvent = !ctxState.autoPauseEvent;
      updateSpeedButtonsUI();
      actions.toast(ctxState.autoPauseEvent ? '🛑 已開啟：安全車/降雨時自動暫停' : '⚡ 已切換：安全車/降雨時自動降回 1x', 'info');
    });

    // Skip directly to Race Result (fast-forward simulation with AI Pit Engineer assist!)
    rootEl.querySelector('#btn-skip-race').addEventListener('click', () => {
      if (sim.finished) return;
      sfx.playClick();
      const wasPaused = ctxState.paused;
      ctxState.paused = true;
      updateSpeedButtonsUI();

      const curLap = sim.getLeaderLap();
      const modalHtml = `
        <div class="col" style="gap:10px;">
          <div style="font-size:16px; font-weight:900; color:#ffd43b;">⏭ 直接跳過至比賽結果？</div>
          <div class="card" style="background:#0e1420; border:1px solid var(--border-hi); padding:9px 10px; font-size:11.5px; line-height:1.5;">
            目前進度：<strong>LAP ${curLap}/${sim.totalLaps}</strong>（${circuit.flag} ${circuit.name}）<br/>
            跳過後，車隊比賽工程師將自動接管剩餘圈數的<strong>換胎策略、雨戰換胎、ERS 與節奏控管</strong>，並瞬間模擬至方格旗衝線、直接進入頒獎台與結算畫面！
          </div>
          <div class="grid-2" style="gap:8px;">
            <button id="btn-skip-cancel" class="btn btn-ghost">繼續指揮</button>
            <button id="btn-skip-confirm" class="btn btn-gold">⏭ 立即跳過至結果</button>
          </div>
        </div>
      `;

      let confirmed = false;
      actions.openModal(modalHtml, { centered: true }, () => {
        if (!confirmed && !ctxState.destroyed && !sim.finished) {
          ctxState.paused = wasPaused;
          updateSpeedButtonsUI();
        }
      });

      document.getElementById('btn-skip-cancel')?.addEventListener('click', () => {
        sfx.playClick();
        actions.closeModal();
      });

      document.getElementById('btn-skip-confirm')?.addEventListener('click', () => {
        confirmed = true;
        sfx.playFanfare();
        actions.closeModal();
        clearEventRestoreTimer();
        ctxState.incidentCam = null;
        ctxState.pendingRedFlagReason = null;
        ctxState.pitDrawerCarId = null;
        rootContainer.querySelector('#start-lights-overlay')?.remove();
        sim.simulateToFinish();
      });
    });

    // Skip Incident Cutaway button
    const dismissIncidentCam = () => {
      if (!ctxState.incidentCam) return;
      ctxState.incidentCam = null;
      if (ctxState.preIncidentViewMode) {
        ctxState.viewMode = ctxState.preIncidentViewMode;
        ctxState.preIncidentViewMode = null;
        syncCamPills();
      }
      updateIncidentOverlayUI();
      if (ctxState.pendingRedFlagReason && sim.flag === 'RED') {
        const reason = ctxState.pendingRedFlagReason;
        ctxState.pendingRedFlagReason = null;
        openRedFlagModal(reason);
      }
    };
    rootEl.querySelector('#btn-skip-incident').addEventListener('click', () => {
      sfx.playClick();
      dismissIncidentCam();
    });

    rootEl.querySelector('#btn-close-pitlive').addEventListener('click', () => {
      sfx.playClick();
      const activePitCar = sim.cars.find(c => c.isPlayer && c.inPit && !ctxState.pitLiveDismissed.has(`${c.id}-${c.lastPitLap}`));
      if (activePitCar) ctxState.pitLiveDismissed.add(`${activePitCar.id}-${activePitCar.lastPitLap}`);
      const ov = rootEl.querySelector('#pitstop-live-overlay');
      if (ov) ov.style.display = 'none';
    });

    // View Mode toggle: 🏎️ 2D Scenic View <-> 🗺️ Tactical Overview Map
    const viewModeBtn = rootEl.querySelector('#btn-view-mode');
    const syncCamPills = () => {
      viewModeBtn.textContent = ctxState.viewMode === 'scenic2d' ? '🏎️實景' : '🗺️戰術';
      viewModeBtn.classList.toggle('active', ctxState.viewMode === 'scenic2d');
      rootEl.querySelectorAll('[data-cam]').forEach(x => {
        const key = x.dataset.cam;
        if (ctxState.viewMode === 'scenic2d') {
          x.classList.toggle('active', !ctxState.selectedCarId && ctxState.followTarget === key);
        } else {
          x.classList.toggle('active', (key === 'leader' && ctxState.camMode === 'overview') || ctxState.camMode === key);
        }
      });
    };

    viewModeBtn.addEventListener('click', () => {
      sfx.playClick();
      ctxState.viewMode = ctxState.viewMode === 'scenic2d' ? 'tactical' : 'scenic2d';
      ctxState.panX = 0;
      ctxState.panY = 0;
      if (ctxState.viewMode === 'tactical') {
        ctxState.camMode = 'overview';
        ctxState.manualZoom = 1.0;
      }
      syncCamPills();
    });

    // Camera target switcher (📺自動 / Car 1 / Car 2 / 👑領跑)
    rootEl.querySelectorAll('[data-cam]').forEach(b => {
      b.addEventListener('click', () => {
        sfx.playClick();
        dismissIncidentCam();
        const key = b.dataset.cam;
        ctxState.selectedCarId = null;
        ctxState.panX = 0;
        ctxState.panY = 0;
        ctxState.camSnapNeeded = true;
        if (key === 'auto') {
          ctxState.followTarget = 'auto';
          ctxState.autoDirectorTimer = 0; // immediately pick best live car!
          if (ctxState.viewMode !== 'scenic2d') {
            ctxState.viewMode = 'scenic2d';
          }
        } else if (ctxState.viewMode === 'scenic2d') {
          ctxState.followTarget = key;
        } else {
          ctxState.camMode = key === 'leader' ? 'overview' : key;
          if (ctxState.camMode === 'overview') ctxState.manualZoom = 1.0;
        }
        syncCamPills();
        updateTimingTowerUI();
      });
    });

    // Track Expand (Full-width 100%) + Zoom In/Out + Turn Numbers toggle
    const splitEl = rootEl.querySelector('#race-middle-split');
    const expandBtn = rootEl.querySelector('#btn-track-expand');
    expandBtn.addEventListener('click', () => {
      sfx.playClick();
      ctxState.trackExpanded = !ctxState.trackExpanded;
      splitEl.classList.toggle('track-expanded', ctxState.trackExpanded);
      expandBtn.classList.toggle('active', ctxState.trackExpanded);
      expandBtn.textContent = ctxState.trackExpanded ? '⛶還原' : '⛶放大';
    });

    rootEl.querySelector('#btn-zoom-in').addEventListener('click', () => {
      sfx.playClick();
      ctxState.manualZoom = Math.min(3.0, +(ctxState.manualZoom + 0.5).toFixed(2));
    });
    rootEl.querySelector('#btn-zoom-out').addEventListener('click', () => {
      sfx.playClick();
      ctxState.manualZoom = Math.max(1.0, +(ctxState.manualZoom - 0.5).toFixed(2));
      if (ctxState.manualZoom <= 1.0) {
        ctxState.panX = 0;
        ctxState.panY = 0;
      }
    });

    const turnsBtn = rootEl.querySelector('#btn-toggle-turns');
    turnsBtn.addEventListener('click', () => {
      sfx.playClick();
      ctxState.showTurns = !ctxState.showTurns;
      turnsBtn.classList.toggle('active', ctxState.showTurns);
    });

    // Touch / Mouse drag-to-pan when track is zoomed in!
    const canvasEl = rootEl.querySelector('#race-canvas');
    let dragging = false;
    let lastPtrX = 0;
    let lastPtrY = 0;
    const onPtrDown = (x, y) => {
      if (ctxState.camMode !== 'overview' || ctxState.manualZoom <= 1.02) return;
      dragging = true;
      lastPtrX = x;
      lastPtrY = y;
    };
    const onPtrMove = (x, y) => {
      if (!dragging) return;
      const dx = x - lastPtrX;
      const dy = y - lastPtrY;
      lastPtrX = x;
      lastPtrY = y;
      ctxState.panX = Math.max(-220, Math.min(220, ctxState.panX + dx));
      ctxState.panY = Math.max(-220, Math.min(220, ctxState.panY + dy));
    };
    canvasEl.addEventListener('pointerdown', e => {
      onPtrDown(e.clientX, e.clientY);
      if (dragging) canvasEl.setPointerCapture?.(e.pointerId);
    });
    canvasEl.addEventListener('pointermove', e => onPtrMove(e.clientX, e.clientY));
    canvasEl.addEventListener('pointerup', () => { dragging = false; });
    canvasEl.addEventListener('pointercancel', () => { dragging = false; });
    canvasEl.addEventListener('wheel', e => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.25 : -0.25;
      ctxState.manualZoom = Math.max(1.0, Math.min(3.0, +(ctxState.manualZoom + delta).toFixed(2)));
      if (ctxState.manualZoom <= 1.0) { ctxState.panX = 0; ctxState.panY = 0; }
    }, { passive: false });

    // Team Orders Swap button
    rootEl.querySelector('#btn-swap-cars').addEventListener('click', () => {
      if (sim.triggerTeamOrdersSwap()) sfx.playRadioChime();
    });

    // Toggle 3 vs 5 visible radio messages
    const radioLimitBtn = rootEl.querySelector('#btn-radio-limit');
    radioLimitBtn.addEventListener('click', () => {
      sfx.playClick();
      ctxState.radioLimit = ctxState.radioLimit === 3 ? 5 : 3;
      radioLimitBtn.textContent = `${ctxState.radioLimit}條`;
      radioLimitBtn.classList.toggle('active', ctxState.radioLimit === 5);
      updateRadioUI();
    });

    // Quick Pit button on Radio alert (opens BOX drawer for the car with lower tyre life or wrong tyre)
    rootEl.querySelector('#btn-quick-pit').addEventListener('click', () => {
      const alive = sim.cars.filter(c => c.isPlayer && !c.dnf && !c.inPit).sort((a, b) => a.tyreLife - b.tyreLife);
      if (alive[0]) openPitDrawer(alive[0].id);
    });

    // Event delegation for Dual Car Command Cards
    rootEl.querySelector('#live-dual-cards').addEventListener('click', e => {
      const planBtn = e.target.closest('[data-plan-car]');
      if (planBtn) {
        sfx.playClick();
        sim.cycleStrategyPlan(planBtn.dataset.planCar);
        updateHudUI();
        return;
      }
      const autoBtn = e.target.closest('[data-auto-car]');
      if (autoBtn) {
        sfx.playClick();
        sim.toggleAutoMode(autoBtn.dataset.autoCar);
        updateHudUI();
        return;
      }
      const paceBtn = e.target.closest('[data-pace]');
      if (paceBtn) {
        sfx.playClick();
        const cid = paceBtn.dataset.car;
        const cObj = sim.cars.find(x => x.id === cid);
        if (cObj?.autoMode) sim.setAutoMode(cid, false);
        sim.setPaceMode(cid, paceBtn.dataset.pace);
        updateHudUI();
        return;
      }
      const ersBtn = e.target.closest('[data-ers-car]');
      if (ersBtn) {
        sfx.playClick();
        const cid = ersBtn.dataset.ersCar;
        const cObj = sim.cars.find(x => x.id === cid);
        if (cObj?.autoMode) sim.setAutoMode(cid, false);
        sim.cycleErsMode(cid);
        updateHudUI();
        return;
      }
      const boxBtn = e.target.closest('[data-box-car]');
      if (boxBtn) {
        sfx.playClick();
        dismissIncidentCam();
        openPitDrawer(boxBtn.dataset.boxCar);
        return;
      }
      const focusHead = e.target.closest('[data-focus-car]');
      if (focusHead) {
        sfx.playClick();
        dismissIncidentCam();
        const cid = focusHead.dataset.focusCar;
        ctxState.selectedCarId = null;
        ctxState.camSnapNeeded = true;
        if (ctxState.viewMode === 'scenic2d') {
          ctxState.followTarget = cid;
        } else {
          ctxState.camMode = ctxState.camMode === cid ? 'overview' : cid;
        }
        syncCamPills();
        updateTimingTowerUI();
      }
    });

    // Event delegation for Left Timing Tower (persistent DOM rows -> ZERO swallowed taps/clicks!)
    rootEl.querySelector('#live-timing-tower').addEventListener('click', e => {
      if (e.target.closest('#btn-tt-gap-mode')) {
        sfx.playClick();
        ctxState.gapDisplayMode = ctxState.gapDisplayMode === 'interval' ? 'leader' : 'interval';
        updateTimingTowerUI();
        return;
      }
      const row = e.target.closest('[data-tt-car]');
      if (!row) return;
      sfx.playClick();
      dismissIncidentCam();
      const cid = row.dataset.ttCar;
      ctxState.selectedCarId = ctxState.selectedCarId === cid ? null : cid;
      ctxState.camSnapNeeded = true;
      if (ctxState.selectedCarId) {
        ctxState.panX = 0;
        ctxState.panY = 0;
        if (ctxState.viewMode === 'tactical') {
          ctxState.camMode = cid;
        }
      } else if (ctxState.viewMode === 'tactical') {
        ctxState.camMode = 'overview';
      }
      syncCamPills();
      updateTimingTowerUI();
    });

    // Run authentic 5-red-lights-out sequence (~2.2s snappy sequence)
    runStartLightsSequence(() => {
      if (ctxState.destroyed) return;
      ctxState.startSequenceDone = true;
      ctxState.paused = false;
      updateSpeedButtonsUI();
    });

    // Start 60fps Canvas & Simulation loop
    const canvas = rootEl.querySelector('#race-canvas');
    const ctx2d = canvas.getContext('2d');
    let lastTs = performance.now();
    let ttAccum = 0;
    let uiAccum = 0;
    let pitAnimAccum = 0;
    let lastOrderSig = '';

    // Generate ambient raindrop particles
    const raindrops = Array.from({ length: 48 }, () => ({
      x: Math.random(), y: Math.random(), len: 0.03 + Math.random() * 0.04, spd: 0.9 + Math.random() * 0.6
    }));

    function frame(now) {
      if (ctxState.destroyed) return;
      const dtReal = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (!ctxState.paused && !sim.finished) {
        // Calibrated for smooth, cinematic 2.5D scenic viewing:
        // 1x = 4.5 race-sec/real-sec (~18s per lap), 2x = 9, 4x = 18, 8x = 36 (~2.3s/lap fast-forward!)
        const dtRace = dtReal * 4.5 * ctxState.speed;
        const subSteps = ctxState.speed >= 8 ? 5 : ctxState.speed >= 4 ? 3 : 1;
        for (let s = 0; s < subSteps; s++) {
          sim.step(dtRace / subSteps);
        }
      }

      // Tick Live Incident Cutaway countdown in real-time (plays smoothly even during Auto-Pause!)
      if (ctxState.incidentCam) {
        ctxState.incidentCam.timer -= dtReal;
        const barEl = rootEl.querySelector('#inc-timer-bar');
        if (barEl) {
          barEl.style.width = `${Math.max(0, (ctxState.incidentCam.timer / ctxState.incidentCam.maxTimer) * 100)}%`;
        }
        if (ctxState.incidentCam.timer <= 0) {
          dismissIncidentCam();
        }
      }

      // TV Auto-Director: when 📺自動 is active, automatically cuts to pitting player cars, close battles, or cycles cars!
      if (ctxState.viewMode === 'scenic2d' && ctxState.followTarget === 'auto' && !ctxState.selectedCarId && !ctxState.incidentCam) {
        updateAutoDirectorTarget(dtReal);
      }

      if (ctxState.incidentCam && ctxState.incidentCam.timer > 0) {
        cutawayRenderer.render(canvas, ctx2d, ctxState.incidentCam, dtReal, now / 1000);
      } else if (ctxState.viewMode === 'scenic2d') {
        scenicRenderer.render(canvas, ctx2d, ctxState, dtReal, now / 1000);
      } else {
        drawLiveTrackCanvas(canvas, ctx2d, sim, ctxState, raindrops, dtReal, now / 1000);
      }

      // Zero-lag in-place Timing Tower sync (~20Hz + instant flush whenever any car overtakes/pits/DNFs!)
      ttAccum += dtReal;
      const orderSig = sim.cars.map(c => `${c.id}${c.inPit ? 'P' : c.dnf ? 'D' : ''}`).join(',');
      if (ttAccum >= 0.05 || orderSig !== lastOrderSig) {
        ttAccum = 0;
        lastOrderSig = orderSig;
        updateTimingTowerUI();
      }

      uiAccum += dtReal;
      if (uiAccum >= 0.14) {
        uiAccum = 0;
        updateHudUI();
      }

      pitAnimAccum += dtReal;
      if (pitAnimAccum >= 0.085) {
        pitAnimAccum = 0;
        updatePitStopLiveUI(now / 1000);
      }

      ctxState.rafId = requestAnimationFrame(frame);
    }

    updateTimingTowerUI();
    updateHudUI();
    updateRadioUI();
    updateSpeedButtonsUI();
    ctxState.rafId = requestAnimationFrame(frame);
  }

  function runStartLightsSequence(onGo) {
    const overlay = rootContainer.querySelector('#start-lights-overlay');
    const caption = rootContainer.querySelector('#lights-caption');
    for (let i = 0; i < 5; i++) {
      setTimeout(() => {
        if (ctxState.destroyed) return;
        const pod = rootContainer.querySelector(`#lp-${i}`);
        if (pod) pod.classList.add('on');
        sfx.playStartLight(false);
      }, 300 + i * 320);
    }
    setTimeout(() => {
      if (ctxState.destroyed) return;
      for (let i = 0; i < 5; i++) {
        const pod = rootContainer.querySelector(`#lp-${i}`);
        if (pod) { pod.classList.remove('on'); pod.classList.add('go'); }
      }
      if (caption) {
        caption.textContent = 'LIGHTS OUT AND AWAY WE GO! 🏁';
        caption.style.color = '#22e584';
      }
      sfx.playStartLight(true);
      setTimeout(() => {
        if (overlay) overlay.remove();
        onGo();
      }, 420);
    }, 2050);
  }

  function updatePitStopLiveUI(timeSec) {
    const ov = rootContainer.querySelector('#pitstop-live-overlay');
    const sim = ctxState.sim;
    if (!ov || !sim) return;
    if ((ctxState.incidentCam && ctxState.incidentCam.timer > 0) || ctxState.pitDrawerCarId) {
      ov.style.display = 'none';
      return;
    }
    const pitCar = sim.cars.find(c => c.isPlayer && c.inPit && !ctxState.pitLiveDismissed.has(`${c.id}-${c.lastPitLap}`));
    if (!pitCar) {
      ov.style.display = 'none';
      return;
    }
    ov.style.display = 'flex';
    const frac = Math.max(0, Math.min(1, 1 - (pitCar.pitTimer / Math.max(0.1, pitCar.pitTotalDuration || 18))));
    const statTotal = pitCar.pitStationarySec || 2.5;
    const stopWatch = frac < 0.20 ? 0 : frac > 0.78 ? statTotal : ((frac - 0.20) / 0.58) * statTotal;
    const tEl = ov.querySelector('#pitstop-live-title');
    const sEl = ov.querySelector('#pitstop-live-timer');
    const svgEl = ov.querySelector('#pitstop-live-svg');
    if (tEl) tEl.textContent = `🔧 ${pitCar.code} 進站換胎直擊`;
    if (sEl) sEl.textContent = `${stopWatch.toFixed(1)}s`;
    if (svgEl) svgEl.innerHTML = renderLivePitStopSVG(pitCar, frac, timeSec);
  }

  function updateIncidentOverlayUI() {
    const ov = rootContainer.querySelector('#incident-cutaway-overlay');
    const vp = rootContainer.querySelector('.track-viewport');
    if (!ov) return;
    const inc = ctxState.incidentCam;
    if (!inc || inc.timer <= 0) {
      ov.style.display = 'none';
      vp?.classList.remove('incident-active');
      return;
    }
    ov.style.display = 'flex';
    vp?.classList.add('incident-active');
    const bEl = ov.querySelector('#inc-live-badge');
    const iEl = ov.querySelector('#inc-icon');
    const tEl = ov.querySelector('#inc-title');
    const sEl = ov.querySelector('#inc-sub');
    const barEl = ov.querySelector('#inc-timer-bar');
    if (bEl) bEl.textContent = `🔴 LIVE・${inc.badge || '現場特寫'}`;
    if (iEl) iEl.textContent = inc.icon || '💥';
    if (tEl) tEl.textContent = inc.title || '賽道突發意外';
    if (sEl) sEl.textContent = inc.subtitle || '';
    if (barEl) barEl.style.width = `${Math.max(0, (inc.timer / inc.maxTimer) * 100)}%`;
  }

  function updateSpeedButtonsUI() {
    const rootEl = rootContainer.querySelector('#live-race-root');
    if (!rootEl) return;
    const pBtn = rootEl.querySelector('#btn-pause');
    pBtn.textContent = ctxState.paused ? '▶' : '⏸';
    pBtn.classList.toggle('active', ctxState.paused);
    rootEl.querySelectorAll('[data-spd]').forEach(b => {
      b.classList.toggle('active', !ctxState.paused && Number(b.dataset.spd) === ctxState.speed);
    });
    rootEl.querySelector('#btn-autopause').classList.toggle('toggle-on', ctxState.autoPauseEvent);
  }

  function updateRadioUI() {
    const panel = rootContainer.querySelector('#live-radio-panel');
    const feedEl = rootContainer.querySelector('#live-radio-feed');
    const quickBtn = rootContainer.querySelector('#btn-quick-pit');
    const sim = ctxState.sim;
    if (!panel || !feedEl || !sim) return;

    const latest = sim.radioLog[0] || ctxState.lastRadio;
    panel.classList.toggle('alert', latest?.level === 'alert');
    quickBtn.style.display = latest?.quickAction ? 'inline-flex' : 'none';

    const limit = ctxState.radioLimit || 3;
    const list = sim.radioLog.slice(0, limit);
    feedEl.classList.toggle('expanded', limit === 5);
    feedEl.innerHTML = list.map((item, idx) => `
      <div class="radio-item ${item.level || 'info'} ${idx === 0 ? 'latest' : ''}">
        <span class="radio-lap mono">L${item.lap}</span>
        <span class="radio-text">${item.text}</span>
      </div>
    `).join('');
  }

  function updateAutoDirectorTarget(dtReal) {
    const sim = ctxState.sim;
    if (!sim) return;
    const alive = sim.cars.filter(c => !c.dnf);
    if (!alive.length) return;

    // Immediate cut if a player car enters the pit lane!
    const pittingPlayer = alive.find(c => c.isPlayer && c.inPit);
    if (pittingPlayer) {
      if (ctxState.autoDirectorCarId !== pittingPlayer.id) {
        ctxState.autoDirectorCarId = pittingPlayer.id;
        ctxState.camSnapNeeded = true;
      }
      ctxState.autoDirectorTimer = 4.5;
      return;
    }

    const curStillAlive = alive.some(c => c.id === ctxState.autoDirectorCarId);
    ctxState.autoDirectorTimer -= dtReal;
    if (curStillAlive && ctxState.autoDirectorTimer > 0) return;

    // Score each candidate for broadcast drama (player battles > top-10 overtakes > cycling player cars & leader)
    const pAlive = alive.filter(c => c.isPlayer);
    const pBattle = pAlive.find(c => c.gapAhead > 0 && c.gapAhead < 0.95 && c.id !== ctxState.autoDirectorCarId)
      || pAlive.find(c => c.gapAhead > 0 && c.gapAhead < 0.95);
    const topBattle = alive.slice(1, 10)
      .filter(c => !c.inPit && c.gapAhead > 0 && c.gapAhead < 0.65 && c.id !== ctxState.autoDirectorCarId)
      .sort((a, b) => a.gapAhead - b.gapAhead)[0];

    let nextCar = null;
    if (pBattle) {
      nextCar = pBattle;
    } else if (topBattle && Math.random() < 0.55) {
      nextCar = topBattle;
    } else {
      // Smoothly cycle through Player Car 1 -> Player Car 2 -> Race Leader
      const cyclePool = [...pAlive, alive[0]].filter((c, i, arr) => c && arr.findIndex(x => x.id === c.id) === i);
      const curIdx = cyclePool.findIndex(c => c.id === ctxState.autoDirectorCarId);
      nextCar = cyclePool[(curIdx + 1) % cyclePool.length] || alive[0];
    }

    if (nextCar && nextCar.id !== ctxState.autoDirectorCarId) {
      ctxState.autoDirectorCarId = nextCar.id;
      ctxState.camSnapNeeded = true;
    }
    ctxState.autoDirectorTimer = 7.5;
  }

  // Persistent DOM-node cache for Timing Tower so real human clicks/taps are NEVER swallowed by innerHTML rebuilds!
  let ttDomCache = null;

  function ensureTimingTowerDOM(tower, sim) {
    if (ttDomCache && ttDomCache.tower === tower) return ttDomCache;
    tower.innerHTML = `
      <div class="tt-header">
        <span class="mono" style="width:16px; text-align:right;">P</span>
        <span style="flex:1; padding-left:4px;">車手</span>
        <button type="button" class="tt-mode-btn mono" id="btn-tt-gap-mode" title="點擊切換：INT 前車間隔 / LDR 落後領跑">INT⇄</button>
        <span style="width:19px; text-align:center;" title="外圈代表即時輪胎剩餘壽命">🛞</span>
      </div>
      <div class="tt-scout-bar" id="tt-scout-bar" style="display:none;">
        <span class="mono js-sc-code" style="font-weight:900; color:#fff;"></span>
        <span class="mono js-sc-life" style="font-weight:800;"></span>
        <span class="mono js-sc-delta" style="font-weight:900;"></span>
      </div>
      <div class="tt-rows-wrap" id="tt-rows-wrap"></div>
    `;
    const rowsWrap = tower.querySelector('#tt-rows-wrap');
    const rowMap = new Map();
    for (const c of sim.cars) {
      const row = document.createElement('div');
      row.className = 'tt-row';
      row.dataset.ttCar = c.id;
      row.innerHTML = `
        <span class="tt-pos mono"></span>
        <span class="tt-bar"></span>
        <span class="tt-code mono"></span>
        <span class="tt-pen-tag" style="display:none;"></span>
        <span class="tt-gap mono"></span>
        <span class="tyre-ring"><span class="tyre-ring-core"></span></span>
      `;
      rowsWrap.appendChild(row);
      rowMap.set(c.id, {
        el: row,
        posEl: row.querySelector('.tt-pos'),
        barEl: row.querySelector('.tt-bar'),
        codeEl: row.querySelector('.tt-code'),
        penEl: row.querySelector('.tt-pen-tag'),
        gapEl: row.querySelector('.tt-gap'),
        ringEl: row.querySelector('.tyre-ring'),
        coreEl: row.querySelector('.tyre-ring-core')
      });
    }
    ttDomCache = {
      tower,
      modeBtn: tower.querySelector('#btn-tt-gap-mode'),
      scoutBar: tower.querySelector('#tt-scout-bar'),
      scCode: tower.querySelector('.js-sc-code'),
      scLife: tower.querySelector('.js-sc-life'),
      scDelta: tower.querySelector('.js-sc-delta'),
      rowsWrap,
      rowMap,
      lastRenderedOrder: ''
    };
    return ttDomCache;
  }

  function updateTimingTowerUI() {
    const tower = rootContainer.querySelector('#live-timing-tower');
    const sim = ctxState.sim;
    if (!tower || !sim) return;

    const cache = ensureTimingTowerDOM(tower, sim);
    const isLeaderMode = ctxState.gapDisplayMode === 'leader';
    const modeLabel = isLeaderMode ? 'LDR⇄' : 'INT⇄';
    if (cache.modeBtn.textContent !== modeLabel) cache.modeBtn.textContent = modeLabel;

    // Update Rival Tyre Scout Bar in-place
    const selCar = ctxState.selectedCarId ? sim.cars.find(x => x.id === ctxState.selectedCarId) : null;
    if (selCar && !selCar.dnf) {
      const fx = getTyrePaceEffect(selCar.tyre, selCar.tyreLife);
      const lifePct = Math.round(selCar.tyreLife);
      const sign = fx.totalDelta > 0 ? '+' : '';
      const toneCol = fx.stateTone === 'fresh' ? '#00e5ff' : fx.stateTone === 'cliff' ? '#ff4d6d' : fx.stateTone === 'worn' ? '#ffd43b' : '#22e584';
      cache.scoutBar.style.display = 'flex';
      cache.scCode.textContent = selCar.code;
      cache.scLife.textContent = `${selCar.tyre} ${lifePct}%`;
      cache.scLife.style.color = toneCol;
      cache.scDelta.textContent = `${sign}${fx.totalDelta.toFixed(1)}s`;
      cache.scDelta.style.color = toneCol;
    } else {
      cache.scoutBar.style.display = 'none';
    }

    // Re-order existing row elements ONLY when standings order actually changes!
    const orderKey = sim.cars.map(c => c.id).join(',');
    if (cache.lastRenderedOrder !== orderKey) {
      cache.lastRenderedOrder = orderKey;
      for (const c of sim.cars) {
        const refs = cache.rowMap.get(c.id);
        if (refs) cache.rowsWrap.appendChild(refs.el);
      }
    }

    // Update every row's values in-place (zero DOM destruction!)
    for (const c of sim.cars) {
      const refs = cache.rowMap.get(c.id);
      if (!refs) continue;

      const isFollowedByAuto = ctxState.followTarget === 'auto' && !ctxState.selectedCarId && ctxState.autoDirectorCarId === c.id;
      const cls = `tt-row${c.isPlayer ? ' is-player' : ''}${ctxState.selectedCarId === c.id ? ' is-selected' : ''}${isFollowedByAuto ? ' is-auto-cam' : ''}${c.dnf ? ' is-dnf' : ''}`;
      if (refs.el.className !== cls) refs.el.className = cls;

      const posStr = String(c.pos);
      if (refs.posEl.textContent !== posStr) refs.posEl.textContent = posStr;
      refs.barEl.style.background = c.colors.primary;
      if (refs.codeEl.textContent !== c.code) refs.codeEl.textContent = c.code;

      if (c.unservedPenaltySec > 0) {
        refs.penEl.style.display = 'inline';
        refs.penEl.textContent = `+${c.unservedPenaltySec}s`;
      } else if (refs.penEl.style.display !== 'none') {
        refs.penEl.style.display = 'none';
      }

      if (c.dnf) {
        refs.gapEl.textContent = 'OUT';
        refs.gapEl.classList.remove('tt-pit-tag');
      } else if (c.inPit) {
        refs.gapEl.textContent = 'PIT';
        refs.gapEl.classList.add('tt-pit-tag');
      } else {
        refs.gapEl.classList.remove('tt-pit-tag');
        let gapStr;
        if (c.pos === 1) gapStr = 'LDR';
        else if (isLeaderMode) gapStr = c.lapsDown >= 1 ? `+${c.lapsDown}L` : `+${c.gapToLeader.toFixed(1)}`;
        else gapStr = c.lapsBehindAhead >= 1 ? `+${c.lapsBehindAhead}L` : `+${c.gapAhead.toFixed(1)}`;
        if (refs.gapEl.textContent !== gapStr) refs.gapEl.textContent = gapStr;
      }

      const life = Math.max(0, Math.min(100, c.tyreLife || 0));
      const wearDeg = `${Math.round(life * 3.6)}deg`;
      const ringCol = life >= 84 ? '#00e5ff' : life >= 52 ? '#22e584' : life >= 32 ? '#f59e0b' : '#ff1e3c';
      const ringCls = `tyre-ring tyre-c-${c.tyre}${life < 32 ? ' is-cliff' : life >= 84 ? ' is-fresh' : ''}`;
      if (refs.ringEl.className !== ringCls) refs.ringEl.className = ringCls;
      refs.ringEl.style.setProperty('--wear-deg', wearDeg);
      refs.ringEl.style.setProperty('--ring-col', ringCol);
      refs.ringEl.title = `${c.code} ${TYRE_SPECS[c.tyre]?.name || c.tyre} 剩餘 ${Math.round(life)}%`;
      if (refs.coreEl.textContent !== c.tyre) refs.coreEl.textContent = c.tyre;
    }
  }

  function updateHudUI() {
    const sim = ctxState.sim;
    const rootEl = rootContainer.querySelector('#live-race-root');
    if (!sim || !rootEl) return;

    // Top Lap & Weather
    const lapEl = rootEl.querySelector('#live-lap');
    const wEl = rootEl.querySelector('#live-weather');
    const wInfo = WEATHER_STATES[sim.weatherId];
    lapEl.textContent = `LAP ${sim.getLeaderLap()}/${sim.totalLaps}`;
    wEl.textContent = `${wInfo.icon} 濕${Math.round(sim.wetness)}%`;

    // Flag Banner
    const fb = rootEl.querySelector('#live-flag-banner');
    const ft = rootEl.querySelector('#live-flag-text');
    const fs = rootEl.querySelector('#live-flag-sub');
    fb.className = `flag-banner flag-${sim.flag}`;
    if (sim.flag === 'GREEN') {
      ft.textContent = sim.trackEffect ? `${sim.trackEffect.label} — 留意抓地力` : '🟢 GREEN — 全速競速';
      fs.textContent = sim.wetness >= 22 ? '濕地賽道' : 'DRS 開放';
    } else if (sim.flag === 'YELLOW') {
      ft.textContent = `🟡 黃旗 — ${sim.flagReason}`;
      fs.textContent = '禁止超車';
    } else if (sim.flag === 'VSC') {
      ft.textContent = `🟠 VSC — ${sim.flagReason}`;
      fs.textContent = '進站損耗 -35%';
    } else if (sim.flag === 'SC') {
      ft.textContent = `🚨 安全車 — ${sim.flagReason}`;
      fs.textContent = '進站損耗 -50%';
    } else if (sim.flag === 'RED') {
      ft.textContent = `🚩 紅旗暫停 — ${sim.flagReason}`;
      fs.textContent = '全員返站・免費換胎';
    } else {
      ft.textContent = '🏁 CHECKERED FLAG 方格旗！';
      fs.textContent = '完賽衝線';
    }

    // Mini upcoming weather preview inside track viewport
    const mf = rootEl.querySelector('#live-mini-forecast');
    const nextIdx = Math.min(3, sim.currentPhaseIdx + 1);
    const nextW = WEATHER_STATES[weekendWeather.phases[nextIdx]];
    const nextLap = weekendWeather.phaseLaps[nextIdx];
    mf.innerHTML = `
      <span>目前 ${wInfo.icon}${wInfo.label}</span>
      <span class="text-cyan">${nextIdx > sim.currentPhaseIdx ? `L${nextLap}預報 ${nextW.icon}${nextW.label}` : '已進入尾段天氣'}</span>
    `;

    // Swap button visibility
    const swapBtn = rootEl.querySelector('#btn-swap-cars');
    swapBtn.style.display = sim.canSwapPlayerCars() ? 'inline-flex' : 'none';

    // Update each player car command card in-place
    const pCars = sim.cars.filter(c => c.isPlayer);
    for (const c of pCars) {
      const card = rootEl.querySelector(`#cmd-card-${c.id}`);
      if (!card) continue;
      card.classList.toggle('pit-queued', c.pitQueued || c.inPit);
      card.classList.toggle('tyre-critical', !c.dnf && c.tyreLife < 26);
      card.classList.toggle('auto-active', Boolean(c.autoMode));

      const planBtn = card.querySelector('[data-plan-car]');
      if (planBtn) {
        const pm = PIT_STRATEGY_PLANS.find(p => p.id === c.strategyPlan) || PIT_STRATEGY_PLANS[0];
        planBtn.textContent = pm.short;
        planBtn.title = `策略指示：${pm.name}（點擊切換 1停／2停／UC／SC）`;
        planBtn.classList.toggle('active', Boolean(c.autoMode));
      }

      const autoBtn = card.querySelector('[data-auto-car]');
      if (autoBtn) {
        autoBtn.classList.toggle('active', Boolean(c.autoMode));
        autoBtn.textContent = c.autoMode ? '🤖自動' : '🎮手動';
      }

      card.querySelector('.js-pos').textContent = c.dnf ? 'DNF' : `P${c.pos}`;
      const statusExtra = c.unservedPenaltySec > 0
        ? `⚖️罰+${c.unservedPenaltySec}s`
        : c.wingDamaged
          ? '🔧鼻翼受損'
          : null;
      card.querySelector('.js-gap').textContent = c.dnf
        ? (c.dnfReason || '退賽')
        : statusExtra
          ? statusExtra
          : c.inPit
            ? '進站換胎中'
            : c.pos === 1
              ? '領跑'
              : `前 +${c.gapAhead.toFixed(1)}s`;
      const td = card.querySelector('.js-tyre-dot');
      if (td) {
        td.className = `tyre-dot sm tyre-${c.tyre} js-tyre-dot`;
        td.textContent = c.tyre;
      }

      const lifePct = Math.round(c.tyreLife);
      const tyreFx = getTyrePaceEffect(c.tyre, c.tyreLife);
      card.querySelector('.js-tyre-pct').textContent = `${lifePct}%`;
      const deltaEl = card.querySelector('.js-tyre-delta');
      if (deltaEl) {
        const sign = tyreFx.totalDelta > 0 ? '+' : '';
        deltaEl.textContent = tyreFx.stateTone === 'fresh'
          ? `⚡${sign}${tyreFx.totalDelta.toFixed(1)}s`
          : tyreFx.stateTone === 'cliff'
            ? `🔥${sign}${tyreFx.totalDelta.toFixed(1)}s`
            : `${sign}${tyreFx.totalDelta.toFixed(1)}s`;
        deltaEl.style.color = tyreFx.stateTone === 'fresh' ? '#00e5ff'
          : tyreFx.stateTone === 'cliff' ? '#ff4d6d'
            : tyreFx.stateTone === 'worn' ? '#ffd43b'
              : '#94a3b8';
      }
      const bar = card.querySelector('.js-tyre-bar');
      bar.style.width = `${lifePct}%`;
      bar.style.background = lifePct < 32 ? '#ff1e3c' : lifePct < 52 ? '#ffd43b' : '#22e584';

      // Pace buttons
      card.querySelectorAll('[data-pace]').forEach(b => {
        b.className = 'pace-btn' + (c.paceMode === b.dataset.pace ? ` active-${c.paceMode}` : '');
      });

      // ERS button
      const ersBtn = card.querySelector('[data-ers-car]');
      ersBtn.className = `ers-btn ${c.ersMode === 'overtake' ? 'ers-overtake' : c.ersMode === 'harvest' ? 'ers-harvest' : ''}`;
      card.querySelector('.js-ers-lbl').textContent = c.ersMode === 'overtake' ? '⚡爆發' : c.ersMode === 'harvest' ? '🔋充電' : '⚡均衡';
      card.querySelector('.js-ers-pct').textContent = `${Math.round(c.ers)}%`;
      card.querySelector('.js-ers-bar').style.width = `${Math.round(c.ers)}%`;

      // BOX button
      const boxBtn = card.querySelector('[data-box-car]');
      boxBtn.classList.toggle('queued', c.pitQueued);
      boxBtn.innerHTML = c.inPit
        ? `<span>換胎</span><span class="mono">${Math.max(0, c.pitTimer).toFixed(0)}s</span>`
        : c.pitQueued
          ? `<span>已預約</span><span>→ ${c.pitNextTyre}</span>`
          : `<span>🔧</span><span>BOX</span>`;
    }
  }

  // Open FIA RED FLAG Pit Lane Free Tyre Change & Standing Restart Modal!
  function openRedFlagModal(reason) {
    const sim = ctxState.sim;
    if (!sim || sim.flag !== 'RED' || ctxState.redFlagModalOpen) return;
    ctxState.redFlagModalOpen = true;
    ctxState.paused = true;
    updateSpeedButtonsUI();

    const alivePlayerCars = sim.cars.filter(c => c.isPlayer && !c.dnf && !c.finishedRace).sort((a, b) => a.playerSlot - b.playerSlot);
    const lapsLeft = Math.max(1, sim.totalLaps - sim.getLeaderLap());
    const recTyre = sim.wetness >= 60 ? 'W' : sim.wetness >= 22 ? 'I' : (lapsLeft <= 9 ? 'S' : lapsLeft <= 17 ? 'M' : 'H');
    const choices = {};
    alivePlayerCars.forEach(c => { choices[c.id] = recTyre; });

    const renderCarRow = (c) => `
      <div class="card" style="background:#0e1420; border:1px solid var(--border-hi); padding:9px;">
        <div class="row-between" style="margin-bottom:6px;">
          <div class="row" style="gap:6px;">
            ${renderChibiDriverPortraitSVG(c.driver, { size: 34, showNumber: true, suitColor: state.playerTeam.colors.primary })}
            <div>
              <div style="font-size:13px; font-weight:900;">P${c.pos} ${c.zhName} (${c.code})</div>
              <div class="text-dim">目前 ${TYRE_SPECS[c.tyre].name} (${Math.round(c.tyreLife)}%)</div>
            </div>
          </div>
          <span class="badge badge-green">✨ 免費換胎</span>
        </div>
        <div style="display:grid; grid-template-columns:repeat(6,1fr); gap:4px;" data-rf-car="${c.id}">
          ${['KEEP', 'S', 'M', 'H', 'I', 'W'].map(code => {
            const active = choices[c.id] === code;
            return `
              <button data-rf-pick="${code}" data-rf-driver="${c.id}"
                style="background:${active ? 'rgba(0,229,255,0.22)' : '#141c2c'}; border:1.5px solid ${active ? '#00e5ff' : 'var(--border-hi)'}; border-radius:9px; padding:6px 2px; color:#fff; cursor:pointer; display:flex; flex-direction:column; align-items:center; gap:2px; font-size:9.5px; font-weight:800;">
                ${code === 'KEEP' ? '<span style="font-size:12px;">🔒</span><span>續用</span>' : `<span class="tyre-dot sm tyre-${code}">${code}</span><span>${code === 'S' ? '軟' : code === 'M' ? '中' : code === 'H' ? '硬' : code === 'I' ? '半雨' : '全雨'}</span>`}
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;

    const modalHtml = `
      <div class="col" style="gap:10px;">
        <div class="row-between">
          <div>
            <div style="font-size:16px; font-weight:900; color:#ff4d6d;">🚩 FIA 紅旗暫停比賽（RED FLAG）</div>
            <div class="text-dim">${reason || '賽道嚴重事故或暴雨阻塞'}・剩餘 ${lapsLeft} 圈</div>
          </div>
        </div>
        <div class="card" style="background:rgba(217,4,41,0.16); border:1px solid rgba(255,30,60,0.55); padding:8px 10px; font-size:11px; line-height:1.45;">
          <strong>FIA 紅旗規則：</strong>全體車手已返回維修區等待清理賽道。受損前鼻翼已免費修復，你現在可為車手<strong>免費更換全新輪胎且不損失任何排名</strong>，確認後將進行靜態發車（Standing Restart）！
        </div>
        ${alivePlayerCars.length
          ? alivePlayerCars.map(renderCarRow).join('')
          : '<div class="text-dim" style="text-align:center; padding:8px;">本隊兩車皆已退賽，點擊下方繼續觀賽。</div>'}
        <button id="btn-redflag-restart" class="btn btn-primary btn-block" style="padding:11px; font-size:14px;">
          🚦 確認策略・紅旗靜態發車重啟！
        </button>
      </div>
    `;

    actions.openModal(modalHtml, { centered: true }, () => {
      // If user dismisses backdrop, still safely resume so race never deadlocks!
      if (ctxState.redFlagModalOpen) {
        ctxState.redFlagModalOpen = false;
        sim.resumeFromRedFlag(choices);
        ctxState.paused = false;
        restorePreferredSpeed();
        updateSpeedButtonsUI();
        updateHudUI();
      }
    });

    const modalRoot = document.getElementById('modal-root');
    modalRoot.querySelectorAll('[data-rf-pick]').forEach(btn => {
      btn.addEventListener('click', () => {
        sfx.playClick();
        const drvId = btn.dataset.rfDriver;
        const code = btn.dataset.rfPick;
        choices[drvId] = code;
        modalRoot.querySelectorAll(`[data-rf-driver="${drvId}"]`).forEach(b => {
          const on = b.dataset.rfPick === code;
          b.style.background = on ? 'rgba(0,229,255,0.22)' : '#141c2c';
          b.style.borderColor = on ? '#00e5ff' : 'var(--border-hi)';
        });
      });
    });

    modalRoot.querySelector('#btn-redflag-restart')?.addEventListener('click', () => {
      sfx.playStartLight(true);
      ctxState.redFlagModalOpen = false;
      actions.closeModal();
      sim.resumeFromRedFlag(choices);
      ctxState.paused = false;
      restorePreferredSpeed();
      updateSpeedButtonsUI();
      updateHudUI();
      updateTimingTowerUI();
    });
  }

  // Open BOX Pit Drawer + Display Pit Window Ghost on live Track!
  function openPitDrawer(carId) {
    const sim = ctxState.sim;
    const car = sim?.cars.find(c => c.id === carId);
    if (!car || car.dnf || car.inPit || car.finishedRace) return;

    ctxState.pitDrawerCarId = carId;
    const wasPaused = ctxState.paused;
    // Gently drop to 1x if fast so player can inspect ghost rejoin calmly
    if (ctxState.speed > 1 && !ctxState.paused) {
      ctxState.speed = 1;
      updateSpeedButtonsUI();
    }

    const pred = sim.predictPitRejoin(carId);
    const lapsLeft = Math.max(1, sim.totalLaps - car.lap);
    const needsSecondDry = !sim.wetRaceOccurred && !car.usedWetTyre && car.usedDryCompounds.length < 2;
    const curTyreFx = getTyrePaceEffect(car.tyre, car.tyreLife);

    const modalHtml = `
      <div class="col" style="gap:9px;">
        <div class="row-between">
          <div class="row">
            ${renderChibiDriverPortraitSVG(car.driver, { size: 40, showNumber: true, suitColor: state.playerTeam.colors.primary })}
            <div>
              <div style="font-size:15px; font-weight:900;">🔧 ${car.zhName} (${car.code}) 進站換胎策略</div>
              <div class="text-dim">目前 P${car.pos}・剩餘 ${lapsLeft} 圈・${TYRE_SPECS[car.tyre].name} ${Math.round(car.tyreLife)}% (<strong style="color:${curTyreFx.totalDelta > 0.5 ? '#ff6b81' : '#00e5ff'};">${curTyreFx.totalDelta > 0 ? '+' : ''}${curTyreFx.totalDelta.toFixed(1)}s/圈</strong>)</div>
            </div>
          </div>
          <button class="icon-btn" id="pit-close">✕</button>
        </div>

        <!-- Pit Window Rejoin Prediction Card -->
        <div class="card" style="background:#0e1420; border:1px solid ${pred.isDiscounted ? '#ffd43b' : '#00e5ff'}; padding:9px;">
          <div class="row-between">
            <div>
              <div class="text-dim">本圈進站損耗</div>
              <div class="mono" style="font-size:16px; font-weight:900; color:${pred.isDiscounted ? '#ffd43b' : '#fff'};">
                ~${pred.effectiveLossSec}s ${pred.flagBonusLabel ? `<span class="badge badge-gold">${pred.flagBonusLabel}</span>` : ''}
              </div>
            </div>
            <div style="text-align:right;">
              <div class="text-dim">預計出站名次（賽道已標示幽靈落點）</div>
              <div class="mono" style="font-size:17px; font-weight:900; color:#00e5ff;">P${pred.predictedPos}</div>
            </div>
          </div>
          <div class="row-between text-dim" style="margin-top:5px;">
            <span>出站前車：${pred.carAhead ? `${pred.carAhead.code} (+${pred.gapToAheadSec}s)` : '領跑乾淨空氣！'}</span>
            <span class="badge ${pred.inTraffic ? 'badge-red' : 'badge-green'}">${pred.inTraffic ? '⚠️ 車流阻擋風險' : '✨ 乾淨空氣 (利 Undercut)'}</span>
          </div>
          ${pred.doubleStack ? `<div class="badge badge-red" style="margin-top:6px; width:100%; justify-content:center; padding:5px;">⚠️ 警告：隊友已預約進站，同圈進站將觸發 Double-Stack 排隊 +3.6s！</div>` : ''}
          ${pred.unservedPenaltySec > 0 ? `<div class="badge badge-gold" style="margin-top:5px; width:100%; justify-content:center; padding:4px;">⚖️ 本次進站將一併執行 FIA 罰停 +${pred.unservedPenaltySec}s</div>` : ''}
          ${pred.wingDamaged ? `<div class="badge badge-red" style="margin-top:5px; width:100%; justify-content:center; padding:4px;">🔧 將同步修復受損前鼻翼（+4.5s）</div>` : ''}
          ${needsSecondDry ? `<div class="text-gold" style="font-size:10.5px; margin-top:5px;">📌 乾地規則：尚未滿足 2 種乾胎，建議換裝與「${car.usedDryCompounds[0]}」不同之乾胎！</div>` : ''}
        </div>

        <!-- 5 Tyre Choices -->
        <div style="display:grid; grid-template-columns:repeat(5,1fr); gap:6px;">
          ${['S', 'M', 'H', 'I', 'W'].map(code => {
            const est = estimateTyreLaps(code, circuit, state.playerTeam.stats.tyreCare, car.driver.tyreMgmt);
            const freshFx = getTyrePaceEffect(code, 100);
            const gainSec = +(freshFx.totalDelta - curTyreFx.totalDelta).toFixed(1);
            const gainTxt = `${gainSec > 0 ? '+' : ''}${gainSec.toFixed(1)}s`;
            const recommended = (sim.wetness >= 62 && code === 'W') ||
              (sim.wetness >= 22 && sim.wetness < 62 && code === 'I') ||
              (sim.wetness < 22 && ((lapsLeft <= 9 && code === 'S') || (lapsLeft > 9 && lapsLeft <= 17 && code === 'M') || (lapsLeft > 17 && code === 'H')));
            return `
              <button data-pick-pit-tyre="${code}"
                style="background:${recommended ? 'rgba(0,229,255,0.16)' : '#131b2c'}; border:1.5px solid ${recommended ? TYRE_COLORS[code] : 'var(--border-hi)'}; border-radius:11px; padding:8px 2px; color:#fff; cursor:pointer; display:flex; flex-direction:column; align-items:center; gap:2.5px;">
                <span class="tyre-dot tyre-${code}">${code}</span>
                <span style="font-size:10px; font-weight:800;">${code === 'S' ? '軟胎' : code === 'M' ? '中性' : code === 'H' ? '硬胎' : code === 'I' ? '半雨' : '全雨'}</span>
                <span class="mono" style="font-size:9px; font-weight:900; color:${gainSec <= -0.8 ? '#22e584' : gainSec >= 0.8 ? '#ff6b81' : '#94a3b8'};">${gainTxt}/圈</span>
                <span class="mono text-dim" style="font-size:8.5px;">~${est}圈${recommended ? ' ★' : ''}</span>
              </button>
            `;
          }).join('')}
        </div>

        ${car.pitQueued ? `
          <button id="pit-cancel-stop" class="btn btn-ghost btn-block">✕ 取消本圈進站預約（Stay Out 延後進站）</button>
        ` : ''}
      </div>
    `;

    actions.openModal(modalHtml, { pitMode: true }, () => {
      ctxState.pitDrawerCarId = null;
      if (!wasPaused) {
        ctxState.paused = false;
        restorePreferredSpeed();
      }
      updateSpeedButtonsUI();
    });

    document.getElementById('pit-close')?.addEventListener('click', () => {
      ctxState.pitDrawerCarId = null;
      actions.closeModal();
    });

    document.getElementById('pit-cancel-stop')?.addEventListener('click', () => {
      sfx.playClick();
      sim.cancelPitStop(carId);
      ctxState.pitDrawerCarId = null;
      actions.closeModal();
      updateHudUI();
    });

    document.querySelectorAll('[data-pick-pit-tyre]').forEach(b => {
      b.addEventListener('click', () => {
        sfx.playRadioChime();
        sim.queuePitStop(carId, b.dataset.pickPitTyre);
        ctxState.pitDrawerCarId = null;
        actions.closeModal();
        updateHudUI();
      });
    });
  }

  // ==================== STEP 5: 頒獎台與賽後結算 ====================
  function finalizeAndGoDebrief(summary) {
    if (ctxState.rafId) cancelAnimationFrame(ctxState.rafId);
    ctxState.pitDrawerCarId = null;
    actions.closeModal();

    // Update championship points & driver stats
    for (const r of summary.results) {
      const d = state.drivers.find(x => x.id === r.driverId);
      if (d) {
        d.seasonPoints += r.points;
        if (r.pos === 1) d.seasonWins += 1;
        if (r.pos <= 3) d.seasonPodiums += 1;
        // Young player driver race XP growth
        if (r.isPlayer && !r.dnf) {
          d.xp = (d.xp || 0) + (r.pos <= 10 ? 35 : 20) + (state.facilities.simulator - 1) * 8;
          if (d.xp >= 100) {
            d.xp -= 100;
            d.pace = Math.min(99, d.pace + 1);
            d.tyreMgmt = Math.min(99, d.tyreMgmt + 1);
          }
        }
      }
      state.teamPoints[r.teamId] = (state.teamPoints[r.teamId] || 0) + r.points;
    }

    // Record round result on calendar
    const roundObj = state.calendar[state.currentRoundIndex];
    if (roundObj) {
      roundObj.completed = true;
      roundObj.winner = summary.podium[0]?.zhName || '-';
      roundObj.podium = summary.podium.map(p => p.code);
      roundObj.playerResults = summary.playerCars.map(p => ({ code: p.code, pos: p.pos, points: p.points }));
    }

    // Finance, Board Confidence, Development progression
    const financeReport = settleRaceFinances(state, summary);
    const devLogs = tickDevelopmentAfterRace(state);
    state.currentRoundIndex += 1;
    saveGameState(state);

    ctxState.summary = summary;
    ctxState.financeReport = financeReport;
    ctxState.devLogs = devLogs;
    ctxState.step = 'debrief';
    renderStep();
  }

  function renderDebrief() {
    const sum = ctxState.summary;
    const fin = ctxState.financeReport;
    const m = sum.metrics;
    const p1 = sum.podium[0];
    const p2 = sum.podium[1];
    const p3 = sum.podium[2];

    const stratScore = m.undercutCount * 2 + m.overcutCount * 2 + m.scPitCount;
    const stratGrade = stratScore >= 4 ? 'S 傳奇領隊' : stratScore >= 2 ? 'A 策略大師' : stratScore >= 1 ? 'B 穩健指揮' : 'C 基礎完賽';

    rootContainer.innerHTML = `
      <div class="race-screen">
        <div class="top-bar">
          <div>
            <div class="team-name-sm">🏁 ${circuit.flag} ${circuit.name} 完賽結算</div>
            <div class="season-sub">步驟 5/5・頒獎台與戰術財務復盤</div>
          </div>
          <span class="badge badge-gold">${stratGrade}</span>
        </div>

        <div class="page-scroll">
          <!-- Q版 1-2-3 頒獎台 -->
          <div class="card" style="background:radial-gradient(circle at 50% 20%, rgba(255,212,59,0.2), #121826 75%); padding:14px 10px;">
            <div style="text-align:center; font-size:12px; font-weight:900; color:var(--f1-gold); margin-bottom:10px;">🏆 GRAND PRIX PODIUM</div>
            <div style="display:grid; grid-template-columns:1fr 1.15fr 1fr; align-items:end; gap:6px; text-align:center;">
              ${podiumBlock(p2, 2, 54, '#cbd5e1')}
              ${podiumBlock(p1, 1, 74, '#ffd43b')}
              ${podiumBlock(p3, 3, 44, '#f59e0b')}
            </div>
          </div>

          <!-- 我方車手戰績與策略戰果 -->
          <div class="card col" style="gap:7px;">
            <div class="card-title">🏎️ 我方雙車最終成績</div>
            ${sum.playerCars.map(c => {
              const delta = c.gridPos - c.pos;
              return `
                <div class="row-between" style="background:#0f1420; padding:8px; border-radius:10px;">
                  <div class="row">
                    ${renderChibiDriverPortraitSVG(c, { size: 40, showNumber: false, suitColor: c.colors?.primary })}
                    <div>
                      <div style="font-size:13px; font-weight:900;">${c.zhName} <span class="mono text-cyan">${c.code}</span> ${c.penaltySec > 0 ? `<span class="badge badge-red mono">罰+${c.penaltySec}s</span>` : ''}</div>
                      <div class="text-dim">起跑 P${c.gridPos} → ${c.dnf ? `退賽 (${c.dnfReason || 'DNF'})` : `完賽 P${c.pos}`} (${delta >= 0 ? `+${delta}` : delta})・進站 ${c.pitCount} 次</div>
                    </div>
                  </div>
                  <div style="text-align:right;">
                    <div class="mono text-gold" style="font-size:15px; font-weight:900;">+${c.points} 分</div>
                    ${c.isFastest ? '<span class="badge" style="background:#7e22ce; color:#fff;">⚡最快圈</span>' : ''}
                  </div>
                </div>
              `;
            }).join('')}

            <div class="grid-3" style="margin-top:2px;">
              <div class="metric-chip col" style="align-items:center; padding:6px;">
                <span class="text-dim">Undercut</span>
                <span class="mono text-cyan">${m.undercutCount} 次</span>
              </div>
              <div class="metric-chip col" style="align-items:center; padding:6px;">
                <span class="text-dim">Overcut</span>
                <span class="mono text-green">${m.overcutCount} 次</span>
              </div>
              <div class="metric-chip col" style="align-items:center; padding:6px;">
                <span class="text-dim">SC/VSC 進站</span>
                <span class="mono text-gold">${m.scPitCount} 次</span>
              </div>
            </div>
          </div>

          <!-- 本場賽事事故與 FIA 判罰紀錄 -->
          ${sum.incidentLog?.length ? `
            <div class="card col" style="gap:4px;">
              <div class="card-title">📋 本場賽事事故與 FIA 判罰紀錄</div>
              ${sum.incidentLog.slice(0, 8).map(ev => `
                <div class="row" style="font-size:11px; gap:6px; padding:2px 0; border-bottom:1px solid rgba(255,255,255,0.04);">
                  <span class="mono text-dim" style="width:26px;">L${ev.lap}</span>
                  <span>${ev.icon} ${ev.text}</span>
                </div>
              `).join('')}
            </div>
          ` : ''}

          <!-- 財務與董事會結算 -->
          <div class="card col" style="gap:5px; font-size:12px;">
            <div class="row-between">
              <div class="card-title">💰 本站財務與董事會結算</div>
              <span class="mono" style="font-weight:900; color:${fin.net >= 0 ? '#22e584' : '#ff6b81'};">${fin.net >= 0 ? '+' : ''}$${fin.net.toFixed(2)}M</span>
            </div>
            <div class="row-between text-dim"><span>完賽名次獎金</span><span class="mono text-green">+$${fin.prizeMoney.toFixed(2)}M</span></div>
            <div class="row-between text-dim"><span>贊助商固定收入</span><span class="mono text-green">+$${fin.sponsorBase.toFixed(2)}M</span></div>
            <div class="row-between text-dim">
              <span>贊助目標（${fin.sponsorGoalDesc}）</span>
              <span class="mono ${fin.goalMet ? 'text-gold' : 'text-dim'}">${fin.goalMet ? `達成 +$${fin.sponsorBonus.toFixed(2)}M` : '未達成 $0'}</span>
            </div>
            <div class="row-between text-dim"><span>車手／工程師薪資與維護</span><span class="mono text-red">-$${fin.payroll.toFixed(2)}M</span></div>
            ${fin.crashRepair > 0 ? `<div class="row-between text-dim"><span>事故修車費用</span><span class="mono text-red">-$${fin.crashRepair.toFixed(2)}M</span></div>` : ''}
            <div class="divider"></div>
            <div class="row-between">
              <span>🏛️ 董事會信任度（目前 WCC 第 ${fin.wccPos} 名）</span>
              <span class="mono" style="font-weight:900; color:${fin.confDelta >= 0 ? '#22e584' : '#ff6b81'};">${state.board.confidence}% (${fin.confDelta >= 0 ? '+' : ''}${fin.confDelta})</span>
            </div>
          </div>

          <!-- 研發完工捷報 -->
          ${ctxState.devLogs.length > 0 ? `
            <div class="card col" style="gap:6px; border:1px solid var(--f1-cyan);">
              <div class="card-title">🔬 新研發部件已完工裝車！</div>
              ${ctxState.devLogs.map(log => `
                <div class="col" style="gap:2px; font-size:12px; padding:4px 0; border-bottom:1px solid rgba(255,255,255,0.05);">
                  <div class="row-between">
                    <span>${log.part} ${log.failed ? '<span class="badge badge-red">設計微瑕</span>' : '<span class="badge badge-green">升級成功</span>'}</span>
                    <span class="mono text-cyan">+${log.gain} → ${log.newVal}</span>
                  </div>
                  ${log.unlockedPart ? `<div class="text-gold" style="font-size:11px; font-weight:800;">✨ 解鎖並自動換裝新造型組件：【${log.unlockedPart}】！</div>` : ''}
                </div>
              `).join('')}
            </div>
          ` : ''}

          <button id="rw-finish-btn" class="btn btn-primary btn-block" style="padding:14px; font-size:15px;">
            ➡️ 返回車隊總部
          </button>
        </div>
      </div>
    `;

    rootContainer.querySelector('#rw-finish-btn').addEventListener('click', () => {
      sfx.playClick();
      actions.exitRaceWeekend();
    });
  }

  renderStep();
  return cleanup;
}

// ---------- Helpers for Live Canvas & Shell ----------
function buildCarCommandCardShell(car) {
  return `
    <div class="car-cmd-card" id="cmd-card-${car.id}">
      <div class="car-cmd-head">
        <div class="car-cmd-driver" data-focus-car="${car.id}" style="cursor:pointer;">
          ${renderChibiDriverPortraitSVG(car.driver, { size: 28, showNumber: false, suitColor: car.colors?.primary })}
          <div style="min-width:0; overflow:hidden;">
            <div style="font-size:11px; font-weight:900; line-height:1.15; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${car.code} <span class="text-dim" style="font-size:9.5px;">${car.zhName}</span></div>
            <div class="text-dim mono js-gap" style="font-size:9.5px;">--</div>
          </div>
        </div>
        <div class="row" style="gap:2.5px; flex-shrink:0;">
          <button class="plan-pill-btn mono" data-plan-car="${car.id}" title="點擊切換自動換胎策略指示">${(PIT_STRATEGY_PLANS.find(p => p.id === car.strategyPlan) || PIT_STRATEGY_PLANS[0]).short}</button>
          <button class="auto-pill-btn ${car.autoMode ? 'active' : ''}" data-auto-car="${car.id}" title="切換策略主管自動指揮">${car.autoMode ? '🤖自動' : '🎮手動'}</button>
          <span class="car-pos-badge mono js-pos">P${car.pos}</span>
        </div>
      </div>

      <div class="tyre-life-row">
        <span class="tyre-dot sm tyre-${car.tyre} js-tyre-dot">${car.tyre}</span>
        <div class="bar-track" style="height:6px;"><div class="bar-fill js-tyre-bar" style="width:100%; background:#22e584;"></div></div>
        <span class="mono js-tyre-pct" style="font-weight:800; width:26px; text-align:right;">100%</span>
        <span class="mono js-tyre-delta" style="font-weight:900; font-size:8.5px; color:#00e5ff; min-width:34px; text-align:right;">⚡-1.0s</span>
      </div>

      <div class="pace-group">
        <button class="pace-btn" data-car="${car.id}" data-pace="conserve">🐢保胎</button>
        <button class="pace-btn active-standard" data-car="${car.id}" data-pace="standard">⚖️標準</button>
        <button class="pace-btn" data-car="${car.id}" data-pace="push">🔥推進</button>
      </div>

      <div class="ers-box-row">
        <button class="ers-btn" data-ers-car="${car.id}">
          <div class="row-between" style="width:100%;">
            <span class="js-ers-lbl">⚡均衡</span>
            <span class="mono js-ers-pct">85%</span>
          </div>
          <div class="bar-track" style="height:4px;"><div class="bar-fill js-ers-bar" style="width:85%; background:#c084fc;"></div></div>
        </button>
        <button class="box-btn" data-box-car="${car.id}">
          <span>🔧</span><span>BOX</span>
        </button>
      </div>
    </div>
  `;
}

function drawLiveTrackCanvas(canvas, ctx, sim, ctxState, raindrops, dtReal, timeSec) {
  const rect = canvas.getBoundingClientRect();
  if (rect.width < 10 || rect.height < 10) return;

  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.round(rect.width * dpr);
  const h = Math.round(rect.height * dpr);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }

  ctx.save();
  ctx.scale(dpr, dpr);
  const vw = rect.width;
  const vh = rect.height;

  // Clear background
  ctx.clearRect(0, 0, vw, vh);

  // Subtle circuit telemetry grid
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx < vw; gx += 28) {
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, vh); ctx.stroke();
  }
  for (let gy = 0; gy < vh; gy += 28) {
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(vw, gy); ctx.stroke();
  }

  // Coordinate mapping from track [0..100] -> canvas (leave clear headroom for top-left title & top-right toolbar)
  const padX = ctxState.trackExpanded ? 24 : 18;
  const padTop = 52;
  const padBottom = 34;
  const usableW = Math.max(40, vw - padX * 2);
  const usableH = Math.max(40, vh - padTop - padBottom);
  const scaleBase = Math.min(usableW / 100, usableH / 100);
  const offsetX = (vw - 100 * scaleBase) / 2;
  const offsetY = padTop + (usableH - 100 * scaleBase) / 2;
  const toCanvas = (pt) => ({
    x: offsetX + pt.x * scaleBase,
    y: offsetY + pt.y * scaleBase
  });

  // Camera Transform (Overview + Interactive Manual Zoom/Pan vs Follow-Cam Q版 Zoom!)
  let camZoom = 1;
  const followCar = ctxState.camMode !== 'overview'
    ? sim.cars.find(c => c.id === ctxState.camMode)
    : null;

  if (followCar && !followCar.dnf) {
    camZoom = 2.15 * Math.max(1, ctxState.manualZoom * 0.72);
    const fSample = sim.geometry.sample(followCar.progress);
    const fc = toCanvas(fSample);
    ctx.translate(vw / 2, vh / 2);
    ctx.scale(camZoom, camZoom);
    ctx.translate(-fc.x, -fc.y);
  } else if (ctxState.manualZoom > 1.01) {
    camZoom = ctxState.manualZoom;
    ctx.translate(vw / 2 + ctxState.panX, vh / 2 + ctxState.panY);
    ctx.scale(camZoom, camZoom);
    ctx.translate(-vw / 2, -vh / 2);
  }

  const samples = sim.geometry.samples;

  // 1. Track Outer Kerb Glow / Grass Border
  ctx.beginPath();
  samples.forEach((s, i) => {
    const p = toCanvas(s);
    if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
  });
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = sim.flag === 'SC' || sim.flag === 'VSC' ? 'rgba(255, 212, 59, 0.38)' : 'rgba(255, 30, 60, 0.28)';
  ctx.lineWidth = 14.5;
  ctx.stroke();

  // 2. Asphalt surface (darkens glossy blue when wet!)
  ctx.strokeStyle = sim.wetness > 25 ? '#1f2d44' : '#262e3e';
  ctx.lineWidth = 10.5;
  ctx.stroke();

  // 3. Center Racing Line dashed highlight
  ctx.save();
  ctx.setLineDash([4, 5]);
  ctx.strokeStyle = sim.wetness > 25 ? 'rgba(56, 189, 248, 0.34)' : 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.restore();

  // 4. Pit Lane visual loop near start/finish straight
  ctx.save();
  ctx.beginPath();
  for (let k = -10; k <= 10; k++) {
    const idx = (k + samples.length) % samples.length;
    const s = samples[idx];
    const p = toCanvas(s);
    const nx = -Math.sin(s.angle) * 8;
    const ny = Math.cos(s.angle) * 8;
    const px = p.x + nx;
    const py = p.y + ny;
    if (k === -10) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.strokeStyle = '#192233';
  ctx.lineWidth = 4.2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 159, 28, 0.6)';
  ctx.lineWidth = 1;
  ctx.setLineDash([2.5, 2.5]);
  ctx.stroke();
  ctx.restore();

  // 5. Start / Finish Checkered Line
  const sf = samples[0];
  const sfp = toCanvas(sf);
  ctx.save();
  ctx.translate(sfp.x, sfp.y);
  ctx.rotate(sf.angle);
  for (let r = -6; r < 6; r += 3) {
    ctx.fillStyle = (r / 3) % 2 === 0 ? '#ffffff' : '#090c12';
    ctx.fillRect(-2, r, 4, 3);
  }
  ctx.restore();

  // 5b. Real F1 Turn Number Markers (T1, T2, T3...) placed cleanly outside each corner apex!
  if (ctxState.showTurns && sim.geometry.turns?.length) {
    const invZ = 1 / Math.sqrt(camZoom);
    const labelDist = (13.5 + (ctxState.trackExpanded ? 2.5 : 0)) * invZ;
    const pillR = 6.2 * invZ;
    const fontSize = Math.max(5.5, 7.2 * invZ);

    ctx.save();
    ctx.font = `900 ${fontSize.toFixed(1)}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (const turn of sim.geometry.turns) {
      const ap = toCanvas(turn);
      const lx = ap.x + turn.nx * labelDist;
      const ly = ap.y + turn.ny * labelDist;

      // Subtle connector line from apex to turn badge
      ctx.beginPath();
      ctx.moveTo(ap.x + turn.nx * (5.5 * invZ), ap.y + turn.ny * (5.5 * invZ));
      ctx.lineTo(lx, ly);
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.35)';
      ctx.lineWidth = 0.9 * invZ;
      ctx.stroke();

      // Circular Turn Badge
      ctx.beginPath();
      ctx.arc(lx, ly, pillR, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(10, 14, 23, 0.88)';
      ctx.fill();
      ctx.strokeStyle = turn.num === 1 ? '#ff1e3c' : 'rgba(0, 229, 255, 0.65)';
      ctx.lineWidth = 1.1 * invZ;
      ctx.stroke();

      ctx.fillStyle = turn.num === 1 ? '#ff6b81' : '#e2e8f0';
      ctx.fillText(`T${turn.num}`, lx, ly + 0.4 * invZ);
    }
    ctx.restore();
  }

  // 6. Pit Window Ghost Marker when BOX drawer is open!
  if (ctxState.pitDrawerCarId) {
    const pred = sim.predictPitRejoin(ctxState.pitDrawerCarId);
    if (pred) {
      const gp = toCanvas(sim.geometry.sample(pred.ghostProgress));
      const pulse = 1 + Math.sin(timeSec * 7) * 0.18;
      ctx.save();
      ctx.translate(gp.x, gp.y);
      ctx.beginPath();
      ctx.arc(0, 0, 12 * pulse, 0, Math.PI * 2);
      ctx.fillStyle = pred.inTraffic ? 'rgba(255, 30, 60, 0.25)' : 'rgba(0, 229, 255, 0.28)';
      ctx.fill();
      ctx.strokeStyle = pred.inTraffic ? '#ff1e3c' : '#00e5ff';
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#fff';
      ctx.font = '900 8px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`出站 P${pred.predictedPos}`, 0, -15);
      ctx.restore();
    }
  }

  // 7. Draw all 22 Q-Chibi Cars (AI first, then Player cars on top!)
  const carScale = camZoom > 1 ? 0.85 : 0.66;
  const drawOrder = sim.cars.slice().sort((a, b) => (a.isPlayer ? 1 : 0) - (b.isPlayer ? 1 : 0));

  for (const car of drawOrder) {
    if (car.dnf) continue;
    const sp = sim.geometry.sample(car.progress);
    const pt = toCanvas(sp);
    // Offset slightly into pit lane if pitting, or small lateral racing stagger
    const lateral = car.inPit ? 8 : ((car.gridPos % 2 === 0 ? 1 : -1) * 1.4);
    const cx = pt.x - Math.sin(sp.angle) * lateral;
    const cy = pt.y + Math.cos(sp.angle) * lateral;

    drawChibiCarTopDown(ctx, cx, cy, sp.angle, car, carScale, {
      isPlayer: car.isPlayer,
      isSelected: ctxState.selectedCarId === car.id,
      wetness: sim.wetness
    });
  }

  // 8. Safety Car sprite if deployed!
  if (sim.flag === 'SC') {
    const scS = sim.geometry.sample(sim.scProgress);
    const scP = toCanvas(scS);
    drawSafetyCarTopDown(ctx, scP.x, scP.y, scS.angle, timeSec, carScale * 1.08);
  }

  ctx.restore();

  // 9. Screen-space Raindrop Overlay when raining!
  if (sim.wetness > 20) {
    const intensity = Math.min(1, (sim.wetness - 15) / 70);
    ctx.save();
    ctx.strokeStyle = `rgba(147, 197, 253, ${0.22 + intensity * 0.35})`;
    ctx.lineWidth = 1.2;
    const count = Math.round(raindrops.length * intensity);
    for (let i = 0; i < count; i++) {
      const r = raindrops[i];
      if (!ctxState.paused) {
        r.y = (r.y + r.spd * dtReal) % 1;
        r.x = (r.x - r.spd * 0.25 * dtReal + 1) % 1;
      }
      const rx = r.x * vw;
      const ry = r.y * vh;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + r.len * vh);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function weightBar(label, pct, color) {
  return `
    <div class="stat-row">
      <span class="stat-label" style="width:76px;">${label}</span>
      <div class="bar-track"><div class="bar-fill" style="width:${pct * 1.8}%; background:${color};"></div></div>
      <span class="stat-val mono">${pct}%</span>
    </div>
  `;
}

function podiumBlock(entry, rank, heightPx, color) {
  if (!entry) return '<div></div>';
  return `
    <div class="col" style="align-items:center; gap:4px;">
      ${renderChibiDriverPortraitSVG(entry, { size: rank === 1 ? 52 : 42, showNumber: false, suitColor: entry.colors?.primary })}
      <div style="font-size:11px; font-weight:900; color:${entry.isPlayer ? '#00e5ff' : '#fff'};">${entry.zhName}</div>
      <div style="width:100%; height:${heightPx}px; background:linear-gradient(180deg, ${color}33, #111827); border-top:3px solid ${color}; border-radius:8px 8px 0 0; display:flex; flex-direction:column; align-items:center; justify-content:center;">
        <div class="mono" style="font-size:18px; font-weight:900; color:${color};">${rank}</div>
        <div class="text-dim mono" style="font-size:10px;">${entry.teamShort}</div>
      </div>
    </div>
  `;
}
