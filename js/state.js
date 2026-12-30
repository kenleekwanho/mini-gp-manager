// 全域遊戲存檔與狀態管理（localStorage 持久化）

import {
  RIVAL_TEAMS, STARTER_BODY_PARTS, STARTER_UNLOCKED_PARTS, getTeamPerformanceMetrics
} from './data/teams.js?v=20261230d';
import { createEmptyUpgradesState } from './data/upgrades.js?v=20261230d';
import { DRIVERS_DATA, getDriverOverall } from './data/drivers.js';
import { ENGINEERS_POOL } from './data/engineers.js';
import { getCalendarCircuits, CIRCUITS } from './data/circuits.js';
import { SPONSORS_POOL } from './data/sponsors.js';

const SAVE_KEY = 'minigp_manager_save_v1';

export const F1_POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];

export function loadGameState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    // Sync latest real-world F1 circuit silhouettes & modular car bodyParts into existing saves automatically
    if (parsed && Array.isArray(parsed.calendar)) {
      const byId = new Map(CIRCUITS.map(c => [c.id, c]));
      for (const r of parsed.calendar) {
        const latest = byId.get(r.id);
        if (latest) {
          r.points = latest.points;
          r.hazardType = latest.hazardType;
          r.hazardTags = latest.hazardTags;
          r.signatureCorners = latest.signatureCorners;
        }
      }
    }
    if (parsed && parsed.playerTeam) {
      if (!parsed.playerTeam.bodyParts) {
        parsed.playerTeam.bodyParts = { ...STARTER_BODY_PARTS };
      }
      if (!parsed.playerTeam.unlockedParts) {
        // Starter Spec 1 unlocked + keep whatever part player already equipped before update
        parsed.playerTeam.unlockedParts = {
          rearWing: Array.from(new Set([...STARTER_UNLOCKED_PARTS.rearWing, parsed.playerTeam.bodyParts.rearWing])),
          chassis: Array.from(new Set([...STARTER_UNLOCKED_PARTS.chassis, parsed.playerTeam.bodyParts.chassis])),
          frontWing: Array.from(new Set([...STARTER_UNLOCKED_PARTS.frontWing, parsed.playerTeam.bodyParts.frontWing])),
          wheels: Array.from(new Set([...STARTER_UNLOCKED_PARTS.wheels, parsed.playerTeam.bodyParts.wheels]))
        };
      }
      if (!parsed.playerTeam.upgrades) {
        parsed.playerTeam.upgrades = createEmptyUpgradesState();
      }
    }
    if (parsed && Array.isArray(parsed.rivalTeams)) {
      const rById = new Map(RIVAL_TEAMS.map(t => [t.id, t]));
      for (const rt of parsed.rivalTeams) {
        const latest = rById.get(rt.id);
        if (latest) {
          rt.colors = { ...latest.colors };
          rt.pattern = latest.pattern;
          if (!rt.bodyParts) rt.bodyParts = { ...latest.bodyParts };
        }
      }
    }
    if (parsed && Array.isArray(parsed.drivers)) {
      const dById = new Map(DRIVERS_DATA.map(d => [d.id, d]));
      for (const d of parsed.drivers) {
        const latest = dById.get(d.id);
        if (latest) {
          if (d.starts === undefined) d.starts = latest.starts;
          if (!d.look) d.look = { ...latest.look };
        }
      }
    }
    if (parsed && parsed.finance) {
      if (!Array.isArray(parsed.finance.claimedSponsorBonuses)) {
        parsed.finance.claimedSponsorBonuses = [parsed.finance.sponsorId || 'sp_pixel'];
      }
      if (parsed.finance.sponsorContractLeft === undefined) {
        parsed.finance.sponsorContractLeft = parsed.calendarMode === 'short' ? 3 : 5;
      }
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveGameState(state) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('Save failed:', e);
  }
}

export function clearGameState() {
  localStorage.removeItem(SAVE_KEY);
}

export function createNewCareer(config) {
  const {
    teamName = 'Apex Chibi GP',
    shortName = 'ACG',
    colors = { primary: '#ff1e3c', secondary: '#141923', accent: '#00e5ff' },
    pattern = 'bolt',
    calendarMode = 'full', // 'full' (24) | 'short' (10)
    driverIds = ['col', 'dru']
  } = config;

  const calendar = getCalendarCircuits(calendarMode);
  const isShort = calendarMode === 'short';

  // Deep clone rival teams & drivers
  const rivalTeams = RIVAL_TEAMS.map(t => ({
    ...t,
    colors: { ...t.colors },
    bodyParts: { ...t.bodyParts },
    stats: { ...t.stats }
  }));

  const drivers = DRIVERS_DATA.map(d => ({
    ...d,
    helmet: { ...d.helmet },
    look: { ...d.look },
    xp: 0,
    seasonPoints: 0,
    seasonWins: 0,
    seasonPodiums: 0
  }));

  // Assign player's 2 selected drivers
  const chosenIds = driverIds.slice(0, 2);
  for (const d of drivers) {
    if (chosenIds.includes(d.id)) {
      d.teamId = 'player';
    }
  }

  // Starter 2-star engineers (1 per role)
  const starterEngineers = {
    engine: 'eng_e1',
    aero: 'eng_a1',
    chassis: 'eng_c1',
    strategy: 'eng_s1'
  };

  // Starter sponsor
  const starterSponsor = SPONSORS_POOL[0];

  const state = {
    version: 1,
    season: 1,
    calendarMode,
    currentRoundIndex: 0, // 0 .. calendar.length-1
    calendar: calendar.map(c => ({
      ...c,
      completed: false,
      winner: null,
      podium: [],
      playerResults: []
    })),
    playerTeam: {
      id: 'player',
      name: teamName.trim() || 'Apex Chibi GP',
      zhName: teamName.trim() || 'Apex Chibi GP',
      short: (shortName.trim() || 'ACG').toUpperCase().slice(0, 3),
      colors: { ...colors },
      pattern,
      bodyParts: { ...STARTER_BODY_PARTS },
      unlockedParts: {
        rearWing: [...STARTER_UNLOCKED_PARTS.rearWing],
        chassis: [...STARTER_UNLOCKED_PARTS.chassis],
        frontWing: [...STARTER_UNLOCKED_PARTS.frontWing],
        wheels: [...STARTER_UNLOCKED_PARTS.wheels]
      },
      upgrades: createEmptyUpgradesState(),
      stats: { engine: 72, chassis: 71, aero: 71, tyreCare: 72 },
      reputation: 38,
      driverIds: chosenIds
    },
    rivalTeams,
    drivers,
    engineers: starterEngineers,
    facilities: {
      windTunnel: 1,
      pitGym: 1,
      simulator: 1
    },
    activeProjects: [], // { id, part, mode, totalRaces, remainingRaces, cost, bonusMin, bonusMax }
    finance: {
      cash: isShort ? 26.0 : 34.0, // $M
      costCapLimit: isShort ? 58.0 : 115.0,
      costCapSpent: 0,
      costCapBreached: false,
      sponsorId: starterSponsor.id,
      sponsorContractLeft: isShort ? 4 : 6,
      claimedSponsorBonuses: [starterSponsor.id],
      ledger: [
        { round: 0, label: '車隊成立初始資金＋冠名簽約', amount: isShort ? 26.0 : 34.0 }
      ]
    },
    board: {
      confidence: 68, // 0 - 100
      targetWccPos: 9, // Season 1 realistic target for 11th expansion team!
      targetDesc: '第 1 賽季：車隊積分榜第 9 名以上'
    },
    teamPoints: {}, // teamId -> points (supports FIA cost-cap deductions)
    history: [], // past season records { season, wdcWinner, wccWinner, playerWccPos, playerPoints, wonWdc, wonWcc }
    gameOver: null // null or { reason: 'bankruptcy'|'fired', title, desc }
  };

  // Init teamPoints map
  state.teamPoints.player = 0;
  for (const t of rivalTeams) state.teamPoints[t.id] = 0;

  saveGameState(state);
  return state;
}

export function getAllTeams(state) {
  return [state.playerTeam, ...state.rivalTeams];
}

export function getTeamById(state, teamId) {
  if (teamId === 'player') return state.playerTeam;
  return state.rivalTeams.find(t => t.id === teamId) || state.playerTeam;
}

export function getPlayerDrivers(state) {
  return state.playerTeam.driverIds
    .map(id => state.drivers.find(d => d.id === id))
    .filter(Boolean);
}

export function getEngineerByRole(state, role) {
  const id = state.engineers[role];
  return ENGINEERS_POOL.find(e => e.id === id) || ENGINEERS_POOL.find(e => e.role === role);
}

export function getPlayerPitStopTime(state) {
  const stratEng = getEngineerByRole(state, 'strategy');
  const gymLvl = state.facilities.pitGym || 1;
  // Base 3.25s, reduced by strategy engineer rating & pit gym level -> down to ~1.95s
  const engReduction = ((stratEng?.rating || 68) - 60) * 0.018;
  const gymReduction = (gymLvl - 1) * 0.14;
  return Math.max(1.92, +(3.25 - engReduction - gymReduction).toFixed(2));
}

export function getTeamCarOverall(team) {
  return getTeamPerformanceMetrics(team).overall;
}

export function getGridAverageMetrics(state) {
  const all = state.rivalTeams.map(t => getTeamPerformanceMetrics(t));
  const avg = key => Math.round(all.reduce((s, m) => s + m[key], 0) / Math.max(1, all.length));
  return {
    topSpeed: avg('topSpeed'),
    accel: avg('accel'),
    downforce: avg('downforce'),
    cornering: avg('cornering'),
    tyreCare: avg('tyreCare'),
    aeroEff: avg('aeroEff')
  };
}

export function getWDCStandings(state) {
  return state.drivers
    .filter(d => d.teamId !== null)
    .slice()
    .sort((a, b) =>
      (b.seasonPoints - a.seasonPoints) ||
      (b.seasonWins - a.seasonWins) ||
      (b.seasonPodiums - a.seasonPodiums) ||
      (getDriverOverall(b) - getDriverOverall(a))
    );
}

export function getWCCStandings(state) {
  return getAllTeams(state)
    .map(t => ({
      team: t,
      points: state.teamPoints[t.id] || 0,
      overall: getTeamCarOverall(t)
    }))
    .sort((a, b) => (b.points - a.points) || (b.overall - a.overall));
}

export function getCurrentRound(state) {
  return state.calendar[state.currentRoundIndex] || null;
}

export function startNextSeason(state) {
  const wdc = getWDCStandings(state);
  const wcc = getWCCStandings(state);
  const playerWccIdx = wcc.findIndex(x => x.team.id === 'player');
  const playerWccPos = playerWccIdx + 1;
  const wonWcc = playerWccPos === 1;
  const wonWdc = wdc[0]?.teamId === 'player';

  state.history.push({
    season: state.season,
    wdcWinner: wdc[0] ? `${wdc[0].zhName} (${wdc[0].code})` : '-',
    wccWinner: wcc[0] ? wcc[0].team.zhName : '-',
    playerWccPos,
    playerPoints: state.teamPoints.player || 0,
    wonWdc,
    wonWcc
  });

  // End-of-season WCC prize payout
  const seasonPrize = Math.max(4, (12 - playerWccPos) * 2.2);
  state.finance.cash = +(state.finance.cash + seasonPrize).toFixed(2);

  // Check end-of-season Board confidence evaluation
  if (playerWccPos <= state.board.targetWccPos) {
    state.board.confidence = Math.min(100, state.board.confidence + 18);
  } else {
    const miss = playerWccPos - state.board.targetWccPos;
    state.board.confidence = Math.max(0, state.board.confidence - miss * 14);
  }

  if (state.board.confidence <= 0) {
    state.gameOver = {
      reason: 'fired',
      title: '董事會解僱通知',
      desc: `第 ${state.season} 賽季僅獲車隊第 ${playerWccPos} 名（目標第 ${state.board.targetWccPos} 名），董事會對車隊表現失去信心，決定解除您的領隊職務。`
    };
    saveGameState(state);
    return { seasonPrize, fired: true };
  }

  // Advance season
  state.season += 1;
  state.currentRoundIndex = 0;
  const cal = getCalendarCircuits(state.calendarMode);
  state.calendar = cal.map(c => ({
    ...c,
    completed: false,
    winner: null,
    podium: [],
    playerResults: []
  }));

  // Reset season points
  state.teamPoints.player = 0;
  for (const t of state.rivalTeams) state.teamPoints[t.id] = 0;

  // Driver aging & natural off-season growth
  for (const d of state.drivers) {
    d.seasonPoints = 0;
    d.seasonWins = 0;
    d.seasonPodiums = 0;
    d.age += 1;
    if (d.age <= 25 && d.growth > 0) {
      d.pace = Math.min(99, d.pace + Math.ceil(d.growth * 0.4));
      d.tyreMgmt = Math.min(99, d.tyreMgmt + Math.ceil(d.growth * 0.35));
      d.consistency = Math.min(99, d.consistency + Math.ceil(d.growth * 0.35));
    } else if (d.age >= 38) {
      d.pace = Math.max(70, d.pace - 1);
    }
  }

  // Mild off-season regulation shift on all teams so hierarchy stays lively
  for (const t of state.rivalTeams) {
    for (const k of ['engine', 'chassis', 'aero', 'tyreCare']) {
      t.stats[k] = Math.min(99, Math.max(68, Math.round(t.stats[k] + (Math.random() * 3 - 1))));
    }
  }

  // Reset Cost Cap & set new Board target
  const isShort = state.calendarMode === 'short';
  state.finance.costCapLimit = isShort ? 62.0 : 120.0;
  state.finance.costCapSpent = 0;
  state.finance.costCapBreached = false;
  state.finance.sponsorContractLeft = 0; // Off-season: free to negotiate a new season sponsor!
  state.finance.claimedSponsorBonuses = [state.finance.sponsorId];
  state.finance.ledger.unshift({
    round: 0,
    label: `第 ${state.season - 1} 季車隊第 ${playerWccPos} 名分紅`,
    amount: seasonPrize
  });

  const nextTarget = Math.max(1, Math.min(playerWccPos - 1, state.season === 2 ? 6 : state.season === 3 ? 3 : 1));
  state.board.targetWccPos = nextTarget;
  state.board.targetDesc = nextTarget === 1
    ? `第 ${state.season} 賽季：衝擊車隊世界冠軍（WCC 第 1 名）！`
    : `第 ${state.season} 賽季：車隊積分榜第 ${nextTarget} 名以上`;

  saveGameState(state);
  return { seasonPrize, fired: false };
}
