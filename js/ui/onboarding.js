// 開局自創第 11 支 F1 車隊介面（隊名、Q版塗裝即時預覽、賽季長度、挑選初始 2 位車手）

import { LIVERY_PATTERNS, COLOR_SWATCHES, STARTER_BODY_PARTS } from '../data/teams.js';
import { DRIVERS_DATA, getDriverOverall } from '../data/drivers.js';
import { renderChibiCarGarageSVG } from '../art/chibiCarSvg.js';
import { renderChibiDriverPortraitSVG } from '../art/chibiPortraitSvg.js';
import { sfx } from '../art/audio.js';

export function renderOnboarding(container, onComplete) {
  const freeAgents = DRIVERS_DATA.filter(d => d.teamId === null);

  const draft = {
    teamName: 'Nova Chibi F1',
    shortName: 'NOV',
    colors: { primary: '#ff1e3c', secondary: '#141923', accent: '#00e5ff' },
    pattern: 'bolt',
    bodyParts: { ...STARTER_BODY_PARTS },
    calendarMode: 'full',
    driverIds: ['col', 'dru']
  };

  function draw() {
    const previewTeam = { colors: draft.colors, pattern: draft.pattern, bodyParts: draft.bodyParts };
    const firstDrv = freeAgents.find(d => d.id === draft.driverIds[0]) || freeAgents[0];

    container.innerHTML = `
      <div class="onboarding-wrap">
        <div class="hero-banner">
          <h1 class="hero-logo">🏎️ MINI GP MANAGER</h1>
          <p class="hero-sub">自創第 11 支 F1 車隊・Q 版領隊硬核策略育成</p>
        </div>

        <div class="car-showcase-box">
          <div class="row-between" style="width:100%; margin-bottom:4px;">
            <span class="badge badge-cyan">第 11 支新進車隊</span>
            <span class="badge mono" style="border:1px solid ${draft.colors.accent}; color:${draft.colors.accent}">${draft.shortName || 'NOV'}</span>
          </div>
          <div id="ob-car-svg">
            ${renderChibiCarGarageSVG(previewTeam, { tyre: 'S', helmet: firstDrv.helmet, number: firstDrv.number, width: 290, height: 122 })}
          </div>
          <div class="text-dim" style="margin-top:2px;">對手陣容：10 支現實風格 F1 車隊 & 真實車手全季激戰</div>
        </div>

        <div class="card col">
          <div class="card-title">🏷️ 車隊名稱與塗裝設計</div>
          <div class="row">
            <div style="flex:1;">
              <div class="text-dim" style="margin-bottom:3px;">車隊名稱</div>
              <input id="ob-name" class="input-field" maxlength="20" value="${escapeHtml(draft.teamName)}" placeholder="輸入你的車隊名稱" />
            </div>
            <div style="width:82px;">
              <div class="text-dim" style="margin-bottom:3px;">3 碼縮寫</div>
              <input id="ob-short" class="input-field mono" maxlength="3" value="${escapeHtml(draft.shortName)}" style="text-transform:uppercase; text-align:center;" />
            </div>
          </div>

          <div>
            <div class="text-dim" style="margin:6px 0 4px;">車身主色</div>
            <div class="swatch-grid">
              ${COLOR_SWATCHES.map(c => `
                <button class="swatch ${draft.colors.primary === c ? 'selected' : ''}" data-cslot="primary" data-color="${c}" style="background:${c}"></button>
              `).join('')}
            </div>
          </div>

          <div>
            <div class="text-dim" style="margin:6px 0 4px;">拉花點綴色</div>
            <div class="swatch-grid">
              ${COLOR_SWATCHES.map(c => `
                <button class="swatch ${draft.colors.accent === c ? 'selected' : ''}" data-cslot="accent" data-color="${c}" style="background:${c}"></button>
              `).join('')}
            </div>
          </div>

          <div>
            <div class="text-dim" style="margin:6px 0 4px;">Q 版塗裝花紋</div>
            <div class="pattern-grid">
              ${LIVERY_PATTERNS.map(p => `
                <button class="pattern-btn ${draft.pattern === p.id ? 'selected' : ''}" data-pattern="${p.id}">${p.name}</button>
              `).join('')}
            </div>
          </div>

          <div class="text-dim" style="background:#0d121d; border:1px solid var(--border); border-radius:9px; padding:7px 9px; margin-top:4px;">
            🛠️ <strong>六大組件三階段雙取向研發</strong>：賽季中可針對<strong>底盤、前翼、尾翼、側箱、車底、懸掛</strong>各進行 3 階段雙取向研發升級，進化賽車外型並打造專屬極速／下壓力／保胎風格！
          </div>
        </div>

        <div class="card col">
          <div class="card-title">📅 選擇賽季長度</div>
          <div class="grid-2">
            <button class="pattern-btn ${draft.calendarMode === 'full' ? 'selected' : ''}" data-cal="full" style="padding:10px 6px;">
              <div style="font-size:13px; color:#fff;">完整現實賽季</div>
              <div class="text-dim" style="margin-top:2px;">24 站・預算帽 $115M</div>
            </button>
            <button class="pattern-btn ${draft.calendarMode === 'short' ? 'selected' : ''}" data-cal="short" style="padding:10px 6px;">
              <div style="font-size:13px; color:#fff;">精簡經典賽季</div>
              <div class="text-dim" style="margin-top:2px;">10 站・預算帽 $58M</div>
            </button>
          </div>
        </div>

        <div class="card col">
          <div class="row-between">
            <div class="card-title">🧑‍🚀 挑選開局 2 位先發車手</div>
            <span class="badge ${draft.driverIds.length === 2 ? 'badge-green' : 'badge-red'}">已選 ${draft.driverIds.length}/2</span>
          </div>
          <div class="text-dim">開局由自由／新秀車手免費簽約起步，累積資金與聲望後可於市場挖角現役 F1 巨星！</div>
          <div class="col" style="gap:6px; margin-top:4px;">
            ${freeAgents.map(d => {
              const picked = draft.driverIds.includes(d.id);
              const ovr = getDriverOverall(d);
              return `
              <div class="row-between" data-pick-driver="${d.id}" style="padding:7px 9px; border-radius:10px; background:${picked ? 'rgba(0,229,255,0.16)' : '#0f1420'}; border:1px solid ${picked ? '#00e5ff' : 'rgba(255,255,255,0.08)'}; cursor:pointer;">
                <div class="row" style="gap:8px;">
                  ${renderChibiDriverPortraitSVG(d, { size: 42, showNumber: true, suitColor: picked ? draft.colors.primary : null })}
                  <div>
                    <div style="font-size:12px; font-weight:800;">${d.zhName} <span class="text-dim mono">${d.code}</span></div>
                    <div class="text-dim">速${d.pace}・胎${d.tyreMgmt}・攻${d.racecraft}・反${d.starts ?? 80}・${d.age}歲</div>
                  </div>
                </div>
                <div style="text-align:right;">
                  <div class="badge badge-gold mono">OVR ${ovr}</div>
                  <div class="text-dim mono" style="margin-top:2px;">$${d.salary}M/季</div>
                </div>
              </div>`;
            }).join('')}
          </div>
        </div>

        <button id="ob-start-btn" class="btn btn-primary btn-block" style="padding:14px; font-size:15px;" ${draft.driverIds.length !== 2 ? 'disabled' : ''}>
          🏁 成立車隊・進軍 F1 世界錦標賽！
        </button>
      </div>
    `;

    container.querySelector('#ob-name').addEventListener('input', e => {
      draft.teamName = e.target.value;
    });
    container.querySelector('#ob-short').addEventListener('input', e => {
      draft.shortName = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3);
      e.target.value = draft.shortName;
    });

    container.querySelectorAll('[data-cslot]').forEach(btn => {
      btn.addEventListener('click', () => {
        sfx.playClick();
        draft.colors[btn.dataset.cslot] = btn.dataset.color;
        draw();
      });
    });

    container.querySelectorAll('[data-pattern]').forEach(btn => {
      btn.addEventListener('click', () => {
        sfx.playClick();
        draft.pattern = btn.dataset.pattern;
        draw();
      });
    });

    container.querySelectorAll('[data-cal]').forEach(btn => {
      btn.addEventListener('click', () => {
        sfx.playClick();
        draft.calendarMode = btn.dataset.cal;
        draw();
      });
    });

    container.querySelectorAll('[data-pick-driver]').forEach(el => {
      el.addEventListener('click', () => {
        sfx.playClick();
        const id = el.dataset.pickDriver;
        if (draft.driverIds.includes(id)) {
          draft.driverIds = draft.driverIds.filter(x => x !== id);
        } else {
          if (draft.driverIds.length >= 2) draft.driverIds.shift();
          draft.driverIds.push(id);
        }
        draw();
      });
    });

    container.querySelector('#ob-start-btn').addEventListener('click', () => {
      if (draft.driverIds.length !== 2) return;
      sfx.playFanfare();
      onComplete(draft);
    });
  }

  draw();
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}
