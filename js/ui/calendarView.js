// 賽程表、車手世界冠軍榜 (WDC)、車隊世界冠軍榜 (WCC) 與歷史榮譽殿堂

import { getWDCStandings, getWCCStandings, getTeamById } from '../state.js';
import { getTeamPerformanceMetrics } from '../data/teams.js';
import { renderCircuitMiniSVG, renderChibiCarGarageSVG } from '../art/chibiCarSvg.js';
import { renderChibiDriverPortraitSVG } from '../art/chibiPortraitSvg.js';
import { sfx } from '../art/audio.js';

let calSubTab = 'schedule'; // 'schedule' | 'wdc' | 'wcc' | 'history'

export function renderCalendarView(container, state) {
  container.innerHTML = `
    <div class="page-scroll">
      <div class="seg-tabs">
        <button class="seg-tab ${calSubTab === 'schedule' ? 'active' : ''}" data-ctab="schedule">📅 賽程</button>
        <button class="seg-tab ${calSubTab === 'wdc' ? 'active' : ''}" data-ctab="wdc">🧑‍🚀 車手榜</button>
        <button class="seg-tab ${calSubTab === 'wcc' ? 'active' : ''}" data-ctab="wcc">🏭 車隊榜</button>
        <button class="seg-tab ${calSubTab === 'history' ? 'active' : ''}" data-ctab="history">🏆 殿堂</button>
      </div>

      ${calSubTab === 'schedule' ? renderSchedule(state) : ''}
      ${calSubTab === 'wdc' ? renderWDC(state) : ''}
      ${calSubTab === 'wcc' ? renderWCC(state) : ''}
      ${calSubTab === 'history' ? renderHistory(state) : ''}
    </div>
  `;

  container.querySelectorAll('[data-ctab]').forEach(b => {
    b.addEventListener('click', () => {
      sfx.playClick();
      calSubTab = b.dataset.ctab;
      renderCalendarView(container, state);
    });
  });
}

function renderSchedule(state) {
  return `
    <div class="text-dim">第 ${state.season} 賽季・共 ${state.calendar.length} 站（已完成 ${state.currentRoundIndex} 站）</div>
    ${state.calendar.map((r, idx) => {
      const isCurrent = idx === state.currentRoundIndex;
      return `
        <div class="card row-between" style="padding:8px 10px; ${isCurrent ? 'border:1.5px solid var(--f1-red); background:rgba(255,30,60,0.08);' : ''}">
          <div class="row" style="gap:8px; min-width:0;">
            <div>${renderCircuitMiniSVG(r, isCurrent ? '#ff1e3c' : r.completed ? '#22e584' : '#64748b', 50, 38)}</div>
            <div style="min-width:0;">
              <div style="font-size:12px; font-weight:800;">R${r.seasonRound} ${r.flag} ${r.name} ${isCurrent ? '<span class="badge badge-red">下一站</span>' : ''}</div>
              <div class="text-dim">${r.circuit}・${r.laps}圈・雨${Math.round(r.rainChance * 100)}%・SC ${Math.round(r.scProb * 100)}%</div>
              ${r.completed && r.winner ? `<div class="text-gold" style="font-size:11px;">🥇 冠軍：${r.winner} ${r.playerResults?.length ? `｜我方 ${r.playerResults.map(p => `${p.code} P${p.pos}`).join(' / ')}` : ''}</div>` : ''}
            </div>
          </div>
        </div>
      `;
    }).join('')}
  `;
}

function renderWDC(state) {
  const list = getWDCStandings(state);
  return `
    <div class="card col" style="gap:4px; padding:10px;">
      <div class="card-title" style="margin-bottom:4px;">🏆 車手世界冠軍積分榜 (WDC)</div>
      ${list.map((d, idx) => {
        const team = getTeamById(state, d.teamId);
        const isMe = d.teamId === 'player';
        return `
          <div class="row-between" style="padding:5px 7px; border-radius:8px; background:${isMe ? 'rgba(0,229,255,0.16)' : idx % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'transparent'};">
            <div class="row" style="gap:7px;">
              <span class="mono" style="width:18px; font-weight:900; color:${idx === 0 ? '#ffd43b' : idx < 3 ? '#fff' : 'var(--text-dim)'};">${idx + 1}</span>
              <span style="width:4px; height:22px; border-radius:2px; background:${team.colors.primary};"></span>
              ${renderChibiDriverPortraitSVG(d, { size: 30, showNumber: false, suitColor: team.colors.primary })}
              <div>
                <div style="font-size:12px; font-weight:800;">${d.zhName} <span class="mono text-dim">${d.code}</span></div>
                <div class="text-dim" style="font-size:10px;">${team.zhName}・勝${d.seasonWins} 登台${d.seasonPodiums}</div>
              </div>
            </div>
            <span class="mono" style="font-size:13px; font-weight:900; color:${isMe ? '#00e5ff' : '#fff'};">${d.seasonPoints}</span>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderWCC(state) {
  const list = getWCCStandings(state);
  return `
    <div class="card col" style="gap:6px; padding:10px;">
      <div class="card-title" style="margin-bottom:4px;">🏭 車隊世界冠軍積分榜 (WCC)</div>
      ${list.map((row, idx) => {
        const isMe = row.team.id === 'player';
        const leadDrv = state.drivers.find(d => d.teamId === row.team.id);
        const m = getTeamPerformanceMetrics(row.team);
        return `
          <div class="col" style="gap:4px; padding:8px; border-radius:10px; background:${isMe ? 'rgba(0,229,255,0.14)' : 'rgba(255,255,255,0.03)'}; border:${isMe ? '1px solid #00e5ff' : '1px solid rgba(255,255,255,0.06)'};">
            <div class="row-between">
              <div class="row" style="gap:7px;">
                <span class="mono" style="width:18px; font-weight:900; color:${idx === 0 ? '#ffd43b' : '#fff'};">${idx + 1}</span>
                <span style="width:6px; height:22px; border-radius:3px; background:linear-gradient(180deg, ${row.team.colors.primary}, ${row.team.colors.accent});"></span>
                <div>
                  <div style="font-size:13px; font-weight:800;">${row.team.zhName} <span class="mono text-dim">${row.team.short}</span></div>
                  <div class="text-dim" style="font-size:10px;">評分 ${m.overall}（極速${m.topSpeed} 加速${m.accel} 下壓${m.downforce} 過彎${m.cornering}）</div>
                </div>
              </div>
              <span class="mono" style="font-size:15px; font-weight:900; color:${isMe ? '#00e5ff' : '#ffd43b'};">${row.points}</span>
            </div>
            <div style="display:flex; justify-content:center; padding-top:2px;">
              ${renderChibiCarGarageSVG(row.team, {
                tyre: 'S',
                helmet: leadDrv?.helmet,
                number: leadDrv?.number || '1',
                width: 190,
                height: 78
              })}
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderHistory(state) {
  if (!state.history.length) {
    return `
      <div class="card" style="text-align:center; padding:28px 16px;">
        <div style="font-size:32px;">🏆</div>
        <div style="font-size:14px; font-weight:800; margin-top:6px;">尚無完賽賽季紀錄</div>
        <div class="text-dim" style="margin-top:4px;">完成本季全數賽事後，你的車手與車隊世界冠軍獎盃將永久刻錄於此！</div>
      </div>
    `;
  }
  return state.history.slice().reverse().map(h => `
    <div class="card col" style="gap:4px;">
      <div class="row-between">
        <strong>第 ${h.season} 賽季結算</strong>
        <span class="badge ${h.wonWcc || h.wonWdc ? 'badge-gold' : 'badge-cyan'}">
          ${h.wonWdc && h.wonWcc ? '🏆 雙料世界冠軍！' : h.wonWcc ? '🏭 車隊冠軍！' : h.wonWdc ? '🧑‍🚀 車手冠軍！' : `WCC 第 ${h.playerWccPos} 名`}
        </span>
      </div>
      <div class="text-dim">WDC 冠軍：${h.wdcWinner}｜WCC 冠軍：${h.wccWinner}｜我方積分 ${h.playerPoints}</div>
    </div>
  `).join('');
}
