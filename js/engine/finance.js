// 硬核財務系統：現金流、F1 預算帽 (Cost Cap)、贊助商達標獎金、董事會信任度與破產/解僱判定

import { getPlayerDrivers, getEngineerByRole, getWCCStandings, saveGameState } from '../state.js';
import { SPONSORS_POOL } from '../data/sponsors.js';

export const BANKRUPTCY_THRESHOLD = -5.0; // 現金跌破 -$5.0M 即宣告破產 Game Over

export function getActiveSponsor(state) {
  return SPONSORS_POOL.find(s => s.id === state.finance.sponsorId) || SPONSORS_POOL[0];
}

export function getSponsorContractLength(state) {
  return state.calendarMode === 'short' ? 4 : 6;
}

export function getSponsorBreakFee(state) {
  const left = state.finance.sponsorContractLeft ?? 0;
  if (left <= 0) return 0;
  const cur = getActiveSponsor(state);
  // Early termination penalty: 65% of remaining fixed per-race contract value (min $1.5M)
  return +Math.max(1.5, cur.perRace * left * 0.65).toFixed(2);
}

export function hasClaimedSponsorBonus(state, sponsorId) {
  const claimed = state.finance.claimedSponsorBonuses || [state.finance.sponsorId];
  return claimed.includes(sponsorId);
}

export function getPerRacePayroll(state) {
  const rounds = state.calendar.length || 24;
  const drivers = getPlayerDrivers(state);
  const driverTotal = drivers.reduce((s, d) => s + (d.salary || 0), 0);
  const engTotal = ['engine', 'aero', 'chassis', 'strategy']
    .map(r => getEngineerByRole(state, r)?.salary || 0)
    .reduce((a, b) => a + b, 0);
  const facUpkeep = ((state.facilities.windTunnel || 1) + (state.facilities.pitGym || 1) + (state.facilities.simulator || 1)) * 0.12;
  return +((driverTotal + engTotal) / rounds + facUpkeep).toFixed(2);
}

export function recordSpend(state, amount, label, countsTowardCap = true) {
  const roundNum = state.currentRoundIndex + 1;
  state.finance.cash = +(state.finance.cash - amount).toFixed(2);
  state.finance.ledger.unshift({ round: roundNum, label, amount: -amount });
  if (state.finance.ledger.length > 40) state.finance.ledger.pop();

  let capWarning = null;
  if (countsTowardCap) {
    state.finance.costCapSpent = +(state.finance.costCapSpent + amount).toFixed(2);
    if (state.finance.costCapSpent > state.finance.costCapLimit) {
      const fine = 1.5;
      state.finance.cash = +(state.finance.cash - fine).toFixed(2);
      state.teamPoints.player = Math.max(0, (state.teamPoints.player || 0) - 5);
      state.board.confidence = Math.max(0, state.board.confidence - 12);
      state.finance.costCapBreached = true;
      state.finance.ledger.unshift({ round: roundNum, label: '⚠️ FIA 預算帽超支罰款', amount: -fine });
      capWarning = '⚠️ 超過 F1 預算帽！遭 FIA 罰款 $1.5M 並扣除 5 車隊積分！';
    } else if (state.finance.costCapSpent >= state.finance.costCapLimit * 0.85) {
      capWarning = '注意：賽季預算帽已使用超過 85%，請謹慎控管研發支出！';
    }
  }

  checkBankruptcy(state);
  return { capWarning };
}

export function checkSponsorGoalMet(sponsor, playerStandings) {
  if (!sponsor || !playerStandings.length) return false;
  const bestPos = Math.min(...playerStandings.map(c => c.dnf ? 99 : c.pos));
  const bothFinished = playerStandings.every(c => !c.dnf);
  switch (sponsor.goalType) {
    case 'finish_both': return bothFinished;
    case 'top_12': return bestPos <= 12;
    case 'points': return bestPos <= 10;
    case 'top_6': return bestPos <= 6;
    case 'podium': return bestPos <= 3;
    default: return false;
  }
}

export function settleRaceFinances(state, raceSummary) {
  const roundNum = state.currentRoundIndex + 1;
  const sponsor = getActiveSponsor(state);
  const playerCars = raceSummary.playerCars; // [{ driverId, pos, points, dnf }]

  // 1. Race Prize Money (base participation + position bonus)
  const pointsEarned = playerCars.reduce((s, c) => s + c.points, 0);
  const bestPos = Math.min(...playerCars.map(c => c.dnf ? 22 : c.pos));
  const prizeMoney = +(1.1 + pointsEarned * 0.14 + Math.max(0, 14 - bestPos) * 0.08).toFixed(2);

  // 2. Sponsor payout + Goal bonus
  const sponsorBase = sponsor.perRace;
  const goalMet = checkSponsorGoalMet(sponsor, playerCars);
  const sponsorBonus = goalMet ? sponsor.goalBonus : 0;

  // 3. Payroll & Upkeep
  const payroll = getPerRacePayroll(state);
  const crashRepair = playerCars.filter(c => c.dnf).length * 0.9;

  const net = +(prizeMoney + sponsorBase + sponsorBonus - payroll - crashRepair).toFixed(2);
  state.finance.cash = +(state.finance.cash + net).toFixed(2);
  if ((state.finance.sponsorContractLeft ?? 0) > 0) {
    state.finance.sponsorContractLeft = Math.max(0, state.finance.sponsorContractLeft - 1);
  }

  state.finance.ledger.unshift({
    round: roundNum,
    label: `R${roundNum} 賽後收支（獎金+贊助-薪資）`,
    amount: net
  });
  if (state.finance.ledger.length > 40) state.finance.ledger.pop();

  // 4. Reputation & Board Confidence adjustment
  let confDelta = 0;
  if (bestPos <= 3) confDelta += 8;
  else if (bestPos <= 6) confDelta += 5;
  else if (bestPos <= 10) confDelta += 3;
  else if (bestPos >= 18) confDelta -= 4;
  if (goalMet) confDelta += 3;
  if (crashRepair > 0) confDelta -= 3;

  // Compare current WCC standing vs Board target
  const wcc = getWCCStandings(state);
  const wccPos = wcc.findIndex(x => x.team.id === 'player') + 1;
  if (roundNum >= 3 && wccPos > state.board.targetWccPos + 1) {
    confDelta -= 3;
  }

  state.board.confidence = Math.max(0, Math.min(100, state.board.confidence + confDelta));
  state.playerTeam.reputation = Math.max(15, Math.min(100,
    state.playerTeam.reputation + (bestPos <= 3 ? 4 : bestPos <= 10 ? 2 : bestPos <= 14 ? 1 : -1)
  ));

  checkBankruptcy(state);
  if (!state.gameOver && state.board.confidence <= 0) {
    state.gameOver = {
      reason: 'fired',
      title: '董事會提前解僱',
      desc: `車隊戰績與財務紀律未達預期，董事會信任度跌至 0%，您已被解除車隊領隊職務。`
    };
  }

  saveGameState(state);

  return {
    prizeMoney,
    sponsorBase,
    sponsorBonus,
    goalMet,
    sponsorGoalDesc: sponsor.goalDesc,
    payroll,
    crashRepair,
    net,
    confDelta,
    wccPos
  };
}

export function switchSponsor(state, sponsorId) {
  const sp = SPONSORS_POOL.find(s => s.id === sponsorId);
  if (!sp) return { ok: false, msg: '找不到贊助商' };
  if (state.playerTeam.reputation < sp.minRep) {
    return { ok: false, msg: `車隊聲望需達 ${sp.minRep} 才能簽約（目前 ${state.playerTeam.reputation}）` };
  }
  if (state.finance.sponsorId === sp.id) {
    return { ok: false, msg: '已是目前的冠名贊助商' };
  }

  if (!Array.isArray(state.finance.claimedSponsorBonuses)) {
    state.finance.claimedSponsorBonuses = [state.finance.sponsorId];
  }

  const breakFee = getSponsorBreakFee(state);
  const alreadyClaimed = hasClaimedSponsorBonus(state, sp.id);
  const bonus = alreadyClaimed ? 0 : sp.signBonus;
  const netDelta = +(bonus - breakFee).toFixed(2);

  // Prevent switching if termination fee would immediately push player into bankruptcy when net < 0
  if (netDelta < 0 && state.finance.cash + netDelta < BANKRUPTCY_THRESHOLD) {
    return { ok: false, msg: `現金不足以支付提前解約違約金（需 $${breakFee.toFixed(2)}M）` };
  }

  state.finance.sponsorId = sp.id;
  state.finance.sponsorContractLeft = getSponsorContractLength(state);
  if (!alreadyClaimed) {
    state.finance.claimedSponsorBonuses.push(sp.id);
  }

  if (breakFee > 0) {
    state.finance.cash = +(state.finance.cash - breakFee).toFixed(2);
    state.finance.ledger.unshift({
      round: state.currentRoundIndex + 1,
      label: `提前解約原贊助商違約金`,
      amount: -breakFee
    });
  }
  if (bonus > 0) {
    state.finance.cash = +(state.finance.cash + bonus).toFixed(2);
    state.finance.ledger.unshift({
      round: state.currentRoundIndex + 1,
      label: `簽約新贊助商：${sp.name}`,
      amount: bonus
    });
  } else {
    state.finance.ledger.unshift({
      round: state.currentRoundIndex + 1,
      label: `改簽贊助商：${sp.name}（本季已領簽約金）`,
      amount: 0
    });
  }
  if (state.finance.ledger.length > 40) state.finance.ledger.length = 40;

  saveGameState(state);

  if (breakFee > 0 && bonus > 0) {
    return { ok: true, msg: `已解約並簽約 ${sp.name}（簽約金 +$${bonus}M，違約金 -$${breakFee}M，淨額 ${netDelta >= 0 ? '+' : ''}$${netDelta}M）` };
  }
  if (breakFee > 0) {
    return { ok: true, msg: `已支付違約金 -$${breakFee}M 改簽 ${sp.name}（本季已領過該商簽約金）` };
  }
  if (bonus > 0) {
    return { ok: true, msg: `已簽約 ${sp.name}，獲得簽約金 +$${bonus}M（鎖定 ${state.finance.sponsorContractLeft} 站）！` };
  }
  return { ok: true, msg: `合約期滿免費改簽 ${sp.name}（本季已領過該商簽約金）` };
}

export function checkBankruptcy(state) {
  if (state.finance.cash < BANKRUPTCY_THRESHOLD && !state.gameOver) {
    state.gameOver = {
      reason: 'bankruptcy',
      title: '車隊宣告破產',
      desc: `車隊資金已跌至 $${state.finance.cash.toFixed(1)}M（低於破產紅線 $${BANKRUPTCY_THRESHOLD}M），無法支應賽車運作與薪資，被迫退出 F1 錦標賽。`
    };
  }
}
