// 天氣預報生成 + 一鍵快速排位賽引擎 (Q1 -> Q2 -> Q3)

import { getTeamById } from '../state.js';
import { getTeamPerformanceMetrics } from '../data/teams.js?v=20261230d';
import { evaluateCarSetupSynergy } from '../data/upgrades.js?v=20261230d';

export const WEATHER_STATES = {
  SUNNY: { id: 'SUNNY', label: '晴朗乾地', icon: '☀️', targetWetness: 0 },
  CLOUDY: { id: 'CLOUDY', label: '多雲微風', icon: '⛅', targetWetness: 0 },
  LIGHT_RAIN: { id: 'LIGHT_RAIN', label: '陣雨濕滑', icon: '🌦️', targetWetness: 46 },
  HEAVY_RAIN: { id: 'HEAVY_RAIN', label: '傾盆暴雨', icon: '⛈️', targetWetness: 88 }
};

export function generateWeekendWeather(circuit) {
  const rc = circuit.rainChance || 0.2;
  // 4 race phases: Start (0%), Early-Mid (30%), Late-Mid (60%), Closing (85%)
  const pickPhase = (bias = 0) => {
    const r = Math.random();
    const pRain = Math.min(0.85, Math.max(0.02, rc + bias));
    if (r < pRain * 0.38) return 'HEAVY_RAIN';
    if (r < pRain) return 'LIGHT_RAIN';
    if (r < pRain + 0.32) return 'CLOUDY';
    return 'SUNNY';
  };

  // Ensure realistic transitions (rain storms tend to cluster or arrive mid-race)
  const phases = [pickPhase(-0.04)];
  for (let i = 1; i < 4; i++) {
    const prevRain = phases[i - 1] === 'LIGHT_RAIN' || phases[i - 1] === 'HEAVY_RAIN';
    phases.push(pickPhase(prevRain ? 0.16 : 0.04));
  }

  const qualiWeather = Math.random() < rc * 0.85 ? 'LIGHT_RAIN' : (Math.random() < 0.4 ? 'CLOUDY' : 'SUNNY');

  return {
    qualiWeather,
    phases, // 4 strings matching WEATHER_STATES keys
    phaseLaps: [
      1,
      Math.round(circuit.laps * 0.28),
      Math.round(circuit.laps * 0.56),
      Math.round(circuit.laps * 0.80)
    ]
  };
}

export function runQuickQualifying(state, circuit, weekendWeather) {
  const isWet = weekendWeather.qualiWeather === 'LIGHT_RAIN' || weekendWeather.qualiWeather === 'HEAVY_RAIN';
  const activeDrivers = state.drivers.filter(d => d.teamId !== null);
  const simBonus = ((state.facilities.simulator || 1) - 1) * 0.55;

  const scoreDriver = (driver, sessionVariance = 1.0) => {
    const team = getTeamById(state, driver.teamId);
    const w = circuit.weights;
    const m = getTeamPerformanceMetrics(team);
    const powerScore = m.topSpeed * 0.55 + m.accel * 0.45;
    const aeroScore = m.downforce * 0.65 + m.aeroEff * 0.35;
    const chassisScore = m.cornering * 0.72 + m.accel * 0.28;
    const carPerf =
      powerScore * w.engine +
      aeroScore * w.aero +
      chassisScore * w.chassis;

    const driverPerf = isWet
      ? (driver.pace * 0.45 + driver.wetSkill * 0.55)
      : driver.pace;

    const consistencySpread = Math.max(0.25, (100 - driver.consistency) * 0.028) * sessionVariance;
    const noise = (Math.random() * 2 - 1) * consistencySpread;
    const playerSim = driver.teamId === 'player' ? simBonus : 0;

    // Higher rating = lower lap time + Setup Direction x Circuit Synergy Bonus!
    const synergy = evaluateCarSetupSynergy(team, circuit, m);
    const combined = carPerf * 0.62 + driverPerf * 0.38 + playerSim;
    const lapTime = circuit.baseLapSec + (isWet ? 6.5 : 0) + (90 - combined) * 0.165 + synergy.lapDeltaSec * 0.85 + noise;
    return +lapTime.toFixed(3);
  };

  // Q1: all 22 drivers
  const q1 = activeDrivers.map(d => ({ driver: d, team: getTeamById(state, d.teamId), time: scoreDriver(d, 1.0) }))
    .sort((a, b) => a.time - b.time);

  const knockedQ1 = q1.slice(15); // P16-P22
  const advQ2 = q1.slice(0, 15);

  // Q2: top 15
  const q2 = advQ2.map(entry => ({
    ...entry,
    time: scoreDriver(entry.driver, 0.85)
  })).sort((a, b) => a.time - b.time);

  const knockedQ2 = q2.slice(10); // P11-P15
  const advQ3 = q2.slice(0, 10);

  // Q3: top 10 shootout
  const q3 = advQ3.map(entry => ({
    ...entry,
    time: scoreDriver(entry.driver, 0.72)
  })).sort((a, b) => a.time - b.time);

  const finalGrid = [...q3, ...knockedQ2, ...knockedQ1].map((entry, idx) => ({
    gridPos: idx + 1,
    session: idx < 10 ? 'Q3' : idx < 15 ? 'Q2' : 'Q1',
    driver: entry.driver,
    team: entry.team,
    lapTime: entry.time,
    gapToPole: +(entry.time - q3[0].time).toFixed(3)
  }));

  return {
    isWet,
    poleTime: q3[0].time,
    grid: finalGrid
  };
}

export function formatLapTime(sec) {
  const m = Math.floor(sec / 60);
  const s = (sec % 60).toFixed(3).padStart(6, '0');
  return `${m}:${s}`;
}
