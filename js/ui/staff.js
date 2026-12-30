// 車手培育（Q版大頭照＋六邊形能力雷達圖）、真實 F1 車手轉會市場 & 4 大部門工程師招募

import { getPlayerDrivers, getEngineerByRole, getTeamById, saveGameState } from '../state.js';
import { getDriverOverall } from '../data/drivers.js';
import { ENGINEER_ROLES, ENGINEERS_POOL } from '../data/engineers.js?v=20261230e';
import { recordSpend } from '../engine/finance.js';
import { evaluateDriverTransfer } from '../engine/transfers.js';
import {
  renderChibiDriverPortraitSVG,
  renderDriverHexRadarSVG,
  renderEngineerAvatarSVG
} from '../art/chibiPortraitSvg.js';
import { sfx } from '../art/audio.js';

let staffSubTab = 'drivers'; // 'drivers' | 'engineers'
let marketFilter = 'all'; // 'all' | 'free' | 'stars'

export function renderStaff(container, state, actions) {
  const playerDrivers = getPlayerDrivers(state);

  container.innerHTML = `
    <div class="page-scroll">
      <div class="seg-tabs">
        <button class="seg-tab ${staffSubTab === 'drivers' ? 'active' : ''}" data-stab="drivers">🧑‍🚀 車手與轉會</button>
        <button class="seg-tab ${staffSubTab === 'engineers' ? 'active' : ''}" data-stab="engineers">🛠️ 工程師團隊</button>
      </div>

      ${staffSubTab === 'drivers' ? renderDriversSection(state, playerDrivers) : renderEngineersSection(state)}
    </div>
  `;

  container.querySelectorAll('[data-stab]').forEach(b => {
    b.addEventListener('click', () => {
      sfx.playClick();
      staffSubTab = b.dataset.stab;
      renderStaff(container, state, actions);
    });
  });

  container.querySelectorAll('[data-mfilter]').forEach(b => {
    b.addEventListener('click', () => {
      sfx.playClick();
      marketFilter = b.dataset.mfilter;
      renderStaff(container, state, actions);
    });
  });

  // Train driver button (includes all 6 hex stats!)
  container.querySelectorAll('[data-train-drv]').forEach(b => {
    b.addEventListener('click', () => {
      const drv = state.drivers.find(d => d.id === b.dataset.trainDrv);
      if (!drv) return;
      const cost = 1.6;
      const spend = recordSpend(state, cost, `車手特訓營：${drv.zhName}`, true);
      const attrs = ['pace', 'tyreMgmt', 'racecraft', 'wetSkill', 'consistency', 'starts'];
      const picked1 = attrs[Math.floor(Math.random() * attrs.length)];
      const picked2 = attrs[(attrs.indexOf(picked1) + 1 + Math.floor(Math.random() * 4)) % attrs.length];
      drv[picked1] = Math.min(99, (drv[picked1] ?? 78) + 2);
      drv[picked2] = Math.min(99, (drv[picked2] ?? 78) + 1);
      saveGameState(state);
      sfx.playClick();
      actions.toast(`💪 ${drv.zhName} 完成模擬器與體能特訓，六維能力提升！`, 'success');
      if (spend.capWarning) actions.toast(spend.capWarning, 'danger');
      actions.rerender();
    });
  });

  // Sign / Poach real driver (opens modal with Q版大頭照 + 六邊形雷達圖)
  container.querySelectorAll('[data-sign-drv]').forEach(b => {
    b.addEventListener('click', () => {
      const target = state.drivers.find(d => d.id === b.dataset.signDrv);
      if (!target) return;
      openDriverSignModal(state, target, actions);
    });
  });

  // Hire engineer
  container.querySelectorAll('[data-hire-eng]').forEach(b => {
    b.addEventListener('click', () => {
      const eng = ENGINEERS_POOL.find(e => e.id === b.dataset.hireEng);
      if (!eng) return;
      const spend = recordSpend(state, eng.signFee, `招募工程師：${eng.name}`, true);
      state.engineers[eng.role] = eng.id;
      saveGameState(state);
      sfx.playClick();
      actions.toast(`🛠️ 已聘請 ${eng.name} (${'★'.repeat(eng.stars)}) 擔任新任主管！`, 'success');
      if (spend.capWarning) actions.toast(spend.capWarning, 'danger');
      actions.rerender();
    });
  });
}

function renderDriversSection(state, playerDrivers) {
  const mySuit = state.playerTeam.colors.primary;
  const candidates = state.drivers
    .filter(d => d.teamId !== 'player')
    .filter(d => {
      if (marketFilter === 'free') return d.teamId === null;
      if (marketFilter === 'stars') return getDriverOverall(d) >= 85;
      return true;
    })
    .sort((a, b) => getDriverOverall(b) - getDriverOverall(a));

  return `
    <div class="card-title">🏆 現役先發雙車手（六維雷達能力）</div>
    ${playerDrivers.map((d, idx) => `
      <div class="card col" style="gap:8px;">
        <div class="row-between">
          <div class="row" style="gap:10px;">
            ${renderChibiDriverPortraitSVG(d, { size: 54, showNumber: true, suitColor: mySuit })}
            <div>
              <div style="font-size:15px; font-weight:900;">${d.zhName} <span class="mono text-cyan">${d.code}</span></div>
              <div class="text-dim">${d.name}</div>
              <div class="text-dim" style="margin-top:2px;">Car ${idx + 1}・${d.age} 歲・年薪 $${d.salary}M・本季 <strong style="color:#fff;">${d.seasonPoints}</strong> 分</div>
            </div>
          </div>
          <span class="badge badge-gold mono" style="font-size:12px; padding:4px 8px;">OVR ${getDriverOverall(d)}</span>
        </div>

        <!-- 六邊形能力雷達圖 -->
        <div style="background:#0d121d; border:1px solid var(--border); border-radius:12px; padding:4px 0;">
          ${renderDriverHexRadarSVG(d, { size: 205, color: idx === 0 ? '#00e5ff' : '#ffd43b' })}
        </div>

        <button class="btn btn-sm btn-cyan btn-block" data-train-drv="${d.id}">
          💪 安排車手特訓營 ($1.6M・隨機六維屬性 +3)
        </button>
      </div>
    `).join('')}

    <div class="row-between" style="margin-top:4px;">
      <div class="card-title">💼 真實 F1 車手轉會市場</div>
      <div class="row" style="gap:4px;">
        <button class="spd-btn ${marketFilter === 'all' ? 'active' : ''}" data-mfilter="all">全部</button>
        <button class="spd-btn ${marketFilter === 'free' ? 'active' : ''}" data-mfilter="free">自由</button>
        <button class="spd-btn ${marketFilter === 'stars' ? 'active' : ''}" data-mfilter="stars">巨星</button>
      </div>
    </div>

    ${candidates.map(d => {
      const curTeam = d.teamId ? getTeamById(state, d.teamId) : null;
      const ovr = getDriverOverall(d);
      const ev = evaluateDriverTransfer(state, d);
      const statusBadge = ev.status === 'willing'
        ? `<span class="badge badge-green">願意加盟</span>`
        : ev.status === 'premium'
          ? `<span class="badge badge-gold">需重金 $${ev.requiredFee}M</span>`
          : `<span class="badge badge-red">暫拒轉會</span>`;
      return `
        <div class="card row-between" style="padding:9px 11px; opacity:${ev.status === 'refused' ? 0.78 : 1};">
          <div class="row" style="gap:9px; min-width:0;">
            ${renderChibiDriverPortraitSVG(d, { size: 44, showNumber: true, suitColor: curTeam?.colors?.primary || null })}
            <div style="min-width:0;">
              <div class="row" style="gap:4px; flex-wrap:wrap;">
                <span style="font-size:12.5px; font-weight:800;">${d.zhName}</span>
                <span class="badge badge-gold mono">${ovr}</span>
                ${statusBadge}
              </div>
              <div class="text-dim">${curTeam ? curTeam.zhName : '自由車手'}・速${d.pace} 胎${d.tyreMgmt} 攻${d.racecraft} 反${d.starts ?? 80}</div>
              <div class="text-dim mono">薪 $${d.salary}M/季・簽約 $${ev.requiredFee}M</div>
            </div>
          </div>
          <button class="btn btn-sm ${ev.status === 'refused' ? 'btn-ghost' : 'btn-cyan'}" data-sign-drv="${d.id}">${ev.status === 'refused' ? '檢視' : '簽約'}</button>
        </div>
      `;
    }).join('')}
  `;
}

function getStrategyTierBadge(rating) {
  if (rating >= 94) return '<span class="badge badge-gold">AI👑神算</span>';
  if (rating >= 86) return '<span class="badge badge-cyan">AI💎專家</span>';
  if (rating >= 76) return '<span class="badge badge-green">AI✅穩健</span>';
  return '<span class="badge">AI⚠️基礎</span>';
}

function renderEngineersSection(state) {
  return `
    <div class="card-title">🧠 現任四大部門主管</div>
    ${ENGINEER_ROLES.map(role => {
      const cur = getEngineerByRole(state, role.id);
      const upgrades = ENGINEERS_POOL.filter(e => e.role === role.id && e.id !== cur?.id);
      return `
        <div class="card col" style="gap:8px;">
          <div class="row-between">
            <div class="card-title">${role.icon} ${role.name}</div>
            <div class="row" style="gap:4px;">
              ${role.id === 'strategy' ? getStrategyTierBadge(cur?.rating || 69) : ''}
              <span class="badge badge-cyan mono">能力 ${cur?.rating || 65}</span>
            </div>
          </div>
          <div class="text-dim">${role.desc}</div>

          <div class="row-between" style="background:#0f1420; padding:8px; border-radius:10px; border:1px solid var(--border-hi);">
            <div class="row">
              ${renderEngineerAvatarSVG(cur, 38)}
              <div>
                <div style="font-size:13px; font-weight:800;">${cur.name} <span class="text-gold">${'★'.repeat(cur.stars)}</span></div>
                <div class="text-dim">專長：${cur.specialty}・年薪 $${cur.salary}M</div>
              </div>
            </div>
            <span class="badge badge-green">現任</span>
          </div>

          <div class="text-dim">可招募人選（簽約金計入預算帽）：</div>
          ${upgrades.map(e => `
            <div class="row-between" style="padding:6px 8px; background:#0c101a; border-radius:9px; border:1px solid var(--border);">
              <div class="row">
                ${renderEngineerAvatarSVG(e, 32)}
                <div>
                  <div style="font-size:12px; font-weight:800;">${e.name} <span class="text-gold">${'★'.repeat(e.stars)}</span> <span class="mono text-cyan">${e.rating}</span> ${role.id === 'strategy' ? getStrategyTierBadge(e.rating) : ''}</div>
                  <div class="text-dim">${e.specialty}・薪 $${e.salary}M・簽約 $${e.signFee}M</div>
                </div>
              </div>
              <button class="btn btn-sm btn-cyan" data-hire-eng="${e.id}">招募</button>
            </div>
          `).join('')}
        </div>
      `;
    }).join('')}
  `;
}

function openDriverSignModal(state, target, actions) {
  const playerDrivers = getPlayerDrivers(state);
  const curTeam = target.teamId ? getTeamById(state, target.teamId) : null;
  const ovr = getDriverOverall(target);
  const ev = evaluateDriverTransfer(state, target);

  actions.openModal(`
    <div class="col" style="gap:8px;">
      <div class="row-between">
        <div class="card-title">✍️ 車手球探報告・${ev.tierLabel}</div>
        <button class="icon-btn" id="m-close">✕</button>
      </div>
      <div class="row" style="background:#0f1420; padding:9px; border-radius:12px;">
        ${renderChibiDriverPortraitSVG(target, { size: 52, showNumber: true, suitColor: curTeam?.colors?.primary || null })}
        <div>
          <div style="font-size:14.5px; font-weight:900;">${target.zhName} <span class="badge badge-gold mono">OVR ${ovr}</span></div>
          <div class="text-dim">${target.name}・${target.age} 歲・${curTeam ? curTeam.zhName : '自由車手'}</div>
          <div class="text-gold mono" style="font-size:11px; font-weight:800; margin-top:2px;">
            ${ev.status === 'premium' ? `溢價挖角費 $${ev.requiredFee}M (原$${target.buyout}M)` : `簽約/違約金 $${ev.requiredFee}M`}・年薪 $${target.salary}M/季
          </div>
        </div>
      </div>

      <div style="background:#0d121d; border:1px solid var(--border); border-radius:12px; padding:2px 0;">
        ${renderDriverHexRadarSVG(target, { size: 178, color: curTeam?.colors?.accent || '#00e5ff' })}
      </div>

      <!-- 轉會意願與條件檢核 -->
      <div class="card col" style="gap:4px; padding:8px 10px; background:#0d121d; border-color:${ev.status === 'willing' ? 'rgba(34,229,132,0.45)' : ev.status === 'premium' ? 'rgba(255,212,59,0.5)' : 'rgba(255,30,60,0.55)'};">
        <div class="row-between">
          <strong style="font-size:11.5px;">🤝 轉會意願評估</strong>
          <span class="badge ${ev.status === 'willing' ? 'badge-green' : ev.status === 'premium' ? 'badge-gold' : 'badge-red'}">
            ${ev.status === 'willing' ? '願意加盟' : ev.status === 'premium' ? '猶豫（需重金挖角）' : '婉拒轉會'}
          </span>
        </div>
        <div class="text-dim" style="font-size:10.5px; color:#cbd5e1;">「${ev.quote}」</div>
        <div class="col" style="gap:2px; margin-top:3px;">
          ${ev.checks.map(c => `
            <div class="row-between" style="font-size:10.5px;">
              <span>${c.met ? '✅' : '❌'} ${c.label}</span>
              <span class="mono ${c.met ? 'text-green' : 'text-red'}">${c.current}</span>
            </div>
          `).join('')}
        </div>
      </div>

      ${!ev.canAfford && ev.status !== 'refused' ? `
        <div class="badge badge-red" style="justify-content:center; padding:6px;">💸 資金不足（支付 $${ev.requiredFee}M 將直接觸發破產）</div>
      ` : ''}

      <div class="grid-2">
        ${playerDrivers.map((pd, idx) => `
          <button class="btn ${ev.canSign ? (ev.status === 'premium' ? 'btn-gold' : 'btn-primary') : 'btn-ghost'}" data-replace-slot="${idx}" ${ev.canSign ? '' : 'disabled'} style="flex-direction:column; gap:2px; padding:8px 6px;">
            <div>${ev.status === 'refused' ? '無法簽約' : `取代 Car ${idx + 1}`}</div>
            <div style="font-size:10.5px; opacity:0.85;">${pd.zhName} (OVR ${getDriverOverall(pd)})</div>
          </button>
        `).join('')}
      </div>
    </div>
  `, true);

  document.getElementById('m-close')?.addEventListener('click', actions.closeModal);
  document.querySelectorAll('[data-replace-slot]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!ev.canSign) return;
      const slot = Number(btn.dataset.replaceSlot);
      const oldDrvId = state.playerTeam.driverIds[slot];
      const oldDrv = state.drivers.find(d => d.id === oldDrvId);
      const rivalTeamId = target.teamId;

      recordSpend(state, ev.requiredFee, `簽約車手：${target.zhName}${ev.status === 'premium' ? '(重金挖角)' : ''}`, false);

      if (oldDrv) oldDrv.teamId = rivalTeamId;
      target.teamId = 'player';
      state.playerTeam.driverIds[slot] = target.id;

      saveGameState(state);
      sfx.playFanfare();
      actions.closeModal();
      actions.toast(`🎉 重磅官宣！${target.zhName} 正式加盟 ${state.playerTeam.name}！`, 'success');
      actions.rerender();
    });
  });
}
