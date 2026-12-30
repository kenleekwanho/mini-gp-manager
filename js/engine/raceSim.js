// 核心即時比賽策略引擎：動態天氣、五種配方胎、胎崖、VSC/黃旗/安全車、ERS、車隊讓車、Undercut/Overcut 與進站幽靈落點預測

import { getTeamById, getPlayerPitStopTime, getEngineerByRole, F1_POINTS } from '../state.js';
import { getTeamPerformanceMetrics } from '../data/teams.js?v=20261230d';
import { evaluateCarSetupSynergy } from '../data/upgrades.js?v=20261230d';
import { WEATHER_STATES } from './qualifying.js';

export const PIT_STRATEGY_PLANS = [
  { id: 'one_stop', short: '1停', icon: '1️⃣', name: '一停穩健', desc: '延長首段里程減少進站，穩健保胎並伺機 Overcut' },
  { id: 'two_stop', short: '2停', icon: '2️⃣', name: '二停進攻', desc: '較短節段配偏軟胎全速推進，壓縮單圈時間' },
  { id: 'undercut', short: 'UC', icon: '⚡', name: '搶先Undercut', desc: '遇前車胎衰或亂流主動提早進站，靠新胎反超' },
  { id: 'sc_wait', short: 'SC', icon: '🧠', name: '賭安全車應變', desc: '保胎延長首段，伺機吃下 SC／VSC 折扣進站窗口' }
];

export function getStrategyChiefProfile(state) {
  const eng = getEngineerByRole(state, 'strategy');
  const rating = eng?.rating || 69;
  const stars = eng?.stars || 2;
  const iq = Math.max(0, Math.min(1, (rating - 60) / 38));
  const tierLabel = rating >= 94 ? '👑 傳奇神算'
    : rating >= 86 ? '💎 專家指揮'
      : rating >= 76 ? '✅ 穩健執行'
        : '⚠️ 基礎執行';
  const tierColor = rating >= 94 ? '#ffd43b'
    : rating >= 86 ? '#00e5ff'
      : rating >= 76 ? '#22e584'
        : '#f59e0b';
  const reactCooldownSec = Math.round(52 - iq * 44); // ~42s (2★) -> ~28s (3★) -> ~16s (4★) -> ~8s (5★)
  const scReactChance = +(0.42 + iq * 0.58).toFixed(2); // ~0.55 (2★) -> ~0.71 (3★) -> ~0.88 (4★) -> ~0.99 (5★)
  const weatherPreempt = rating >= 86;
  const trafficAware = rating >= 85;
  const doubleStackSmart = rating >= 78;
  const blunderRate = Math.max(0, +((0.26 - iq * 0.28)).toFixed(2)); // ~0.19 (2★) -> ~0.12 (3★) -> 0.0 (4-5★)

  return {
    eng,
    name: eng?.name || '策略主管',
    rating,
    stars,
    iq,
    tierLabel,
    tierColor,
    reactCooldownSec,
    scReactChance,
    weatherPreempt,
    trafficAware,
    doubleStackSmart,
    blunderRate
  };
}

export function estimateStrategyStintPlan(startTyre, planId, circuit, tyreCare = 75, driverTyreMgmt = 80, willRain = false) {
  const laps = circuit?.laps || 28;
  const estStart = estimateTyreLaps(startTyre, circuit, tyreCare, driverTyreMgmt);
  if (!TYRE_SPECS[startTyre]?.dry) {
    return `🌧️ 雨胎起跑 → 依賽道乾濕度自動換胎（${planId === 'two_stop' ? '積極進攻' : '靈活應變'}）`;
  }
  if (planId === 'one_stop') {
    const pit1 = Math.max(6, Math.min(laps - 6, Math.round(Math.min(estStart * 1.05, laps * 0.48))));
    const next = startTyre === 'H' ? 'M' : 'H';
    return `L1 ${startTyre} → L${pit1} 換 ${next}（預計 1 停完賽${willRain ? '・遇雨轉雨胎' : ''}）`;
  }
  if (planId === 'two_stop') {
    const pit1 = Math.max(5, Math.min(laps - 10, Math.round(Math.min(estStart * 0.85, laps * 0.32))));
    const pit2 = Math.max(pit1 + 5, Math.min(laps - 5, Math.round(laps * 0.66)));
    const next1 = startTyre === 'S' ? 'M' : 'S';
    const next2 = next1 === 'S' ? 'M' : 'S';
    return `L1 ${startTyre} → L${pit1} ${next1} → L${pit2} ${next2}（2 停強攻）`;
  }
  if (planId === 'undercut') {
    const pit1 = Math.max(4, Math.min(laps - 10, Math.round(Math.min(estStart * 0.78, laps * 0.30))));
    const next = startTyre === 'S' ? 'M' : 'S';
    return `L1 ${startTyre} → L${pit1} 前後伺機搶換 ${next} 發動 Undercut`;
  }
  // sc_wait
  const pit1 = Math.max(7, Math.min(laps - 5, Math.round(Math.min(estStart * 1.12, laps * 0.56))));
  const next = startTyre === 'H' ? 'M' : 'H';
  return `L1 ${startTyre} 保胎延至 ~L${pit1}，優先吃 SC／VSC 折扣進站換 ${next}`;
}

export const TYRE_SPECS = {
  S: { code: 'S', name: '軟胎 (紅)', color: '#ff2e43', gripDelta: -1.45, freshBonus: -0.95, degMult: 1.18, wearPerLap: 7.8, dry: true, idealMinWet: 0, idealMaxWet: 18 },
  M: { code: 'M', name: '中性胎 (黃)', color: '#ffd43b', gripDelta: -0.42, freshBonus: -0.60, degMult: 1.00, wearPerLap: 5.0, dry: true, idealMinWet: 0, idealMaxWet: 20 },
  H: { code: 'H', name: '硬胎 (白)', color: '#eef2f6', gripDelta: 0.72,  freshBonus: -0.35, degMult: 0.84, wearPerLap: 3.1, dry: true, idealMinWet: 0, idealMaxWet: 22 },
  I: { code: 'I', name: '半雨胎 (綠)', color: '#22c55e', gripDelta: 1.75,  freshBonus: -0.45, degMult: 1.05, wearPerLap: 5.0, dry: false, idealMinWet: 20, idealMaxWet: 72 },
  W: { code: 'W', name: '全雨胎 (藍)', color: '#3b82f6', gripDelta: 3.40,  freshBonus: -0.35, degMult: 0.95, wearPerLap: 4.1, dry: false, idealMinWet: 60, idealMaxWet: 100 }
};

// Unified F1 Tyre Physics Model: calculates exact lap-time delta (sec/lap) from compound, fresh peak grip, progressive wear & cliff!
export function getTyrePaceEffect(compound, tyreLife = 100) {
  const spec = TYRE_SPECS[compound] || TYRE_SPECS.M;
  const life = Math.max(0, Math.min(100, tyreLife));
  const wearUsed = 100 - life;

  // 1. Fresh-tyre peak grip surge (100% -> 82% life): gives a decisive Undercut & out-lap speed burst!
  const freshRatio = life > 82 ? (life - 82) / 18 : 0;
  const freshDelta = (spec.freshBonus || 0) * freshRatio;

  // 2. Non-linear progressive tyre degradation (softs drop steeper, hards hold steadier)
  const degMult = spec.degMult || 1.0;
  const wearDelta = (wearUsed * 0.036 + Math.pow(wearUsed / 42, 2.0) * 0.65) * degMult;

  // 3. Dramatic F1 Tyre Cliff below 32% life!
  let cliffDelta = 0;
  if (life < 32) {
    cliffDelta = (32 - life) * 0.22 + Math.pow(Math.max(0, 22 - life), 1.45) * 0.14;
  }

  const totalDelta = spec.gripDelta + freshDelta + wearDelta + cliffDelta;
  let stateLabel = '穩定';
  let stateTone = 'normal';
  if (life >= 84) { stateLabel = '⚡新胎'; stateTone = 'fresh'; }
  else if (life < 32) { stateLabel = '🔥胎崖'; stateTone = 'cliff'; }
  else if (life < 52) { stateLabel = '📉衰退'; stateTone = 'worn'; }

  return {
    totalDelta: +totalDelta.toFixed(2),
    freshDelta: +freshDelta.toFixed(2),
    wearDelta: +(wearDelta + cliffDelta).toFixed(2),
    inCliff: life < 32,
    stateLabel,
    stateTone
  };
}

export function estimateTyreLaps(compound, circuit, tyreCare = 75, driverTyreMgmt = 80) {
  const spec = TYRE_SPECS[compound];
  const carFactor = 1.18 - (tyreCare / 100) * 0.32;
  const drvFactor = 1.15 - (driverTyreMgmt / 100) * 0.28;
  const perLap = spec.wearPerLap * (circuit.tyreWear || 1.0) * carFactor * drvFactor;
  // Usable life down to cliff (30%)
  return Math.max(4, Math.round(70 / perLap));
}

// High-precision real-world F1 circuit geometry lookup for 2D Canvas rendering
export class TrackGeometry {
  constructor(points) {
    this.rawPoints = points;
    this.samples = [];
    this.buildSamples(440);
  }

  buildSamples(numSamples) {
    const pts = this.rawPoints;
    const n = pts.length;

    // Preserve exact real GPS corners & hairpins using arc-length resampling
    const cumLen = [0];
    let total = 0;
    for (let i = 1; i <= n; i++) {
      const a = pts[i - 1];
      const b = pts[i % n];
      total += Math.hypot(b[0] - a[0], b[1] - a[1]);
      cumLen.push(total);
    }

    const resampled = [];
    for (let k = 0; k < numSamples; k++) {
      const target = (k / numSamples) * total;
      let idx = 0;
      while (idx < n - 1 && cumLen[idx + 1] < target) idx++;
      const segLen = cumLen[idx + 1] - cumLen[idx] || 1;
      const f = (target - cumLen[idx]) / segLen;
      const a = pts[idx];
      const b = pts[(idx + 1) % n];
      resampled.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
    }

    // Compute smooth tangent angles across adjacent resampled points
    this.samples = [];
    for (let k = 0; k < numSamples; k++) {
      const prev = resampled[(k - 1 + numSamples) % numSamples];
      const curr = resampled[k];
      const next = resampled[(k + 1) % numSamples];
      const angle = Math.atan2(next[1] - prev[1], next[0] - prev[0]);
      this.samples.push({ x: curr[0], y: curr[1], angle });
    }

    // Automatically detect real F1 corner apexes & outward normal vectors for Turn Numbers (T1, T2, ...)
    this.turns = this.detectTurns();
  }

  detectTurns() {
    const N = this.samples.length;
    const w = 7;
    const curv = new Array(N).fill(0);
    for (let k = 0; k < N; k++) {
      const p0 = this.samples[(k - w + N) % N];
      const p1 = this.samples[k];
      const p2 = this.samples[(k + w) % N];
      const a1 = Math.atan2(p1.y - p0.y, p1.x - p0.x);
      const a2 = Math.atan2(p2.y - p1.y, p2.x - p1.x);
      let da = a2 - a1;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      curv[k] = da;
    }

    const peaks = [];
    const minSep = Math.round(N * 0.036);
    for (let k = 6; k < N - 6; k++) {
      const c = Math.abs(curv[k]);
      if (c < 0.42) continue;
      let isPeak = true;
      for (let d = -8; d <= 8; d++) {
        if (Math.abs(curv[(k + d + N) % N]) > c) {
          isPeak = false;
          break;
        }
      }
      if (!isPeak) continue;
      if (peaks.length && (k - peaks[peaks.length - 1].k) < minSep) continue;

      const s = this.samples[k];
      // Outward vector pointing AWAY from the inside of the turn apex
      // If da > 0 (turns right in screen coords), left normal is outward: (sin(a), -cos(a))
      // If da < 0 (turns left in screen coords), right normal is outward: (-sin(a), cos(a))
      const sign = curv[k] > 0 ? 1 : -1;
      const nx = Math.sin(s.angle) * sign;
      const ny = -Math.cos(s.angle) * sign;
      peaks.push({ k, num: peaks.length + 1, x: s.x, y: s.y, nx, ny });
    }
    return peaks;
  }

  sample(progress01) {
    const p = ((progress01 % 1) + 1) % 1;
    const fIdx = p * this.samples.length;
    const i0 = Math.floor(fIdx) % this.samples.length;
    const i1 = (i0 + 1) % this.samples.length;
    const t = fIdx - Math.floor(fIdx);
    const a = this.samples[i0];
    const b = this.samples[i1];
    let da = b.angle - a.angle;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    return {
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
      angle: a.angle + da * t
    };
  }
}

export class RaceSimulator {
  constructor(state, circuit, qualiResult, weekendWeather, playerStartTyres, callbacks = {}, playerPlanConfig = null) {
    this.state = state;
    this.circuit = circuit;
    this.qualiResult = qualiResult;
    this.weekendWeather = weekendWeather;
    this.callbacks = callbacks; // { onRadio, onFlagChange, onFinish, onPitComplete }
    this.geometry = new TrackGeometry(circuit.points);
    this.strategyChief = getStrategyChiefProfile(state);
    this.playerPlanConfig = playerPlanConfig || { strategies: ['one_stop', 'two_stop'], autoStart: [false, false] };

    this.totalLaps = circuit.laps;
    this.raceTime = 0; // simulated race seconds
    this.finished = false;
    this.flag = 'GREEN'; // GREEN | YELLOW | VSC | SC | FINISH
    this.flagTimer = 0;
    this.flagReason = '';
    this.scProgress = 0;
    this.incidentCooldown = (circuit.scProb || 0.35) >= 0.45 ? 18 : 34; // Street tracks can have Lap 1-2 T1 chaos!
    this.lap1ChaosChecked = false;
    this.scDeployedCount = 0;
    this.redFlagCount = 0;
    this.redFlagPending = false;
    this.trackEffect = null; // { id, label, timer, gripPenalty, spinMult }
    this.squallTriggered = false;

    // Dynamic weather state
    this.currentPhaseIdx = 0;
    this.weatherId = weekendWeather.phases[0];
    this.wetness = WEATHER_STATES[this.weatherId].targetWetness;
    this.wetRaceOccurred = this.wetness >= 22;

    // Strategy metrics for post-race rating
    this.metrics = {
      undercutCount: 0,
      overcutCount: 0,
      scPitCount: 0,
      fastestLapCarId: null,
      fastestLapTime: Infinity
    };

    this.radioLog = [];
    this.incidentLog = []; // Structured feed of collisions, engine DNFs, FIA penalties, pit mishaps for post-race debrief
    this.wrecks = []; // Trackside smoking wrecks cleared when SC/VSC ends!
    this.playerPitStopSec = getPlayerPitStopTime(state);

    // Initialize 22 cars on the grid
    this.cars = qualiResult.grid.map((entry, idx) => {
      const isPlayer = entry.team.id === 'player';
      const playerSlot = isPlayer ? state.playerTeam.driverIds.indexOf(entry.driver.id) : -1;
      const startTyre = isPlayer
        ? (playerStartTyres[playerSlot] || (this.wetness >= 60 ? 'W' : this.wetness >= 22 ? 'I' : 'M'))
        : this.chooseAIStartTyre(idx);

      return {
        id: entry.driver.id,
        code: entry.driver.code,
        name: entry.driver.name,
        zhName: entry.driver.zhName,
        number: entry.driver.number,
        teamId: entry.team.id,
        teamShort: entry.team.short,
        isPlayer,
        playerSlot,
        colors: entry.team.colors,
        pattern: entry.team.pattern || 'stripes',
        bodyParts: entry.team.bodyParts,
        helmet: entry.driver.helmet,
        look: entry.driver.look,
        driver: entry.driver,
        team: entry.team,

        // Race position & kinematics (progress in laps, e.g. 0.0 -> totalLaps)
        // Exact grid spacing synced 1:1 with visual positions; driver.starts applies as real Lap-1 launch acceleration!
        gridPos: idx + 1,
        pos: idx + 1,
        progress: -0.0055 * idx - 0.002,
        lap: 1,
        speedLapsPerSec: 1 / circuit.baseLapSec,
        gapToLeader: 0,
        gapAhead: 0,
        lapsDown: 0,
        lapsBehindAhead: 0,
        canPassAhead: false,
        laneOffset: (idx % 2 === 0 ? -0.58 : 0.58), // Staggered 2-column grid start -> smooth overtaking lanes!
        targetLane: (idx % 2 === 0 ? -0.45 : 0.45),

        // Tyres & Strategy
        tyre: startTyre,
        tyreLife: 100,
        usedDryCompounds: TYRE_SPECS[startTyre].dry ? [startTyre] : [],
        usedWetTyre: !TYRE_SPECS[startTyre].dry,
        pitCount: 0,
        paceMode: 'standard', // conserve | standard | push
        ers: 85, // 0 - 100
        ersMode: 'balanced', // harvest | balanced | overtake
        drsActive: false,

        // Pit state & Pre-race Strategy Plan for AI Strategy Chief
        autoMode: isPlayer ? Boolean(this.playerPlanConfig?.autoStart?.[playerSlot]) : false,
        strategyPlan: isPlayer ? (this.playerPlanConfig?.strategies?.[playerSlot] || (startTyre === 'S' ? 'two_stop' : 'one_stop')) : 'standard',
        pitQueued: false,
        pitNextTyre: null,
        inPit: false,
        pitTimer: 0,
        pitTotalDuration: 0,
        pitEnterLap: 0,
        pitStallOffset: isPlayer ? (playerSlot === 1 ? 0.003 : -0.003) : (((idx + 1) % 5) - 2) * 0.0025,
        outLapWarmupSec: 0,
        doubleStackWait: 0,

        // Undercut / Overcut tracking
        lastPitLap: -10,
        rivalAheadAtPit: null,
        rivalsWhoPittedAhead: [],
        lastLapStartTime: 0,
        bestLapTime: Infinity,

        // AI planned stint & realistic strategy archetype (undercut / standard / overcut)
        aiStrategyType: idx % 3 === 0 ? 'undercut' : (idx % 3 === 1 ? 'standard' : 'overcut'),
        aiTargetPitLap: this.planAIFirstPitLap(startTyre, idx % 3 === 0 ? 'undercut' : (idx % 3 === 1 ? 'standard' : 'overcut')),
        aiReactCooldown: 0,

        // Status & Chibi Bubble
        dnf: false,
        dnfReason: '',
        finishedRace: false,
        finishTime: null,
        penaltySec: 0, // Total unserved/finish-time FIA penalties
        unservedPenaltySec: 0, // Served on next pit stop, or added to finishTime if unserved!
        wingDamaged: false,
        engineStress: 0,
        bubble: null,
        bubbleTimer: 0,
        yieldingToTeammate: 0
      };
    });

    this.sortStandings();
    this.pushRadio(`🚦 ${circuit.name} 五紅燈熄滅！全力衝刺！`, 'info');
  }

  chooseAIStartTyre(gridIdx) {
    if (this.wetness >= 65) return 'W';
    if (this.wetness >= 22) return 'I';
    if (gridIdx < 6) return Math.random() < 0.6 ? 'M' : 'S';
    if (gridIdx < 14) return Math.random() < 0.65 ? 'M' : 'H';
    return Math.random() < 0.5 ? 'H' : 'M';
  }

  planAIFirstPitLap(tyre, strategyType = 'standard') {
    const est = estimateTyreLaps(tyre, this.circuit, 80, 80);
    // Undercut AI pits earlier (~74-86%), Standard ~88-100%, Overcut stretches past cliff (~102-116%)!
    const mult = strategyType === 'undercut'
      ? (0.74 + Math.random() * 0.12)
      : strategyType === 'overcut'
        ? (1.02 + Math.random() * 0.14)
        : (0.88 + Math.random() * 0.12);
    const ideal = Math.min(this.totalLaps - 4, Math.max(5, Math.round(est * mult)));
    return ideal;
  }

  // Exact shared piecewise pit-lane progress curve (used by BOTH RaceSimulator and Race2DRenderer!)
  getPitLaneOffset(car) {
    const frac = Math.max(0, Math.min(1, 1 - (car.pitTimer / Math.max(0.1, car.pitTotalDuration || 18))));
    const stallProg = 0.018 + (car.pitStallOffset || 0);
    let laneProg;
    if (frac < 0.20) {
      const t = frac / 0.20;
      laneProg = 0.002 + (stallProg - 0.002) * (1 - (1 - t) * (1 - t));
    } else if (frac <= 0.78) {
      laneProg = stallProg; // Parked stationary in pit box during tyre change
    } else {
      const t = (frac - 0.78) / 0.22;
      laneProg = stallProg + (0.042 - stallProg) * (t * t);
    }
    return { frac, laneProg };
  }

  pushRadio(text, level = 'info', quickAction = null) {
    const item = { lap: this.getLeaderLap(), text, level, quickAction, time: this.raceTime };
    this.radioLog.unshift(item);
    if (this.radioLog.length > 20) this.radioLog.pop();
    if (this.callbacks.onRadio) this.callbacks.onRadio(item);
  }

  recordIncident(icon, text) {
    this.incidentLog.push({ lap: this.getLeaderLap(), icon, text });
    if (this.incidentLog.length > 25) this.incidentLog.shift();
  }

  packCarSnapshot(car) {
    if (!car) return null;
    return {
      id: car.id,
      code: car.code,
      zhName: car.zhName,
      colors: car.colors || { primary: '#e10600', secondary: '#111827', accent: '#ffd43b' },
      pattern: car.pattern || 'stripes',
      helmet: car.helmet || '#ffd43b',
      tyre: car.tyre || 'M',
      number: car.number || 1,
      isPlayer: Boolean(car.isPlayer)
    };
  }

  triggerIncidentFocus(payload) {
    if (this.callbacks.onIncidentFocus) {
      this.callbacks.onIncidentFocus({
        wetness: this.wetness,
        hazardType: this.circuit.hazardType || 'street',
        ...payload
      });
    }
  }

  addWreck(car, hasFire = false) {
    if (!car) return;
    this.wrecks.push({
      id: car.id,
      code: car.code,
      progress: ((car.progress % 1) + 1) % 1,
      angle: this.geometry.sample(car.progress).angle,
      lateral: (Math.random() < 0.5 ? 1 : -1) * 52,
      colors: car.colors,
      helmet: car.helmet || '#ffd43b',
      tyre: car.tyre || 'M',
      hasFire
    });
    if (this.wrecks.length > 4) this.wrecks.shift();
  }

  applyFiaPenalty(car, seconds, reason) {
    if (!car || car.dnf) return;
    car.unservedPenaltySec += seconds;
    this.setBubble(car, '⚖️', 6.5);
    const msg = `⚖️ FIA 賽會判罰：${car.code} 因「${reason}」加罰 +${seconds} 秒！`;
    this.recordIncident('⚖️', `${car.code} +${seconds}s（${reason}）`);
    this.pushRadio(msg, 'alert');
  }

  setBubble(car, emoji, duration = 6.5) {
    car.bubble = emoji;
    car.bubbleTimer = duration;
  }

  getLeaderLap() {
    const active = this.cars.filter(c => !c.dnf);
    if (!active.length) return 1;
    const maxP = Math.max(...active.map(c => c.progress));
    return Math.min(this.totalLaps, Math.max(1, Math.floor(maxP) + 1));
  }

  // Player controls
  setPaceMode(carId, mode) {
    const car = this.cars.find(c => c.id === carId);
    if (car && !car.dnf) car.paceMode = mode;
  }

  toggleAutoMode(carId) {
    const car = this.cars.find(c => c.id === carId);
    if (!car || !car.isPlayer || car.dnf) return false;
    car.autoMode = !car.autoMode;
    car.aiReactCooldown = 0;
    const planMeta = PIT_STRATEGY_PLANS.find(p => p.id === car.strategyPlan) || PIT_STRATEGY_PLANS[0];
    const chief = this.strategyChief;
    this.setBubble(car, car.autoMode ? '🤖' : '🎮', 4.5);
    this.pushRadio(
      car.autoMode
        ? `🤖 ${car.code} 交由策略主管 ${chief.name}(${chief.stars}★) 自動指揮｜執行【${planMeta.name}】策略`
        : `🎮 ${car.code} 已切回領隊手動指揮模式！`,
      'info'
    );
    return car.autoMode;
  }

  setStrategyPlan(carId, planId) {
    const car = this.cars.find(c => c.id === carId);
    const planMeta = PIT_STRATEGY_PLANS.find(p => p.id === planId);
    if (!car || !car.isPlayer || !planMeta) return null;
    car.strategyPlan = planId;
    car.aiReactCooldown = Math.min(car.aiReactCooldown, 4);
    this.pushRadio(`📋 ${car.code} 換胎策略指示更新為【${planMeta.icon}${planMeta.name}】${car.autoMode ? '（自動主管立即依新方針執行）' : '（開啟🤖自動後生效）'}`, 'info');
    return planMeta;
  }

  cycleStrategyPlan(carId) {
    const car = this.cars.find(c => c.id === carId);
    if (!car || !car.isPlayer) return null;
    const idx = PIT_STRATEGY_PLANS.findIndex(p => p.id === car.strategyPlan);
    const next = PIT_STRATEGY_PLANS[(idx + 1) % PIT_STRATEGY_PLANS.length];
    return this.setStrategyPlan(carId, next.id);
  }

  setAutoMode(carId, enabled) {
    const car = this.cars.find(c => c.id === carId);
    if (!car || !car.isPlayer) return;
    car.autoMode = Boolean(enabled);
  }

  cycleErsMode(carId) {
    const car = this.cars.find(c => c.id === carId);
    if (!car || car.dnf) return;
    const order = ['balanced', 'overtake', 'harvest'];
    car.ersMode = order[(order.indexOf(car.ersMode) + 1) % order.length];
    if (car.ersMode === 'overtake') this.setBubble(car, '⚡', 4);
  }

  queuePitStop(carId, compound) {
    const car = this.cars.find(c => c.id === carId);
    if (!car || car.dnf || car.inPit || car.finishedRace) return;
    car.pitQueued = true;
    car.pitNextTyre = compound;
    this.setBubble(car, '🔧', 6);
    this.pushRadio(`📻 ${car.code}：收到！本圈進站換裝 ${TYRE_SPECS[compound].name}！`, 'info');
  }

  cancelPitStop(carId) {
    const car = this.cars.find(c => c.id === carId);
    if (!car || car.inPit) return;
    car.pitQueued = false;
    car.pitNextTyre = null;
    this.pushRadio(`📻 ${car.code}：取消進站，留在場上繼續跑！`, 'info');
  }

  canSwapPlayerCars() {
    const pcs = this.cars.filter(c => c.isPlayer && !c.dnf && !c.inPit && !c.finishedRace);
    if (pcs.length < 2) return false;
    pcs.sort((a, b) => a.pos - b.pos);
    const lapSec = this.circuit.baseLapSec;
    const gapSec = (pcs[0].progress - pcs[1].progress) * lapSec;
    return gapSec > 0 && gapSec <= 2.2;
  }

  triggerTeamOrdersSwap() {
    const pcs = this.cars.filter(c => c.isPlayer && !c.dnf && !c.inPit && !c.finishedRace);
    if (pcs.length < 2) return false;
    pcs.sort((a, b) => a.pos - b.pos);
    pcs[0].yieldingToTeammate = 9.0; // slows slightly for 9 race-sec to let teammate past cleanly
    this.setBubble(pcs[0], '🤝', 6);
    this.setBubble(pcs[1], '🚀', 6);
    this.pushRadio(`📻 車隊指令：${pcs[0].code} 讓出賽道位置予隊友 ${pcs[1].code}！`, 'alert');
    return true;
  }

  // Pit Window Predictor (used by BOX drawer & Canvas Pit Window Ghost!)
  predictPitRejoin(carId) {
    const car = this.cars.find(c => c.id === carId);
    if (!car) return null;

    const teammate = this.cars.find(c => c.isPlayer && c.id !== carId && !c.dnf);
    const doubleStack = Boolean(teammate && (teammate.pitQueued || teammate.inPit));

    let pitLoss = this.circuit.pitLossSec + (this.playerPitStopSec - 2.5);
    if (this.flag === 'SC') pitLoss *= 0.50;
    else if (this.flag === 'VSC') pitLoss *= 0.65;
    if (doubleStack) pitLoss += 3.6;
    if (car.unservedPenaltySec > 0) pitLoss += car.unservedPenaltySec;
    if (car.wingDamaged) pitLoss += 4.5;

    const refLapSec = (!car.inPit && car.speedLapsPerSec > 0) ? (1 / car.speedLapsPerSec) : this.circuit.baseLapSec;
    const lossLaps = pitLoss / refLapSec;
    // Project progress after pitting at end of current lap (or immediate relative gap)
    const projectedProg = car.progress - lossLaps;
    const activeOthers = this.cars.filter(c => !c.dnf && c.id !== car.id);
    const ahead = activeOthers.filter(c => c.progress > projectedProg).sort((a, b) => a.progress - b.progress);
    const behind = activeOthers.filter(c => c.progress <= projectedProg).sort((a, b) => b.progress - a.progress);

    const predictedPos = ahead.length + 1;
    const carAhead = ahead[0] || null;
    const carBehind = behind[0] || null;
    const gapToAheadSec = carAhead ? +((carAhead.progress - projectedProg) * refLapSec).toFixed(1) : null;
    const inTraffic = gapToAheadSec !== null && gapToAheadSec < 1.8;

    return {
      effectiveLossSec: +pitLoss.toFixed(1),
      normalLossSec: +(this.circuit.pitLossSec + (this.playerPitStopSec - 2.5)).toFixed(1),
      isDiscounted: this.flag === 'SC' || this.flag === 'VSC',
      flagBonusLabel: this.flag === 'SC' ? '安全車 -50%' : this.flag === 'VSC' ? 'VSC -35%' : null,
      predictedPos,
      carAhead,
      carBehind,
      gapToAheadSec,
      inTraffic,
      doubleStack,
      unservedPenaltySec: car.unservedPenaltySec || 0,
      wingDamaged: Boolean(car.wingDamaged),
      ghostProgress: ((projectedProg % 1) + 1) % 1
    };
  }

  // Main simulation tick (dtRaceSec: race seconds advanced this tick)
  step(dtRaceSec) {
    if (this.finished || this.flag === 'RED') return;
    this.raceTime += dtRaceSec;

    this.updateWeather(dtRaceSec);
    this.updateFlagsAndIncidents(dtRaceSec);

    // Sort current order before tick for traffic/DRS calculation
    this.sortStandings();
    const orderById = new Map(this.cars.map((c, i) => [c.id, i]));

    // Advance Safety Car if active
    const leader = this.cars.find(c => !c.dnf);
    if (this.flag === 'SC' && leader) {
      const scSpeed = (1 / this.circuit.baseLapSec) * 0.58;
      this.scProgress += scSpeed * dtRaceSec;
      // Keep SC gently ahead of leader
      if (this.scProgress < leader.progress + 0.025) {
        this.scProgress = leader.progress + 0.025;
      } else if (this.scProgress > leader.progress + 0.09) {
        this.scProgress = leader.progress + 0.09;
      }
    }

    for (let i = 0; i < this.cars.length; i++) {
      const car = this.cars[i];
      if (car.dnf || car.finishedRace) continue;

      if (car.bubbleTimer > 0) car.bubbleTimer = Math.max(0, car.bubbleTimer - dtRaceSec);
      if (car.yieldingToTeammate > 0) car.yieldingToTeammate = Math.max(0, car.yieldingToTeammate - dtRaceSec);
      if (car.outLapWarmupSec > 0) car.outLapWarmupSec = Math.max(0, car.outLapWarmupSec - dtRaceSec);

      // Handle pit stop duration (progress 1:1 synced with 2.5D pit-lane animation!)
      if (car.inPit) {
        car.pitTimer -= dtRaceSec;
        const { laneProg } = this.getPitLaneOffset(car);
        car.progress = car.pitEnterLap + laneProg;
        if (car.pitTimer <= 0) {
          this.completePitStop(car);
        }
        continue;
      }

      // AI strategy decision check (rivals OR player car with AI Auto-Assist enabled!)
      if (!car.isPlayer) {
        this.runAIStrategy(car, dtRaceSec);
      } else if (car.autoMode) {
        this.runPlayerAutoStrategy(car, dtRaceSec);
      }

      // Calculate instantaneous lap time
      const carAhead = i > 0 ? this.cars[i - 1] : null;
      car.canPassAhead = false;
      const lapTimeSec = this.computeCarLapTime(car, carAhead, dtRaceSec);
      const speed = 1 / lapTimeSec;
      car.speedLapsPerSec = speed;

      const prevLapInt = Math.floor(car.progress);
      let nextProg = car.progress + speed * dtRaceSec;

      // Safety Car / Yellow bunching & GREEN dirty-air bumper cap (prevents overlapping cars when NOT overtaking!)
      if (this.flag === 'SC') {
        if (i === 0) {
          nextProg = Math.min(nextProg, this.scProgress - 0.022);
        } else if (carAhead && !carAhead.inPit && !carAhead.dnf) {
          nextProg = Math.min(nextProg, carAhead.progress - 0.014);
        }
      } else if (this.flag === 'YELLOW' && carAhead && !carAhead.inPit && !carAhead.dnf) {
        nextProg = Math.min(nextProg, carAhead.progress - 0.0055);
      } else if (this.flag === 'GREEN' && carAhead && !carAhead.inPit && !carAhead.dnf && !carAhead.finishedRace && !car.canPassAhead) {
        // Minimum physical nose-to-tail spacing (~0.32s / ~1 car length) when held up in dirty air!
        const minFollowLaps = Math.max(0.0038, 0.32 * speed);
        if (carAhead.progress - nextProg < minFollowLaps && carAhead.progress > car.progress) {
          nextProg = Math.max(car.progress, carAhead.progress - minFollowLaps);
        }
      }

      // Check Pit Entry near lap line (progress crosses integer boundary while pitQueued)
      const nextLapInt = Math.floor(nextProg);
      if (car.pitQueued && nextLapInt > prevLapInt && nextLapInt < this.totalLaps) {
        car.pitEnterLap = nextLapInt;
        this.enterPitLane(car);
        car.progress = nextLapInt + 0.002;
        continue;
      }

      car.progress = nextProg;

      // Smooth Lateral Lane Shifting for realistic side-by-side overtaking in 2.5D Scenic View!
      if (car.yieldingToTeammate > 0) {
        car.targetLane = 0.82;
      } else if (carAhead && !carAhead.inPit && !carAhead.dnf && !carAhead.finishedRace) {
        const gapSec = (carAhead.progress - car.progress) / Math.max(1e-5, speed);
        if (gapSec > 0 && gapSec < 1.35) {
          // Pull cleanly to the opposite side of the car ahead to attack wheel-to-wheel!
          car.targetLane = (carAhead.laneOffset >= 0) ? -0.72 : 0.72;
        } else {
          // Gently drift back toward natural racing line
          car.targetLane = ((car.gridPos % 3) - 1) * 0.22;
        }
      } else {
        car.targetLane = 0;
      }
      const steerRate = car.canPassAhead ? 0.95 : 0.32;
      car.laneOffset += (car.targetLane - car.laneOffset) * Math.min(1, dtRaceSec * steerRate);

      // Lap completion tracking
      if (nextLapInt > prevLapInt && nextLapInt >= 1) {
        this.onLapCompleted(car, nextLapInt);
      }

      // Tyre wear per tick
      this.applyTyreWear(car, speed * dtRaceSec);

      // Mechanical / crash incident risk per car (very low unless pushing on dead tyres or wet slicks)
      this.checkCarMistake(car, dtRaceSec);
    }

    this.sortStandings();
    this.detectStrategySuccess(orderById);

    // Check race completion (all non-DNF cars finished or leader + 20s)
    const remainingActive = this.cars.filter(c => !c.dnf && !c.finishedRace);
    if (remainingActive.length === 0) {
      this.finishRace();
    }
  }

  computeCarLapTime(car, carAhead, dtRaceSec) {
    const w = this.circuit.weights;
    const m = getTeamPerformanceMetrics(car.team);
    const powerScore = m.topSpeed * 0.55 + m.accel * 0.45;
    const aeroScore = m.downforce * 0.65 + m.aeroEff * 0.35;
    const chassisScore = m.cornering * 0.72 + m.accel * 0.28;
    const carPerf = powerScore * w.engine + aeroScore * w.aero + chassisScore * w.chassis;
    const drvPerf = this.wetness > 20
      ? (car.driver.pace * 0.45 + car.driver.wetSkill * 0.55)
      : car.driver.pace;

    // Base lap speed from car & driver + Setup Direction × Circuit Characteristic Synergy Bonus!
    const synergy = evaluateCarSetupSynergy(car.team, this.circuit, m);
    let lapTime = this.circuit.baseLapSec + (88 - (carPerf * 0.62 + drvPerf * 0.38)) * 0.145 + synergy.lapDeltaSec;

    // Lap-1 Grid Launch Reaction (driver.starts) during opening 5.5s off the line!
    if (this.raceTime < 5.5 && this.flag === 'GREEN') {
      lapTime -= (((car.driver.starts ?? 80) - 80) * 0.11);
    }

    // Amplified F1 Tyre Pace Model (100% consistent across ALL 22 cars!):
    // Compound Speed + Fresh-Tyre Peak Grip + Progressive Degradation + Steep Tyre Cliff (< 32%)
    const spec = TYRE_SPECS[car.tyre];
    const tyreFx = getTyrePaceEffect(car.tyre, car.tyreLife);
    lapTime += tyreFx.totalDelta;

    // Out-lap thermal window after pit stop (strengthens Undercut on S/M & Overcut vs cold H!)
    if (car.pitCount > 0 && car.outLapWarmupSec > 0) {
      if (car.tyre === 'S') lapTime -= 0.42;
      else if (car.tyre === 'M') lapTime -= 0.24;
      else if (car.tyre === 'H') lapTime += 0.55;
    }

    if (tyreFx.inCliff && car.tyreLife < 28 && car.bubbleTimer <= 0) {
      this.setBubble(car, '💦', 6);
    }

    // Weather vs Tyre mismatch penalty (HUGE strategic factor!)
    if (spec.dry) {
      if (this.wetness > 18) {
        lapTime += Math.pow((this.wetness - 18) / 10, 1.55) * 1.45;
      }
    } else if (car.tyre === 'I') {
      if (this.wetness < 14) lapTime += (14 - this.wetness) * 0.22;
      else if (this.wetness > 74) lapTime += (this.wetness - 74) * 0.16;
    } else if (car.tyre === 'W') {
      if (this.wetness < 55) lapTime += (55 - this.wetness) * 0.18;
    }

    // Front wing collision damage slows car until repaired in pit!
    if (car.wingDamaged) {
      lapTime += 1.85;
    }

    // Active Track-Specific Hazard Effect (e.g. Desert Crosswind / Cold Track Lockup)
    if (this.trackEffect) {
      lapTime += this.trackEffect.gripPenalty || 0;
    }

    // Wet surface overall slowdown
    lapTime += (this.wetness / 100) * 7.2;

    // Pace Mode
    if (car.paceMode === 'push') lapTime -= 0.62;
    else if (car.paceMode === 'conserve') lapTime += 0.58;

    // ERS Battery system
    if (car.ersMode === 'overtake' && car.ers > 2) {
      lapTime -= 0.58;
      car.ers = Math.max(0, car.ers - 4.8 * dtRaceSec);
      if (car.ers <= 1) car.ersMode = 'balanced';
    } else if (car.ersMode === 'harvest') {
      lapTime += 0.32;
      car.ers = Math.min(100, car.ers + 4.4 * dtRaceSec);
    } else {
      car.ers = Math.min(100, car.ers + 0.9 * dtRaceSec);
    }

    // Team Order Yielding
    if (car.yieldingToTeammate > 0) {
      lapTime += 2.2;
    }

    // Dirty Air / Traffic & DRS Overtaking
    car.drsActive = false;
    if (carAhead && !carAhead.inPit && !carAhead.dnf && !carAhead.finishedRace && this.flag === 'GREEN') {
      const refLap = 1 / (car.speedLapsPerSec || (1 / this.circuit.baseLapSec));
      const gapSec = (carAhead.progress - car.progress) * refLap;
      if (gapSec > 0 && gapSec < 1.25) {
        // DRS available from lap 2+ on dry track (boosted by car aero efficiency!)
        if (car.lap >= 2 && this.wetness < 20 && gapSec < 1.0) {
          car.drsActive = true;
          lapTime -= 0.32 + (m.aeroEff / 100) * 0.14;
        }
        // Dirty air resistance if not decisively faster (fresh tyres & softer compounds slice through worn defenders!)
        const carAheadBase = 1 / (carAhead.speedLapsPerSec || (1 / this.circuit.baseLapSec));
        const racecraftEdge = (car.driver.racecraft - carAhead.driver.racecraft) * 0.018;
        const lifeAdvantage = Math.max(0, (car.tyreLife - carAhead.tyreLife) * 0.018);
        const compoundRank = { S: 3, M: 2, H: 1, I: 2, W: 1 };
        const softBonus = (TYRE_SPECS[car.tyre].dry && TYRE_SPECS[carAhead.tyre].dry && (compoundRank[car.tyre] || 1) > (compoundRank[carAhead.tyre] || 1)) ? 0.42 : 0;
        const speedDelta = (carAheadBase - lapTime) + racecraftEdge + lifeAdvantage + softBonus;
        const passThreshold = 0.28 + this.circuit.overtakeDiff * 0.72;
        if (speedDelta < passThreshold) {
          // Held up in traffic! (Makes Undercut into clean air & Overcut trapping rival in traffic super rewarding!)
          car.canPassAhead = false;
          lapTime = Math.max(lapTime, carAheadBase + 0.05);
          if (car.isPlayer && gapSec < 0.65 && car.bubbleTimer <= 0 && Math.random() < 0.04) {
            this.setBubble(car, '😤', 4.5);
          }
        } else {
          car.canPassAhead = true;
        }
      }
    }

    // Flag speed limits
    if (this.flag === 'VSC') {
      lapTime /= 0.65;
    } else if (this.flag === 'SC') {
      lapTime /= 0.60;
    } else if (this.flag === 'YELLOW') {
      lapTime *= 1.08;
    }

    return Math.max(45, lapTime);
  }

  applyTyreWear(car, lapsDelta) {
    const spec = TYRE_SPECS[car.tyre];
    const m = getTeamPerformanceMetrics(car.team);
    const carFactor = 1.18 - (m.tyreCare / 100) * 0.34;
    const drvFactor = 1.15 - (car.driver.tyreMgmt / 100) * 0.28;
    let modeFactor = car.paceMode === 'push' ? 1.38 : car.paceMode === 'conserve' ? 0.70 : 1.0;

    // Overheating wet tyres on dry track shreds them quickly
    if (!spec.dry && this.wetness < 14) modeFactor *= 2.1;
    // Flag saves tyres
    if (this.flag === 'SC' || this.flag === 'VSC') modeFactor *= 0.42;

    const synergy = evaluateCarSetupSynergy(car.team, this.circuit, m);
    const wear = spec.wearPerLap * (this.circuit.tyreWear || 1.0) * carFactor * drvFactor * modeFactor * (synergy.tyreWearMult || 1.0) * lapsDelta;
    car.tyreLife = Math.max(0, car.tyreLife - wear);
  }

  enterPitLane(car) {
    // Track rival immediately ahead before pitting (for Undercut detection!)
    const idx = this.cars.findIndex(c => c.id === car.id);
    if (idx > 0) {
      const ahead = this.cars[idx - 1];
      if (!ahead.inPit && (ahead.progress - car.progress) * this.circuit.baseLapSec < 4.5) {
        car.rivalAheadAtPit = { id: ahead.id, code: ahead.code, pitCountAtTime: ahead.pitCount };
      }
    }
    // Notify car behind that this car just pitted (for Overcut detection!)
    if (idx < this.cars.length - 1) {
      const behind = this.cars[idx + 1];
      if (!behind.inPit && (car.progress - behind.progress) * this.circuit.baseLapSec < 4.5) {
        behind.rivalsWhoPittedAhead.push({ id: car.id, code: car.code, lap: car.lap });
      }
    }

    // Check double stack for player team
    let extraWait = 0;
    if (car.isPlayer) {
      const teammate = this.cars.find(c => c.isPlayer && c.id !== car.id && c.inPit);
      if (teammate) {
        extraWait = Math.min(4.2, Math.max(1.8, teammate.pitTimer * 0.35));
        this.pushRadio(`⚠️ 雙車同圈進站（Double Stack）！${car.code} 需排隊多等 ${extraWait.toFixed(1)} 秒！`, 'alert');
      }
    }

    const crewSec = car.isPlayer ? this.playerPitStopSec : (car.team.pitCrew || 2.65);

    // Realistic Pit Stop Mishaps (Stuck Wheel Nut / Front Jack Slip / Unsafe Release!)
    let pitDramaSec = 0;
    let pitMishapLabel = null;
    const gymLvl = this.state.facilities?.pitGym || 1;
    const mishapChance = car.isPlayer
      ? Math.max(0.03, 0.14 - (gymLvl - 1) * 0.026)
      : 0.11;

    if (Math.random() < mishapChance) {
      const mRoll = Math.random();
      if (mRoll < 0.45) {
        // Stuck wheel nut OR loose wheel flying off OR pit flash fire! (pit_wheel_fire variants 0/1/2)
        const vPick = Math.random() < 0.28 ? 0 : (Math.random() < 0.72 ? 1 : 2);
        pitDramaSec = +(2.6 + Math.random() * 2.6).toFixed(1);
        pitMishapLabel = vPick === 0 ? `輪胎未鎖緊重裝 (+${pitDramaSec}s)` : vPick === 2 ? `維修區過熱起火 (+${pitDramaSec}s)` : `螺帽卡死 (+${pitDramaSec}s)`;
        this.setBubble(car, '😱', 6.5);
        this.recordIncident('🔧', `${car.code} ${pitMishapLabel}`);
        const subTitle = vPick === 0 ? `${car.code} 輪胎未鎖緊驚魂！` : vPick === 2 ? `${car.code} 維修區起火緊急滅火！` : `${car.code} 換胎螺帽卡死！`;
        if (car.isPlayer) {
          this.pushRadio(`🔧 維修區意外！${subTitle} 換胎多耗時 +${pitDramaSec} 秒！`, 'alert');
          this.triggerIncidentFocus({
            type: 'pit', sceneType: 'pit_wheel_fire', variant: vPick, subKind: 'wheel_nut', extraSec: pitDramaSec,
            icon: vPick === 2 ? '🔥' : '🔧', badge: '維修區意外特寫',
            title: subTitle,
            subtitle: `PIT LANE・額外耗時 +${pitDramaSec}s`,
            car1: this.packCarSnapshot(car),
            carId: car.id, progress: 0, lateral: 68, hasFire: vPick === 2, shake: false
          });
        } else if (car.pos <= 14) {
          this.pushRadio(`📻 維修站情報：對手 ${subTitle} 多耗 +${pitDramaSec}s！把握推進機會！`, 'info');
          if (car.pos <= 8) {
            this.triggerIncidentFocus({
              type: 'pit', sceneType: 'pit_wheel_fire', variant: vPick, subKind: 'wheel_nut', extraSec: pitDramaSec,
              icon: vPick === 2 ? '🔥' : '🔧', badge: '對手維修區意外',
              title: subTitle,
              subtitle: `PIT LANE・損失 +${pitDramaSec}s`,
              car1: this.packCarSnapshot(car),
              carId: car.id, progress: 0, lateral: 68, hasFire: vPick === 2, shake: false
            });
          }
        }
      } else if (mRoll < 0.72) {
        // Front jack slip (+1.8s ~ +3.2s)
        pitDramaSec = +(1.8 + Math.random() * 1.4).toFixed(1);
        pitMishapLabel = `千斤頂滑落 (+${pitDramaSec}s)`;
        this.setBubble(car, '💦', 6);
        this.recordIncident('🔧', `${car.code} 千斤頂失誤（+${pitDramaSec}s）`);
        if (car.isPlayer) {
          this.pushRadio(`🔧 換胎失誤！${car.code} 前千斤頂滑落，額外損失 +${pitDramaSec} 秒！`, 'alert');
          this.triggerIncidentFocus({
            type: 'pit', sceneType: 'pit_wheel_fire', variant: 1, subKind: 'jack_slip', extraSec: pitDramaSec,
            icon: '🔧', badge: '維修區意外特寫',
            title: `${car.code} 千斤頂滑落失誤！`,
            subtitle: `PIT LANE・額外耗時 +${pitDramaSec}s`,
            car1: this.packCarSnapshot(car),
            carId: car.id, progress: 0, lateral: 68, hasFire: false, shake: false
          });
        } else if (car.pos <= 12) {
          this.pushRadio(`📻 維修站情報：${car.code} 千斤頂失誤換胎慢了 +${pitDramaSec}s！`, 'info');
        }
      } else {
        // Unsafe Release -> FIA +5s Penalty + Unsafe Release Cutaway!
        car.pendingUnsafeRelease = true;
      }
    }

    // Serve any unserved FIA Time Penalty & repair damaged front wing at pit box
    const servedPen = car.unservedPenaltySec || 0;
    const wingRepairSec = car.wingDamaged ? 4.5 : 0;
    if (servedPen > 0) {
      car.unservedPenaltySec = 0;
      if (!pitMishapLabel) pitMishapLabel = `執行 FIA 罰停 ${servedPen}s`;
      if (car.isPlayer) {
        this.pushRadio(`⚖️ ${car.code} 於維修區執行 FIA 罰停 ${servedPen} 秒！`, 'info');
      }
    }
    if (wingRepairSec > 0) {
      car.wingDamaged = false;
      if (!pitMishapLabel) pitMishapLabel = `更換受損鼻翼 (+${wingRepairSec}s)`;
      if (car.isPlayer) {
        this.pushRadio(`🔧 ${car.code} 同步更換受損前鼻翼（+${wingRepairSec}s）！`, 'info');
      }
    }

    let totalPitSec = this.circuit.pitLossSec + (crewSec - 2.5) + extraWait + pitDramaSec + servedPen + wingRepairSec;

    // Crucial F1 Strategy Rule: Under SC / VSC, real-time pit time is unchanged,
    // which means relative to slowed track cars, effective pit loss shrinks dramatically!
    // Because track cars are already slowed in computeCarLapTime(), we keep actual pit transit realistic.
    if (car.isPlayer && (this.flag === 'SC' || this.flag === 'VSC')) {
      this.metrics.scPitCount += 1;
    }

    car.inPit = true;
    car.pitQueued = false;
    car.pitOldTyre = car.tyre;
    car.pitMishapLabel = pitMishapLabel;
    car.pitStationarySec = +(crewSec + pitDramaSec + servedPen + wingRepairSec).toFixed(1);
    car.pitTimer = totalPitSec;
    car.pitTotalDuration = totalPitSec;
    car.lastPitLap = car.lap;

    if (car.isPlayer && this.callbacks.onPitComplete) {
      // Trigger wheel-gun SFX on pit entry
      this.callbacks.onPitComplete(car, 'enter');
    }
  }

  completePitStop(car) {
    const newTyre = car.pitNextTyre || (this.wetness >= 60 ? 'W' : this.wetness >= 22 ? 'I' : 'M');
    car.tyre = newTyre;
    car.tyreLife = 100;
    car.pitCount += 1;
    car.inPit = false;
    car.outLapWarmupSec = 36; // Fresh out-lap peak grip window (S/M) or cold warm-up (H)
    car.pitNextTyre = null;
    car.pitOldTyre = null;
    car.pitMishapLabel = null;
    car.pitStationarySec = 0;

    if (TYRE_SPECS[newTyre].dry) {
      if (!car.usedDryCompounds.includes(newTyre)) car.usedDryCompounds.push(newTyre);
    } else {
      car.usedWetTyre = true;
    }

    if (car.pendingUnsafeRelease) {
      car.pendingUnsafeRelease = false;
      this.applyFiaPenalty(car, 5, '維修站不安全放車');
      const rival = this.cars.find(c => c.id !== car.id && !c.dnf) || car;
      if (car.isPlayer || car.pos <= 10) {
        const uv = Math.floor(Math.random() * 3);
        this.triggerIncidentFocus({
          type: 'pit', sceneType: 'unsafe_release', variant: uv, penaltySec: 5,
          icon: '⚠️', badge: '不安全放車特寫',
          title: `${car.code} 維修區不安全放車！`,
          subtitle: `險撞 ${rival.code}・FIA 判罰 +5s`,
          car1: this.packCarSnapshot(car),
          car2: this.packCarSnapshot(rival),
          carId: car.id, progress: 0, lateral: 68, hasFire: false, shake: true
        });
      }
    }

    if (car.isPlayer) {
      this.setBubble(car, '💨', 5);
      this.pushRadio(`🔧 ${car.code} 換胎完畢 (${this.playerPitStopSec}s)，換上 ${TYRE_SPECS[newTyre].name} 重返賽道！`, 'info');
      if (this.callbacks.onPitComplete) this.callbacks.onPitComplete(car, 'exit');
    }
  }

  onLapCompleted(car, newLap) {
    const lapDur = this.raceTime - car.lastLapStartTime;
    car.lastLapStartTime = this.raceTime;
    if (newLap >= 2 && lapDur > 45 && !car.inPit && this.flag === 'GREEN') {
      if (lapDur < car.bestLapTime) car.bestLapTime = lapDur;
      if (lapDur < this.metrics.fastestLapTime) {
        this.metrics.fastestLapTime = lapDur;
        this.metrics.fastestLapCarId = car.id;
      }
    }

    car.lap = Math.min(this.totalLaps, newLap + 1);

    // Checkered flag!
    if (newLap >= this.totalLaps && !car.finishedRace) {
      car.finishedRace = true;
      car.finishTime = this.raceTime;
      // Convert any remaining unserved FIA penalties into post-race time penalties!
      if (car.unservedPenaltySec > 0) {
        car.penaltySec += car.unservedPenaltySec;
        car.unservedPenaltySec = 0;
      }
      // Check FIA 2 dry compound rule (only if dry race)
      if (!this.wetRaceOccurred && !car.usedWetTyre && car.usedDryCompounds.length < 2) {
        car.penaltySec += 20;
        this.recordIncident('⚖️', `${car.code} +20s（未用滿2種乾胎）`);
        if (car.isPlayer) {
          this.pushRadio(`⚠️ ${car.code} 乾地賽未用滿 2 種配方胎，遭 FIA 加罰 20 秒！`, 'alert');
        }
      }
      if (this.flag !== 'FINISH') {
        this.flag = 'FINISH';
        if (this.callbacks.onFlagChange) this.callbacks.onFlagChange('FINISH', '方格旗揮舞！');
      }
    }
  }

  runAIStrategy(car, dtRaceSec) {
    const spec = TYRE_SPECS[car.tyre];
    const lapsLeft = this.totalLaps - car.lap;
    const strat = car.aiStrategyType || 'standard';

    // Continuous AI Pace & ERS micro-management (matches real F1 Undercut out-lap push & Overcut clean-air push!)
    if (this.flag === 'SC' || this.flag === 'VSC') {
      car.paceMode = 'conserve';
      car.ersMode = 'harvest';
    } else if (car.pitCount > 0 && car.outLapWarmupSec > 0 && car.tyreLife > 80) {
      // Aggressive Out-Lap push on fresh tyres to execute UNDERCUT!
      car.paceMode = 'push';
      car.ersMode = car.ers > 22 ? 'overtake' : 'balanced';
    } else if (car.rivalsWhoPittedAhead?.length > 0 && car.tyreLife > 38 && strat === 'overcut') {
      // Rival ahead pitted early -> Overcut AI pushes hard in clean air!
      car.paceMode = 'push';
      car.ersMode = car.ers > 26 ? 'overtake' : 'balanced';
    } else if (car.tyreLife < 32) {
      car.paceMode = 'conserve';
      car.ersMode = car.ers < 38 ? 'harvest' : 'balanced';
    } else if (car.gapAhead > 0 && car.gapAhead < 1.1 && car.ers > 42 && car.tyreLife > 42) {
      car.paceMode = 'push';
      car.ersMode = 'overtake';
    } else {
      car.paceMode = 'standard';
      car.ersMode = car.ers < 30 ? 'harvest' : 'balanced';
    }

    if (car.pitQueued || car.inPit || car.lap >= this.totalLaps - 1) return;
    car.aiReactCooldown = Math.max(0, car.aiReactCooldown - dtRaceSec);
    if (car.aiReactCooldown > 0) return;

    // 1. Urgent weather switch!
    if (this.wetness >= 64 && car.tyre !== 'W') {
      car.pitQueued = true;
      car.pitNextTyre = 'W';
      car.aiReactCooldown = 35;
      return;
    }
    if (this.wetness >= 24 && this.wetness < 64 && car.tyre !== 'I') {
      car.pitQueued = true;
      car.pitNextTyre = 'I';
      car.aiReactCooldown = 35;
      return;
    }
    if (this.wetness < 14 && !spec.dry) {
      car.pitQueued = true;
      car.pitNextTyre = lapsLeft > 14 ? 'H' : lapsLeft > 8 ? 'M' : 'S';
      car.aiReactCooldown = 35;
      return;
    }

    // 2. Opportunistic SC / VSC pit stop
    if ((this.flag === 'SC' || this.flag === 'VSC') && car.tyreLife < 68 && lapsLeft >= 3 && (car.lap - car.lastPitLap) >= 4) {
      if (Math.random() < 0.08 * dtRaceSec) {
        car.pitQueued = true;
        car.pitNextTyre = this.pickAIDryNextTyre(car, lapsLeft);
        car.aiReactCooldown = 50;
        return;
      }
    }

    // 3. Varied realistic pit thresholds so AI cars actually experience fresh vs worn vs tyre-cliff battles!
    // Undercut AI pits early (~40%), Standard (~31%), Overcut stretches into the cliff (~22%)!
    const pitLifeThreshold = strat === 'undercut' ? 40 : strat === 'overcut' ? 22 : 31;
    const mustSatisfyTwoCompound = !this.wetRaceOccurred && car.usedDryCompounds.length < 2 && lapsLeft <= 4;
    if (car.wingDamaged || car.tyreLife < pitLifeThreshold || (car.pitCount === 0 && car.lap >= car.aiTargetPitLap && car.tyreLife < 54) || mustSatisfyTwoCompound) {
      car.pitQueued = true;
      car.pitNextTyre = this.pickAIDryNextTyre(car, lapsLeft);
      car.aiReactCooldown = 55;
    }
  }

  pickAIDryNextTyre(car, lapsLeft) {
    const used = car.usedDryCompounds;
    const candidates = lapsLeft > 15 ? ['H', 'M', 'S'] : lapsLeft > 8 ? ['M', 'H', 'S'] : ['S', 'M', 'H'];
    if (!this.wetRaceOccurred && used.length < 2) {
      const diff = candidates.find(c => !used.includes(c));
      if (diff) return diff;
    }
    return candidates[0];
  }

  // Strategy Chief AI Engine for Player's Car 1 / Car 2 when autoMode is ON!
  // Decision speed, SC/VSC capitalization, weather anticipation, traffic-aware Undercut/Overcut & compound accuracy
  // all scale directly with the hired Strategy & Pit Crew Chief's rating (69..97) and the player's pit plan (1-stop / 2-stop / UC / SC)!
  runPlayerAutoStrategy(car, dtRaceSec) {
    const chief = this.strategyChief || getStrategyChiefProfile(this.state);
    const plan = car.strategyPlan || 'one_stop';
    const planMeta = PIT_STRATEGY_PLANS.find(p => p.id === plan) || PIT_STRATEGY_PLANS[0];
    const spec = TYRE_SPECS[car.tyre];
    const lapsLeft = this.totalLaps - car.lap;
    const idx = this.cars.findIndex(c => c.id === car.id);
    const carAhead = idx > 0 ? this.cars[idx - 1] : null;

    // 1. Pace & ERS continuous micro-management (smarter & more plan-faithful with higher Strategy Chief IQ!)
    if (this.flag === 'SC' || this.flag === 'VSC') {
      car.paceMode = chief.iq >= 0.35 ? 'conserve' : 'standard';
      car.ersMode = chief.iq >= 0.35 ? 'harvest' : 'balanced';
    } else if (car.tyreLife < (plan === 'one_stop' || plan === 'sc_wait' ? 40 : 32)) {
      car.paceMode = 'conserve';
      car.ersMode = car.ers < 42 ? 'harvest' : 'balanced';
    } else if (chief.iq >= 0.45 && car.pitCount > 0 && car.outLapWarmupSec > 0 && car.tyreLife > 78 && (plan === 'undercut' || plan === 'two_stop' || chief.iq >= 0.72)) {
      // High-IQ Chief commands full Out-Lap Push + ERS Overtake burst for Undercut!
      car.paceMode = 'push';
      car.ersMode = car.ers > 18 ? 'overtake' : 'balanced';
    } else if (chief.iq >= 0.65 && car.rivalsWhoPittedAhead?.length > 0 && car.tyreLife > 42 && (plan === 'one_stop' || plan === 'sc_wait')) {
      // High-IQ Chief recognizes clean-air OVERCUT window when rival ahead pitted early!
      car.paceMode = 'push';
      car.ersMode = car.ers > 24 ? 'overtake' : 'balanced';
    } else if (car.gapAhead > 0 && car.gapAhead < 1.15 && car.tyreLife > 44) {
      if (chief.iq >= 0.72 && !car.canPassAhead && !car.drsActive) {
        // 4-5★ Chief avoids shredding tyres when stuck in unpassable dirty air
        car.paceMode = 'standard';
        car.ersMode = car.ers < 65 ? 'harvest' : 'balanced';
      } else {
        car.paceMode = 'push';
        car.ersMode = car.ers > (chief.iq >= 0.5 ? 24 : 38) ? 'overtake' : 'balanced';
      }
    } else if ((plan === 'one_stop' || plan === 'sc_wait') && car.pitCount === 0 && car.tyreLife < 62 && chief.iq >= 0.45) {
      car.paceMode = 'conserve';
      car.ersMode = car.ers < 40 ? 'harvest' : 'balanced';
    } else if (plan === 'two_stop' && car.tyreLife > 56 && chief.iq >= 0.40) {
      car.paceMode = 'push';
      car.ersMode = car.ers < 30 ? 'harvest' : 'balanced';
    } else {
      car.paceMode = 'standard';
      car.ersMode = car.ers < 32 ? 'harvest' : 'balanced';
    }

    // 2. Pit stop decisions (reaction speed directly governed by Strategy Chief's rating!)
    if (car.pitQueued || car.inPit || lapsLeft <= 1) return;
    car.aiReactCooldown = Math.max(0, car.aiReactCooldown - dtRaceSec);
    if (car.aiReactCooldown > 0) return;

    const teammate = this.cars.find(c => c.isPlayer && c.id !== car.id && !c.dnf);
    const teammatePitting = Boolean(teammate && (teammate.pitQueued || teammate.inPit));

    const queueAutoPit = (compound, reason) => {
      car.pitQueued = true;
      car.pitNextTyre = compound;
      car.aiReactCooldown = Math.max(12, chief.reactCooldownSec + 14);
      this.setBubble(car, '🤖', 5.5);
      this.pushRadio(
        `🤖 ${chief.name}(${chief.stars}★)｜${car.code}【${planMeta.short}】：${reason}，本圈進站換 ${TYRE_SPECS[compound].name}！`,
        'info'
      );
    };

    // 2A. Weather transitions (4-5★ reacts precisely at crossover; 2★ reacts slower / later!)
    const wetHeavyTh = chief.weatherPreempt ? 58 : (chief.iq >= 0.45 ? 62 : 69);
    const wetInterTh = chief.weatherPreempt ? 21 : (chief.iq >= 0.45 ? 25 : 33);
    const dryCrossTh = chief.weatherPreempt ? 16 : (chief.iq >= 0.45 ? 13 : 8);

    if (this.wetness >= wetHeavyTh && car.tyre !== 'W') {
      if (chief.iq < 0.35 && Math.random() < 0.35) {
        // 2★ Chief occasionally hesitates 1 lap in sudden heavy rain
        car.aiReactCooldown = 26;
        this.pushRadio(`🤖 ${chief.name}(${chief.stars}★)｜${car.code}：雨勢加劇，先觀察半圈再決定是否換全雨胎…`, 'alert');
        return;
      }
      queueAutoPit('W', '暴雨積水搶換全雨胎');
      return;
    }
    if (this.wetness >= wetInterTh && this.wetness < wetHeavyTh && car.tyre !== 'I') {
      if (chief.iq < 0.35 && Math.random() < 0.30) {
        car.aiReactCooldown = 24;
        return;
      }
      queueAutoPit('I', chief.weatherPreempt ? '精準抓準濕地交叉點' : '賽道濕滑換半雨胎');
      return;
    }
    if (this.wetness < dryCrossTh && !spec.dry) {
      const nextDry = this.pickPlanDryCompound(car, lapsLeft, plan, chief);
      queueAutoPit(nextDry, chief.weatherPreempt ? '賽道轉乾搶先換光頭胎' : '賽道變乾換回乾胎');
      return;
    }

    // 2B. Front wing damage repair (damaged wings lose 1.85s/lap!)
    if (car.wingDamaged && lapsLeft >= 2) {
      const nextTyre = this.wetness >= wetHeavyTh ? 'W' : this.wetness >= wetInterTh ? 'I' : this.pickPlanDryCompound(car, lapsLeft, plan, chief);
      queueAutoPit(nextTyre, '進站搶修受損前鼻翼');
      return;
    }

    // 2C. Smart Double-Stack avoidance (3★+ avoids double-stacking non-urgent stops; 2★ might blunder into double-stack!)
    if (teammatePitting && (chief.doubleStackSmart || Math.random() < 0.45)) {
      car.aiReactCooldown = 8;
      return;
    }

    // 2D. Pre-emptive Rain Hold (4-5★ Chief won't waste a dry pit stop 1 lap before forecast rain arrives!)
    if (chief.weatherPreempt && spec.dry) {
      const nextPhaseIdx = Math.min(3, this.currentPhaseIdx + 1);
      const nextPhaseW = this.weekendWeather?.phases?.[nextPhaseIdx];
      const nextPhaseLap = this.weekendWeather?.phaseLaps?.[nextPhaseIdx] || 999;
      if ((nextPhaseW === 'LIGHT_RAIN' || nextPhaseW === 'HEAVY_RAIN') && nextPhaseLap > car.lap && (nextPhaseLap - car.lap) <= 2 && car.tyreLife > 24) {
        car.aiReactCooldown = 14;
        return;
      }
    }

    // 2E. Opportunistic SC / VSC Cheap Pit Window! (Strongly scaled by Chief's rating + sc_wait plan!)
    const scLifeThreshold = plan === 'sc_wait' ? 80 : (chief.iq >= 0.72 ? 74 : chief.iq >= 0.45 ? 66 : 54);
    if ((this.flag === 'SC' || this.flag === 'VSC') && car.tyreLife < scLifeThreshold && lapsLeft >= 3 && (car.lap - car.lastPitLap) >= 3) {
      const scProb = Math.min(1, chief.scReactChance + (plan === 'sc_wait' ? 0.22 : 0));
      if (Math.random() < scProb) {
        const nextDry = this.pickPlanDryCompound(car, lapsLeft, plan, chief);
        queueAutoPit(nextDry, this.flag === 'SC' ? '神速把握安全車半價進站' : '把握 VSC 折扣窗口');
        return;
      }
      // Missed the window on this check -> wait before re-evaluating
      car.aiReactCooldown = Math.max(12, Math.round(chief.reactCooldownSec * 0.6));
      return;
    }

    // 2F. Mandatory 2-dry-compound FIA rule safeguard (4-5★ never forgets; 2★ cuts it closer!)
    const mustFulfillTwoDry = !this.wetRaceOccurred && !car.usedWetTyre && car.usedDryCompounds.length < 2 && lapsLeft <= (chief.iq >= 0.5 ? 4 : 3);
    if (mustFulfillTwoDry) {
      const nextDry = this.pickPlanDryCompound(car, lapsLeft, plan, chief);
      queueAutoPit(nextDry, '執行乾地雙配方規則');
      return;
    }

    // 2G. Traffic-Aware Surgical UNDERCUT (4-5★ or explicit 'undercut' plan!)
    const wantsUndercut = plan === 'undercut' || (plan === 'two_stop' && chief.iq >= 0.68) || (chief.iq >= 0.85 && car.pitCount === 0);
    if (wantsUndercut && spec.dry && lapsLeft >= 5 && (car.lap - car.lastPitLap) >= 5 && car.tyreLife < 68 && carAhead && !carAhead.inPit && !carAhead.dnf) {
      const rivalThreat = car.gapAhead > 0 && car.gapAhead < 2.4 && (carAhead.tyreLife < 54 || (!car.canPassAhead && car.gapAhead < 1.15));
      if (rivalThreat) {
        const pred = chief.trafficAware ? this.predictPitRejoin(car.id) : null;
        if (!pred || !pred.inTraffic) {
          const nextDry = this.pickPlanDryCompound(car, lapsLeft, 'undercut', chief);
          queueAutoPit(nextDry, pred ? `前車 ${carAhead.code} 胎耗衰退且出站無車陣，發動 UNDERCUT` : `緊咬 ${carAhead.code} 提早進站發動 UNDERCUT`);
          return;
        } else if (chief.trafficAware) {
          // 4-5★ Chief avoids pitting straight into midfield traffic!
          car.aiReactCooldown = 14;
          return;
        }
      }
    }

    // 2H. Plan-Specific Stint Thresholds (1-stop stretches long; 2-stop pits earlier for fresh pace; 2★ risks dipping into cliff!)
    const targetStops = (plan === 'two_stop' || plan === 'undercut') ? 2 : 1;
    let wearTrigger;
    if (plan === 'one_stop') {
      // Stretch to finish on 1 stop if possible
      const estRemain = estimateTyreLaps('H', this.circuit, car.team.stats.tyreCare, car.driver.tyreMgmt);
      const inOneStopWindow = car.pitCount === 0 && lapsLeft <= estRemain + 2;
      wearTrigger = inOneStopWindow ? (chief.iq >= 0.65 ? 36 : 30) : (chief.iq >= 0.65 ? 29 : 23);
    } else if (plan === 'sc_wait') {
      // Hold out as long as safely possible waiting for SC/VSC!
      wearTrigger = chief.iq >= 0.65 ? 28 : 21;
    } else if (plan === 'two_stop') {
      wearTrigger = car.pitCount < targetStops ? (chief.iq >= 0.6 ? 44 : 38) : 30;
    } else {
      // undercut
      wearTrigger = car.pitCount < targetStops ? (chief.iq >= 0.6 ? 46 : 39) : 30;
    }

    if (car.tyreLife < wearTrigger) {
      const nextDry = this.pickPlanDryCompound(car, lapsLeft, plan, chief);
      queueAutoPit(nextDry, car.tyreLife < 32 ? '輪胎逼近胎崖緊急進站' : `依【${planMeta.name}】計畫進站換胎`);
      return;
    }

    // Throttle next routine check according to Strategy Chief's reaction speed
    car.aiReactCooldown = Math.max(6, Math.round(chief.reactCooldownSec * 0.45));
  }

  pickPlanDryCompound(car, lapsLeft, plan = 'one_stop', chief = null) {
    const used = car.usedDryCompounds;
    const estS = estimateTyreLaps('S', this.circuit, car.team.stats.tyreCare, car.driver.tyreMgmt);
    const estM = estimateTyreLaps('M', this.circuit, car.team.stats.tyreCare, car.driver.tyreMgmt);

    let order;
    if (plan === 'two_stop' || plan === 'undercut') {
      // Prefer faster compounds for aggressive stint / Undercut burst
      if (lapsLeft <= estS + 2) order = ['S', 'M', 'H'];
      else if (lapsLeft <= estM + 2 || car.pitCount === 0) order = ['M', 'S', 'H'];
      else order = ['H', 'M', 'S'];
    } else {
      // one_stop or sc_wait: prioritize reaching checkered flag cleanly without extra stops
      if (lapsLeft <= estS + 1) order = ['S', 'M', 'H'];
      else if (lapsLeft <= estM + 2) order = ['M', 'H', 'S'];
      else order = ['H', 'M', 'S'];
    }

    // Low-IQ (2★) Strategy Chief occasionally makes a suboptimal compound call (~18% chance)!
    if (chief && chief.blunderRate > 0 && Math.random() < chief.blunderRate) {
      order = [order[1], order[0], order[2]];
    }

    if (!this.wetRaceOccurred && !car.usedWetTyre && used.length < 2) {
      const compliant = order.find(c => !used.includes(c));
      if (compliant) return compliant;
    }
    return order[0];
  }

  pickSmartDryCompound(car, lapsLeft) {
    return this.pickPlanDryCompound(car, lapsLeft, car.strategyPlan || 'one_stop', this.strategyChief);
  }

  updateWeather(dtRaceSec) {
    const leaderLap = this.getLeaderLap();
    let targetPhase = 0;
    const pl = this.weekendWeather.phaseLaps;
    for (let i = 0; i < pl.length; i++) {
      if (leaderLap >= pl[i]) targetPhase = i;
    }

    if (targetPhase !== this.currentPhaseIdx) {
      const oldW = this.weatherId;
      this.currentPhaseIdx = targetPhase;
      this.weatherId = this.weekendWeather.phases[targetPhase];
      if (this.weatherId !== oldW) {
        const info = WEATHER_STATES[this.weatherId];
        const isRainNow = this.weatherId === 'LIGHT_RAIN' || this.weatherId === 'HEAVY_RAIN';
        this.pushRadio(
          `${info.icon} 天氣變化！賽道轉為「${info.label}」${isRainNow ? '，留意進站換雨胎時機！' : '，賽道將逐漸變乾！'}`,
          'alert',
          isRainNow ? 'weather_rain' : 'weather_dry'
        );
        if (this.callbacks.onFlagChange) {
          this.callbacks.onFlagChange('WEATHER', info.label);
        }
      }
    }

    const targetWet = this.trackEffect?.id === 'squall'
      ? Math.max(54, WEATHER_STATES[this.weatherId].targetWetness)
      : WEATHER_STATES[this.weatherId].targetWetness;
    const rate = targetWet > this.wetness ? 1.65 : 0.95; // sudden squalls wet track rapidly
    if (this.wetness < targetWet) this.wetness = Math.min(targetWet, this.wetness + rate * dtRaceSec);
    else if (this.wetness > targetWet) this.wetness = Math.max(targetWet, this.wetness - rate * dtRaceSec);

    if (this.wetness >= 22) this.wetRaceOccurred = true;
  }

  pickCorner() {
    const list = this.circuit.signatureCorners || ['1號彎', '高速S彎', '最後髮夾彎'];
    return list[Math.floor(Math.random() * list.length)];
  }

  updateFlagsAndIncidents(dtRaceSec) {
    if (this.flag === 'FINISH') return;

    // Tick active track hazard (Crosswind / Sudden Micro-Squall / Track Cooling)
    if (this.trackEffect) {
      this.trackEffect.timer -= dtRaceSec;
      if (this.trackEffect.timer <= 0) {
        const ended = this.trackEffect.label;
        this.trackEffect = null;
        this.pushRadio(`✅ ${ended} 結束，賽道狀況恢復穩定。`, 'info');
      }
    }

    if (this.flag !== 'GREEN') {
      this.flagTimer -= dtRaceSec;
      if (this.flagTimer <= 0) {
        const old = this.flag;
        this.flag = 'GREEN';
        this.flagReason = '';
        // Marshals finish clearing trackside wrecks as SC/VSC ends!
        if (old === 'SC' || old === 'VSC') {
          this.wrecks = [];
        }
        this.pushRadio(`🟢 ${old === 'SC' ? '安全車駛離賽道！比賽重新起跑！' : '綠旗揮舞！恢復全速競速！'}`, 'info');
        if (this.callbacks.onFlagChange) this.callbacks.onFlagChange('GREEN', '綠旗恢復競速');
      }
      return;
    }

    const leaderLap = this.getLeaderLap();

    // 1. Lap 1 Turn 1 Chaos check (especially on Street & High-SC circuits!)
    if (!this.lap1ChaosChecked && this.raceTime > 12) {
      this.lap1ChaosChecked = true;
      const t1Chance = (this.circuit.hazardType === 'street' ? 0.34 : 0.16) + (this.wetness > 25 ? 0.14 : 0);
      if (Math.random() < t1Chance) {
        this.triggerTrackSpecificIncident('lap1_chaos');
        return;
      }
    }

    this.incidentCooldown -= dtRaceSec;
    if (this.incidentCooldown > 0 || leaderLap < 2 || leaderLap >= this.totalLaps - 1) return;

    // 2. Dynamic Track-Aware Event Frequency (~2.5x livelier than before, plus late-race drama!)
    const wetMult = 1 + (this.wetness / 100) * 1.45;
    const lateDramaMult = (leaderLap >= this.totalLaps * 0.68 && leaderLap <= this.totalLaps * 0.88 && this.scDeployedCount === 0) ? 1.85 : 1.0;
    const perSecChance = 0.0036 * (0.65 + (this.circuit.scProb || 0.35) * 1.65) * wetMult * lateDramaMult;

    if (Math.random() < perSecChance * dtRaceSec) {
      this.triggerTrackSpecificIncident();
    }
  }

  triggerTrackSpecificIncident(forcedType = null) {
    const candidates = this.cars.filter(c => !c.dnf && !c.inPit && !c.finishedRace);
    if (candidates.length < 5) return;

    const aiCands = candidates.filter(c => !c.isPlayer);
    const victim = aiCands[Math.floor(Math.random() * aiCands.length)] || candidates[0];
    const victim2 = aiCands.find(c => c.id !== victim.id && Math.abs(c.pos - victim.pos) <= 2) || aiCands[(aiCands.indexOf(victim) + 1) % Math.max(1, aiCands.length)];
    const corner = this.pickCorner();
    const htype = this.circuit.hazardType || 'street';

    // 1A. Special Lap 1 Turn 1 Multi-Car Pile-Up (3 random variants + possible RED FLAG!)
    if (forcedType === 'lap1_chaos' && victim2 && victim2.id !== victim.id) {
      const doubleOut = Math.random() < 0.42;
      const v3 = aiCands.find(c => c.id !== victim.id && c.id !== victim2.id) || victim2;
      const v4 = aiCands.find(c => c.id !== victim.id && c.id !== victim2.id && c.id !== v3.id) || victim;
      const pv = Math.floor(Math.random() * 3);
      victim.dnf = true;
      victim.dnfReason = `起跑${corner}連環撞退賽`;
      this.addWreck(victim, false);
      this.setBubble(victim, '💥', 9);
      if (doubleOut) {
        victim2.dnf = true;
        victim2.dnfReason = `起跑${corner}連環撞退賽`;
        this.addWreck(victim2, false);
        this.setBubble(victim2, '💥', 9);
        this.recordIncident('💥', `${victim.code} 與 ${victim2.code} ${corner}起跑連環相撞退賽`);
      } else {
        victim2.progress -= 0.08;
        victim2.wingDamaged = true;
        this.setBubble(victim2, '😵', 7);
        this.recordIncident('💥', `${victim.code} 遭 ${victim2.code} 起跑追撞退賽`);
        this.applyFiaPenalty(victim2, 10, `起跑${corner}引發碰撞事故`);
      }
      const wantRed = doubleOut && this.redFlagCount === 0 && (htype === 'street' || Math.random() < 0.48);
      const flagToDeploy = wantRed ? 'RED' : (doubleOut || htype === 'street' || Math.random() < 0.6 ? 'SC' : 'VSC');
      this.deployFlag(
        flagToDeploy,
        flagToDeploy === 'SC' ? this.circuit.baseLapSec * 1.85 : this.circuit.baseLapSec * 1.1,
        `起跑 ${corner} 多車連環追撞`,
        flagToDeploy === 'RED'
          ? `🚩 紅旗暫停！${victim.code} 與 ${victim2.code} 於${corner}引發嚴重連環追撞阻塞賽道，全車返回維修區（可免費換胎）！`
          : doubleOut
            ? `🚨 起跑大事故！${victim.code} 與 ${victim2.code} 於${corner}雙車相撞退賽，安全車出動！`
            : `🚨 起跑一號彎連環撞！${victim.code} 退賽、${victim2.code} 鼻翼受損並遭 FIA 罰秒！`,
        flagToDeploy === 'SC' ? 'sc_pit' : 'vsc_pit'
      );
      this.triggerIncidentFocus({
        type: 'crash', sceneType: 'pileup', variant: pv, flagType: flagToDeploy,
        icon: flagToDeploy === 'RED' ? '🚩' : '💥', badge: '起跑連環撞特寫',
        title: doubleOut ? `${victim.code} & ${victim2.code} 起跑連環撞雙退！` : `${victim.code} 起跑一號彎遭撞退賽！`,
        subtitle: `${corner}・${flagToDeploy === 'RED' ? '🚩 紅旗暫停比賽' : flagToDeploy === 'SC' ? '安全車出動' : '虛擬安全車'}`,
        car1: this.packCarSnapshot(victim),
        car2: this.packCarSnapshot(victim2),
        car3: this.packCarSnapshot(v3),
        car4: this.packCarSnapshot(v4),
        carId: null, progress: ((victim.progress % 1) + 1) % 1, lateral: 24, hasFire: false, shake: true
      });
      this.incidentCooldown = 85;
      return;
    }

    // 3A & 3B. Rain-Specific Incidents when track is wet (Aquaplaning & Low Visibility Spray!)
    if (this.wetness >= 34 && Math.random() < 0.42) {
      const isAqua = Math.random() < 0.55;
      const rv = Math.floor(Math.random() * 3);
      if (isAqua) {
        const severeRed = rv === 2 && this.wetness >= 60 && this.redFlagCount === 0 && Math.random() < 0.55;
        const flagUse = severeRed ? 'RED' : (rv === 2 ? 'SC' : 'YELLOW');
        if (rv === 2) {
          victim.dnf = true;
          victim.dnfReason = `${corner}水漂撞牆退賽`;
          this.addWreck(victim, false);
        } else {
          victim.progress -= 0.06;
        }
        this.setBubble(victim, '🌊', 8);
        this.recordIncident('🌊', `${victim.code} ${corner}積水水漂${rv === 2 ? '撞牆退賽' : '打滑'}`);
        this.deployFlag(
          flagUse,
          flagUse === 'SC' ? this.circuit.baseLapSec * 1.9 : 16,
          `${corner} 積水打水漂`,
          flagUse === 'RED'
            ? `🚩 紅旗暫停！暴雨積水嚴重，${victim.code} 於${corner}打水漂重撞護牆，賽會宣布暫停比賽！`
            : flagUse === 'SC'
              ? `🚨 安全車出動！${victim.code} 於${corner}積水區打水漂撞上護牆退賽！`
              : `🟡 黃旗！${victim.code} 於${corner}壓過積水打水漂失控滑出賽道！`,
          flagUse === 'SC' ? 'sc_pit' : null
        );
        this.triggerIncidentFocus({
          type: 'spin', sceneType: 'aquaplaning', variant: rv, flagType: flagUse,
          icon: flagUse === 'RED' ? '🚩' : '🌊', badge: '暴雨打水漂特寫',
          title: rv === 2 ? `${victim.code} 打水漂撞牆退賽！` : `${victim.code} 積水打水漂失控！`,
          subtitle: `${corner}・${flagUse === 'RED' ? '🚩 惡劣暴雨紅旗' : flagUse === 'SC' ? '安全車出動' : '局部黃旗'}`,
          car1: this.packCarSnapshot(victim),
          car2: this.packCarSnapshot(victim2),
          carId: rv === 2 ? null : victim.id, progress: ((victim.progress % 1) + 1) % 1, lateral: 20, hasFire: false, shake: rv === 2
        });
      } else {
        // 3B. Low Visibility Spray Incident!
        victim.progress -= 0.065;
        if (rv === 0) victim.wingDamaged = true;
        this.setBubble(victim, '🌫️', 7);
        this.recordIncident('🌫️', `${victim.code} ${corner}雨霧視線不良意外`);
        this.deployFlag('VSC', this.circuit.baseLapSec * 1.1, `${corner} 雨霧低能見度`,
          `🟠 虛擬安全車 (VSC)！${corner} 暴雨捲起巨型水霧視線為零，${victim.code} 驚險閃避受損！`, 'vsc_pit');
        this.triggerIncidentFocus({
          type: 'contact', sceneType: 'low_visibility', variant: rv,
          icon: '🌫️', badge: '雨霧低能見度特寫',
          title: rv === 0 ? `${victim.code} 雨霧盲區追碰 ${victim2.code}！` : `${victim.code} 濃霧視線受阻急閃！`,
          subtitle: `${corner}・啟動 VSC 控速`,
          car1: this.packCarSnapshot(victim),
          car2: this.packCarSnapshot(victim2),
          carId: victim.id, progress: ((victim.progress % 1) + 1) % 1, lateral: 0, hasFire: false, shake: rv === 0
        });
      }
      this.incidentCooldown = 76;
      return;
    }

    // 3C. Track Intrusion (Wildlife Lizard/Groundhog, Marshal Debris Grab, Blown Banner! ~11% chance)
    if (Math.random() < 0.11) {
      const iv = Math.floor(Math.random() * 3);
      const intrudeTxt = iv === 0 ? '野生動物闖入賽道' : iv === 1 ? '馬修緊急進場拾碎片' : '賽道異物飄落';
      this.recordIncident(iv === 0 ? '🦎' : '🚧', `${corner} ${intrudeTxt}`);
      this.deployFlag(iv === 2 ? 'VSC' : 'YELLOW', iv === 2 ? this.circuit.baseLapSec * 0.95 : 15, `${corner} ${intrudeTxt}`,
        `${iv === 2 ? '🟠 虛擬安全車 (VSC)' : '🟡 局部黃旗'}！${corner} 驚現「${intrudeTxt}」，${victim.code} 緊急變線閃避！`,
        iv === 2 ? 'vsc_pit' : null);
      this.triggerIncidentFocus({
        type: 'spin', sceneType: 'track_intrusion', variant: iv,
        icon: iv === 0 ? '🦎' : '🚧', badge: '賽道外物入侵特寫',
        title: `${victim.code} 緊急閃避${intrudeTxt}！`,
        subtitle: `${corner}・${iv === 2 ? 'VSC 清除異物' : '黃旗警戒'}`,
        car1: this.packCarSnapshot(victim),
        carId: victim.id, progress: ((victim.progress % 1) + 1) % 1, lateral: 0, hasFire: false, shake: false
      });
      this.incidentCooldown = 72;
      return;
    }

    // Track-specific signature environmental hazards (Micro-Squall / Desert Crosswind)
    const envRoll = Math.random();
    if (htype === 'microclimate' && !this.squallTriggered && this.wetness < 20 && envRoll < 0.28) {
      this.squallTriggered = true;
      this.trackEffect = { id: 'squall', label: '⛈️ 突襲微氣候陣雨', timer: this.circuit.baseLapSec * 3.8, gripPenalty: 0.4, spinMult: 1.5 };
      this.incidentCooldown = 65;
      this.recordIncident('⛈️', `${this.circuit.circuit}突襲局部陣雨`);
      this.pushRadio(`⛈️ 氣象警報！${this.circuit.circuit} 突襲局部陣雨（超出原預報），賽道急速轉濕，快評估換半雨胎或硬撐！`, 'alert', 'weather_rain');
      if (this.callbacks.onFlagChange) this.callbacks.onFlagChange('WEATHER', '突襲局部陣雨');
      return;
    }

    if (htype === 'desert' && !this.trackEffect && envRoll < 0.26) {
      this.trackEffect = { id: 'crosswind', label: '🏜️ 沙漠強側風吹襲', timer: this.circuit.baseLapSec * 2.6, gripPenalty: 0.95, spinMult: 2.0 };
      this.incidentCooldown = 60;
      this.recordIncident('🏜️', `${corner}沙漠強側風吹襲`);
      this.pushRadio(`🏜️ 賽道警報！${corner} 出現強烈沙漠側風與揚沙，下壓力受干擾且打滑風險倍增！`, 'alert');
      if (this.callbacks.onFlagChange) this.callbacks.onFlagChange('WEATHER', '沙漠強側風');
      return;
    }

    // 1B. Wheel-to-Wheel Contact & Open-Wheel Flip Launch (3 random variants + FIA Penalties / SC / Red Flag!)
    const closePair = this.findCloseBattlingPair();
    if (closePair && Math.random() < 0.34) {
      const [carA, carB] = closePair;
      const cRoll = Math.random();
      if (cRoll < 0.32 && !carA.isPlayer && !carB.isPlayer) {
        const isFlipLaunch = Math.random() < 0.55;
        const wantRed = isFlipLaunch && this.redFlagCount === 0 && Math.random() < 0.45;
        const flagUse = wantRed ? 'RED' : 'SC';
        carA.dnf = true; carA.dnfReason = isFlipLaunch ? `${corner}騎乘起飛翻覆退賽` : `${corner}雙車碰撞退賽`;
        carB.dnf = true; carB.dnfReason = `${corner}雙車碰撞退賽`;
        this.addWreck(carA, false); this.addWreck(carB, false);
        this.setBubble(carA, '💥', 10); this.setBubble(carB, '💥', 10);
        this.recordIncident('💥', `${carA.code} & ${carB.code} ${corner}${isFlipLaunch ? '騎乘起飛翻車' : '互撞雙退'}`);
        this.deployFlag(flagUse, this.circuit.baseLapSec * 2.0, `${corner} ${isFlipLaunch ? '輪對輪翻車事故' : '雙車相撞退賽'}`,
          flagUse === 'RED'
            ? `🚩 紅旗暫停！${carA.code} 與 ${carB.code} 於${corner}開輪互咬彈飛翻覆，車手受 HALO 保護平安，全場返回維修區！`
            : `🚨 重大碰撞！${carA.code} 與 ${carB.code} 在${corner}爭位互撞退賽，安全車出動！`, 'sc_pit');
        this.triggerIncidentFocus({
          type: 'crash', sceneType: 'wheel_launch', variant: isFlipLaunch ? 0 : 1, flagType: flagUse,
          icon: flagUse === 'RED' ? '🚩' : '💥', badge: isFlipLaunch ? '騎乘起飛特寫' : '雙車碰撞特寫',
          title: isFlipLaunch ? `${carA.code} 輪對輪彈飛翻覆！` : `${carA.code} × ${carB.code} 嚴重互撞雙退！`,
          subtitle: `${corner}・${flagUse === 'RED' ? '🚩 紅旗暫停比賽' : '安全車出動清理殘骸'}`,
          car1: this.packCarSnapshot(carA),
          car2: this.packCarSnapshot(carB),
          carId: null, progress: ((carA.progress % 1) + 1) % 1, lateral: 20, hasFire: false, shake: true
        });
      } else if (cRoll < 0.65) {
        const outCar = carA.isPlayer && !carB.isPlayer ? carB : carA;
        const culprit = outCar === carA ? carB : carA;
        outCar.dnf = true;
        outCar.dnfReason = `${corner}碰撞退賽`;
        this.addWreck(outCar, false);
        culprit.progress -= 0.05;
        this.setBubble(outCar, '💥', 10);
        this.recordIncident('💥', `${outCar.code} 遭 ${culprit.code} 撞擊退賽`);
        this.applyFiaPenalty(culprit, 10, `${corner}引發嚴重碰撞`);
        this.deployFlag('SC', this.circuit.baseLapSec * 1.9, `${outCar.code}/${culprit.code} ${corner}碰撞`,
          `🚨 賽車事故！${culprit.code} 與 ${outCar.code} 於${corner}相撞，${outCar.code} 退賽、${culprit.code} 遭判罰 +10 秒！`, 'sc_pit');
        this.triggerIncidentFocus({
          type: 'crash', sceneType: 'wheel_launch', variant: 1, penaltySec: 10,
          icon: '💥', badge: '輪對輪碰撞特寫',
          title: `${outCar.code} 遭 ${culprit.code} 撞出退賽！`,
          subtitle: `${corner}・FIA 判罰 ${culprit.code} +10s`,
          car1: this.packCarSnapshot(outCar),
          car2: this.packCarSnapshot(culprit),
          carId: null, progress: ((outCar.progress % 1) + 1) % 1, lateral: 24, hasFire: false, shake: true
        });
      } else {
        carA.wingDamaged = true;
        carA.progress -= 0.055;
        this.setBubble(carA, '🔧', 7);
        this.recordIncident('💥', `${carB.code} 擦撞 ${carA.code}（前翼受損）`);
        this.applyFiaPenalty(carB, 5, `${corner}超車碰撞對手`);
        if (carA.isPlayer) {
          this.pushRadio(`⚠️ ${carA.code} 在${corner}遭 ${carB.code} 擦撞導致前翼受損（每圈慢 1.8s），請盡快進站更換鼻翼！`, 'alert', 'vsc_pit');
        } else {
          this.deployFlag('VSC', this.circuit.baseLapSec * 1.05, `${corner} 擦撞碎片`,
            `🟠 虛擬安全車 (VSC)！${carB.code} 於${corner}擦撞 ${carA.code} 掉落碎片，${carB.code} 遭 FIA 加罰 +5 秒！`, 'vsc_pit');
        }
        this.triggerIncidentFocus({
          type: 'contact', sceneType: 'wheel_launch', variant: 2, penaltySec: 5,
          icon: '💥', badge: '直道擦撞飛翼特寫',
          title: `${carB.code} 擦撞 ${carA.code} 鼻翼受損！`,
          subtitle: `${corner}・FIA 判罰 ${carB.code} +5s`,
          car1: this.packCarSnapshot(carA),
          car2: this.packCarSnapshot(carB),
          carId: carA.id, progress: ((carA.progress % 1) + 1) % 1, lateral: 0, hasFire: false, shake: true
        });
      }
      this.incidentCooldown = 78;
      return;
    }

    // 2B. Suspension or Steering Column Failure (3 random variants -> VSC / SC!)
    if (Math.random() < 0.16) {
      const sv = Math.floor(Math.random() * 3);
      const causeLabel = sv === 0 ? '高路肩震斷前懸吊' : sv === 1 ? '轉向柱斷裂撞牆' : '後懸吊支臂斷裂';
      victim.dnf = true;
      victim.dnfReason = causeLabel;
      this.addWreck(victim, false);
      this.setBubble(victim, '🔧', 9);
      this.recordIncident('🔧', `${victim.code} ${corner}${causeLabel}退賽`);
      const flagUse = sv === 1 ? 'SC' : 'VSC';
      this.deployFlag(flagUse, flagUse === 'SC' ? this.circuit.baseLapSec * 1.8 : this.circuit.baseLapSec * 1.2,
        `${victim.code} ${causeLabel}`,
        `${flagUse === 'SC' ? '🚨 安全車出動 (SC)' : '🟠 虛擬安全車 (VSC)'}！${victim.code} 於${corner}發生「${causeLabel}」被迫退賽！`,
        flagUse === 'SC' ? 'sc_pit' : 'vsc_pit');
      this.triggerIncidentFocus({
        type: 'crash', sceneType: 'suspension_fail', variant: sv,
        icon: '🔧', badge: '懸吊／轉向斷裂特寫',
        title: `${victim.code} ${causeLabel}退賽！`,
        subtitle: `${corner}・${flagUse === 'SC' ? '安全車出動' : '啟動 VSC'}`,
        car1: this.packCarSnapshot(victim),
        carId: null, progress: ((victim.progress % 1) + 1) % 1, lateral: 28, hasFire: false, shake: true
      });
      this.incidentCooldown = 76;
      return;
    }

    // 2C. Brake Failure & Power Unit Fire (3 random variants: engine blowup / brake disc shatter / Grosjean-style barrier fire -> possible RED FLAG!)
    if (Math.random() < 0.24) {
      const fv = Math.floor(Math.random() * 3);
      const wantRed = fv === 2 && this.redFlagCount === 0 && Math.random() < 0.55;
      const flagUse = wantRed ? 'RED' : (fv === 2 ? 'SC' : 'VSC');
      const reasonTxt = fv === 0 ? '引擎爆缸起火退賽' : fv === 1 ? '煞車碟盤碎裂失煞退賽' : '撞牆漏油起火退賽';
      victim.dnf = true;
      victim.dnfReason = reasonTxt;
      this.addWreck(victim, true);
      this.setBubble(victim, '🔥', 10);
      this.recordIncident('🔥', `${victim.code} ${reasonTxt}`);
      this.deployFlag(flagUse, flagUse === 'SC' ? this.circuit.baseLapSec * 1.9 : this.circuit.baseLapSec * 1.2,
        `${victim.code} ${reasonTxt}`,
        flagUse === 'RED'
          ? `🚩 紅旗暫停！${victim.code} 於${corner}撞牆漏油起火，車手迅速跳出車艙平安無事，全場返回維修區！`
          : `🔥 重大故障！${victim.code} 於${corner}${reasonTxt}，啟動${flagUse === 'SC' ? '安全車 (SC)' : '虛擬安全車 (VSC)'}！`,
        flagUse === 'SC' ? 'sc_pit' : 'vsc_pit');
      this.triggerIncidentFocus({
        type: 'engine', sceneType: 'brake_engine_fire', variant: fv, flagType: flagUse,
        icon: flagUse === 'RED' ? '🚩' : '🔥', badge: fv === 1 ? '煞車失效起火特寫' : '動力單元起火特寫',
        title: `${victim.code} ${reasonTxt}！`,
        subtitle: `${corner}・${flagUse === 'RED' ? '🚩 紅旗暫停・車手平安' : flagUse === 'SC' ? '安全車出動' : '啟動 VSC'}`,
        car1: this.packCarSnapshot(victim),
        carId: null, progress: ((victim.progress % 1) + 1) % 1, lateral: 32, hasFire: true, shake: fv !== 0
      });
      this.incidentCooldown = 76;
      return;
    }

    // 2A. Puncture / Blowout (3 random variants: Baku straight blowout / debris limp / kerb shred) & 1C. Spin/Off-track (3 variants)
    const roll = Math.random();
    if ((htype === 'desert' && roll < 0.44) || roll < 0.22) {
      const pv = Math.floor(Math.random() * 3);
      if (pv === 0) {
        victim.dnf = true;
        victim.dnfReason = `${corner}直道爆胎撞牆`;
        this.addWreck(victim, false);
      } else {
        victim.tyreLife = 4;
        victim.pitQueued = true;
        victim.pitNextTyre = this.pickAIDryNextTyre(victim, Math.max(2, this.totalLaps - victim.lap));
        victim.progress -= 0.09;
      }
      this.setBubble(victim, '🛞', 8);
      this.recordIncident('🛞', `${victim.code} ${corner}${pv === 0 ? '直道爆胎撞牆' : '高速爆胎'}`);
      const flagUse = pv === 0 ? 'SC' : 'VSC';
      this.deployFlag(flagUse, flagUse === 'SC' ? this.circuit.baseLapSec * 1.9 : this.circuit.baseLapSec * 1.15,
        `${victim.code} ${corner} 高速爆胎`,
        `${flagUse === 'SC' ? '🚨 安全車出動 (SC)' : '🟠 虛擬安全車 (VSC)'}！${victim.code} 於${corner}突發爆胎，胎皮碎片散落賽道！`,
        flagUse === 'SC' ? 'sc_pit' : 'vsc_pit');
      this.triggerIncidentFocus({
        type: 'puncture', sceneType: 'puncture', variant: pv,
        icon: '🛞', badge: '爆胎意外特寫',
        title: pv === 0 ? `${victim.code} 高速直道爆胎撞牆！` : `${victim.code} 爆胎火花四濺跛行回站！`,
        subtitle: `${corner}・${flagUse === 'SC' ? '安全車出動' : '胎皮碎片啟動 VSC'}`,
        car1: this.packCarSnapshot(victim),
        carId: pv === 0 ? null : victim.id, progress: ((victim.progress % 1) + 1) % 1, lateral: pv === 0 ? 32 : 0, hasFire: false, shake: true
      });
    } else if (roll < 0.68) {
      // 1C v2: Wall Crash / Barrier Impact (SC!)
      victim.dnf = true;
      victim.dnfReason = htype === 'street' ? `${corner}撞牆退賽` : `${corner}失控撞護欄退賽`;
      this.addWreck(victim, false);
      this.setBubble(victim, '💥', 10);
      this.recordIncident('🧱', `${victim.code} ${victim.dnfReason}`);
      this.deployFlag('SC', this.circuit.baseLapSec * 2.0, `${victim.code} ${corner} 撞牆`,
        `🚨 安全車出動 (SC)！${victim.code} 在${corner}高速失控撞上護欄退賽，車陣收攏、進站損耗減半！`, 'sc_pit');
      this.triggerIncidentFocus({
        type: 'crash', sceneType: 'spin_off', variant: 2, subKind: htype === 'street' ? 'street_wall' : 'gravel',
        icon: '🧱', badge: '失控撞牆特寫',
        title: `${victim.code} ${victim.dnfReason}！`,
        subtitle: `${corner}・安全車出動`,
        car1: this.packCarSnapshot(victim),
        carId: null, progress: ((victim.progress % 1) + 1) % 1, lateral: 34, hasFire: false, shake: true
      });
    } else {
      // 1C v0 or v1: Oversteer 360° Spin OR Heavy Lock-Up into Gravel Trap (YELLOW!)
      const sv = Math.random() < 0.5 ? 0 : 1;
      victim.progress -= 0.055;
      this.setBubble(victim, '💫', 6);
      this.deployFlag('YELLOW', 15, `${victim.code} ${corner} ${sv === 0 ? '甩尾打滑' : '煞車鎖死衝出'}`,
        `🟡 黃旗！${victim.code} 於${corner}${sv === 0 ? '油門過深車尾甩出 360° 旋轉' : '重煞鎖死直衝砂石緩衝區'}，局部禁止超車。`);
      this.triggerIncidentFocus({
        type: 'spin', sceneType: 'spin_off', variant: sv,
        icon: sv === 0 ? '🌀' : '💨', badge: sv === 0 ? '轉向過度打滑特寫' : '煞車鎖死衝出特寫',
        title: sv === 0 ? `${victim.code} 甩尾 360° 旋轉驚險救回！` : `${victim.code} 鎖死直衝砂石緩衝區！`,
        subtitle: `${corner}・局部黃旗禁止超車`,
        car1: this.packCarSnapshot(victim),
        carId: victim.id, progress: ((victim.progress % 1) + 1) % 1, lateral: 0, hasFire: false, shake: false
      });
    }

    this.incidentCooldown = htype === 'street' ? 68 : 84;
  }

  findCloseBattlingPair() {
    const pairs = [];
    for (let i = 1; i < this.cars.length; i++) {
      const a = this.cars[i - 1];
      const b = this.cars[i];
      if (a.dnf || b.dnf || a.inPit || b.inPit || a.finishedRace || b.finishedRace) continue;
      if (a.teamId === b.teamId) continue; // don't force random teammate crashes
      if (b.gapAhead > 0 && b.gapAhead < 1.35) {
        pairs.push([a, b]);
      }
    }
    if (!pairs.length) return null;
    return pairs[Math.floor(Math.random() * pairs.length)];
  }

  deployFlag(type, durationSec, reason, radioMsg, quickAction = null) {
    // 4-Tier Real F1 FIA Flag Control: YELLOW / VSC / SC (max 2) / RED FLAG (max 1 -> Pit Lane Free Tyre Change!)
    if (type === 'RED' && this.redFlagCount < 1 && this.getLeaderLap() < this.totalLaps - 2) {
      this.flag = 'RED';
      this.flagTimer = 0;
      this.flagReason = reason;
      this.redFlagCount += 1;
      this.redFlagPending = true;
      this.incidentCooldown = 140;
      this.sortStandings();
      // Auto-repair damaged wings & cancel active pit queues under Red Flag!
      for (const c of this.cars) {
        if (c.dnf) continue;
        c.wingDamaged = false;
        c.inPit = false;
        c.pitQueued = false;
        c.pitNextTyre = null;
      }
      this.pushRadio(radioMsg, 'alert');
      if (this.callbacks.onFlagChange) this.callbacks.onFlagChange('RED', reason);
      if (this.callbacks.onRedFlag) this.callbacks.onRedFlag(reason);
      return;
    }

    const reqType = type === 'RED' ? 'SC' : type;
    const effectiveType = (reqType === 'SC' && this.scDeployedCount >= 2) ? 'VSC' : reqType;
    const effectiveDur = (effectiveType !== reqType) ? this.circuit.baseLapSec * 1.15 : durationSec;
    this.flag = effectiveType;
    this.flagTimer = effectiveDur;
    this.flagReason = reason;
    if (effectiveType === 'SC') {
      this.scDeployedCount += 1;
      this.incidentCooldown = Math.max(this.incidentCooldown, 125);
      const leader = this.cars.find(c => !c.dnf);
      this.scProgress = (leader ? leader.progress : 1) + 0.04;
    }
    const finalMsg = (effectiveType !== reqType)
      ? radioMsg.replace('安全車出動 (SC)', '虛擬安全車 (VSC)').replace('50%', '35%')
      : radioMsg;
    this.pushRadio(finalMsg, 'alert', effectiveType === 'SC' ? 'sc_pit' : (effectiveType === 'VSC' ? 'vsc_pit' : quickAction));
    if (this.callbacks.onFlagChange) this.callbacks.onFlagChange(effectiveType, reason);
  }

  // Resume from FIA Red Flag: FREE tyre change in Pit Lane + Standing Restart grid order!
  resumeFromRedFlag(playerTyreChoices = {}) {
    if (this.flag !== 'RED') return;
    this.sortStandings();
    const alive = this.cars.filter(c => !c.dnf && !c.finishedRace);
    const baseLap = Math.max(0, Math.floor((alive[0]?.progress || 0)));
    const lapsLeft = Math.max(1, this.totalLaps - (baseLap + 1));

    alive.forEach((c, idx) => {
      let chosen = null;
      if (c.isPlayer) {
        chosen = playerTyreChoices[c.id] || null;
      } else {
        // AI smartly takes a FREE fresh tyre change if worn or wrong weather tyre!
        const spec = TYRE_SPECS[c.tyre];
        if (this.wetness >= 60) chosen = 'W';
        else if (this.wetness >= 22) chosen = 'I';
        else if (!spec.dry || c.tyreLife < 72 || (!this.wetRaceOccurred && c.usedDryCompounds.length < 2)) {
          chosen = this.pickAIDryNextTyre(c, lapsLeft);
        }
      }

      if (chosen && chosen !== 'KEEP') {
        c.tyre = chosen;
        c.tyreLife = 100;
        if (TYRE_SPECS[chosen].dry) {
          if (!c.usedDryCompounds.includes(chosen)) c.usedDryCompounds.push(chosen);
        } else {
          c.usedWetTyre = true;
        }
      }
      // Standing Restart compact grid behind Start/Finish line preserving exact race order!
      c.progress = baseLap - 0.007 * idx - 0.002;
      c.laneOffset = (idx % 2 === 0 ? -0.55 : 0.55);
      c.targetLane = c.laneOffset;
      c.ers = Math.min(100, c.ers + 25);
    });

    this.wrecks = [];
    this.flag = 'GREEN';
    this.flagReason = '';
    this.redFlagPending = false;
    this.pushRadio('🚦 紅旗重啟！全車完成免費換胎，靜態發車（Standing Restart）綠旗再戰！', 'success');
    if (this.callbacks.onFlagChange) this.callbacks.onFlagChange('GREEN', '紅旗重啟發車');
  }

  checkCarMistake(car, dtRaceSec) {
    if (this.flag !== 'GREEN' || car.lap < 2) return;
    const spec = TYRE_SPECS[car.tyre];
    const corner = this.pickCorner();

    // Engine Reliability Blowup Risk (small real-F1 chance for ALL cars, reduced by higher Engine stat, elevated when pushing!)
    const engStat = car.team.stats?.engine || 72;
    const pushStress = car.paceMode === 'push' ? 2.1 : car.paceMode === 'conserve' ? 0.45 : 1.0;
    const altMult = this.circuit.hazardType === 'altitude' ? 1.65 : 1.0;
    car.engineStress += dtRaceSec * pushStress * altMult;
    if (car.lap >= 5 && car.engineStress > 420) {
      // ~3-4% per race for weaker engines pushing hard, ~1% for top engines
      const failPerSec = 0.000018 * Math.max(0.4, (104 - engStat) / 24) * pushStress * altMult;
      if (Math.random() < failPerSec * dtRaceSec) {
        car.dnf = true;
        car.dnfReason = '引擎爆缸退賽';
        this.addWreck(car, true);
        this.setBubble(car, '🔥', 10);
        this.recordIncident('🔥', `${car.code} 引擎故障退賽`);
        if (car.isPlayer) {
          this.pushRadio(`🔥 噩耗！${car.code} 引擎過熱爆缸冒煙，被迫退賽！(升級引擎研發可提升耐用度)`, 'alert');
        }
        this.deployFlag('VSC', this.circuit.baseLapSec * 1.15, `${car.code} 引擎故障`,
          `🟠 虛擬安全車 (VSC)！${car.code} 於${corner}引擎故障冒煙退賽！`, 'vsc_pit');
        this.triggerIncidentFocus({
          type: 'engine', sceneType: 'brake_engine_fire', variant: Math.random() < 0.7 ? 0 : 1,
          icon: '🔥', badge: '引擎爆缸特寫',
          title: `${car.code} 引擎過熱冒煙退賽！`,
          subtitle: `${corner}・啟動虛擬安全車`,
          car1: this.packCarSnapshot(car),
          carId: null, progress: ((car.progress % 1) + 1) % 1, lateral: 32, hasFire: true, shake: false
        });
        return;
      }
    }

    // High-wear circuit Puncture hazard if driver pushes tyres below 14% life!
    if (car.tyreLife < 14 && (this.circuit.tyreWear || 1.0) >= 1.12 && !car.inPit && car.tyreLife > 2) {
      const puncRisk = 0.016 * (this.circuit.tyreWear) * (car.paceMode === 'push' ? 1.8 : 1.0);
      if (Math.random() < puncRisk * dtRaceSec) {
        car.tyreLife = 0;
        car.progress -= 0.08;
        this.setBubble(car, '💥', 7);
        if (car.isPlayer) {
          this.pushRadio(`💥 爆胎警報！${car.code} 在${corner}硬撐過度磨耗輪胎導致左前胎爆胎！請立刻進站換胎！`, 'alert', 'vsc_pit');
          this.triggerIncidentFocus({
            type: 'puncture', sceneType: 'puncture', variant: Math.random() < 0.5 ? 1 : 2,
            icon: '🛞', badge: '爆胎緊急特寫',
            title: `${car.code} 左前胎爆胎！`,
            subtitle: `${corner}・請立刻進站換胎`,
            car1: this.packCarSnapshot(car),
            carId: car.id, progress: ((car.progress % 1) + 1) % 1, lateral: 0, hasFire: false, shake: true
          });
        }
        return;
      }
    }

    let risk = 0;
    if (car.tyreLife < 18) risk += 0.014;
    if (spec.dry && this.wetness > 42) risk += 0.014;
    if (this.trackEffect?.spinMult) risk = (risk + 0.0025) * this.trackEffect.spinMult;
    if (car.paceMode === 'push') risk *= 1.5;
    risk *= (1.3 - car.driver.consistency / 100);

    if (risk > 0 && Math.random() < risk * dtRaceSec) {
      car.progress -= 0.045;
      this.setBubble(car, '😵', 5);
      if (car.isPlayer) {
        this.pushRadio(`⚠️ ${car.code} 在${corner}抓地力不足打滑，損失約 3.5 秒！建議調降節奏或換胎！`, 'alert');
      }
    }
  }

  sortStandings() {
    this.cars.sort((a, b) => {
      if (a.dnf && !b.dnf) return 1;
      if (!a.dnf && b.dnf) return -1;
      if (a.finishedRace && b.finishedRace) {
        return (a.finishTime + a.penaltySec) - (b.finishTime + b.penaltySec);
      }
      if (a.finishedRace && !b.finishedRace) return -1;
      if (!a.finishedRace && b.finishedRace) return 1;
      return b.progress - a.progress;
    });

    const leader = this.cars[0];
    const baseSpeed = 1 / this.circuit.baseLapSec;
    for (let i = 0; i < this.cars.length; i++) {
      const c = this.cars[i];
      c.pos = i + 1;
      if (i === 0 || c.dnf) {
        c.gapToLeader = 0;
        c.gapAhead = 0;
        c.lapsDown = 0;
        c.lapsBehindAhead = 0;
      } else {
        const prev = this.cars[i - 1];
        const cSpeed = (!c.inPit && c.speedLapsPerSec > 0) ? c.speedLapsPerSec : baseSpeed;
        const pSpeed = (!prev.inPit && prev.speedLapsPerSec > 0) ? prev.speedLapsPerSec : baseSpeed;
        const lSpeed = (!leader.inPit && leader.speedLapsPerSec > 0) ? leader.speedLapsPerSec : baseSpeed;

        c.lapsDown = Math.floor(Math.max(0, leader.progress - c.progress));
        c.lapsBehindAhead = Math.floor(Math.max(0, prev.progress - c.progress));

        // Exact speed-accurate time gaps (matches actual on-screen arrival time in Dry, Rain, VSC, SC & Finish!)
        if (leader.finishedRace && c.finishedRace) {
          c.gapToLeader = Math.max(0, (c.finishTime + c.penaltySec) - (leader.finishTime + leader.penaltySec));
        } else if (leader.finishedRace && !c.finishedRace) {
          c.gapToLeader = Math.max(0, (this.raceTime - leader.finishTime) + Math.max(0, this.totalLaps - c.progress) / cSpeed);
        } else {
          const refLeaderSpeed = cSpeed * 0.55 + lSpeed * 0.45;
          c.gapToLeader = Math.max(0, (leader.progress - c.progress) / Math.max(1e-5, refLeaderSpeed));
        }

        if (prev.finishedRace && c.finishedRace) {
          c.gapAhead = Math.max(0, (c.finishTime + c.penaltySec) - (prev.finishTime + prev.penaltySec));
        } else if (prev.finishedRace && !c.finishedRace) {
          c.gapAhead = Math.max(0, (this.raceTime - prev.finishTime) + Math.max(0, this.totalLaps - c.progress) / cSpeed);
        } else {
          const refAheadSpeed = cSpeed * 0.65 + pSpeed * 0.35;
          c.gapAhead = Math.max(0, (prev.progress - c.progress) / Math.max(1e-5, refAheadSpeed));
        }
      }
    }
  }

  detectStrategySuccess(prevOrderMap) {
    for (const car of this.cars) {
      if (!car.isPlayer || car.dnf || car.inPit) continue;

      // Overtake bubble
      const oldIdx = prevOrderMap.get(car.id);
      if (oldIdx !== undefined && car.pos - 1 < oldIdx && this.flag === 'GREEN') {
        if (car.bubbleTimer <= 0) this.setBubble(car, '🔥', 4);
      }

      // Check UNDERCUT success: we pitted first, rival pitted later, and now we are ahead of rival!
      if (car.rivalAheadAtPit) {
        const rival = this.cars.find(c => c.id === car.rivalAheadAtPit.id);
        if (rival && !rival.inPit && rival.pitCount > car.rivalAheadAtPit.pitCountAtTime) {
          if (car.pos < rival.pos) {
            this.metrics.undercutCount += 1;
            this.setBubble(car, '🚀', 7);
            this.pushRadio(`🔥 UNDERCUT 大成功！${car.code} 靠提早換新胎反超 ${rival.code}！`, 'success');
          }
          car.rivalAheadAtPit = null;
        } else if (car.lap - car.lastPitLap > 6) {
          car.rivalAheadAtPit = null;
        }
      }

      // Check OVERCUT success: rival pitted before us, then we pitted later and emerged ahead!
      if (car.rivalsWhoPittedAhead.length > 0 && car.pitCount > 0 && (car.lap - car.lastPitLap) <= 1) {
        const remaining = [];
        for (const rec of car.rivalsWhoPittedAhead) {
          if (car.lap - rec.lap <= 6) {
            const rival = this.cars.find(c => c.id === rec.id);
            if (rival && !rival.inPit && car.pos < rival.pos) {
              this.metrics.overcutCount += 1;
              this.setBubble(car, '🧠', 7);
              this.pushRadio(`🧠 OVERCUT 奇謀奏效！${car.code} 延後進站成功超前 ${rival.code}！`, 'success');
            } else {
              remaining.push(rec);
            }
          }
        }
        car.rivalsWhoPittedAhead = remaining;
      }
    }
  }

  // Instant Fast-Forward Simulation to Checkered Flag (auto-manages player pit/weather strategy & Red Flags cleanly!)
  simulateToFinish() {
    if (this.finished) return;

    // Enable AI race engineer assist on surviving player cars so tyres & rain pits are handled smartly
    for (const c of this.cars) {
      if (c.isPlayer && !c.dnf && !c.finishedRace) {
        c.autoMode = true;
      }
    }

    // Silence live UI/audio/cutaway callbacks during fast-forward while preserving onFinish
    const savedCallbacks = { ...this.callbacks };
    this.callbacks = {
      onFinish: savedCallbacks.onFinish
    };

    const maxTicks = 5000;
    let ticks = 0;
    while (!this.finished && ticks < maxTicks) {
      ticks++;
      if (this.flag === 'RED') {
        const autoChoices = {};
        const lapsLeft = Math.max(1, this.totalLaps - this.getLeaderLap());
        for (const c of this.cars) {
          if (!c.isPlayer || c.dnf || c.finishedRace) continue;
          if (this.wetness >= 60) autoChoices[c.id] = 'W';
          else if (this.wetness >= 22) autoChoices[c.id] = 'I';
          else autoChoices[c.id] = this.pickAIDryNextTyre(c, lapsLeft);
        }
        this.resumeFromRedFlag(autoChoices);
      }
      this.step(2.4);
    }

    this.callbacks = savedCallbacks;
    if (!this.finished) {
      this.finishRace();
    }
  }

  finishRace() {
    if (this.finished) return;
    this.finished = true;
    this.sortStandings();

    // Award points & build summary
    const results = this.cars.map((c, idx) => {
      let pts = (!c.dnf && idx < F1_POINTS.length) ? F1_POINTS[idx] : 0;
      const isFastest = !c.dnf && idx < 10 && c.id === this.metrics.fastestLapCarId;
      if (isFastest) pts += 1; // Fastest lap bonus point inside top 10!
      return {
        pos: idx + 1,
        driverId: c.id,
        code: c.code,
        zhName: c.zhName,
        teamId: c.teamId,
        teamShort: c.teamShort,
        colors: c.colors,
        helmet: c.helmet,
        look: c.look,
        number: c.number,
        isPlayer: c.isPlayer,
        gridPos: c.gridPos,
        pitCount: c.pitCount,
        dnf: c.dnf,
        dnfReason: c.dnfReason || '',
        penaltySec: c.penaltySec,
        points: pts,
        isFastest
      };
    });

    const summary = {
      circuit: this.circuit,
      results,
      podium: results.slice(0, 3),
      playerCars: results.filter(r => r.isPlayer),
      metrics: { ...this.metrics },
      incidentLog: this.incidentLog.slice()
    };

    if (this.callbacks.onFinish) this.callbacks.onFinish(summary);
  }
}
