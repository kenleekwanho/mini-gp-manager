// 車手培育（Q版大頭照＋六邊形能力雷達圖）、真實 F1 車手轉會市場 & 4 大部門工程師招募

import { getPlayerDrivers, getEngineerByRole, getTeamById, getTeamCarOverall, saveGameState } from '../state.js?v=20261230g';
import { getDriverOverall } from '../data/drivers.js';
import { ENGINEER_ROLES, ENGINEERS_POOL } from '../data/engineers.js?v=20261230e';
import { recordSpend } from '../engine/finance.js';
import {
  evaluateDriverTransfer, getContractSignTerms,
  findPoachingRivalTeam, RENEWAL_OFFER_TIERS, evaluateDriverRenewal
} from '../engine/transfers.js?v=20261230g';
import {
  renderChibiDriverPortraitSVG,
  renderDriverHexRadarSVG,
  renderEngineerAvatarSVG
} from '../art/chibiPortraitSvg.js';
import { sfx } from '../art/audio.js';

let staffSubTab = 'drivers'; // 'drivers' | 'engineers'
let marketFilter = 'all'; // 'all' | 'free' | 'stars'

const DRIVER_ATTR_META = [
  { key: 'pace', label: '速度' },
  { key: 'tyreMgmt', label: '保胎' },
  { key: 'racecraft', label: '攻防' },
  { key: 'wetSkill', label: '雨戰' },
  { key: 'consistency', label: '穩定' },
  { key: 'starts', label: '反應' }
];

// 動態車手特訓模型：數值愈高 -> 費用愈高、單次升幅愈小、90+ 進入瓶頸期並出現訓練失敗機率！
export function getDriverTrainingProfile(state, drv) {
  const ovr = getDriverOverall(drv);
  const simLvl = state.facilities?.simulator || 1;
  const simBonusPct = (simLvl - 1) * 3; // 模擬器每升 1 級提升 3% 突破成功率
  const eligibleAttrs = DRIVER_ATTR_META.filter(a => (drv[a.key] ?? 78) < 99);
  const isMaxed = eligibleAttrs.length === 0;

  let tierLabel = '🌱 新秀成長期';
  let tierColor = '#22e584';
  let cost = 1.4;
  let minTotalGain = 3;
  let maxTotalGain = 4;
  let baseSuccess = 100;

  if (ovr < 80) {
    tierLabel = '🌱 新秀成長期';
    tierColor = '#22e584';
    cost = +(1.2 + Math.max(0, ovr - 70) * 0.08).toFixed(1); // $1.2M ~ $1.9M
    minTotalGain = 3;
    maxTotalGain = 4;
    baseSuccess = 100;
  } else if (ovr < 85) {
    tierLabel = '🔥 主力進階期';
    tierColor = '#00e5ff';
    cost = +(2.2 + (ovr - 80) * 0.25).toFixed(1); // $2.2M ~ $3.2M
    minTotalGain = 2;
    maxTotalGain = 3;
    baseSuccess = 100;
  } else if (ovr < 90) {
    tierLabel = '💎 頂尖打磨期';
    tierColor = '#a78bfa';
    cost = +(3.6 + (ovr - 85) * 0.45).toFixed(1); // $3.6M ~ $5.4M
    minTotalGain = 1;
    maxTotalGain = 2;
    baseSuccess = 92 - (ovr - 85) * 2; // 92% -> 84%
  } else if (ovr < 95) {
    tierLabel = '⚠️ 90+ 巨星瓶頸';
    tierColor = '#f59e0b';
    cost = +(6.2 + (ovr - 90) * 0.80).toFixed(1); // $6.2M ~ $9.4M
    minTotalGain = 1;
    maxTotalGain = 1;
    baseSuccess = 62 - (ovr - 90) * 5; // 62% -> 42%
  } else {
    tierLabel = '👑 95+ 傳奇極限';
    tierColor = '#ff4d6d';
    cost = +(10.5 + (ovr - 95) * 1.20).toFixed(1); // $10.5M ~ $15.3M
    minTotalGain = 1;
    maxTotalGain = 1;
    baseSuccess = Math.max(18, 34 - (ovr - 95) * 4); // 34% -> 18%
  }

  const maxCap = ovr >= 90 ? 80 : (ovr >= 85 ? 98 : 100);
  const successRate = isMaxed ? 0 : (baseSuccess >= 100 ? 100 : Math.min(maxCap, baseSuccess + simBonusPct));
  const gainText = minTotalGain === maxTotalGain ? `+${minTotalGain}` : `+${minTotalGain}~${maxTotalGain}`;

  return {
    ovr,
    simLvl,
    simBonusPct,
    isMaxed,
    eligibleAttrs,
    tierLabel,
    tierColor,
    cost,
    minTotalGain,
    maxTotalGain,
    gainText,
    successRate
  };
}

function executeDriverTraining(state, drv) {
  const prof = getDriverTrainingProfile(state, drv);
  if (prof.isMaxed) {
    return { ok: false, success: false, msg: `🏆 ${drv.zhName} 六維能力皆已達 99 巔峰上限！`, capWarning: null };
  }

  const beforeOvr = prof.ovr;
  const spend = recordSpend(state, prof.cost, `車手特訓營：${drv.zhName} (OVR ${beforeOvr})`, true);
  const roll = Math.random() * 100;

  if (roll >= prof.successRate) {
    saveGameState(state);
    return {
      ok: true,
      success: false,
      msg: `😅 瓶頸未突破！${drv.zhName} 完成 $${prof.cost}M 高強度特訓但狀態維持現況（成功率 ${prof.successRate}%）`,
      capWarning: spend.capWarning
    };
  }

  // Distribute gain across 1 or 2 non-maxed attributes
  const totalGain = prof.minTotalGain + Math.floor(Math.random() * (prof.maxTotalGain - prof.minTotalGain + 1));
  const pool = [...prof.eligibleAttrs];
  const gains = [];
  let rem = totalGain;

  if (rem === 1 || pool.length === 1) {
    const pick = pool[Math.floor(Math.random() * pool.length)];
    const cur = drv[pick.key] ?? 78;
    const add = Math.min(99 - cur, rem);
    drv[pick.key] = cur + add;
    gains.push(`${pick.label} +${add}`);
  } else {
    const idx1 = Math.floor(Math.random() * pool.length);
    const p1 = pool.splice(idx1, 1)[0];
    const p2 = pool[Math.floor(Math.random() * pool.length)];
    const g1 = Math.ceil(rem / 2);
    const g2 = rem - g1;
    const c1 = drv[p1.key] ?? 78;
    const c2 = drv[p2.key] ?? 78;
    const a1 = Math.min(99 - c1, g1);
    const a2 = Math.min(99 - c2, g2);
    drv[p1.key] = c1 + a1;
    drv[p2.key] = c2 + a2;
    if (a1 > 0) gains.push(`${p1.label} +${a1}`);
    if (a2 > 0) gains.push(`${p2.label} +${a2}`);
  }

  const afterOvr = getDriverOverall(drv);
  const ovrDeltaStr = afterOvr > beforeOvr ? `（OVR ${beforeOvr} → ${afterOvr}）` : `（OVR ${afterOvr}）`;
  saveGameState(state);

  return {
    ok: true,
    success: true,
    msg: `${beforeOvr >= 90 ? '✨ 突破瓶頸！' : '💪 '}${drv.zhName} 特訓成功：${gains.join('、')}${ovrDeltaStr}`,
    capWarning: spend.capWarning
  };
}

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

  // Train driver button (scaling cost, diminishing gains, and 90+ breakthrough risk!)
  container.querySelectorAll('[data-train-drv]').forEach(b => {
    b.addEventListener('click', () => {
      const drv = state.drivers.find(d => d.id === b.dataset.trainDrv);
      if (!drv) return;
      const res = executeDriverTraining(state, drv);
      sfx.playClick();
      actions.toast(res.msg, !res.ok ? 'warn' : res.success ? 'success' : 'warn');
      if (res.capWarning) actions.toast(res.capWarning, 'danger');
      actions.rerender();
    });
  });

  // Renew active driver contract modal
  container.querySelectorAll('[data-renew-drv]').forEach(b => {
    b.addEventListener('click', () => {
      const drv = state.drivers.find(d => d.id === b.dataset.renewDrv);
      if (!drv) return;
      sfx.playClick();
      openDriverRenewalModal(state, drv, actions);
    });
  });

  // Sign / Poach real driver (opens modal with Q版大頭照 + 六邊形雷達圖 + 1~3年合約選擇)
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
    <div class="card-title">🏆 現役先發雙車手（六維雷達能力與合約）</div>
    ${playerDrivers.map((d, idx) => {
      const tp = getDriverTrainingProfile(state, d);
      const rateColor = tp.successRate >= 100 ? '#22e584' : tp.successRate >= 80 ? '#00e5ff' : tp.successRate >= 45 ? '#ffd43b' : '#ff4d6d';
      const yrs = d.contractYears ?? 1;
      const leavingTeam = d.leavingToTeamId ? getTeamById(state, d.leavingToTeamId) : null;
      const poaching = !leavingTeam && yrs <= 1 ? findPoachingRivalTeam(state, d) : null;
      const contractBadge = leavingTeam
        ? `<span class="badge badge-red">🚪 季末轉投 ${leavingTeam.zhName}</span>`
        : yrs <= 1
          ? `<span class="badge badge-gold">⚠️ 合約最終季</span>`
          : `<span class="badge badge-cyan">📄 合約剩 ${yrs} 季</span>`;

      return `
      <div class="card col" style="gap:8px; ${leavingTeam ? 'border-color:rgba(255,30,60,0.55);' : yrs <= 1 ? 'border-color:rgba(255,212,59,0.5);' : ''}">
        <div class="row-between">
          <div class="row" style="gap:10px; min-width:0;">
            ${renderChibiDriverPortraitSVG(d, { size: 54, showNumber: true, suitColor: mySuit })}
            <div style="min-width:0;">
              <div style="font-size:15px; font-weight:900;">${d.zhName} <span class="mono text-cyan">${d.code}</span></div>
              <div class="row" style="gap:5px; flex-wrap:wrap; margin-top:2px;">
                ${contractBadge}
                <span class="text-dim">${d.age}歲・$${d.salary}M/季</span>
              </div>
              <div class="text-dim" style="margin-top:2px;">Car ${idx + 1}・本季 <strong style="color:#fff;">${d.seasonPoints}</strong> 分</div>
            </div>
          </div>
          <span class="badge badge-gold mono" style="font-size:12px; padding:4px 8px; flex-shrink:0;">OVR ${tp.ovr}</span>
        </div>

        ${leavingTeam ? `
          <div style="background:rgba(255,30,60,0.12); border:1px solid rgba(255,30,60,0.5); border-radius:9px; padding:6px 8px; font-size:10.5px; color:#fda4af; font-weight:700;">
            💔 ${d.zhName} 已拒絕續約並簽署季末轉會【${leavingTeam.zhName}】，請提前在下方市場物色替代車手！
          </div>
        ` : yrs <= 1 ? `
          <div style="background:rgba(255,212,59,0.1); border:1px solid rgba(255,212,59,0.45); border-radius:9px; padding:6px 8px; display:flex; align-items:center; justify-content:space-between; gap:8px;">
            <div style="font-size:10.5px; line-height:1.35;">
              <strong style="color:#ffd43b;">📝 本季末合約到期</strong>
              <div class="text-dim" style="font-size:9.5px;">${poaching ? `🚨 傳聞【${poaching.zhName}】有意挖角！未續約將離隊` : '到期前未續約將離隊或轉投其他車隊'}</div>
            </div>
            <button class="btn btn-sm btn-gold" data-renew-drv="${d.id}" style="flex-shrink:0; padding:6px 9px;">
              ${d.renewalRefusedSeason === state.season ? '已婉拒' : '📝 續約談判'}
            </button>
          </div>
        ` : ''}

        <!-- 六邊形能力雷達圖 -->
        <div style="background:#0d121d; border:1px solid var(--border); border-radius:12px; padding:4px 0;">
          ${renderDriverHexRadarSVG(d, { size: 205, color: idx === 0 ? '#00e5ff' : '#ffd43b' })}
        </div>

        <!-- 動態訓練難度與瓶頸預覽條 -->
        <div style="background:#0c111c; border:1px solid ${tp.tierColor}44; border-radius:9px; padding:6px 8px; display:flex; align-items:center; justify-content:space-between; gap:6px; font-size:10px; flex-wrap:wrap;">
          <span style="font-weight:900; color:${tp.tierColor};">${tp.tierLabel}</span>
          <div class="row" style="gap:6px;">
            <span class="mono text-dim">升幅 <strong style="color:#fff;">${tp.isMaxed ? 'MAX' : tp.gainText}</strong></span>
            <span class="mono" style="font-weight:900; color:${rateColor};">
              ${tp.isMaxed ? '🏆 已滿級' : `成功率 ${tp.successRate}%${tp.simBonusPct > 0 && tp.successRate < 100 ? ` (模擬器+${tp.simBonusPct}%)` : ''}`}
            </span>
          </div>
        </div>

        <button class="btn btn-sm ${tp.isMaxed ? 'btn-ghost' : tp.ovr >= 90 ? 'btn-gold' : 'btn-cyan'} btn-block" data-train-drv="${d.id}" ${tp.isMaxed ? 'disabled' : ''}>
          ${tp.isMaxed
            ? '🏆 六維能力已達歷史巔峰 (MAX)'
            : `💪 安排車手特訓營 ($${tp.cost}M・${tp.gainText}・成功率 ${tp.successRate}%)`
          }
        </button>
      </div>
    `;
    }).join('')}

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

function openDriverSignModal(state, target, actions, chosenYears = 2) {
  const playerDrivers = getPlayerDrivers(state);
  const curTeam = target.teamId ? getTeamById(state, target.teamId) : null;
  const ovr = getDriverOverall(target);
  const ev = evaluateDriverTransfer(state, target);
  const terms = getContractSignTerms(state, target, ev, chosenYears);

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
          <div class="text-dim">${target.name}・${target.age} 歲・${curTeam ? `${curTeam.zhName}（合約剩${target.contractYears || 1}季）` : '自由車手'}</div>
          <div class="text-gold mono" style="font-size:11px; font-weight:800; margin-top:2px;">
            ${terms.years} 年約簽約金 $${terms.fee}M・年薪 $${terms.salary}M/季
          </div>
        </div>
      </div>

      <div style="background:#0d121d; border:1px solid var(--border); border-radius:12px; padding:2px 0;">
        ${renderDriverHexRadarSVG(target, { size: 162, color: curTeam?.colors?.accent || '#00e5ff' })}
      </div>

      <!-- 簽約合約年期選擇（1年／2年／3年） -->
      <div class="col" style="gap:4px;">
        <div class="row-between" style="font-size:11px;">
          <strong>📄 選擇簽約年期</strong>
          <span class="text-dim" style="font-size:10px;">${terms.termBlocked ? '⚠️ 該年期遭拒' : '年期愈長・年薪愈省'}</span>
        </div>
        <div class="grid-3">
          ${[1, 2, 3].map(y => {
            const t = getContractSignTerms(state, target, ev, y);
            const active = chosenYears === y;
            return `
              <button type="button" data-sign-years="${y}"
                style="background:${active ? 'rgba(0,229,255,0.2)' : '#0d121d'}; border:1.5px solid ${active ? '#00e5ff' : t.termBlocked ? 'rgba(255,30,60,0.4)' : 'var(--border)'}; border-radius:9px; padding:6px 4px; color:#fff; cursor:pointer; display:flex; flex-direction:column; align-items:center; gap:2px; font-family:var(--font-sans); opacity:${t.termBlocked ? 0.65 : 1};">
                <span style="font-size:11.5px; font-weight:900;">${y} 年約${t.termBlocked ? ' ✕' : ''}</span>
                <span class="mono text-gold" style="font-size:9.5px;">簽 $${t.fee}M</span>
                <span class="mono text-dim" style="font-size:9px;">薪 $${t.salary}M</span>
              </button>
            `;
          }).join('')}
        </div>
        <div class="text-dim" style="font-size:10px; color:${terms.termBlocked ? '#ff6b81' : 'var(--text-dim)'};">${terms.termNote}</div>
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

      ${!terms.canAfford && ev.status !== 'refused' ? `
        <div class="badge badge-red" style="justify-content:center; padding:6px;">💸 資金不足（支付 $${terms.fee}M 將直接觸發破產）</div>
      ` : ''}

      <div class="grid-2">
        ${playerDrivers.map((pd, idx) => `
          <button class="btn ${terms.canSign ? (ev.status === 'premium' ? 'btn-gold' : 'btn-primary') : 'btn-ghost'}" data-replace-slot="${idx}" ${terms.canSign ? '' : 'disabled'} style="flex-direction:column; gap:2px; padding:8px 6px;">
            <div>${ev.status === 'refused' ? '無法簽約' : terms.termBlocked ? '請改選 1~2 年約' : `簽 ${terms.years} 年・取代 Car ${idx + 1}`}</div>
            <div style="font-size:10.5px; opacity:0.85;">${pd.zhName} (OVR ${getDriverOverall(pd)})</div>
          </button>
        `).join('')}
      </div>
    </div>
  `, true);

  document.getElementById('m-close')?.addEventListener('click', actions.closeModal);
  document.querySelectorAll('[data-sign-years]').forEach(btn => {
    btn.addEventListener('click', () => {
      sfx.playClick();
      openDriverSignModal(state, target, actions, Number(btn.dataset.signYears));
    });
  });

  document.querySelectorAll('[data-replace-slot]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!terms.canSign) return;
      const slot = Number(btn.dataset.replaceSlot);
      const oldDrvId = state.playerTeam.driverIds[slot];
      const oldDrv = state.drivers.find(d => d.id === oldDrvId);
      const rivalTeamId = target.teamId;

      recordSpend(state, terms.fee, `簽約車手：${target.zhName} (${terms.years}年約)`, false);

      if (oldDrv) {
        oldDrv.teamId = rivalTeamId;
        oldDrv.contractYears = rivalTeamId ? 1 : 0;
        oldDrv.leavingToTeamId = null;
        oldDrv.renewalRefusedSeason = null;
      }
      target.teamId = 'player';
      target.contractYears = terms.years;
      target.salary = terms.salary;
      target.leavingToTeamId = null;
      target.renewalRefusedSeason = null;
      state.playerTeam.driverIds[slot] = target.id;

      saveGameState(state);
      sfx.playFanfare();
      actions.closeModal();
      actions.toast(`🎉 重磅官宣！${target.zhName} 簽下 ${terms.years} 年約（年薪 $${terms.salary}M）正式加盟！`, 'success');
      actions.rerender();
    });
  });
}

// 車手合約續約談判彈窗（車手會依車隊競爭力、對手挖角與報價決定同意或拒絕離隊！）
function openDriverRenewalModal(state, driver, actions, offerYears = 2, offerTierId = 'standard') {
  const ovr = getDriverOverall(driver);
  const ev = evaluateDriverRenewal(state, driver, offerYears, offerTierId);
  const moodCol = ev.willingnessPct >= 80 ? '#22e584' : ev.willingnessPct >= 55 ? '#ffd43b' : '#ff4d6d';

  actions.openModal(`
    <div class="col" style="gap:9px;">
      <div class="row-between">
        <div class="card-title">📝 車手合約續約談判</div>
        <button class="icon-btn" id="m-close">✕</button>
      </div>

      <div class="row-between" style="background:#0f1420; padding:9px; border-radius:12px;">
        <div class="row" style="gap:9px;">
          ${renderChibiDriverPortraitSVG(driver, { size: 48, showNumber: true, suitColor: state.playerTeam.colors.primary })}
          <div>
            <div style="font-size:14px; font-weight:900;">${driver.zhName} <span class="badge badge-gold mono">OVR ${ovr}</span></div>
            <div class="text-dim">目前合約：剩 ${driver.contractYears ?? 1} 季・年薪 $${driver.salary}M</div>
          </div>
        </div>
      </div>

      ${ev.poachingRival ? `
        <div style="background:rgba(255,30,60,0.14); border:1px solid rgba(255,30,60,0.5); border-radius:10px; padding:7px 9px; font-size:10.5px; color:#fecdd3;">
          🚨 <strong>豪門挖角情報：</strong>【${ev.poachingRival.zhName}】（戰車評分 ${getTeamCarOverall(ev.poachingRival)}）正私下招攬 ${driver.zhName}！若續約破局他將直接於季末轉投該隊！
        </div>
      ` : ''}

      <!-- 續約年期選擇 -->
      <div class="col" style="gap:4px;">
        <div style="font-size:11px; font-weight:800;">📄 續約延長年期</div>
        <div class="grid-3">
          ${[1, 2, 3].map(y => `
            <button type="button" data-rn-years="${y}"
              style="background:${offerYears === y ? 'rgba(0,229,255,0.2)' : '#0d121d'}; border:1.5px solid ${offerYears === y ? '#00e5ff' : 'var(--border)'}; border-radius:9px; padding:7px 4px; color:#fff; cursor:pointer; font-family:var(--font-sans); font-size:11.5px; font-weight:900;">
              +${y} 年約
            </button>
          `).join('')}
        </div>
      </div>

      <!-- 報價誠意方案 -->
      <div class="col" style="gap:4px;">
        <div style="font-size:11px; font-weight:800;">💰 薪資與簽約獎金誠意</div>
        <div class="grid-3">
          ${RENEWAL_OFFER_TIERS.map(t => {
            const sub = evaluateDriverRenewal(state, driver, offerYears, t.id);
            const active = offerTierId === t.id;
            return `
              <button type="button" data-rn-tier="${t.id}"
                style="background:${active ? 'rgba(255,212,59,0.2)' : '#0d121d'}; border:1.5px solid ${active ? '#ffd43b' : 'var(--border)'}; border-radius:9px; padding:6px 3px; color:#fff; cursor:pointer; display:flex; flex-direction:column; align-items:center; gap:2px; font-family:var(--font-sans);">
                <span style="font-size:10.5px; font-weight:900;">${t.icon}${t.name}</span>
                <span class="mono text-gold" style="font-size:9px;">獎 $${sub.signingBonus}M</span>
                <span class="mono text-dim" style="font-size:9px;">薪 $${sub.newSalary}M</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>

      <!-- 車手續約意願評估 -->
      <div class="card col" style="gap:5px; padding:9px 10px; background:#0d121d; border-color:${moodCol}66;">
        <div class="row-between">
          <strong style="font-size:11.5px;">📊 車手點頭續約機率</strong>
          <span class="mono" style="font-size:14px; font-weight:900; color:${moodCol};">${ev.willingnessPct}%</span>
        </div>
        <div class="bar-track" style="height:7px;">
          <div class="bar-fill" style="width:${ev.willingnessPct}%; background:${moodCol};"></div>
        </div>
        <div class="text-dim" style="font-size:10.5px; color:#e2e8f0; margin-top:2px;">「${ev.quote}」</div>
        <div class="row-between text-dim mono" style="font-size:10px; margin-top:2px;">
          <span>立即簽約獎金：$${ev.signingBonus}M</span>
          <span>續約後年薪：$${ev.newSalary}M/季</span>
        </div>
      </div>

      ${!ev.canAfford ? `<div class="badge badge-red" style="justify-content:center; padding:6px;">💸 現金不足支付簽約獎金 $${ev.signingBonus}M</div>` : ''}
      ${ev.blockedThisSeason ? `<div class="badge badge-red" style="justify-content:center; padding:6px;">💔 本季續約談判已破局，車手將於季末離隊</div>` : ''}

      <button id="btn-submit-renewal" class="btn ${ev.canOffer ? (ev.willingnessPct >= 65 ? 'btn-primary' : 'btn-gold') : 'btn-ghost'} btn-block" ${ev.canOffer ? '' : 'disabled'} style="padding:12px;">
        ${ev.alreadyLeaving ? '已確認季末離隊' : ev.blockedThisSeason ? '談判已破局' : `✍️ 提出 +${ev.years} 年續約報價（成功率 ${ev.willingnessPct}%）`}
      </button>
    </div>
  `, true);

  document.getElementById('m-close')?.addEventListener('click', actions.closeModal);
  document.querySelectorAll('[data-rn-years]').forEach(btn => {
    btn.addEventListener('click', () => {
      sfx.playClick();
      openDriverRenewalModal(state, driver, actions, Number(btn.dataset.rnYears), offerTierId);
    });
  });
  document.querySelectorAll('[data-rn-tier]').forEach(btn => {
    btn.addEventListener('click', () => {
      sfx.playClick();
      openDriverRenewalModal(state, driver, actions, offerYears, btn.dataset.rnTier);
    });
  });

  document.getElementById('btn-submit-renewal')?.addEventListener('click', () => {
    if (!ev.canOffer) return;
    const accepted = (Math.random() * 100) < ev.willingnessPct;
    if (accepted) {
      recordSpend(state, ev.signingBonus, `車手續約獎金：${driver.zhName} (+${ev.years}年)`, false);
      driver.contractYears = Math.min(4, (driver.contractYears ?? 1) + ev.years);
      driver.salary = ev.newSalary;
      driver.leavingToTeamId = null;
      driver.renewalRefusedSeason = null;
      saveGameState(state);
      sfx.playFanfare();
      actions.closeModal();
      actions.toast(`🎉 續約成功！${driver.zhName} 合約延長至 ${driver.contractYears} 季（年薪 $${ev.newSalary}M）！`, 'success');
      actions.rerender();
    } else {
      driver.renewalRefusedSeason = state.season;
      if (ev.poachingRival) {
        driver.leavingToTeamId = ev.poachingRival.id;
        saveGameState(state);
        sfx.playFlagAlert(true);
        actions.closeModal();
        actions.toast(`💔 續約破局！${driver.zhName} 拒絕續約，宣布季末轉投【${ev.poachingRival.zhName}】！`, 'danger');
        actions.rerender();
      } else {
        saveGameState(state);
        sfx.playFlagAlert(false);
        actions.closeModal();
        actions.toast(`💔 ${driver.zhName} 婉拒了續約報價，合約到期後將成為自由車手離隊！`, 'warn');
        actions.rerender();
      }
    }
  });
}
