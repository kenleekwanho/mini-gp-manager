// 真實 F1 車手轉會意願評估系統（綜合車隊 WCC 排名、戰車六維實力、車隊聲望與簽約資金）

import { getWCCStandings, getTeamCarOverall } from '../state.js';
import { getDriverOverall } from '../data/drivers.js';
import { BANKRUPTCY_THRESHOLD } from './finance.js';

export function evaluateDriverTransfer(state, driver) {
  const ovr = getDriverOverall(driver);
  const isFree = driver.teamId === null;
  const wcc = getWCCStandings(state);
  const myWccPos = wcc.findIndex(x => x.team.id === 'player') + 1;
  const rivalWccPos = isFree ? 12 : (wcc.findIndex(x => x.team.id === driver.teamId) + 1);
  const myCarOvr = getTeamCarOverall(state.playerTeam);
  const myRep = state.playerTeam.reputation || 35;

  // Define realistic tier thresholds
  let tierLabel = '新秀 / 自由車手';
  let minCar = 65;
  let minRep = 30;
  let maxWccPos = 11;
  let allowPremiumStretch = true;

  if (ovr >= 90) {
    tierLabel = '🌟 冠軍巨星';
    minCar = 85;
    minRep = 78;
    maxWccPos = 4;
    allowPremiumStretch = false; // Superstars refuse backmarkers regardless of money unless at least 2/3 & top-6
  } else if (ovr >= 85) {
    tierLabel = '🔥 一線主力';
    minCar = 80;
    minRep = 62;
    maxWccPos = 6;
  } else if (ovr >= 81) {
    if (isFree) {
      tierLabel = '🏁 自由資深老將';
      minCar = 70;
      minRep = 36;
      maxWccPos = 11;
    } else {
      tierLabel = '⚙️ 現役中游好手';
      minCar = 75;
      minRep = 48;
      maxWccPos = Math.max(9, rivalWccPos); // Either Top 9 or ranked above his current team
    }
  } else if (!isFree) {
    tierLabel = '🌱 現役潛力新秀';
    minCar = 70;
    minRep = 38;
    maxWccPos = 10;
  }

  // Note: Before Round 1 completes (0 points for everyone), WCC rank uses car overall order cleanly
  const checks = [
    {
      id: 'wcc',
      label: `車隊排名需前 ${maxWccPos} 名`,
      current: `目前第 ${myWccPos} 名`,
      met: myWccPos <= maxWccPos || (!isFree && myWccPos < rivalWccPos)
    },
    {
      id: 'car',
      label: `戰車評分需達 ${minCar}`,
      current: `目前 ${myCarOvr}`,
      met: myCarOvr >= minCar
    },
    {
      id: 'rep',
      label: `車隊聲望需達 ${minRep}`,
      current: `目前 ${myRep}`,
      met: myRep >= minRep
    }
  ];

  const missed = checks.filter(c => !c.met);
  let status = 'willing'; // 'willing' | 'premium' | 'refused'
  let requiredFee = driver.buyout;
  let quote = '貴隊極具競爭力，我很期待加入一起衝擊頒獎台！';

  if (missed.length === 0) {
    status = 'willing';
    requiredFee = driver.buyout;
    quote = isFree
      ? '我迫不及待想重返 F1 賽場，只要談妥條件隨時能簽約！'
      : '貴隊的戰車實力與排名令人印象深刻，我願意接受合約挑戰！';
  } else if (missed.length === 1 && (allowPremiumStretch || (myWccPos <= 6 && myCarOvr >= 81))) {
    // Only 1 criterion missed -> willing ONLY if player pays a +35% persuasion premium!
    status = 'premium';
    requiredFee = +(driver.buyout * 1.35).toFixed(2);
    quote = `貴隊離我的目標還差一點（${missed[0].label}），除非開出 1.35 倍重金簽約金（$${requiredFee}M），否則我傾向留在原處。`;
  } else {
    status = 'refused';
    requiredFee = driver.buyout;
    quote = ovr >= 90
      ? '我的目標是爭奪世界冠軍，目前不會考慮排名與戰車實力不足的車隊。'
      : '感謝邀請，但我需要看到貴隊在戰車研發與車隊積分榜上有更強的競爭力。';
  }

  const canAfford = (state.finance.cash - requiredFee) >= BANKRUPTCY_THRESHOLD;

  return {
    tierLabel,
    status, // 'willing' | 'premium' | 'refused'
    canSign: status !== 'refused' && canAfford,
    canAfford,
    requiredFee,
    checks,
    quote
  };
}
