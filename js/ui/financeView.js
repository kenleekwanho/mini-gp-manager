// 財務管理、F1 預算帽、董事會目標與贊助商合約

import { SPONSORS_POOL } from '../data/sponsors.js';
import {
  getActiveSponsor, getPerRacePayroll, switchSponsor,
  getSponsorBreakFee, hasClaimedSponsorBonus, BANKRUPTCY_THRESHOLD
} from '../engine/finance.js';
import { sfx } from '../art/audio.js';

export function renderFinanceView(container, state, actions) {
  const sponsor = getActiveSponsor(state);
  const contractLeft = state.finance.sponsorContractLeft ?? 0;
  const breakFee = getSponsorBreakFee(state);
  const payroll = getPerRacePayroll(state);
  const capPct = Math.min(100, Math.round((state.finance.costCapSpent / state.finance.costCapLimit) * 100));
  const cashDanger = state.finance.cash < 2.0;

  container.innerHTML = `
    <div class="page-scroll">
      <!-- 現金與預算帽硬核看板 -->
      <div class="card col" style="gap:9px; border-left:4px solid ${cashDanger ? '#ff1e3c' : '#22e584'};">
        <div class="row-between">
          <div>
            <div class="text-dim">可用車隊資金（破產紅線 $${BANKRUPTCY_THRESHOLD}M）</div>
            <div class="mono" style="font-size:26px; font-weight:900; color:${cashDanger ? '#ff6b81' : '#22e584'};">$${state.finance.cash.toFixed(2)}M</div>
          </div>
          <div style="text-align:right;">
            <div class="text-dim">每站預估固定支出</div>
            <div class="mono text-red" style="font-size:15px; font-weight:800;">-$${payroll.toFixed(2)}M</div>
          </div>
        </div>

        <div class="divider"></div>

        <div>
          <div class="row-between" style="font-size:12px; margin-bottom:4px;">
            <strong>📊 F1 賽季預算帽 (Cost Cap)</strong>
            <span class="mono ${capPct > 95 ? 'text-red' : 'text-cyan'}" style="font-weight:800;">$${state.finance.costCapSpent.toFixed(1)}M / $${state.finance.costCapLimit}M (${capPct}%)</span>
          </div>
          <div class="bar-track" style="height:9px;">
            <div class="bar-fill" style="width:${capPct}%; background:${capPct > 95 ? '#ff1e3c' : capPct > 78 ? '#ffd43b' : '#00e5ff'};"></div>
          </div>
          <div class="text-dim" style="margin-top:4px;">研發部件、設施升級、工程師簽約金與特訓皆計入預算帽；超支將遭 FIA 罰款並扣除 5 車隊積分！</div>
        </div>

        <div class="divider"></div>

        <div class="row-between">
          <div>
            <div style="font-size:12px; font-weight:800;">🏛️ 董事會信任度</div>
            <div class="text-dim">${state.board.targetDesc}</div>
          </div>
          <span class="badge ${state.board.confidence >= 55 ? 'badge-green' : state.board.confidence >= 30 ? 'badge-gold' : 'badge-red'}" style="font-size:13px; padding:4px 10px;">${state.board.confidence}%</span>
        </div>
      </div>

      <!-- 贊助商合約 -->
      <div class="card col" style="gap:8px;">
        <div class="row-between">
          <div class="card-title">🤝 冠名贊助商合約</div>
          <span class="badge badge-gold">車隊聲望 ${state.playerTeam.reputation}</span>
        </div>
        <div class="row-between text-dim" style="font-size:10.5px;">
          <span>${contractLeft > 0 ? `合約鎖定剩餘 <strong class="text-cyan">${contractLeft} 站</strong>（提前解約違約金 $${breakFee}M）` : '<strong class="text-green">目前合約已到期，可免費改簽！</strong>'}</span>
          <span>每季限領一次簽約金</span>
        </div>

        ${SPONSORS_POOL.map(sp => {
          const isCurrent = sp.id === sponsor.id;
          const locked = state.playerTeam.reputation < sp.minRep;
          const claimed = hasClaimedSponsorBonus(state, sp.id);
          const bonus = claimed ? 0 : sp.signBonus;
          const net = +(bonus - breakFee).toFixed(1);
          let btnLabel = '';
          if (locked) btnLabel = `需聲望 ${sp.minRep}`;
          else if (claimed && breakFee > 0) btnLabel = `違約改簽 -$${breakFee}M`;
          else if (claimed) btnLabel = '免費改簽 ($0)';
          else if (breakFee > 0) btnLabel = `跳槽 淨${net >= 0 ? '+' : ''}$${net}M`;
          else btnLabel = `簽約 +$${sp.signBonus}M`;

          return `
            <div style="background:${isCurrent ? 'rgba(0,229,255,0.12)' : '#0f1420'}; border:1px solid ${isCurrent ? '#00e5ff' : 'var(--border)'}; border-radius:11px; padding:9px;">
              <div class="row-between">
                <div>
                  <strong style="font-size:13px;">${sp.badge} ${sp.name}</strong>
                  <span class="badge" style="margin-left:4px;">${sp.tier}</span>
                </div>
                ${isCurrent
                  ? `<span class="badge badge-green">合作中${contractLeft > 0 ? ` (${contractLeft}站)` : ' (期滿)'}</span>`
                  : `<button class="btn btn-sm ${locked ? 'btn-ghost' : net > 0 ? 'btn-gold' : 'btn-ghost'}" data-sponsor="${sp.id}" ${locked ? 'disabled' : ''}>${btnLabel}</button>`
                }
              </div>
              <div class="text-dim" style="margin-top:4px;">
                每站固定 <strong class="mono text-green">+$${sp.perRace}M</strong>・達標「${sp.goalDesc}」<strong class="mono text-gold">+$${sp.goalBonus}M</strong>${claimed && !isCurrent ? '・<span class="text-dim">本季簽約金已領</span>' : ''}
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <!-- 收支明細 -->
      <div class="card col" style="gap:6px;">
        <div class="card-title">🧾 近期財務收支明細</div>
        ${state.finance.ledger.slice(0, 14).map(row => `
          <div class="row-between" style="font-size:11px; padding:4px 0; border-bottom:1px solid rgba(255,255,255,0.04);">
            <span class="text-dim">[R${row.round}] <span style="color:#fff;">${row.label}</span></span>
            <span class="mono" style="font-weight:800; color:${row.amount >= 0 ? '#22e584' : '#ff6b81'};">${row.amount >= 0 ? '+' : ''}$${row.amount.toFixed(2)}M</span>
          </div>
        `).join('')}
      </div>
    </div>
  `;

  container.querySelectorAll('[data-sponsor]').forEach(b => {
    b.addEventListener('click', () => {
      const res = switchSponsor(state, b.dataset.sponsor);
      sfx.playClick();
      actions.toast(res.msg, res.ok ? 'success' : 'warn');
      actions.rerender();
    });
  });
}
