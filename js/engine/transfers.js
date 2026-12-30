// 真實 F1 車手轉會意願評估系統（綜合車隊 WCC 排名、戰車六維實力、車隊聲望與簽約資金）

import { getWCCStandings, getTeamCarOverall } from '../state.js?v=20261230g';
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

// 依據選擇之合約年期（1年／2年／3年），計算實際簽約金與年薪條件
export function getContractSignTerms(state, driver, baseEval, years = 2) {
  const y = Math.max(1, Math.min(3, Number(years) || 2));
  const feeMult = y === 1 ? 1.0 : y === 2 ? 1.12 : 1.28;
  const salaryMult = y === 1 ? 1.08 : y === 2 ? 1.0 : 0.94;
  const fee = +(baseEval.requiredFee * feeMult).toFixed(2);
  const salary = +(driver.salary * salaryMult).toFixed(1);

  // Veterans (>=38) or hesitant ('premium') drivers may decline a 3-year lock-in
  let termBlocked = false;
  let termNote = y === 1
    ? '短約彈性高，但年底就需重新續約談判'
    : y === 2
      ? '標準主力複數年合約，兼顧穩定與成本'
      : '長約鎖定核心戰力並享年薪折扣（簽約金較高）';

  if (y === 3 && driver.age >= 38) {
    termBlocked = true;
    termNote = `${driver.zhName} 年紀較長（${driver.age} 歲），傾向只簽 1~2 年約。`;
  } else if (y === 3 && baseEval.status === 'premium') {
    termBlocked = true;
    termNote = `${driver.zhName} 目前對車隊競爭力尚有保留，最多只願簽 1~2 年約。`;
  }

  const canAfford = (state.finance.cash - fee) >= BANKRUPTCY_THRESHOLD;
  return {
    years: y,
    fee,
    salary,
    termBlocked,
    termNote,
    canAfford,
    canSign: baseEval.status !== 'refused' && !termBlocked && canAfford
  };
}

// 尋找目前可能對我方即將到期車手伸出橄欖枝的豪門／競爭對手車隊
export function findPoachingRivalTeam(state, driver) {
  const ovr = getDriverOverall(driver);
  const wcc = getWCCStandings(state);
  const myWccIdx = wcc.findIndex(x => x.team.id === 'player');
  const myCarOvr = getTeamCarOverall(state.playerTeam);

  const betterRivals = state.rivalTeams
    .filter(rt => {
      const rtIdx = wcc.findIndex(x => x.team.id === rt.id);
      return rtIdx < myWccIdx || getTeamCarOverall(rt) > myCarOvr + 2;
    })
    .sort((a, b) => getTeamCarOverall(b) - getTeamCarOverall(a));

  for (const rt of betterRivals) {
    const rtDrivers = state.drivers.filter(d => d.teamId === rt.id);
    const weakest = rtDrivers.sort((a, b) => getDriverOverall(a) - getDriverOverall(b))[0];
    if (weakest && ovr >= getDriverOverall(weakest) - 2) {
      return rt;
    }
  }
  return null;
}

export const RENEWAL_OFFER_TIERS = [
  { id: 'standard', icon: '💼', name: '標準續約', salaryMult: 1.04, bonusMult: 1.0, moodBonus: 0 },
  { id: 'raise', icon: '💰', name: '加薪誠意約', salaryMult: 1.18, bonusMult: 1.6, moodBonus: 20 },
  { id: 'supermax', icon: '👑', name: '頂薪核心約', salaryMult: 1.35, bonusMult: 2.4, moodBonus: 38 }
];

// 評估我方車手續約意願（綜合車隊實力、對手挖角威脅、車手總評、續約年期與薪資誠意）
export function evaluateDriverRenewal(state, driver, offerYears = 2, offerTierId = 'standard') {
  const ovr = getDriverOverall(driver);
  const wcc = getWCCStandings(state);
  const myWccPos = wcc.findIndex(x => x.team.id === 'player') + 1;
  const myCarOvr = getTeamCarOverall(state.playerTeam);
  const myRep = state.playerTeam.reputation || 38;
  const tier = RENEWAL_OFFER_TIERS.find(t => t.id === offerTierId) || RENEWAL_OFFER_TIERS[0];
  const years = Math.max(1, Math.min(3, Number(offerYears) || 2));
  const poachingRival = findPoachingRivalTeam(state, driver);

  // Market salary scales up if player trained a rookie into a superstar!
  const marketSalary = +(Math.max(driver.salary, Math.max(1.2, (ovr - 74) * 0.72))).toFixed(1);
  const yearSalAdj = years === 1 ? 1.06 : years === 3 ? 0.95 : 1.0;
  const newSalary = +(marketSalary * tier.salaryMult * yearSalAdj).toFixed(1);

  const baseBonus = Math.max(0.6, +(marketSalary * 0.24 * (years === 1 ? 0.85 : years === 2 ? 1.05 : 1.3)).toFixed(2));
  const signingBonus = +(baseBonus * tier.bonusMult).toFixed(2);

  // Base loyalty & ambition score
  let willingness = 82;
  // Gap between driver's talent and car performance (stars get restless in slow cars!)
  const carGap = ovr - myCarOvr;
  if (carGap > 8) willingness -= (carGap - 8) * 3.8;
  else if (carGap < 0) willingness += Math.min(14, Math.abs(carGap) * 1.5);

  // WCC ranking impact
  if (myWccPos <= 3) willingness += 15;
  else if (myWccPos <= 6) willingness += 6;
  else if (myWccPos >= 9 && ovr >= 84) willingness -= 18;

  // Reputation & Poaching Rival threat!
  if (poachingRival) {
    willingness -= ovr >= 88 ? 24 : 14;
  }
  if (myRep >= 70) willingness += 8;

  // Long 3-year contract hesitation if team isn't top tier yet or driver is veteran
  if (years === 3 && (myWccPos > 5 || driver.age >= 37)) {
    willingness -= 14;
  } else if (years === 1) {
    willingness += 8;
  }

  // Offer generosity bonus
  willingness += tier.moodBonus;

  const willingnessPct = Math.max(12, Math.min(100, Math.round(willingness)));
  const canAfford = (state.finance.cash - signingBonus) >= BANKRUPTCY_THRESHOLD;
  const alreadyLeaving = Boolean(driver.leavingToTeamId);
  const blockedThisSeason = driver.renewalRefusedSeason === state.season;

  let quote;
  if (alreadyLeaving) {
    const rt = state.rivalTeams.find(t => t.id === driver.leavingToTeamId);
    quote = `我已經決定季末轉投${rt?.zhName || '其他車隊'}，本季不再進行續約談判。`;
  } else if (willingnessPct >= 90) {
    quote = '我很喜歡車隊的氣氛與發展方向，這份續約條件我非常滿意，馬上簽字！';
  } else if (willingnessPct >= 65) {
    quote = poachingRival
      ? `老實說${poachingRival.zhName}有聯繫我，但只要貴隊展現誠意，我願意認真考慮留隊。`
      : '我對續約抱持開放態度，這份報價有一定機會讓我點頭。';
  } else if (willingnessPct >= 40) {
    quote = poachingRival
      ? `${poachingRival.zhName}的戰車更具爭冠實力，若要我留下必須提高薪資或縮短年期！`
      : '我渴望更有競爭力的賽車，這份合約讓我很猶豫，有可能會拒絕並另謀高就。';
  } else {
    quote = poachingRival
      ? `我認為自己已具備豪門實力，目前非常傾向季末轉投${poachingRival.zhName}！`
      : '目前車隊戰力與我的職業目標差距太大，我大機率會拒絕這份續約。';
  }

  return {
    years,
    tier,
    newSalary,
    signingBonus,
    willingnessPct,
    poachingRival,
    canAfford,
    alreadyLeaving,
    blockedThisSeason,
    canOffer: !alreadyLeaving && !blockedThisSeason && canAfford,
    quote
  };
}
