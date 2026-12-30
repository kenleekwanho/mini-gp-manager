// 真正 2.5D 立體傾斜視角（Oblique Isometric, Mini Motor Racing 風格）實景賽道渲染引擎
// 地面採 Y 軸 0.62 透視傾斜，完整內建：維修站大樓、圍場（車隊露營屋/運輸車/直升機坪）、觀眾席、
// 實時進站換胎技師與龍門架動畫，以及全部 24 條現實世界 F1 賽道各自專屬的 3D 地標與氛圍！

import { TYRE_COLORS, drawCanvasTopLivery } from './chibiCarSvg.js';
import { DEFAULT_BODY_PARTS } from '../data/teams.js';
import { getCircuitTheme } from '../data/circuitThemes.js';
import {
  getCircuitElevationConfig, sampleCircuitElevationZ, isBridgeProgress
} from '../data/circuitElevation.js';

const ROAD_WIDTH = 74;
const TILT_Y = 0.62; // True ~38° oblique camera tilt!

export class Race2DRenderer {
  constructor(sim) {
    this.sim = sim;
    this.theme = getCircuitTheme(sim.circuit.id);
    this.elevConfig = getCircuitElevationConfig(sim.circuit.id);
    this.biomeId = this.theme.biome || 'park';
    this.palette = this.theme.palette;

    // Adaptive Anti-Overlap World Scale: automatically expands dense/tight circuits (Jeddah, Monaco, Baku, Shanghai, etc.)
    // so parallel straights, switchbacks, and hairpins NEVER overlap!
    this.worldSize = this.computeAdaptiveWorldSize(sim.geometry.samples, sim.circuit.id);

    const N = sim.geometry.samples.length;
    this.worldSamples = sim.geometry.samples.map((s, idx) => {
      const frac = idx / N;
      const z = sampleCircuitElevationZ(this.elevConfig, frac);
      return {
        x: (s.x / 100) * this.worldSize,
        y: (s.y / 100) * this.worldSize,
        z,
        slope: 0,
        isBridge: isBridgeProgress(this.elevConfig, frac),
        angle: s.angle,
        nx: -Math.sin(s.angle),
        ny: Math.cos(s.angle)
      };
    });

    // Compute exact local slope (dz / ds) along the track for uphill/downhill shading & car pitch!
    for (let i = 0; i < N; i++) {
      const prev = this.worldSamples[(i - 2 + N) % N];
      const next = this.worldSamples[(i + 2) % N];
      const ds = Math.hypot(next.x - prev.x, next.y - prev.y) || 1;
      this.worldSamples[i].slope = (next.z - prev.z) / ds;
    }

    // Compute clean pit-lane side (+1 or -1 normal) & pit-center anchor near start/finish straight
    const sf = this.worldSamples[0];
    this.pitZ = sf.z;
    this.pitDirX = Math.cos(sf.angle);
    this.pitDirY = Math.sin(sf.angle);
    this.pitNormX = -Math.sin(sf.angle);
    this.pitNormY = Math.cos(sf.angle);

    // Choose which side (+1 or -1) of start straight has more clearance from other track sections for Pit Complex & Paddock!
    this.pitSide = this.pickBestPitSide();

    const firstP = sim.cars.find(c => c.isPlayer) || sim.cars[0];
    const startPos = this.sampleWorld(firstP.progress);
    this.camX = startPos.x;
    this.camY = startPos.y;
    this.camZ = startPos.z;
    this.camZoom = 1.0;

    this.particles = []; // { x, y, z, vx, vy, vz, color, size, life, maxLife }
    this.groundZones = []; // Water lakes / marinas / blue runoff pads drawn on ground plane!
    this.props = this.generateSceneryProps();
    this.raindrops = Array.from({ length: 56 }, () => ({
      x: Math.random(), y: Math.random(), len: 0.035 + Math.random() * 0.04, spd: 1.0 + Math.random() * 0.65
    }));
  }

  computeAdaptiveWorldSize(samples, circuitId) {
    const N = samples.length;
    const minIdxGap = Math.max(20, Math.round(N * 0.085));
    const dists = [];

    for (let i = 0; i < N; i += 2) {
      const fi = i / N;
      for (let j = i + minIdxGap; j < N; j += 2) {
        const loopGap = Math.min(j - i, N - (j - i));
        if (loopGap < minIdxGap) continue;
        const fj = j / N;
        // Ignore intentional 3D Figure-8 bridge crossing on Suzuka!
        if (circuitId === 'jpn') {
          const iUnder = fi >= 0.39 && fi <= 0.55;
          const jOver = fj >= 0.76 && fj <= 0.94;
          const iOver = fi >= 0.76 && fi <= 0.94;
          const jUnder = fj >= 0.39 && fj <= 0.55;
          if ((iUnder && jOver) || (iOver && jUnder)) continue;
        }
        const dx = samples[i].x - samples[j].x;
        const dy = samples[i].y - samples[j].y;
        const d = Math.hypot(dx, dy);
        if (d < 18) dists.push(d);
      }
    }

    if (dists.length === 0) return 3600;
    dists.sort((a, b) => a - b);
    // Use 1st percentile non-adjacent minimum clearance so even Jeddah/Monaco tightest parallel pinches NEVER touch!
    const pIdx = Math.min(dists.length - 1, Math.floor(dists.length * 0.01));
    const minGapNorm = Math.max(1.45, dists[pIdx]);
    const requiredCenterDist = ROAD_WIDTH + 68; // 142px min center-to-center -> generous clear corridor everywhere!
    const rawSize = (requiredCenterDist / minGapNorm) * 100;
    return Math.round(Math.max(3400, Math.min(8400, rawSize)));
  }

  pickBestPitSide() {
    const N = this.worldSamples.length;
    const sf = this.worldSamples[0];
    const scoreSide = (side) => {
      const tx = sf.x + this.pitNormX * side * 145;
      const ty = sf.y + this.pitNormY * side * 145;
      let minSq = Infinity;
      for (let i = 24; i < N - 24; i += 4) {
        const s = this.worldSamples[i];
        const dx = tx - s.x;
        const dy = ty - s.y;
        const sq = dx * dx + dy * dy;
        if (sq < minSq) minSq = sq;
      }
      return minSq;
    };
    return scoreSide(1) >= scoreSide(-1) ? 1 : -1;
  }

  sampleWorld(progress01) {
    const p = ((progress01 % 1) + 1) % 1;
    const s = this.sim.geometry.sample(p);
    const N = this.worldSamples.length;
    const fi = p * N;
    const i0 = Math.floor(fi) % N;
    const i1 = (i0 + 1) % N;
    const t = fi - Math.floor(fi);
    const z = this.worldSamples[i0].z + (this.worldSamples[i1].z - this.worldSamples[i0].z) * t;
    const slope = this.worldSamples[i0].slope + (this.worldSamples[i1].slope - this.worldSamples[i0].slope) * t;
    const isBridge = this.worldSamples[i0].isBridge || this.worldSamples[i1].isBridge;
    return {
      x: (s.x / 100) * this.worldSize,
      y: (s.y / 100) * this.worldSize,
      z,
      slope,
      isBridge,
      angle: s.angle
    };
  }

  // Project 3D world point (wx, wy, wz) -> 2.5D oblique camera coordinates
  project(wx, wy, wz = 0) {
    return {
      x: wx,
      y: wy * TILT_Y - wz
    };
  }

  getNearestRoadZ(wx, wy) {
    let bestSq = Infinity;
    let bestZ = 0;
    const ws = this.worldSamples;
    for (let i = 0; i < ws.length; i += 4) {
      const dx = wx - ws[i].x;
      const dy = wy - ws[i].y;
      const sq = dx * dx + dy * dy;
      if (sq < bestSq) { bestSq = sq; bestZ = ws[i].z; }
    }
    // Smoothly taper off elevation down to valley floor away from elevated road embankment
    const dist = Math.sqrt(bestSq);
    if (dist <= 90) return bestZ;
    const fade = Math.max(0, 1 - (dist - 90) / 190);
    return bestZ * fade;
  }

  generateSceneryProps() {
    const props = [];
    this.groundZones = [];
    const N = this.worldSamples.length;
    let seed = (this.sim.circuit.round || 1) * 9301 + 49297;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    const sf = this.worldSamples[0];
    const side = this.pitSide;
    const nx = this.pitNormX * side;
    const ny = this.pitNormY * side;

    // Extra lateral clearance when start straight runs nearly vertically so wide horizontal pit facade never clips pit lane!
    const vertBoost = Math.abs(nx) * 44;
    const pitCenter = {
      x: sf.x + nx * (104 + vertBoost),
      y: sf.y + ny * (104 + vertBoost)
    };
    const paddockCenter = {
      x: sf.x + nx * (192 + vertBoost),
      y: sf.y + ny * (192 + vertBoost)
    };

    const isClearOfRoad = (px, py, minDist, allowNearPit = false) => {
      if (!allowNearPit) {
        const pdx = px - pitCenter.x;
        const pdy = py - pitCenter.y;
        if (pdx * pdx + pdy * pdy < 150 * 150) return false;
        const kdx = px - paddockCenter.x;
        const kdy = py - paddockCenter.y;
        if (kdx * kdx + kdy * kdy < 130 * 130) return false;
      }
      const minSq = minDist * minDist;
      for (let i = 0; i < N; i += 3) {
        const s = this.worldSamples[i];
        const dx = px - s.x;
        const dy = py - s.y;
        if (dx * dx + dy * dy < minSq) return false;
      }
      return true;
    };

    // ===== 1. START/FINISH TIMING GANTRY ARCH + PIT COMPLEX + FULL PADDOCK =====
    props.push({
      type: 'start_gantry',
      x: sf.x,
      y: sf.y,
      z: sf.z,
      angle: sf.angle,
      title: this.sim.circuit.name
    });

    // Multi-Bay 3D Pit Lane Complex Building (Circuit-themed architecture!)
    props.push({
      type: 'pit_building',
      x: pitCenter.x,
      y: pitCenter.y,
      z: this.pitZ,
      angle: sf.angle,
      style: this.theme.pitStyle,
      label: this.theme.pitLabel
    });

    // Pit Wall Command Booths separating Pit Lane from Main Straight
    for (const k of [-8, 0, 8]) {
      const s = this.worldSamples[(k + N) % N];
      props.push({
        type: 'pit_wall_booth',
        x: s.x + (-Math.sin(s.angle) * side) * 48,
        y: s.y + (Math.cos(s.angle) * side) * 48,
        z: this.pitZ,
        idx: k
      });
    }

    // Paddock Zone behind Pit Building: Team Motorhomes, Semi-Transporters & FIA Helipad!
    const motorColors = ['#ef4444', '#00e5ff', '#ff8000', '#22c55e', '#facc15', '#3b82f6'];
    for (let m = -2; m <= 2; m++) {
      const along = m * 52;
      const mx = paddockCenter.x + this.pitDirX * along;
      const my = paddockCenter.y + this.pitDirY * along;
      if (isClearOfRoad(mx, my, 82, true)) {
        props.push({
          type: m === 0 ? 'paddock_hospitality' : (Math.abs(m) === 2 ? 'team_truck' : 'motorhome'),
          x: mx,
          y: my,
          z: this.pitZ,
          color: motorColors[(m + 4) % motorColors.length],
          label: this.theme.paddockLabel
        });
      }
    }
    // Helipad slightly behind Paddock
    const heliX = sf.x + nx * 245;
    const heliY = sf.y + ny * 245;
    if (isClearOfRoad(heliX, heliY, 85, true)) {
      this.groundZones.push({ kind: 'helipad', x: heliX, y: heliY, r: 32 });
    }

    // ===== 2. MAIN STRAIGHT GRANDSTANDS (Opposite side from Pit Building) =====
    for (const k of [-16, -6, 5, 16]) {
      const s = this.worldSamples[(k + N) % N];
      const gx = s.x - (-Math.sin(s.angle) * side) * 112;
      const gy = s.y - (Math.cos(s.angle) * side) * 112;
      if (isClearOfRoad(gx, gy, 80, true)) {
        props.push({
          type: 'grandstand',
          x: gx,
          y: gy,
          z: s.z,
          colors: this.theme.standColors,
          roof: this.theme.pitStyle === 'desert_sail' ? 'tent' : 'modern'
        });
      }
    }

    // ===== 2B. SIGNATURE 3D ELEVATION & CLIMB LANDMARK SIGNS (e.g. Spa Eau Rouge / Raidillon, COTA T1, Suzuka Bridge!) =====
    for (const es of (this.elevConfig.signs || [])) {
      const idx = Math.floor(((es.frac % 1) + 1) % 1 * N) % N;
      const s = this.worldSamples[idx];
      const sx = s.x + s.nx * (ROAD_WIDTH * 0.5 + 42);
      const sy = s.y + s.ny * (ROAD_WIDTH * 0.5 + 42);
      props.push({
        type: 'elevation_sign',
        x: sx,
        y: sy,
        z: s.z,
        label: es.label,
        isBridge: s.isBridge
      });
    }

    // ===== 3. CIRCUIT-SPECIFIC UNIQUE 3D LANDMARKS (All 24 Real F1 Venues!) =====
    for (const lm of (this.theme.landmarks || [])) {
      const idx = Math.floor(((lm.frac % 1) + 1) % 1 * N) % N;
      const s = this.worldSamples[idx];

      // On-track spanning bridges / tunnels (side === 0)
      if (lm.side === 0) {
        props.push({
          type: lm.kind,
          x: s.x,
          y: s.y,
          z: s.z,
          angle: s.angle,
          label: lm.label
        });
        continue;
      }

      // Try requested side first, then fallback to opposite side if track loops closely
      let lx = 0;
      let ly = 0;
      let placed = false;
      for (const trySide of [lm.side, -lm.side]) {
        for (const scaleD of [1.0, 1.25, 0.85]) {
          const d = (lm.dist || 140) * scaleD;
          const cx = s.x - Math.sin(s.angle) * trySide * d;
          const cy = s.y + Math.cos(s.angle) * trySide * d;
          const minRoad = lm.kind === 'wall_champions' ? 54 : 74;
          if (isClearOfRoad(cx, cy, minRoad, lm.kind === 'wall_champions')) {
            lx = cx;
            ly = cy;
            placed = true;
            break;
          }
        }
        if (placed) break;
      }
      if (!placed) {
        // Place cleanly at outer edge regardless so iconic landmark is NEVER missing!
        lx = s.x - Math.sin(s.angle) * lm.side * (lm.dist || 140);
        ly = s.y + Math.cos(s.angle) * lm.side * (lm.dist || 140);
      }

      if (lm.kind === 'lake_basin') {
        this.groundZones.push({ kind: 'water', x: lx, y: ly, r: lm.size || 105, night: Boolean(lm.night) });
      } else if (lm.kind === 'fake_marina') {
        this.groundZones.push({ kind: 'fake_marina', x: lx, y: ly, r: 90 });
        props.push({ type: 'yacht3d', x: lx - 26, y: ly - 10 });
        props.push({ type: 'yacht3d', x: lx + 26, y: ly + 12 });
      } else if (lm.kind === 'harbor_yachts') {
        this.groundZones.push({ kind: 'water', x: lx, y: ly, r: 105, night: false });
        props.push({ type: 'yacht3d', x: lx - 34, y: ly - 12 });
        props.push({ type: 'yacht3d', x: lx + 14, y: ly - 22 });
        props.push({ type: 'yacht3d', x: lx + 30, y: ly + 18 });
      } else {
        props.push({
          type: lm.kind,
          x: lx,
          y: ly,
          angle: s.angle,
          label: lm.label,
          accent: lm.accent || this.palette.kerbA,
          color: lm.color || this.palette.kerbA,
          colors: this.theme.standColors
        });
      }
    }

    // ===== 4. TRACKSIDE SPONSOR BILLBOARDS & CORNER GRANDSTANDS =====
    const brands = this.theme.billboards || ['MINI GP', 'PIRELLI', 'APEX F1', 'TURBO'];
    for (const turn of (this.sim.geometry.turns || [])) {
      const bx = (turn.x / 100) * this.worldSize + turn.nx * 86;
      const by = (turn.y / 100) * this.worldSize + turn.ny * 86;
      const tz = this.getNearestRoadZ(bx, by);
      if (isClearOfRoad(bx, by, 70)) {
        props.push({
          type: 'billboard',
          x: bx,
          y: by,
          z: tz,
          text: brands[turn.num % brands.length],
          accent: turn.num % 2 === 0 ? this.palette.kerbA : '#00e5ff'
        });
      }
      // Add extra corner spectator stands on major odd turns for realistic F1 atmosphere!
      if (turn.num % 3 === 1) {
        const sx = (turn.x / 100) * this.worldSize - turn.nx * 114;
        const sy = (turn.y / 100) * this.worldSize - turn.ny * 114;
        if (isClearOfRoad(sx, sy, 84)) {
          props.push({
            type: 'grandstand',
            x: sx,
            y: sy,
            z: this.getNearestRoadZ(sx, sy),
            colors: this.theme.standColors,
            roof: this.theme.pitStyle === 'desert_sail' ? 'tent' : 'modern'
          });
        }
      }
    }

    // ===== 5. 3D UPRIGHT BARRIER POSTS LINING TRACK EDGE (Riding true 3D elevation z!) =====
    for (let i = 0; i < N; i += 6) {
      const s = this.worldSamples[i];
      for (const bSide of [-1, 1]) {
        // Leave opening along pit lane entry/exit side
        if (bSide === side && (i < 20 || i > N - 20)) continue;
        const bx = s.x - Math.sin(s.angle) * bSide * (ROAD_WIDTH * 0.5 + 13);
        const by = s.y + Math.cos(s.angle) * bSide * (ROAD_WIDTH * 0.5 + 13);
        props.push({ type: 'post', x: bx, y: by, z: s.z, isBridge: s.isBridge, alt: (i % 12 === 0) });
      }
    }

    // ===== 6. CIRCUIT-TAILORED AMBIENT 3D SCENERY FILLERS =====
    const filler = this.theme.fillerType || 'pine_park';
    for (let i = 0; i < N; i += 3) {
      const s = this.worldSamples[i];
      for (const fSide of [-1, 1]) {
        if (rand() > 0.56) continue;
        const dist = 94 + rand() * 175;
        const px = s.x - Math.sin(s.angle) * fSide * dist + (rand() - 0.5) * 32;
        const py = s.y + Math.cos(s.angle) * fSide * dist + (rand() - 0.5) * 32;
        if (!isClearOfRoad(px, py, 82)) continue;

        if (filler === 'sakura_park') {
          const isSakura = rand() < 0.42;
          props.push({
            type: isSakura ? 'sakura3d' : 'pine3d',
            x: px, y: py,
            r: 18 + rand() * 16,
            h: 30 + rand() * 24,
            shade: isSakura ? '#ec4899' : '#1f4f1c',
            hi: isSakura ? '#fbcfe8' : '#4ea13b'
          });
        } else if (filler === 'maple_park') {
          const isMaple = rand() < 0.52;
          props.push({
            type: isMaple ? 'sakura3d' : 'pine3d',
            x: px, y: py,
            r: 18 + rand() * 15,
            h: 30 + rand() * 22,
            shade: isMaple ? (rand() < 0.5 ? '#dc2626' : '#ea580c') : '#235920',
            hi: isMaple ? '#fb923c' : '#4ea13b'
          });
        } else if (filler === 'cypress_park') {
          props.push({
            type: rand() < 0.65 ? 'cypress3d' : 'pine3d',
            x: px, y: py,
            r: 14 + rand() * 12,
            h: 38 + rand() * 24,
            shade: '#1b4a24',
            hi: '#3f7f42'
          });
        } else if (filler === 'ardennes_forest' || filler === 'alpine_pines') {
          props.push({
            type: 'pine3d',
            x: px, y: py,
            r: 22 + rand() * 18,
            h: 40 + rand() * 28,
            shade: rand() < 0.5 ? '#163d1b' : '#1f5225',
            hi: '#3d8242'
          });
        } else if (filler === 'tropical_palms' || filler === 'aus_park') {
          props.push({
            type: rand() < 0.65 ? 'palm3d' : 'pine3d',
            x: px, y: py,
            r: 17 + rand() * 12,
            h: 30 + rand() * 18,
            shade: '#236634',
            hi: '#4ade80'
          });
        } else if (filler === 'coastal_dunes') {
          props.push({
            type: rand() < 0.6 ? 'rock3d' : 'orange_flag',
            x: px, y: py,
            r: 18 + rand() * 16,
            h: 18 + rand() * 16
          });
        } else if (filler === 'desert_night') {
          props.push({
            type: rand() < 0.52 ? 'floodlight3d' : (rand() < 0.6 ? 'rock3d' : 'palm3d'),
            x: px, y: py,
            r: 17 + rand() * 16,
            h: 22 + rand() * 24
          });
        } else if (filler === 'abu_marina') {
          props.push({
            type: rand() < 0.45 ? 'palm3d' : (rand() < 0.55 ? 'floodlight3d' : 'yacht3d'),
            x: px, y: py,
            r: 16 + rand() * 12,
            h: 24 + rand() * 20
          });
        } else if (filler === 'monaco_harbor') {
          props.push({
            type: rand() < 0.45 ? 'yacht3d' : (rand() < 0.6 ? 'palm3d' : 'tower3d'),
            x: px, y: py,
            w: 30 + rand() * 18,
            h: 34 + rand() * 26,
            neon: '#fde68a'
          });
        } else if (filler === 'baku_city') {
          props.push({
            type: rand() < 0.55 ? 'tower3d' : 'palm3d',
            x: px, y: py,
            w: 30 + rand() * 20,
            h: 36 + rand() * 28,
            neon: rand() < 0.5 ? '#38bdf8' : '#f59e0b'
          });
        } else if (filler === 'night_coastal' || filler === 'vegas_night') {
          props.push({
            type: rand() < 0.65 ? 'tower3d' : 'floodlight3d',
            x: px, y: py,
            w: 32 + rand() * 24,
            h: 42 + rand() * 44,
            neon: filler === 'vegas_night'
              ? (rand() < 0.34 ? '#f43f5e' : (rand() < 0.5 ? '#fbbf24' : '#a855f7'))
              : (rand() < 0.5 ? '#00e5ff' : '#ff1e56')
          });
        } else {
          // pine_park / mediterranean_park
          props.push({
            type: 'pine3d',
            x: px, y: py,
            r: 20 + rand() * 16,
            h: 34 + rand() * 22,
            shade: rand() < 0.5 ? '#1f4f1c' : '#296324',
            hi: '#4ea13b'
          });
        }
      }
    }

    // Seat all trackside hills/trees/landmarks naturally onto local terrain elevation z (keep yachts on flat water!)
    for (const p of props) {
      if (p.z === undefined) {
        p.z = p.type === 'yacht3d' ? 0 : this.getNearestRoadZ(p.x, p.y);
      }
    }

    return props;
  }

  spawnParticle(x, y, z, vx, vy, vz, color, size, life) {
    if (this.particles.length > 260) this.particles.shift();
    this.particles.push({ x, y, z, vx, vy, vz, color, size, life, maxLife: life });
  }

  updateParticles(dtReal) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dtReal;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dtReal;
      p.y += p.vy * dtReal;
      p.z = Math.max(0, p.z + p.vz * dtReal);
      p.size += dtReal * 5.2;
    }
  }

  getPitProgressFrac(car) {
    if (!car.inPit) return 0;
    return Math.max(0, Math.min(1, 1 - (car.pitTimer / Math.max(0.1, car.pitTotalDuration || 18))));
  }

  getCarWorldTransform(car) {
    if (car.inPit) {
      // Visually glide into assigned Pit Stall along the Pit Lane using the EXACT same progress curve as RaceSimulator!
      const { frac, laneProg } = this.sim.getPitLaneOffset
        ? this.sim.getPitLaneOffset(car)
        : { frac: this.getPitProgressFrac(car), laneProg: 0.018 };
      const sp = this.sampleWorld(((laneProg % 1) + 1) % 1);
      const lanePx = this.pitSide * 66;
      const nx = -Math.sin(sp.angle);
      const ny = Math.cos(sp.angle);
      return {
        x: sp.x + nx * lanePx,
        y: sp.y + ny * lanePx,
        z: this.pitZ,
        slope: 0,
        isBridge: false,
        angle: sp.angle,
        pitFrac: frac
      };
    }

    const sp = this.sampleWorld(car.progress);
    const lanePx = (car.laneOffset || 0) * (ROAD_WIDTH * 0.28);
    const nx = -Math.sin(sp.angle);
    const ny = Math.cos(sp.angle);
    return {
      x: sp.x + nx * lanePx,
      y: sp.y + ny * lanePx,
      z: sp.z,
      slope: sp.slope,
      isBridge: sp.isBridge,
      angle: sp.angle,
      pitFrac: 0
    };
  }

  render(canvas, ctx, ctxState, dtReal, timeSec) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(rect.width * dpr);
    const h = Math.round(rect.height * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    const vw = rect.width;
    const vh = rect.height;
    const sim = this.sim;

    const baseZoom = ctxState.trackExpanded ? 0.96 : 0.84;
    const inc = ctxState.incidentCam;
    let targetCar = null;
    let shakeX = 0;
    let shakeY = 0;

    // 1. Determine Camera Target — prioritize LIVE INCIDENT CUTAWAY CAM with INSTANT TV DIRECTOR SNAP!
    if (inc && inc.timer > 0) {
      let goalX, goalY, goalZ = 0;
      const liveIncCar = inc.carId ? sim.cars.find(c => c.id === inc.carId && !c.dnf) : null;
      if (liveIncCar) {
        targetCar = liveIncCar;
        const tr = this.getCarWorldTransform(liveIncCar);
        goalX = tr.x;
        goalY = tr.y;
        goalZ = tr.z || 0;
      } else {
        const sp = this.sampleWorld(inc.progress || 0);
        const lat = inc.type === 'pit' ? this.pitSide * 66 : (inc.lateral || 0);
        goalX = sp.x - Math.sin(sp.angle) * lat;
        goalY = sp.y + Math.cos(sp.angle) * lat;
        goalZ = sp.z || 0;
      }

      const goalZoomCut = baseZoom * 1.48;
      if (!inc.burstDone) {
        inc.burstDone = true;
        this.camX = goalX;
        this.camY = goalY;
        this.camZ = goalZ;
        this.camZoom = goalZoomCut;
        this.emitIncidentBurst(goalX, goalY, inc);
      } else {
        const cutLerp = 1 - Math.exp(-dtReal * 14);
        this.camX += (goalX - this.camX) * cutLerp;
        this.camY += (goalY - this.camY) * cutLerp;
        this.camZ += (goalZ - this.camZ) * cutLerp;
        this.camZoom += (goalZoomCut - this.camZoom) * (1 - Math.exp(-dtReal * 10));
      }

      const elapsed = inc.maxTimer - inc.timer;
      if (inc.shake && elapsed < 0.55) {
        const mag = (1 - elapsed / 0.55) * 9;
        shakeX = (Math.random() - 0.5) * mag * 2;
        shakeY = (Math.random() - 0.5) * mag * 2;
      }
    } else {
      if (ctxState.selectedCarId) {
        targetCar = sim.cars.find(c => c.id === ctxState.selectedCarId && !c.dnf);
      }
      if (!targetCar && ctxState.followTarget === 'auto' && ctxState.autoDirectorCarId) {
        targetCar = sim.cars.find(c => c.id === ctxState.autoDirectorCarId && !c.dnf);
      }
      if (!targetCar && ctxState.followTarget === 'leader') {
        targetCar = sim.cars.find(c => !c.dnf);
      } else if (!targetCar && ctxState.followTarget && ctxState.followTarget !== 'auto') {
        targetCar = sim.cars.find(c => c.id === ctxState.followTarget && !c.dnf);
      }
      if (!targetCar) {
        targetCar = sim.cars.find(c => c.isPlayer && !c.dnf) || sim.cars.find(c => !c.dnf) || sim.cars[0];
      }

      if (targetCar) {
        const tr = this.getCarWorldTransform(targetCar);
        const lookAhead = targetCar.inPit ? 0 : 48;
        const goalX = tr.x + Math.cos(tr.angle) * lookAhead;
        const goalY = tr.y + Math.sin(tr.angle) * lookAhead;
        const goalZ = tr.z || 0;
        const distSq = (goalX - this.camX) * (goalX - this.camX) + (goalY - this.camY) * (goalY - this.camY);
        if (ctxState.camSnapNeeded || distSq > 420 * 420) {
          // Instant crisp F1 TV camera cut when switching to a different car across the circuit!
          ctxState.camSnapNeeded = false;
          this.camX = goalX;
          this.camY = goalY;
          this.camZ = goalZ;
        } else {
          const lerp = 1 - Math.exp(-dtReal * (targetCar.inPit ? 8.5 : 4.4));
          this.camX += (goalX - this.camX) * lerp;
          this.camY += (goalY - this.camY) * lerp;
          this.camZ += (goalZ - this.camZ) * lerp;
        }
      }

      const goalZoom = (targetCar && targetCar.inPit)
        ? baseZoom * 1.28 // Gently zoom in on Pit Box when followed car is pitting!
        : baseZoom * (0.78 + (ctxState.manualZoom || 1.0) * 0.42);
      this.camZoom += (goalZoom - this.camZoom) * (1 - Math.exp(-dtReal * 7));
    }

    if (!ctxState.paused) {
      this.emitDynamicParticles(dtReal);
      this.updateParticles(dtReal);
    } else if (inc && inc.timer > 0) {
      this.emitWreckParticlesOnly(dtReal);
      this.updateParticles(dtReal);
    }

    const camIsoX = this.camX;
    const camIsoY = this.camY * TILT_Y - (this.camZ || 0) * 0.78;

    ctx.save();
    ctx.scale(dpr, dpr);

    // Base biome ground fill
    ctx.fillStyle = this.palette.ground;
    ctx.fillRect(0, 0, vw, vh);

    // Camera Transform in 2.5D Iso-Screen Space
    ctx.save();
    ctx.translate(vw / 2 + (ctxState.panX || 0) * 0.5 + shakeX, vh / 2 + (ctxState.panY || 0) * 0.5 + shakeY);
    ctx.scale(this.camZoom, this.camZoom);
    ctx.translate(-camIsoX, -camIsoY);

    // ===== LAYER A: BASE GROUND TERRAIN & WATER ZONES (z = 0) =====
    ctx.save();
    ctx.scale(1, TILT_Y);
    this.drawGroundTexture(ctx, vw, vh);
    this.drawGroundZones(ctx, timeSec);
    ctx.restore();

    // ===== LAYER A2: 3D ELEVATED ROAD EMBANKMENTS, HILLSIDE SLOPES & GROUND-LEVEL ROAD DECK =====
    const cullX = (vw / this.camZoom) * 0.92 + 280;
    const cullY = (vh / this.camZoom) / TILT_Y * 0.98 + 320;
    this.draw3DElevatedRoad(ctx, sim, timeSec, 'ground', cullX, cullY);

    // Pit Lane & Paddock Apron (sits cleanly at Start/Finish elevation pitZ!)
    ctx.save();
    ctx.translate(0, -this.pitZ);
    ctx.scale(1, TILT_Y);
    this.drawPitLaneAndPaddockPlane(ctx);
    ctx.restore();

    if (ctxState.showTurns && sim.geometry.turns?.length) {
      this.drawWorldTurnSigns(ctx);
    }

    // ===== LAYER B: DEPTH-SORTED 3D UPRIGHT ENTITIES (Ground Layer + Over-Bridge Layer!) =====
    const groundQueue = [];
    const bridgeQueue = [];

    for (const p of this.props) {
      if (Math.abs(p.x - this.camX) > cullX || Math.abs(p.y - this.camY) > cullY) continue;
      const yBias = (p.type === 'start_gantry' || p.type === 'shanghai_bridge' || p.type === 'w_hotel_arch' || p.type === 'tunnel_portal') ? 38 : 0;
      const entry = { sortY: p.y + yBias, kind: 'prop', data: p };
      if (p.isBridge) bridgeQueue.push(entry);
      else groundQueue.push(entry);
    }

    for (const wr of (sim.wrecks || [])) {
      const sp = this.sampleWorld(wr.progress);
      const wx = sp.x - Math.sin(sp.angle) * wr.lateral;
      const wy = sp.y + Math.cos(sp.angle) * wr.lateral;
      if (Math.abs(wx - this.camX) > cullX || Math.abs(wy - this.camY) > cullY) continue;
      const entry = { sortY: wy, kind: 'wreck', data: wr, wx, wy, wz: sp.z, angle: sp.angle };
      if (sp.isBridge) bridgeQueue.push(entry);
      else groundQueue.push(entry);
    }

    for (const car of sim.cars) {
      if (car.dnf) continue;
      const tr = this.getCarWorldTransform(car);
      if (Math.abs(tr.x - this.camX) > cullX || Math.abs(tr.y - this.camY) > cullY) continue;
      const entry = { sortY: tr.y + (car.isPlayer ? 2 : 0), kind: 'car', data: car, tr };
      if (tr.isBridge) bridgeQueue.push(entry);
      else groundQueue.push(entry);
    }

    if (sim.flag === 'SC') {
      const scPos = this.sampleWorld(sim.scProgress);
      const entry = { sortY: scPos.y, kind: 'sc', pos: scPos };
      if (scPos.isBridge) bridgeQueue.push(entry);
      else groundQueue.push(entry);
    }

    const drawQueue = (queue) => {
      queue.sort((a, b) => a.sortY - b.sortY);
      for (const item of queue) {
        if (item.kind === 'prop') {
          this.draw3DProp(ctx, item.data, timeSec);
        } else if (item.kind === 'wreck') {
          this.draw3DWreckage(ctx, item.data, item.wx, item.wy, item.angle, timeSec, item.wz || 0);
        } else if (item.kind === 'car') {
          this.draw25DChibiF1Car(ctx, item.tr.x, item.tr.y, item.tr.angle, item.data, {
            isFollowed: targetCar && item.data.id === targetCar.id,
            timeSec,
            pitFrac: item.tr.pitFrac,
            wz: item.tr.z || 0,
            slope: item.tr.slope || 0
          });
        } else if (item.kind === 'sc') {
          this.draw25DSafetyCar(ctx, item.pos.x, item.pos.y, item.pos.angle, timeSec, item.pos.z || 0);
        }
      }
    };

    // Pass 1: Ground-level entities (cars passing UNDER Suzuka's bridge!)
    drawQueue(groundQueue);

    // Pass 2: 3D Elevated Overpass Bridge Deck + Cars/Props driving OVER the bridge!
    if (this.elevConfig.bridges?.length) {
      this.draw3DElevatedRoad(ctx, sim, timeSec, 'bridge', cullX, cullY);
      drawQueue(bridgeQueue);
    }

    // ===== LAYER C: 3D RISING PARTICLES =====
    this.draw3DParticles(ctx);

    ctx.restore(); // End world camera

    // Atmospheric tint per biome
    if (this.biomeId === 'desert') {
      const g = ctx.createLinearGradient(0, 0, 0, vh);
      g.addColorStop(0, 'rgba(255, 160, 60, 0.12)');
      g.addColorStop(1, 'rgba(15, 10, 25, 0.14)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, vw, vh);
    }

    // Screen-space Rain Overlay
    if (sim.wetness > 20) {
      const intensity = Math.min(1, (sim.wetness - 15) / 70);
      ctx.save();
      ctx.strokeStyle = `rgba(186, 230, 253, ${0.24 + intensity * 0.42})`;
      ctx.lineWidth = 1.4;
      const count = Math.round(this.raindrops.length * intensity);
      for (let i = 0; i < count; i++) {
        const r = this.raindrops[i];
        if (!ctxState.paused) {
          r.y = (r.y + r.spd * dtReal) % 1;
          r.x = (r.x - r.spd * 0.25 * dtReal + 1) % 1;
        }
        const rx = r.x * vw;
        const ry = r.y * vh;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 5, ry + r.len * vh);
        ctx.stroke();
      }
      ctx.restore();
    }

    // F1 TV Incident Cutaway Viewfinder Border & Vignette
    if (inc && inc.timer > 0) {
      ctx.save();
      const vig = ctx.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.34, vw / 2, vh / 2, Math.max(vw, vh) * 0.72);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(180, 12, 32, 0.34)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, vw, vh);

      ctx.strokeStyle = Math.floor(timeSec * 5) % 2 === 0 ? '#ff1e3c' : '#ffd43b';
      ctx.lineWidth = 2.5;
      const m = 8;
      const len = 18;
      ctx.beginPath();
      ctx.moveTo(m, m + len); ctx.lineTo(m, m); ctx.lineTo(m + len, m);
      ctx.moveTo(vw - m - len, m); ctx.lineTo(vw - m, m); ctx.lineTo(vw - m, m + len);
      ctx.moveTo(m, vh - m - len); ctx.lineTo(m, vh - m); ctx.lineTo(m + len, vh - m);
      ctx.moveTo(vw - m - len, vh - m); ctx.lineTo(vw - m, vh - m); ctx.lineTo(vw - m, vh - m - len);
      ctx.stroke();
      ctx.restore();
    } else {
      // Corner Full-Circuit Mini-Map + Live F1 TV Elevation & Slope Telemetry Sparkline!
      this.drawCornerMiniMap(ctx, vw, vh, sim, ctxState, targetCar, timeSec);
      this.drawElevationTelemetryHUD(ctx, vw, vh, ctxState, targetCar);
    }

    ctx.restore();
  }

  emitIncidentBurst(wx, wy, inc) {
    const count = inc.type === 'crash' || inc.type === 'engine' ? 38 : 24;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 25 + Math.random() * 90;
      let col = 'rgba(241, 245, 249, 0.85)';
      if (inc.type === 'crash' || inc.type === 'contact') {
        col = i % 3 === 0 ? 'rgba(255, 212, 59, 0.95)' : (i % 3 === 1 ? 'rgba(30, 41, 59, 0.9)' : 'rgba(255, 90, 30, 0.9)');
      } else if (inc.type === 'engine') {
        col = i % 2 === 0 ? 'rgba(255, 105, 25, 0.92)' : 'rgba(55, 65, 81, 0.88)';
      } else if (inc.type === 'puncture' || inc.type === 'spin') {
        col = 'rgba(226, 232, 240, 0.82)';
      }
      this.spawnParticle(
        wx + (Math.random() - 0.5) * 14,
        wy + (Math.random() - 0.5) * 14,
        6 + Math.random() * 6,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd,
        24 + Math.random() * 36,
        col,
        3.5 + Math.random() * 5.5,
        0.55 + Math.random() * 0.65
      );
    }
  }

  emitWreckParticlesOnly(dtReal) {
    for (const wr of (this.sim.wrecks || [])) {
      if (Math.random() < dtReal * 18) {
        const sp = this.sampleWorld(wr.progress);
        const wx = sp.x - Math.sin(sp.angle) * wr.lateral;
        const wy = sp.y + Math.cos(sp.angle) * wr.lateral;
        this.spawnParticle(
          wx + (Math.random() - 0.5) * 14, wy + (Math.random() - 0.5) * 14, (sp.z || 0) + 8,
          (Math.random() - 0.5) * 16, (Math.random() - 0.5) * 10, 28 + Math.random() * 22,
          wr.hasFire && Math.random() < 0.4 ? 'rgba(255, 115, 29, 0.88)' : 'rgba(50, 58, 72, 0.72)',
          6 + Math.random() * 5, 0.95
        );
      }
    }
  }

  emitDynamicParticles(dtReal) {
    const sim = this.sim;
    for (const wr of (sim.wrecks || [])) {
      if (Math.random() < dtReal * 18) {
        const sp = this.sampleWorld(wr.progress);
        const wx = sp.x - Math.sin(sp.angle) * wr.lateral;
        const wy = sp.y + Math.cos(sp.angle) * wr.lateral;
        this.spawnParticle(
          wx + (Math.random() - 0.5) * 14, wy + (Math.random() - 0.5) * 14, (sp.z || 0) + 8,
          (Math.random() - 0.5) * 16, (Math.random() - 0.5) * 10, 28 + Math.random() * 22,
          wr.hasFire && Math.random() < 0.4 ? 'rgba(255, 115, 29, 0.88)' : 'rgba(50, 58, 72, 0.72)',
          6 + Math.random() * 5, 0.95
        );
      }
    }

    for (const car of sim.cars) {
      if (car.dnf) continue;
      const tr = this.getCarWorldTransform(car);
      if (Math.abs(tr.x - this.camX) > 480 || Math.abs(tr.y - this.camY) > 480) continue;

      const backX = tr.x - Math.cos(tr.angle) * 20;
      const backY = tr.y - Math.sin(tr.angle) * 20;
      const cz = tr.z || 0;

      if (car.inPit && tr.pitFrac >= 0.20 && tr.pitFrac <= 0.78 && Math.random() < dtReal * 22) {
        // Pneumatic wheel-gun smoke & torque sparks right around the tyres!
        const isSpark = Math.random() < 0.35;
        this.spawnParticle(
          tr.x + (Math.random() - 0.5) * 26, tr.y + (Math.random() - 0.5) * 22, cz + 6,
          (Math.random() - 0.5) * 26, (Math.random() - 0.5) * 20, 20 + Math.random() * 14,
          isSpark ? 'rgba(255, 212, 59, 0.95)' : 'rgba(226, 232, 240, 0.72)',
          isSpark ? 2.5 : 5.2, 0.38
        );
        continue;
      }

      if (car.ersMode === 'overtake' && car.ers > 5 && Math.random() < dtReal * 24) {
        this.spawnParticle(
          backX, backY, cz + 6,
          -Math.cos(tr.angle) * 45, -Math.sin(tr.angle) * 45, 5,
          Math.random() < 0.5 ? 'rgba(192, 132, 252, 0.92)' : 'rgba(255, 45, 115, 0.88)',
          5.2, 0.26
        );
      }

      if (car.drsActive && Math.random() < dtReal * 14) {
        this.spawnParticle(
          backX, backY, cz + 11,
          -Math.cos(tr.angle) * 40, -Math.sin(tr.angle) * 40, 2,
          'rgba(0, 229, 255, 0.55)', 4, 0.24
        );
      }

      if (car.paceMode === 'push' && Math.random() < dtReal * 6) {
        this.spawnParticle(
          backX, backY, cz + 2,
          -Math.cos(tr.angle) * 55 + (Math.random() - 0.5) * 20,
          -Math.sin(tr.angle) * 55 + (Math.random() - 0.5) * 20,
          10,
          'rgba(255, 212, 59, 0.94)', 2.4, 0.22
        );
      }

      if (sim.wetness > 26 && Math.random() < dtReal * 16) {
        this.spawnParticle(
          backX, backY, cz + 4,
          -Math.cos(tr.angle) * 28 + (Math.random() - 0.5) * 16,
          -Math.sin(tr.angle) * 28 + (Math.random() - 0.5) * 16,
          14,
          'rgba(203, 232, 252, 0.48)', 5.5, 0.38
        );
      }
    }
  }

  draw3DParticles(ctx) {
    for (const p of this.particles) {
      const a = Math.max(0, p.life / p.maxLife);
      const sp = this.project(p.x, p.y, p.z);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawGroundTexture(ctx, vw, vh) {
    const halfW = (vw / this.camZoom) * 0.8 + 180;
    const halfH = (vh / this.camZoom) / TILT_Y * 0.8 + 180;
    const step = 120;
    const x0 = Math.floor((this.camX - halfW) / step) * step;
    const x1 = this.camX + halfW;
    const y0 = Math.floor((this.camY - halfH) / step) * step;
    const y1 = this.camY + halfH;

    ctx.fillStyle = this.palette.groundAlt;
    for (let x = x0; x < x1; x += step) {
      for (let y = y0; y < y1; y += step) {
        if (((Math.round(x / step) + Math.round(y / step)) & 1) === 0) {
          ctx.fillRect(x, y, step, step);
        }
      }
    }
  }

  drawGroundZones(ctx, timeSec) {
    for (const z of this.groundZones) {
      if (Math.abs(z.x - this.camX) > 700 || Math.abs(z.y - this.camY) > 700) continue;
      ctx.save();
      if (z.kind === 'water') {
        ctx.fillStyle = z.night ? '#08203a' : '#1d82b0';
        ctx.strokeStyle = z.night ? '#00e5ff' : '#93c5fd';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(z.x, z.y, z.r, z.r * 0.68, 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Shimmering water ripples
        ctx.strokeStyle = z.night ? 'rgba(0, 229, 255, 0.35)' : 'rgba(255, 255, 255, 0.32)';
        ctx.lineWidth = 2;
        for (let r = -1; r <= 1; r++) {
          const ox = Math.sin(timeSec * 1.8 + r) * 8;
          ctx.beginPath();
          ctx.moveTo(z.x - z.r * 0.45 + ox, z.y + r * 20);
          ctx.lineTo(z.x + z.r * 0.35 + ox, z.y + r * 20);
          ctx.stroke();
        }
      } else if (z.kind === 'fake_marina') {
        // Miami iconic turquoise painted plywood fake marina!
        ctx.fillStyle = '#06b6d4';
        ctx.strokeStyle = '#ec4899';
        ctx.lineWidth = 4;
        roundRect(ctx, z.x - 84, z.y - 52, 168, 104, 14);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 8]);
        ctx.strokeRect(z.x - 74, z.y - 42, 148, 84);
      } else if (z.kind === 'helipad') {
        ctx.fillStyle = '#252f42';
        ctx.strokeStyle = '#ffd43b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffd43b';
        ctx.font = '900 22px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('H', z.x, z.y + 1);
      }
      ctx.restore();
    }
  }

  // TRUE 3D ELEVATED ROAD RENDERER:
  // Renders 3D ground shadows, extruded hillside cliff embankments (Spa Eau Rouge/Raidillon, COTA T1, Austria T3!),
  // 3D concrete bridge piers & viaduct deck (Suzuka Figure-8 Crossover!), slope-lit asphalt, kerbs & steep climb chevrons!
  draw3DElevatedRoad(ctx, sim, timeSec, pass, cullX, cullY) {
    const ws = this.worldSamples;
    const N = ws.length;
    const wantBridge = pass === 'bridge';

    // Collect visible segments matching current pass, sorted back-to-front by screen Y!
    const segs = [];
    for (let i = 0; i < N; i++) {
      const a = ws[i];
      const b = ws[(i + 1) % N];
      const isBr = a.isBridge || b.isBridge;
      if (isBr !== wantBridge) continue;
      const mx = (a.x + b.x) * 0.5;
      const my = (a.y + b.y) * 0.5;
      if (Math.abs(mx - this.camX) > cullX || Math.abs(my - this.camY) > cullY) continue;
      segs.push({ i, a, b, my, midZ: (a.z + b.z) * 0.5 });
    }
    if (!segs.length) return;
    segs.sort((u, v) => u.my - v.my);

    const isCaution = sim.flag === 'SC' || sim.flag === 'VSC';
    const cautionCol = Math.floor(timeSec * 4) % 2 === 0 ? '#ffd43b' : '#ff9f1c';
    const halfRoad = ROAD_WIDTH * 0.5;
    const halfKerb = halfRoad + 6.5;
    const halfRunoff = halfRoad + 16;

    const cliffFill = this.biomeId === 'desert' ? '#9e7447'
      : this.biomeId === 'night' ? '#1e293b'
        : this.biomeId === 'coastal' ? '#475569'
          : '#2f5932';
    const cliffDark = this.biomeId === 'desert' ? '#704f2c'
      : this.biomeId === 'night' ? '#0f172a'
        : this.biomeId === 'coastal' ? '#334155'
          : '#1e3c22';

    const edgePts = (s, hw) => {
      const lx = s.x + s.nx * hw;
      const ly = (s.y + s.ny * hw) * TILT_Y - s.z;
      const rx = s.x - s.nx * hw;
      const ry = (s.y - s.ny * hw) * TILT_Y - s.z;
      return { lx, ly, rx, ry };
    };

    const drawQuad = (x0, y0, x1, y1, x2, y2, x3, y3, fill, stroke = null, lw = 1) => {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineTo(x3, y3);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lw;
        ctx.stroke();
      }
    };

    // 1. Ground Drop Shadows (projected onto z = 0 valley floor before any 3D embankments/decks!)
    for (const seg of segs) {
      const { a, b, midZ } = seg;
      if (midZ < 3.5) continue;
      const pa = edgePts(a, halfRunoff);
      const pb = edgePts(b, halfRunoff);
      const shOx = midZ * 0.16;
      const shOy = midZ * 0.12;
      drawQuad(
        pa.lx + shOx, pa.ly + a.z + shOy,
        pb.lx + shOx, pb.ly + b.z + shOy,
        pb.rx + shOx, pb.ry + b.z + shOy,
        pa.rx + shOx, pa.ry + a.z + shOy,
        wantBridge ? 'rgba(6, 10, 18, 0.42)' : 'rgba(10, 16, 20, 0.24)'
      );
    }

    // 2. Per-Segment Back-to-Front Painter's Order: 3D Embankment/Piers + Runoff + Kerbs + Slope-Shaded Asphalt!
    const baseAsphalt = sim.wetness > 25 ? this.palette.asphaltWet : this.palette.asphalt;
    for (const seg of segs) {
      const { i, a, b, midZ } = seg;
      const rA = edgePts(a, halfRunoff);
      const rB = edgePts(b, halfRunoff);

      if (midZ >= 3.5) {
        const useLeft = (rA.ly + rB.ly) >= (rA.ry + rB.ry);
        const eAx = useLeft ? rA.lx : rA.rx;
        const eAy = useLeft ? rA.ly : rA.ry;
        const eBx = useLeft ? rB.lx : rB.rx;
        const eBy = useLeft ? rB.ly : rB.ry;

        if (wantBridge) {
          // Concrete Viaduct Bridge Girder Skirt (14px thick) + Tall 3D Concrete Pillars!
          drawQuad(eAx, eAy, eBx, eBy, eBx, eBy + 14, eAx, eAy + 14, '#64748b', '#1e293b', 1.2);
          if (i % 5 === 0) {
            const px = (eAx + eBx) * 0.5;
            const pyTop = (eAy + eBy) * 0.5 + 12;
            const pyBot = pyTop + midZ - 12;
            ctx.fillStyle = '#475569';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1.6;
            ctx.fillRect(px - 6, pyTop, 12, Math.max(8, pyBot - pyTop));
            ctx.strokeRect(px - 6, pyTop, 12, Math.max(8, pyBot - pyTop));
            ctx.fillStyle = '#94a3b8';
            ctx.fillRect(px - 3, pyTop, 3, Math.max(8, pyBot - pyTop));
          }
        } else {
          // Extruded 3D Mountain / Hillside Embankment Cliff Face!
          const gAy = eAy + a.z;
          const gBy = eBy + b.z;
          const cf = (i % 2 === 0) ? cliffFill : cliffDark;
          drawQuad(eAx, eAy, eBx, eBy, eBx, gBy, eAx, gAy, cf, cf, 0.9);

          // Topographic elevation contour rib lines every ~24px of height so steep climbs POP in 3D!
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
          ctx.lineWidth = 1.2;
          for (let ch = 22; ch < midZ - 6; ch += 24) {
            const hA = Math.min(a.z, ch);
            const hB = Math.min(b.z, ch);
            ctx.beginPath();
            ctx.moveTo(eAx, eAy + hA);
            ctx.lineTo(eBx, eBy + hB);
            ctx.stroke();
          }
          // Retaining concrete lip right under elevated road edge
          drawQuad(eAx, eAy, eBx, eBy, eBx, eBy + 6, eAx, eAy + 6, '#334155');
        }
      }

      // Runoff / Retaining Shoulder (with 1px hairline seam fill)
      const rFill = wantBridge ? '#94a3b8' : (isCaution ? cautionCol : this.palette.runoff);
      drawQuad(rA.lx, rA.ly, rB.lx, rB.ly, rB.rx, rB.ry, rA.rx, rA.ry, rFill, rFill, 1.0);

      // Alternating Red & White Kerbs
      const kA = edgePts(a, halfKerb);
      const kB = edgePts(b, halfKerb);
      const kerbCol = (Math.floor(i / 2) % 2 === 0) ? this.palette.kerbA : this.palette.kerbB;
      drawQuad(kA.lx, kA.ly, kB.lx, kB.ly, kB.rx, kB.ry, kA.rx, kA.ry, kerbCol, kerbCol, 0.9);

      // Main Asphalt Deck (with seamless slope-tinted directional lighting — zero hairline seams!)
      const dA = edgePts(a, halfRoad);
      const dB = edgePts(b, halfRoad);
      const sl = (a.slope + b.slope) * 0.5;
      drawQuad(dA.lx, dA.ly, dB.lx, dB.ly, dB.rx, dB.ry, dA.rx, dA.ry, baseAsphalt, baseAsphalt, 1.4);

      if (sl > 0.045) {
        const hiCol = `rgba(255, 248, 220, ${Math.min(0.24, sl * 0.72).toFixed(3)})`;
        drawQuad(dA.lx, dA.ly, dB.lx, dB.ly, dB.rx, dB.ry, dA.rx, dA.ry, hiCol, hiCol, 1.2);
      } else if (sl < -0.045) {
        const shCol = `rgba(6, 10, 22, ${Math.min(0.28, Math.abs(sl) * 0.80).toFixed(3)})`;
        drawQuad(dA.lx, dA.ly, dB.lx, dB.ly, dB.rx, dB.ry, dA.rx, dA.ry, shCol, shCol, 1.2);
      }

      // Subtle Racing Groove
      const gA = edgePts(a, halfRoad * 0.44);
      const gB = edgePts(b, halfRoad * 0.44);
      drawQuad(gA.lx, gA.ly, gB.lx, gB.ly, gB.rx, gB.ry, gA.rx, gA.ry, 'rgba(18, 22, 30, 0.22)', 'rgba(18, 22, 30, 0.22)', 1.0);

      // Center Dashed Line OR Steep Climb/Drop Directional Chevrons!
      const cAx = a.x, cAy = a.y * TILT_Y - a.z;
      const cBx = b.x, cBy = b.y * TILT_Y - b.z;
      if (Math.abs(sl) > 0.075 && i % 3 === 0) {
        const ang = Math.atan2(cBy - cAy, cBx - cAx);
        const mx = (cAx + cBx) * 0.5;
        const my = (cAy + cBy) * 0.5;
        ctx.save();
        ctx.translate(mx, my);
        ctx.rotate(ang);
        ctx.strokeStyle = sl > 0 ? 'rgba(255, 212, 59, 0.56)' : 'rgba(56, 189, 248, 0.50)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-7, -10); ctx.lineTo(5, 0); ctx.lineTo(-7, 10);
        ctx.stroke();
        ctx.restore();
      } else if (i % 2 === 0) {
        ctx.strokeStyle = sim.wetness > 25 ? 'rgba(147, 197, 253, 0.36)' : 'rgba(255, 255, 255, 0.34)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(cAx, cAy);
        ctx.lineTo(cBx, cBy);
        ctx.stroke();
      }

      // Bridge safety guardrails along both sides of Suzuka overpass!
      if (wantBridge) {
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(rA.lx, rA.ly - 7); ctx.lineTo(rB.lx, rB.ly - 7);
        ctx.moveTo(rA.rx, rA.ry - 7); ctx.lineTo(rB.rx, rB.ry - 7);
        ctx.stroke();
      }
    }
  }

  drawPitLaneAndPaddockPlane(ctx) {
    const ws = this.worldSamples;
    const N = ws.length;
    const side = this.pitSide;

    // 1. Paddock Concrete Apron behind the Pit Complex!
    const sf = ws[0];
    const vertBoost = Math.abs(this.pitNormX) * 44;
    ctx.save();
    ctx.translate(sf.x + this.pitNormX * side * (182 + vertBoost), sf.y + this.pitNormY * side * (182 + vertBoost));
    ctx.rotate(sf.angle);
    ctx.fillStyle = '#363f4e';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 3;
    roundRect(ctx, -155, -52, 310, 104, 14);
    ctx.fill();
    ctx.stroke();
    // Paddock pedestrian walkway markings
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.setLineDash([10, 10]);
    ctx.beginPath();
    ctx.moveTo(-140, 0);
    ctx.lineTo(140, 0);
    ctx.stroke();
    ctx.restore();

    // 2. Extended Pit Lane Fast Lane + Working Pit-Box Apron
    ctx.save();
    ctx.beginPath();
    for (let k = -20; k <= 20; k++) {
      const s = ws[(k + N) % N];
      const px = s.x - Math.sin(s.angle) * side * 66;
      const py = s.y + Math.cos(s.angle) * side * 66;
      if (k === -20) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = '#2d3543';
    ctx.lineWidth = 42;
    ctx.lineCap = 'round';
    ctx.stroke();
    // Pit lane fast-lane orange dashed divider
    ctx.strokeStyle = '#ff9f1c';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([8, 6]);
    ctx.stroke();
    ctx.restore();

    // 3. Individual Painted Team Pit Box Stalls along the working lane!
    for (const k of [-10, -5, 0, 5, 10]) {
      const s = ws[(k + N) % N];
      const bx = s.x - Math.sin(s.angle) * side * 74;
      const by = s.y + Math.cos(s.angle) * side * 74;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(s.angle);
      ctx.strokeStyle = k === -5 || k === 5 ? '#00e5ff' : '#ffd43b';
      ctx.lineWidth = 2.2;
      ctx.strokeRect(-16, -9, 32, 18);
      ctx.restore();
    }

    // 4. Staggered Starting Grid Boxes
    for (let g = 1; g <= 10; g++) {
      const idx = (N - g * 2) % N;
      const s = ws[idx];
      const gSide = (g % 2 === 0 ? 1 : -1) * 19;
      const gx = s.x - Math.sin(s.angle) * gSide;
      const gy = s.y + Math.cos(s.angle) * gSide;
      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(s.angle);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.68)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(6, -10);
      ctx.lineTo(14, -10);
      ctx.lineTo(14, 10);
      ctx.lineTo(6, 10);
      ctx.stroke();
      ctx.restore();
    }

    // 5. Checkered Start / Finish Line
    ctx.save();
    ctx.translate(sf.x, sf.y);
    ctx.rotate(sf.angle);
    const cols = 2;
    const rows = 10;
    const cell = ROAD_WIDTH / rows;
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        ctx.fillStyle = (c + r) % 2 === 0 ? '#ffffff' : '#11151d';
        ctx.fillRect(-cell + c * cell, -ROAD_WIDTH / 2 + r * cell, cell, cell);
      }
    }
    ctx.restore();
  }

  drawWorldTurnSigns(ctx) {
    ctx.save();
    ctx.font = '900 10.5px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const t of this.sim.geometry.turns) {
      const wx = (t.x / 100) * this.worldSize + t.nx * 56;
      const wy = (t.y / 100) * this.worldSize + t.ny * 56;
      if (Math.abs(wx - this.camX) > 520 || Math.abs(wy - this.camY) > 520) continue;
      const wz = this.getNearestRoadZ(wx, wy);
      const pBase = this.project(wx, wy, wz);
      const pTop = this.project(wx, wy, wz + 16);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pBase.x, pBase.y);
      ctx.lineTo(pTop.x, pTop.y);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(pTop.x, pTop.y, 11.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(9, 13, 22, 0.9)';
      ctx.fill();
      ctx.strokeStyle = t.num === 1 ? '#ff1e3c' : '#00e5ff';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = t.num === 1 ? '#ff6b81' : '#ffffff';
      ctx.fillText(`T${t.num}`, pTop.x, pTop.y + 0.5);
    }
    ctx.restore();
  }

  // ===== TRUE 3D UPRIGHT SCENERY, PADDOCK, GRANDSTANDS & 24 CIRCUIT LANDMARKS =====
  draw3DProp(ctx, p, timeSec) {
    const base = this.project(p.x, p.y, p.z || 0);

    if (p.type === 'elevation_sign') {
      // Bold F1 Trackside 3D Hill/Climb Landmark Sign (e.g. EAU ROUGE ↗ +18%, RAIDILLON 468m!)
      ctx.save();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(base.x - 16, base.y); ctx.lineTo(base.x - 16, base.y - 22);
      ctx.moveTo(base.x + 16, base.y); ctx.lineTo(base.x + 16, base.y - 22);
      ctx.stroke();
      ctx.font = '900 10px sans-serif';
      const tw = Math.max(76, ctx.measureText(p.label).width + 16);
      ctx.fillStyle = 'rgba(9, 13, 22, 0.94)';
      ctx.strokeStyle = p.label.includes('↘') ? '#38bdf8' : '#ffd43b';
      ctx.lineWidth = 2;
      roundRect(ctx, base.x - tw / 2, base.y - 40, tw, 20, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.label, base.x, base.y - 30);
      ctx.restore();
      return;
    }

    if (p.type === 'post') {
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(base.x + 3, base.y + 1, 4, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = this.palette.barrierPost;
      ctx.fillRect(base.x - 2, base.y - 10, 4, 10);
      ctx.fillStyle = p.alt ? this.palette.kerbA : this.palette.kerbB;
      ctx.fillRect(base.x - 3.5, base.y - 11, 7, 4.5);
      return;
    }

    if (p.type === 'start_gantry') {
      // Overhead Start/Finish Timing Arch spanning the track!
      const nx = -Math.sin(p.angle);
      const ny = Math.cos(p.angle);
      const pz = p.z || 0;
      const left = this.project(p.x - nx * 50, p.y - ny * 50, pz);
      const right = this.project(p.x + nx * 50, p.y + ny * 50, pz);
      const h = 44;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(left.x, left.y); ctx.lineTo(left.x, left.y - h);
      ctx.moveTo(right.x, right.y); ctx.lineTo(right.x, right.y - h);
      ctx.stroke();
      // Overhead Banner Beam
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(left.x, left.y - h); ctx.lineTo(right.x, right.y - h);
      ctx.stroke();
      ctx.strokeStyle = this.palette.kerbA;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(left.x, left.y - h - 5); ctx.lineTo(right.x, right.y - h - 5);
      ctx.stroke();
      // 5 Start Lights Pods
      for (let i = 0; i < 5; i++) {
        const t = 0.25 + i * 0.125;
        const lx = left.x + (right.x - left.x) * t;
        const ly = (left.y + (right.y - left.y) * t) - h;
        ctx.fillStyle = '#22e584';
        ctx.beginPath();
        ctx.arc(lx, ly, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    if (p.type === 'pit_wall_booth') {
      // F1 Pit Wall Strategist Command Canopy
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#00e5ff';
      ctx.lineWidth = 1.5;
      roundRect(ctx, base.x - 16, base.y - 14, 32, 14, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#00e5ff';
      ctx.fillRect(base.x - 11, base.y - 10, 6, 4);
      ctx.fillRect(base.x - 2, base.y - 10, 6, 4);
      ctx.fillRect(base.x + 7, base.y - 10, 5, 4);
      return;
    }

    if (p.type === 'pit_building') {
      // Multi-Bay Circuit-Specific 3D Pit Building + Paddock Club VIP Roof!
      const w = 156;
      const h = 38;
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      roundRect(ctx, base.x - w / 2 + 10, base.y - 8, w, 24, 6);
      ctx.fill();

      const wallCol = p.style === 'italian_brick' ? '#7f1d1d'
        : p.style === 'miami_pastel' ? '#1e293b'
        : p.style === 'vegas_plaza' ? '#111827'
        : '#1a2538';
      const trimCol = p.style === 'vegas_plaza' ? '#f43f5e'
        : p.style === 'miami_pastel' ? '#ec4899'
        : p.style === 'cota_red' ? '#ef4444'
        : p.style === 'brazil_classic' ? '#facc15'
        : p.style === 'yas_marina' ? '#0ea5e9'
        : '#00e5ff';

      // Main 2-story Pit Garage Wall
      ctx.fillStyle = wallCol;
      ctx.strokeStyle = '#090c12';
      ctx.lineWidth = 2.2;
      roundRect(ctx, base.x - w / 2, base.y - h, w, h, 4);
      ctx.fill();
      ctx.stroke();

      // 6 Lit Team Garage Bays with distinct team header stripes!
      const teamStripes = ['#00e5ff', '#ff8000', '#dc2626', '#2563eb', '#10b981', '#eab308'];
      for (let i = 0; i < 6; i++) {
        const bx = base.x - w / 2 + 8 + i * 24;
        ctx.fillStyle = '#0b101b';
        ctx.fillRect(bx, base.y - 18, 18, 18);
        ctx.fillStyle = teamStripes[i];
        ctx.fillRect(bx, base.y - 21, 18, 3);
      }

      // 2nd Floor VIP Paddock Club Glass Windows
      ctx.fillStyle = 'rgba(125, 211, 252, 0.35)';
      ctx.fillRect(base.x - w / 2 + 8, base.y - h + 6, w - 16, 8);

      // Iconic Roof Architecture per Circuit Style!
      ctx.fillStyle = p.style === 'silverstone_wing' || p.style === 'austria_wing' ? '#e2e8f0'
        : p.style === 'desert_sail' || p.style === 'lusail_wave' ? '#f8fafc'
        : '#24324a';
      ctx.strokeStyle = trimCol;
      ctx.lineWidth = 2.2;
      if (p.style === 'silverstone_wing' || p.style === 'austria_wing') {
        // Slanted futuristic winged roof!
        ctx.beginPath();
        ctx.moveTo(base.x - w / 2 - 8, base.y - h - 4);
        ctx.lineTo(base.x + w / 2 + 8, base.y - h - 18);
        ctx.lineTo(base.x + w / 2 + 4, base.y - h - 3);
        ctx.lineTo(base.x - w / 2 - 4, base.y - h + 3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        roundRect(ctx, base.x - w / 2 - 4, base.y - h - 12, w + 8, 14, 4);
        ctx.fill();
        ctx.stroke();
      }

      ctx.fillStyle = (p.style === 'silverstone_wing' || p.style === 'desert_sail' || p.style === 'lusail_wave') ? '#090c12' : '#ffffff';
      ctx.font = '900 8.5px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.label || 'F1 PIT GARAGES', base.x, base.y - h - 5);
      return;
    }

    if (p.type === 'paddock_hospitality' || p.type === 'motorhome') {
      // 3D F1 Team Motorhome / Paddock Club Hospitality Unit
      const w = p.type === 'paddock_hospitality' ? 56 : 40;
      const h = p.type === 'paddock_hospitality' ? 28 : 22;
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      roundRect(ctx, base.x - w / 2 + 6, base.y - 6, w, 16, 4);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#090c12';
      ctx.lineWidth = 1.8;
      roundRect(ctx, base.x - w / 2, base.y - h, w, h, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(base.x - w / 2 + 5, base.y - h + 6, w - 10, 6);
      // Team-Colored Roof Awning
      ctx.fillStyle = p.color || '#00e5ff';
      roundRect(ctx, base.x - w / 2 - 2, base.y - h - 6, w + 4, 7, 2);
      ctx.fill();
      ctx.stroke();
      if (p.type === 'paddock_hospitality') {
        ctx.fillStyle = '#fff';
        ctx.font = '900 7.5px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('PADDOCK', base.x, base.y - h - 1);
      }
      return;
    }

    if (p.type === 'team_truck') {
      // 3D F1 Team Semi-Trailer Transporter parked in the Paddock!
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      roundRect(ctx, base.x - 22, base.y - 4, 48, 12, 3);
      ctx.fill();
      ctx.fillStyle = p.color || '#ef4444';
      ctx.strokeStyle = '#090c12';
      ctx.lineWidth = 1.6;
      roundRect(ctx, base.x - 24, base.y - 16, 36, 15, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      roundRect(ctx, base.x + 12, base.y - 13, 12, 12, 2);
      ctx.fill();
      ctx.stroke();
      return;
    }

    if (p.type === 'grandstand' || p.type === 'tent_grandstand' || p.type === 'tifosi_stand' || p.type === 'orange_stand' || p.type === 'eau_rouge_stand' || p.type === 'foro_sol') {
      const w = p.type === 'foro_sol' ? 104 : 84;
      const h = p.type === 'foro_sol' ? 42 : 34;
      ctx.fillStyle = 'rgba(0,0,0,0.36)';
      roundRect(ctx, base.x - w / 2 + 8, base.y - 10, w, 24, 5);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#090c12';
      ctx.lineWidth = 2;
      roundRect(ctx, base.x - w / 2, base.y - h, w, h, 4);
      ctx.fill();
      ctx.stroke();

      const crowd = p.type === 'orange_stand'
        ? ['#ff6b00', '#fb923c', '#ff8000', '#ffffff']
        : p.type === 'tifosi_stand'
          ? ['#dc2626', '#ef4444', '#b91c1c', '#facc15']
          : (p.colors || ['#ff1e3c', '#ffd43b', '#00e5ff', '#f8fafc']);

      const tiers = p.type === 'foro_sol' ? 4 : 3;
      for (let row = 0; row < tiers; row++) {
        const ry = base.y - 7 - row * 7.5;
        ctx.fillStyle = '#334155';
        ctx.fillRect(base.x - w / 2 + 4, ry, w - 8, 5);
        for (let cx = -w / 2 + 9; cx <= w / 2 - 9; cx += 7) {
          ctx.fillStyle = crowd[Math.abs(Math.round(cx) + row * 3) % crowd.length];
          ctx.beginPath();
          ctx.arc(base.x + cx, ry + 1, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (p.type === 'tent_grandstand' || p.roof === 'tent') {
        // White Bedouin Sail Canopy Peaks!
        ctx.fillStyle = '#f8fafc';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(base.x - w / 2 - 4, base.y - h);
        ctx.lineTo(base.x - w / 4, base.y - h - 16);
        ctx.lineTo(base.x, base.y - h - 4);
        ctx.lineTo(base.x + w / 4, base.y - h - 16);
        ctx.lineTo(base.x + w / 2 + 4, base.y - h);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = p.type === 'eau_rouge_stand' || p.type === 'tifosi_stand' ? '#dc2626'
          : p.type === 'orange_stand' ? '#ff6b00'
          : '#f8fafc';
        ctx.strokeStyle = crowd[0];
        ctx.lineWidth = 2;
        roundRect(ctx, base.x - w / 2 - 3, base.y - h - 8, w + 6, 9, 3);
        ctx.fill();
        ctx.stroke();
      }
      return;
    }

    // ===== ICONIC REAL-WORLD CIRCUIT LANDMARKS (ALL 24 VENUES!) =====

    if (p.type === 'ferris_wheel') {
      // Animated Rotating Giant Ferris Wheel (Suzuka & Singapore Flyer!)
      const R = 36;
      const cy = base.y - 46;
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(base.x - 18, base.y); ctx.lineTo(base.x, cy);
      ctx.moveTo(base.x + 18, base.y); ctx.lineTo(base.x, cy);
      ctx.stroke();

      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(base.x, cy, R, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = p.accent || '#00e5ff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(base.x, cy, R - 5, 0, Math.PI * 2);
      ctx.stroke();

      const rot = timeSec * 0.35;
      for (let i = 0; i < 12; i++) {
        const a = rot + (i * Math.PI * 2) / 12;
        const gx = base.x + Math.cos(a) * R;
        const gy = cy + Math.sin(a) * R;
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(base.x, cy); ctx.lineTo(gx, gy);
        ctx.stroke();
        ctx.fillStyle = i % 2 === 0 ? (p.accent || '#ff1e56') : '#ffd43b';
        ctx.strokeStyle = '#090c12';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(gx, gy, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      return;
    }

    if (p.type === 'vegas_sphere') {
      // Las Vegas Iconic Animated Glowing MSG Sphere!
      const R = 38;
      const cy = base.y - 32;
      const hue = (timeSec * 45) % 360;
      const grad = ctx.createRadialGradient(base.x - 10, cy - 12, 4, base.x, cy, R);
      grad.addColorStop(0, `hsl(${hue}, 95%, 72%)`);
      grad.addColorStop(0.55, `hsl(${(hue + 50) % 360}, 90%, 52%)`);
      grad.addColorStop(1, `hsl(${(hue + 110) % 360}, 85%, 24%)`);
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(base.x, cy, R, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Animated LED latitude rings
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1.4;
      for (const ry of [-16, 0, 16]) {
        ctx.beginPath();
        ctx.ellipse(base.x, cy + ry, R * 0.85, 6, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      return;
    }

    if (p.type === 'marina_sands') {
      // Singapore Marina Bay Sands 3 Towers + Rooftop SkyPark Boat!
      for (const ox of [-26, 0, 26]) {
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#00e5ff';
        ctx.lineWidth = 1.6;
        roundRect(ctx, base.x + ox - 9, base.y - 68, 18, 68, 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(254, 240, 138, 0.5)';
        for (let wy = base.y - 60; wy < base.y - 8; wy += 9) {
          ctx.fillRect(base.x + ox - 6, wy, 12, 3.5);
        }
      }
      // Iconic Cantilevered SkyPark Boat Roof!
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#00e5ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(base.x - 42, base.y - 68);
      ctx.quadraticCurveTo(base.x, base.y - 78, base.x + 52, base.y - 74);
      ctx.lineTo(base.x + 42, base.y - 64);
      ctx.lineTo(base.x - 40, base.y - 64);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      return;
    }

    if (p.type === 'w_hotel_arch' || p.type === 'shanghai_bridge' || p.type === 'tunnel_portal') {
      // Spanning Across-Track Iconic Architecture!
      const nx = -Math.sin(p.angle);
      const ny = Math.cos(p.angle);
      const left = this.project(p.x - nx * 58, p.y - ny * 58, 0);
      const right = this.project(p.x + nx * 58, p.y + ny * 58, 0);
      const h = p.type === 'tunnel_portal' ? 32 : 48;
      // Pillars
      ctx.strokeStyle = p.type === 'tunnel_portal' ? '#64748b' : '#cbd5e1';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(left.x, left.y); ctx.lineTo(left.x, left.y - h);
      ctx.moveTo(right.x, right.y); ctx.lineTo(right.x, right.y - h);
      ctx.stroke();
      // Top Span Body
      const midX = (left.x + right.x) / 2;
      const midY = (left.y + right.y) / 2 - h;
      if (p.type === 'w_hotel_arch') {
        const hue = (timeSec * 38) % 360;
        ctx.strokeStyle = `hsl(${hue}, 90%, 62%)`;
        ctx.lineWidth = 18;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(left.x, left.y - h);
        ctx.quadraticCurveTo(midX, midY - 16, right.x, right.y - h);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (p.type === 'shanghai_bridge') {
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 16;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(left.x, left.y - h); ctx.lineTo(right.x, right.y - h);
        ctx.stroke();
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(left.x, left.y - h - 7); ctx.lineTo(right.x, right.y - h - 7);
        ctx.stroke();
      } else {
        // Monaco Tunnel Concrete Portal
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 20;
        ctx.beginPath();
        ctx.moveTo(left.x, left.y - h); ctx.lineTo(right.x, right.y - h);
        ctx.stroke();
        ctx.fillStyle = '#ffd43b';
        ctx.font = '900 8px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('MONACO TUNNEL', midX, midY + 3);
      }
      return;
    }

    if (p.type === 'cota_tower') {
      // COTA Austin Iconic 251ft Tower with Curved Red Rib Canopy!
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = '#090c12';
      ctx.lineWidth = 1.8;
      ctx.fillRect(base.x - 5, base.y - 76, 10, 76);
      ctx.strokeRect(base.x - 5, base.y - 76, 10, 76);
      // Curved Red Ribbed Veil sweeping down
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 3.2;
      for (const ox of [-10, -4, 4, 10]) {
        ctx.beginPath();
        ctx.moveTo(base.x + ox * 0.4, base.y - 78);
        ctx.quadraticCurveTo(base.x + ox * 2.4, base.y - 54, base.x + ox * 1.4, base.y - 6);
        ctx.stroke();
      }
      // Top Observation Deck
      ctx.fillStyle = '#f8fafc';
      roundRect(ctx, base.x - 16, base.y - 82, 32, 10, 4);
      ctx.fill();
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2;
      ctx.stroke();
      return;
    }

    if (p.type === 'redbull_statue') {
      // Iconic Giant Charging Red Bull Sculpture at Spielberg!
      ctx.fillStyle = '#475569';
      roundRect(ctx, base.x - 24, base.y - 10, 48, 10, 3);
      ctx.fill();
      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(base.x, base.y - 24, 22, 12, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Head & Golden Horns
      ctx.beginPath();
      ctx.arc(base.x + 18, base.y - 30, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(base.x + 22, base.y - 34); ctx.lineTo(base.x + 30, base.y - 44);
      ctx.stroke();
      return;
    }

    if (p.type === 'dutch_windmill') {
      // Animated Rotating Classic Dutch Windmill (Zandvoort!)
      ctx.fillStyle = '#b45309';
      ctx.strokeStyle = '#090c12';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(base.x - 16, base.y);
      ctx.lineTo(base.x - 9, base.y - 44);
      ctx.lineTo(base.x + 9, base.y - 44);
      ctx.lineTo(base.x + 16, base.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Rotating Blades
      const hy = base.y - 36;
      const rot = timeSec * 1.1;
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 3.2;
      for (let b = 0; b < 4; b++) {
        const a = rot + (b * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(base.x, hy);
        ctx.lineTo(base.x + Math.cos(a) * 26, hy + Math.sin(a) * 26);
        ctx.stroke();
      }
      ctx.fillStyle = '#ff6b00';
      ctx.beginPath();
      ctx.arc(base.x, hy, 4.5, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    if (p.type === 'flame_towers') {
      // Baku Iconic Trio of Curved Illuminated Flame Towers!
      const offsets = [[-22, 54], [0, 74], [22, 60]];
      const glow = Math.sin(timeSec * 3) * 0.25 + 0.75;
      for (const [ox, h] of offsets) {
        ctx.fillStyle = `rgba(255, ${Math.round(90 + glow * 80)}, 30, 0.9)`;
        ctx.strokeStyle = '#090c12';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(base.x + ox - 9, base.y);
        ctx.quadraticCurveTo(base.x + ox - 12, base.y - h * 0.6, base.x + ox + 2, base.y - h);
        ctx.quadraticCurveTo(base.x + ox + 12, base.y - h * 0.5, base.x + ox + 9, base.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      return;
    }

    if (p.type === 'baku_castle') {
      // Medieval Baku Old City Fortress Wall & Maiden Tower!
      ctx.fillStyle = '#d6bc8c';
      ctx.strokeStyle = '#5c4627';
      ctx.lineWidth = 2;
      roundRect(ctx, base.x - 32, base.y - 26, 64, 26, 3);
      ctx.fill();
      ctx.stroke();
      // Crenellations
      for (let cx = -28; cx <= 24; cx += 12) {
        ctx.fillRect(base.x + cx, base.y - 32, 7, 7);
      }
      // Maiden Tower cylinder
      roundRect(ctx, base.x + 14, base.y - 48, 18, 48, 5);
      ctx.fill();
      ctx.stroke();
      return;
    }

    if (p.type === 'monaco_casino') {
      // Monte Carlo Belle Epoque Grand Casino Palace with Green Copper Domes!
      ctx.fillStyle = '#fef3c7';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.8;
      roundRect(ctx, base.x - 36, base.y - 32, 72, 32, 4);
      ctx.fill();
      ctx.stroke();
      // Twin Copper Domes
      ctx.fillStyle = '#0d9488';
      for (const ox of [-20, 20]) {
        ctx.beginPath();
        ctx.arc(base.x + ox, base.y - 32, 11, Math.PI, 0);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#fbbf24';
      ctx.font = '900 7.5px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('CASINO', base.x, base.y - 16);
      return;
    }

    if (p.type === 'hardrock_stadium') {
      // Miami Hard Rock Stadium White Canopy Dome + Orange Roof Spires!
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#090c12';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(base.x, base.y - 24, 54, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#16a34a';
      ctx.beginPath();
      ctx.ellipse(base.x, base.y - 24, 26, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 3;
      for (const ox of [-38, 38]) {
        ctx.beginPath();
        ctx.moveTo(base.x + ox, base.y - 22);
        ctx.lineTo(base.x + ox * 1.15, base.y - 52);
        ctx.stroke();
      }
      return;
    }

    if (p.type === 'sakhir_tower' || p.type === 'scoring_tower' || p.type === 'italian_tower' || p.type === 'lusail_arch') {
      const col = p.type === 'italian_tower' ? '#b91c1c' : '#e2e8f0';
      ctx.fillStyle = col;
      ctx.strokeStyle = '#090c12';
      ctx.lineWidth = 1.8;
      roundRect(ctx, base.x - 10, base.y - 62, 20, 62, 3);
      ctx.fill();
      ctx.stroke();
      if (p.type === 'sakhir_tower') {
        // Sakhir Iconic Circular UFO Top Pod!
        ctx.fillStyle = '#f8fafc';
        ctx.strokeStyle = '#ef233c';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(base.x, base.y - 62, 24, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = p.accent || '#00e5ff';
        ctx.fillRect(base.x - 7, base.y - 54, 14, 12);
        ctx.fillStyle = '#090c12';
        ctx.font = '900 7px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('F1', base.x, base.y - 45);
      }
      return;
    }

    if (p.type === 'ferrari_world') {
      // Abu Dhabi Iconic Crimson Tri-Wing Ferrari World Roof!
      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(base.x, base.y - 44);
      ctx.lineTo(base.x + 48, base.y - 10);
      ctx.lineTo(base.x - 48, base.y - 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(base.x, base.y - 22, 8, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    if (p.type === 'biosphere_dome') {
      // Montreal Geodesic Dome!
      ctx.fillStyle = 'rgba(186, 230, 253, 0.35)';
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(base.x, base.y - 26, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(base.x - 28, base.y - 26); ctx.lineTo(base.x + 28, base.y - 26);
      ctx.moveTo(base.x, base.y - 54); ctx.lineTo(base.x, base.y + 2);
      ctx.stroke();
      return;
    }

    if (p.type === 'wall_champions') {
      // Iconic Montreal Wall of Champions!
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2.4;
      roundRect(ctx, base.x - 42, base.y - 22, 84, 18, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#090c12';
      ctx.font = '900 8px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('WALL OF CHAMPIONS', base.x, base.y - 10);
      return;
    }

    if (p.type === 'vegas_eiffel') {
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(base.x - 18, base.y);
      ctx.quadraticCurveTo(base.x - 4, base.y - 36, base.x, base.y - 78);
      ctx.quadraticCurveTo(base.x + 4, base.y - 36, base.x + 18, base.y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(base.x - 12, base.y - 24); ctx.lineTo(base.x + 12, base.y - 24);
      ctx.moveTo(base.x - 7, base.y - 46); ctx.lineTo(base.x + 7, base.y - 46);
      ctx.stroke();
      return;
    }

    if (p.type === 'bellagio_fountain') {
      // Animated Vegas Bellagio Water Jets!
      ctx.fillStyle = '#0369a1';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(base.x, base.y - 4, 40, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2.5;
      for (let i = -2; i <= 2; i++) {
        const jh = 18 + Math.sin(timeSec * 5 + i * 1.1) * 14;
        ctx.beginPath();
        ctx.moveTo(base.x + i * 13, base.y - 6);
        ctx.lineTo(base.x + i * 13, base.y - 6 - jh);
        ctx.stroke();
      }
      return;
    }

    if (p.type === 'airfield_hangar' || p.type === 'monza_banking' || p.type === 'lotus_canopy' || p.type === 'figure8_bridge' || p.type === 'neon_arch' || p.type === 'fiesta_arch' || p.type === 'beach_club' || p.type === 'pagoda_pavilion') {
      ctx.fillStyle = p.type === 'fiesta_arch' ? '#ec4899' : (p.type === 'pagoda_pavilion' ? '#b91c1c' : '#334155');
      ctx.strokeStyle = p.accent || '#ffd43b';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(base.x, base.y - 6, 36, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText((p.label || '').slice(0, 7), base.x, base.y - 16);
      return;
    }

    if (p.type === 'alpine_peaks') {
      // Trio of Snow-Capped 3D Mountain Peaks!
      for (const [ox, w, h] of [[-32, 34, 52], [4, 42, 68], [38, 30, 46]]) {
        ctx.fillStyle = '#475569';
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(base.x + ox - w, base.y);
        ctx.lineTo(base.x + ox, base.y - h);
        ctx.lineTo(base.x + ox + w, base.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Snow cap
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(base.x + ox - w * 0.34, base.y - h * 0.66);
        ctx.lineTo(base.x + ox, base.y - h);
        ctx.lineTo(base.x + ox + w * 0.34, base.y - h * 0.66);
        ctx.closePath();
        ctx.fill();
      }
      return;
    }

    if (p.type === 'skyline_cluster') {
      for (const [ox, w, h] of [[-26, 20, 52], [0, 24, 72], [26, 18, 46]]) {
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = p.accent || '#38bdf8';
        ctx.lineWidth = 1.6;
        ctx.fillRect(base.x + ox - w / 2, base.y - h, w, h);
        ctx.strokeRect(base.x + ox - w / 2, base.y - h, w, h);
        ctx.fillStyle = p.accent || '#38bdf8';
        ctx.globalAlpha = 0.45;
        for (let wy = base.y - h + 6; wy < base.y - 6; wy += 8) {
          ctx.fillRect(base.x + ox - w / 2 + 4, wy, w - 8, 3);
        }
        ctx.globalAlpha = 1;
      }
      return;
    }

    if (p.type === 'palm_oasis') {
      for (const [ox, oy] of [[-18, 0], [0, -6], [18, 4]]) {
        this.draw3DProp(ctx, { type: 'palm3d', x: p.x + ox, y: p.y + oy }, timeSec);
      }
      return;
    }

    if (p.type === 'orange_flag') {
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(base.x, base.y); ctx.lineTo(base.x, base.y - 26);
      ctx.stroke();
      ctx.fillStyle = '#ff6b00';
      ctx.beginPath();
      ctx.moveTo(base.x, base.y - 26);
      ctx.lineTo(base.x + 16, base.y - 21);
      ctx.lineTo(base.x, base.y - 16);
      ctx.closePath();
      ctx.fill();
      return;
    }

    if (p.type === 'sakura3d') {
      // Japanese Cherry Blossom / Canadian Maple Fluffy Crown Tree!
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(base.x + 7, base.y + 3, p.r * 0.85, p.r * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5c3a21';
      ctx.fillRect(base.x - 3.5, base.y - 16, 7, 16);
      ctx.fillStyle = p.shade;
      ctx.strokeStyle = '#090c12';
      ctx.lineWidth = 1.6;
      for (const [ox, oy, rr] of [[-9, -22, p.r * 0.58], [9, -22, p.r * 0.58], [0, -30, p.r * 0.68]]) {
        ctx.beginPath();
        ctx.arc(base.x + ox, base.y + oy, rr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = p.hi;
      ctx.beginPath();
      ctx.arc(base.x - 3, base.y - 33, p.r * 0.34, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    if (p.type === 'cypress3d') {
      // Tall Slim Italian Cypress Tree (Monza / Imola!)
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(base.x + 6, base.y + 2, 11, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4a301a';
      ctx.fillRect(base.x - 2.5, base.y - 10, 5, 10);
      ctx.fillStyle = p.shade;
      ctx.strokeStyle = '#0f2d14';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(base.x, base.y - p.h * 0.55, p.r * 0.55, p.h * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      return;
    }

    if (p.type === 'pine3d') {
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.beginPath();
      ctx.ellipse(base.x + 9, base.y + 3, p.r * 0.95, p.r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5c3a21';
      ctx.fillRect(base.x - 4, base.y - 10, 8, 11);
      for (let tier = 0; tier < 3; tier++) {
        const tz = 6 + tier * (p.h * 0.28);
        const tr = p.r * (1 - tier * 0.25);
        const th = p.h * 0.45;
        ctx.fillStyle = tier === 2 ? p.hi : p.shade;
        ctx.strokeStyle = '#133011';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(base.x - tr, base.y - tz);
        ctx.lineTo(base.x, base.y - tz - th);
        ctx.lineTo(base.x + tr, base.y - tz);
        ctx.quadraticCurveTo(base.x, base.y - tz + tr * 0.35, base.x - tr, base.y - tz);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      return;
    }

    if (p.type === 'billboard') {
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(base.x + 6, base.y + 2, 26, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#64748b';
      ctx.fillRect(base.x - 20, base.y - 12, 4, 12);
      ctx.fillRect(base.x + 16, base.y - 12, 4, 12);
      ctx.fillStyle = '#141c2c';
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = 2.2;
      roundRect(ctx, base.x - 28, base.y - 30, 56, 20, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffd43b';
      ctx.font = '900 9px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.text, base.x, base.y - 20);
      return;
    }

    if (p.type === 'tower3d') {
      const w = p.w || 34;
      const h = p.h || 48;
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.fillRect(base.x - w / 2 + 10, base.y - 8, w, 18);
      ctx.fillStyle = '#1b2436';
      ctx.strokeStyle = '#0b0f17';
      ctx.lineWidth = 1.8;
      ctx.fillRect(base.x - w / 2, base.y - h, w, h);
      ctx.strokeRect(base.x - w / 2, base.y - h, w, h);
      ctx.fillStyle = p.neon || '#00e5ff';
      ctx.globalAlpha = 0.55;
      for (let wy = base.y - h + 7; wy < base.y - 6; wy += 9) {
        ctx.fillRect(base.x - w / 2 + 5, wy, w - 10, 3.5);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#2c3a54';
      ctx.strokeStyle = p.neon || '#00e5ff';
      ctx.lineWidth = 1.6;
      ctx.fillRect(base.x - w / 2, base.y - h - 8, w, 8);
      ctx.strokeRect(base.x - w / 2, base.y - h - 8, w, 8);
      return;
    }

    if (p.type === 'palm3d') {
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(base.x + 8, base.y + 2, 14, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8b5e3c';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(base.x, base.y);
      ctx.quadraticCurveTo(base.x + 4, base.y - 16, base.x, base.y - 30);
      ctx.stroke();
      const topY = base.y - 30;
      ctx.fillStyle = '#22c55e';
      ctx.strokeStyle = '#064e3b';
      ctx.lineWidth = 1.4;
      for (let a = 0; a < 6; a++) {
        const ang = (a * Math.PI) / 3;
        ctx.beginPath();
        ctx.ellipse(base.x + Math.cos(ang) * 11, topY + Math.sin(ang) * 6, 11, 4.5, ang * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      return;
    }

    if (p.type === 'yacht3d') {
      ctx.fillStyle = 'rgba(0, 30, 50, 0.35)';
      ctx.beginPath();
      ctx.ellipse(base.x + 4, base.y + 3, 24, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(base.x - 20, base.y - 2);
      ctx.lineTo(base.x + 12, base.y - 5);
      ctx.lineTo(base.x + 24, base.y + 1);
      ctx.lineTo(base.x + 10, base.y + 7);
      ctx.lineTo(base.x - 20, base.y + 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e2e8f0';
      roundRect(ctx, base.x - 13, base.y - 11, 20, 9, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(base.x - 8, base.y - 9, 12, 4);
      return;
    }

    if (p.type === 'rock3d') {
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.ellipse(base.x + 5, base.y + 2, p.r, p.r * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a47544';
      ctx.strokeStyle = '#5c3f21';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(base.x - p.r, base.y);
      ctx.lineTo(base.x - p.r * 0.4, base.y - p.h * 0.65);
      ctx.lineTo(base.x + p.r * 0.3, base.y - p.h * 0.5);
      ctx.lineTo(base.x + p.r, base.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      return;
    }

    if (p.type === 'floodlight3d') {
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(base.x, base.y);
      ctx.lineTo(base.x, base.y - 44);
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.6;
      roundRect(ctx, base.x - 10, base.y - 50, 20, 9, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(254, 240, 138, 0.22)';
      ctx.beginPath();
      ctx.arc(base.x, base.y - 45, 22, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ===== TRUE 2.5D STACKED-SLICE EXTRUDED CHIBI F1 CAR (+ LIVE PIT CREW & GANTRY WHEN IN PIT!) =====
  draw25DChibiF1Car(ctx, wx, wy, angle, car, opts = {}) {
    const { isFollowed = false, timeSec = 0, pitFrac = 0 } = opts;
    const c1 = car.colors.primary;
    const c2 = car.colors.secondary;
    const c3 = car.colors.accent;
    const bp = car.bodyParts || DEFAULT_BODY_PARTS;

    const isServicing = car.inPit && pitFrac >= 0.20 && pitFrac <= 0.78;
    const isNewMounted = car.inPit && pitFrac >= 0.50;
    const activeTyre = (car.inPit && isNewMounted && car.pitNextTyre) ? car.pitNextTyre : car.tyre;
    const tyreCol = TYRE_COLORS[activeTyre] || '#fff';

    // Car visibly lifts +4px vertically while on front & rear jacks in the pit box!
    const jackLiftZ = isServicing ? 4.2 : 0;
    const wz = opts.wz || 0;
    const slope = opts.slope || 0;
    // Slight 3D nose-up / nose-down visual pitch shift when climbing or diving steep slopes (e.g. Spa Raidillon!)
    const pitchShiftY = Math.max(-4.5, Math.min(4.5, -slope * 18));

    const base = this.project(wx, wy, wz);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    const drawLayer = (z, fn) => {
      ctx.save();
      ctx.translate(base.x, base.y - (z + jackLiftZ) + pitchShiftY * (z / 12));
      ctx.scale(1, TILT_Y);
      ctx.rotate(angle);
      fn();
      ctx.restore();
    };

    // 0. Live Pit-Box Yellow Floor Highlight + Rear-Side Pit Crew Mechanics if car is inPit!
    if (car.inPit) {
      ctx.save();
      ctx.translate(base.x, base.y);
      ctx.scale(1, TILT_Y);
      ctx.rotate(angle);
      ctx.strokeStyle = pitFrac >= 0.78 ? '#22e584' : '#ffd43b';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(-28, -20, 56, 40);
      ctx.restore();
    }

    if (car.isPlayer || isFollowed) {
      const pulse = 1 + Math.sin(timeSec * 6) * 0.08;
      ctx.save();
      ctx.translate(base.x, base.y - 0.5);
      ctx.scale(1, TILT_Y);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.arc(0, 0, 28 * pulse, 0, Math.PI * 2);
      ctx.strokeStyle = car.isPlayer ? '#00e5ff' : '#ffd43b';
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.restore();
    }

    // Ground Drop Shadow (remains on asphalt while car lifts!)
    ctx.save();
    ctx.translate(base.x + 5, base.y + 3);
    ctx.scale(1, TILT_Y);
    ctx.rotate(angle);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    roundRect(ctx, -22, -14, 44, 28, 8);
    ctx.fill();
    ctx.restore();

    // 3D Extruded Chunky Racing Tyres
    const wheels = [
      [-13.5, -14.2, 12.2, 7.6],
      [-13.5, 6.6, 12.2, 7.6],
      [7.8, -13.0, 10.6, 6.6],
      [7.8, 6.4, 10.6, 6.6]
    ];
    for (let z = 1; z <= 6; z += 2.5) {
      const isTop = z >= 5.5;
      drawLayer(z, () => {
        for (const [x0, y0, w0, h0] of wheels) {
          ctx.fillStyle = isTop ? '#242a36' : '#0e1118';
          roundRect(ctx, x0, y0, w0, h0, 2.4);
          ctx.fill();
          if (isTop) {
            ctx.strokeStyle = '#070a10';
            ctx.lineWidth = 1.4;
            ctx.stroke();
            ctx.fillStyle = tyreCol;
            ctx.fillRect(x0 + 1.5, y0 < 0 ? y0 + 0.8 : y0 + h0 - 2.6, w0 - 3, 1.9);
          }
        }
      });
    }

    // Carbon Underfloor + Front Wing
    for (let z = 2; z <= 5; z += 2.5) {
      const isTop = z >= 4.5;
      drawLayer(z, () => {
        ctx.fillStyle = '#18202c';
        roundRect(ctx, -18, -10.5, 34, 21, 4);
        ctx.fill();
        ctx.fillStyle = isTop ? c2 : '#0b0f17';
        roundRect(ctx, 17, -12, 6.5, 24, 2);
        ctx.fill();
        if (isTop) {
          ctx.strokeStyle = '#080b10';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.fillStyle = c3;
          ctx.fillRect(20, -10.2, 2.2, 20.4);
        }
      });
    }

    // 3D Stacked Chassis & Sidepod Extrusion
    const podW = bp.chassis === 'bulky_intake' ? 12.2 : bp.chassis === 'sculpted' ? 10.0 : 11.0;
    for (let z = 4; z <= 10; z += 2) {
      const isTop = z === 10;
      const shrink = isTop ? 0.86 : (z === 8 ? 0.94 : 1.0);
      drawLayer(z, () => {
        ctx.fillStyle = isTop ? c1 : (z === 4 ? '#0c1018' : c2);
        ctx.beginPath();
        ctx.moveTo(-17 * shrink, -8.5 * shrink);
        ctx.quadraticCurveTo(-2, -podW * shrink, 19 * shrink, -4.6 * shrink);
        ctx.quadraticCurveTo(25 * shrink, 0, 19 * shrink, 4.6 * shrink);
        ctx.quadraticCurveTo(-2, podW * shrink, -17 * shrink, 8.5 * shrink);
        ctx.closePath();
        ctx.fill();
        if (isTop) {
          ctx.save();
          ctx.clip();
          drawCanvasTopLivery(ctx, car.pattern, car.colors, -15, 21, podW * 0.85);
          ctx.fillStyle = 'rgba(255,255,255,0.28)';
          ctx.fillRect(-10, -5.8, 17, 2.0);
          ctx.restore();
        }
        if (isTop || z === 6) {
          ctx.strokeStyle = '#080b10';
          ctx.lineWidth = isTop ? 2.0 : 1.5;
          ctx.stroke();
        }
      });
    }

    // Elevated 3D Rear Wing
    for (let z = 11; z <= 14.5; z += 2) {
      const isTop = z >= 13;
      drawLayer(z, () => {
        ctx.fillStyle = (car.drsActive && isTop) ? '#00e5ff' : (isTop ? c1 : c2);
        roundRect(ctx, -22, -12, 6.8, 24, 2);
        ctx.fill();
        if (isTop) {
          ctx.strokeStyle = '#080b10';
          ctx.lineWidth = 1.8;
          ctx.stroke();
          ctx.fillStyle = c3;
          ctx.fillRect(-20.2, -10, 2.5, 20);
        }
      });
    }

    // Raised Halo Arch
    drawLayer(12.5, () => {
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, 9, -Math.PI * 0.58, Math.PI * 0.58);
      ctx.stroke();
    });

    // Upright 3D Spherical Big Chibi Helmet
    const helmX = base.x + cos * (-1.5);
    const helmY = base.y + sin * (-1.5) * TILT_Y - (15.5 + jackLiftZ);
    ctx.save();
    ctx.translate(helmX, helmY);
    ctx.beginPath();
    ctx.arc(0, 0, 8.2, 0, Math.PI * 2);
    ctx.fillStyle = car.helmet.primary;
    ctx.fill();
    ctx.strokeStyle = '#080b10';
    ctx.lineWidth = 2.0;
    ctx.stroke();
    const vx = cos * 3.4;
    const vy = sin * 2.2;
    ctx.beginPath();
    ctx.ellipse(vx, vy, 4.8, 3.2, Math.atan2(vy, vx), 0, Math.PI * 2);
    ctx.fillStyle = car.helmet.visor;
    ctx.fill();
    ctx.strokeStyle = '#080b10';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-2.4, -3.2, 2.3, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fill();
    ctx.restore();

    // LIVE 2.5D PIT CREW MECHANICS & OVERHEAD PIT GANTRY when car is servicing in Pit Box!
    if (car.inPit && pitFrac >= 0.12 && pitFrac <= 0.88) {
      this.drawLive25DPitCrew(ctx, wx, wy, angle, car, pitFrac, timeSec, wz);
    }

    if (car.ersMode === 'overtake' && car.ers > 5 && !car.inPit) {
      drawLayer(7, () => {
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.moveTo(-22, -4);
        ctx.lineTo(-35 - Math.random() * 10, 0);
        ctx.lineTo(-22, 4);
        ctx.closePath();
        ctx.fill();
      });
    }

    // Floating Driver Tag & Q版 Emotion Bubble
    ctx.save();
    ctx.translate(base.x, base.y - (car.inPit ? 46 : 34));
    const lapTag = (!car.inPit && car.lapsDown >= 1) ? ` -${car.lapsDown}L` : '';
    const label = car.inPit ? `🔧 ${car.code} PIT` : `P${car.pos} ${car.code}${lapTag}`;
    ctx.font = '900 9.5px monospace';
    const tw = ctx.measureText(label).width + 10;
    ctx.fillStyle = car.inPit ? 'rgba(255, 159, 28, 0.94)' : (car.isPlayer ? 'rgba(9, 13, 22, 0.94)' : 'rgba(15, 23, 42, 0.84)');
    roundRect(ctx, -tw / 2, -7, tw, 14, 5);
    ctx.fill();
    ctx.strokeStyle = car.inPit ? '#090c12' : (car.isPlayer ? '#00e5ff' : c1);
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = car.inPit ? '#090c12' : '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 0.5);

    if (car.bubble && car.bubbleTimer > 0) {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#090c12';
      ctx.lineWidth = 1.8;
      roundRect(ctx, -12, -28, 24, 19, 8);
      ctx.fill();
      ctx.stroke();
      ctx.font = '12px sans-serif';
      ctx.fillText(car.bubble, 0, -18);
    }
    ctx.restore();
  }

  // Animated 2.5D Chibi Pit Crew (6 mechanics + overhead release gantry light!)
  drawLive25DPitCrew(ctx, wx, wy, angle, car, pitFrac, timeSec, wz = 0) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const nx = -sin;
    const ny = cos;
    const isWorking = pitFrac >= 0.20 && pitFrac <= 0.78;
    const spread = isWorking ? 1.0 : 1.55;
    const vib = isWorking ? Math.sin(timeSec * 36) * 1.4 : 0;

    // 6 Chibi Mechanics (4 wheel-gun crew + front jack + rear jack!)
    const crewOffsets = [
      [-14, -21 * spread], [-14, 21 * spread],
      [11, -20 * spread], [11, 20 * spread],
      [30 * spread, 0], [-29 * spread, 0]
    ];

    for (let i = 0; i < crewOffsets.length; i++) {
      const [fx, fy] = crewOffsets[i];
      const mx = wx + cos * fx + nx * fy;
      const my = wy + sin * fx + ny * fy;
      const mp = this.project(mx, my, wz);
      // Little Chibi Mechanic body + helmet!
      ctx.fillStyle = car.colors.primary;
      ctx.strokeStyle = '#090c12';
      ctx.lineWidth = 1.4;
      roundRect(ctx, mp.x - 4 + (i < 4 ? vib : 0), mp.y - 11, 8, 10, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = i >= 4 ? '#facc15' : '#f8fafc';
      ctx.beginPath();
      ctx.arc(mp.x + (i < 4 ? vib : 0), mp.y - 14, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Overhead Pit Gantry Boom + Red/Amber/Green Release Traffic Light!
    const topCenter = this.project(wx, wy, wz + 30);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(topCenter.x - 22, topCenter.y);
    ctx.lineTo(topCenter.x + 22, topCenter.y);
    ctx.stroke();
    const lightCol = pitFrac >= 0.78 ? '#22e584' : (pitFrac >= 0.66 ? '#ffd43b' : '#ff1e3c');
    ctx.fillStyle = '#090c12';
    roundRect(ctx, topCenter.x - 10, topCenter.y - 5, 20, 10, 3);
    ctx.fill();
    ctx.fillStyle = lightCol;
    ctx.beginPath();
    ctx.arc(topCenter.x, topCenter.y, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }

  draw25DSafetyCar(ctx, wx, wy, angle, timeSec, wz = 0) {
    const base = this.project(wx, wy, wz);
    const drawLayer = (z, fn) => {
      ctx.save();
      ctx.translate(base.x, base.y - z);
      ctx.scale(1, TILT_Y);
      ctx.rotate(angle);
      fn();
      ctx.restore();
    };

    ctx.save();
    ctx.translate(base.x + 5, base.y + 3);
    ctx.scale(1, TILT_Y);
    ctx.rotate(angle);
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    roundRect(ctx, -20, -12, 40, 24, 6);
    ctx.fill();
    ctx.restore();

    for (let z = 3; z <= 11; z += 2.5) {
      const isTop = z >= 10;
      drawLayer(z, () => {
        ctx.fillStyle = isTop ? '#006f62' : '#053b34';
        roundRect(ctx, -19, -11.5, 38, 23, 6);
        ctx.fill();
        if (isTop) {
          ctx.strokeStyle = '#ffd43b';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      });
    }
    drawLayer(14.5, () => {
      ctx.fillStyle = '#0f172a';
      roundRect(ctx, -7, -8.5, 16, 17, 3.5);
      ctx.fill();
      const flash = Math.floor(timeSec * 7) % 2 === 0;
      ctx.fillStyle = flash ? '#ffd43b' : '#22e584';
      ctx.fillRect(-3, -9, 5, 8.5);
      ctx.fillStyle = flash ? '#22e584' : '#ffd43b';
      ctx.fillRect(-3, 0.5, 5, 8.5);
    });

    ctx.save();
    ctx.translate(base.x, base.y - 30);
    ctx.fillStyle = '#ffd43b';
    roundRect(ctx, -20, -7, 40, 14, 5);
    ctx.fill();
    ctx.fillStyle = '#090c12';
    ctx.font = '900 9px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SC', 0, 0.5);
    ctx.restore();
  }

  draw3DWreckage(ctx, wr, wx, wy, angle, timeSec, wz = 0) {
    const base = this.project(wx, wy, wz);
    const flash = Math.floor(timeSec * 6) % 2 === 0;

    // Ground flashing marshal caution zone + twin black skidmarks
    ctx.save();
    ctx.translate(base.x, base.y);
    ctx.scale(1, TILT_Y);
    ctx.strokeStyle = 'rgba(12, 16, 24, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-28, -5); ctx.lineTo(-4, -3);
    ctx.moveTo(-28, 5); ctx.lineTo(-4, 5);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fillStyle = flash ? 'rgba(255, 212, 59, 0.24)' : 'rgba(255, 30, 60, 0.14)';
    ctx.fill();
    ctx.strokeStyle = flash ? '#ffd43b' : '#ff1e3c';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([5, 4]);
    ctx.stroke();
    ctx.restore();

    // Realistic damaged 2.5D Chibi F1 Car (tapered monocoque, rear wing, 3 tyres + 1 detached wheel, sculpted helmet)
    const primary = wr.colors?.primary || '#ef4444';
    const secondary = wr.colors?.secondary || '#111827';
    const helmetCol = wr.helmet || '#ffd43b';
    const yaw = angle + 0.78;

    // Detached loose tyre nearby
    ctx.save();
    ctx.translate(base.x + 19, base.y + 6);
    ctx.scale(1, TILT_Y);
    ctx.beginPath();
    ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
    ctx.fillStyle = '#181c24';
    ctx.fill();
    ctx.strokeStyle = '#090c12';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();

    for (let z = 2; z <= 8; z += 3) {
      ctx.save();
      ctx.translate(base.x, base.y - z);
      ctx.scale(1, TILT_Y);
      ctx.rotate(yaw);
      if (z === 2) {
        ctx.fillStyle = '#141923';
        ctx.strokeStyle = '#090c12';
        ctx.lineWidth = 1.6;
        roundRect(ctx, -14, -10, 7, 5, 1.5); ctx.fill(); ctx.stroke();
        roundRect(ctx, -14, 5, 7, 5, 1.5); ctx.fill(); ctx.stroke();
        roundRect(ctx, 7, 5, 6.5, 4.5, 1.5); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#111827';
        roundRect(ctx, -15, -6, 27, 12, 3);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = z >= 8 ? primary : secondary;
        ctx.strokeStyle = '#090c12';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(-14, -7);
        ctx.lineTo(2, -6.5);
        ctx.lineTo(13, -2.5);
        ctx.lineTo(13, 2.5);
        ctx.lineTo(2, 6.5);
        ctx.lineTo(-14, 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Rear wing
        ctx.fillStyle = secondary;
        roundRect(ctx, -18, -9, 5, 18, 1.5);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // Sculpted upright helmet in cockpit
    ctx.save();
    ctx.translate(base.x, base.y - 11);
    ctx.beginPath();
    ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
    ctx.fillStyle = helmetCol;
    ctx.fill();
    ctx.strokeStyle = '#090c12';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(base.x, base.y - 26);
    ctx.fillStyle = '#090c12';
    roundRect(ctx, -20, -7, 40, 14, 4);
    ctx.fill();
    ctx.fillStyle = '#ffd43b';
    ctx.font = '900 9px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`💥${wr.code}`, 0, 0.5);
    ctx.restore();
  }

  drawCornerMiniMap(ctx, vw, vh, sim, ctxState, targetCar, timeSec) {
    const mapW = ctxState.trackExpanded ? 92 : 76;
    const mapH = ctxState.trackExpanded ? 92 : 76;
    const mx = 7;
    const my = vh - mapH - 30;

    ctx.save();
    ctx.fillStyle = 'rgba(9, 13, 21, 0.82)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 1.2;
    roundRect(ctx, mx, my, mapW, mapH, 10);
    ctx.fill();
    ctx.stroke();

    const pad = 9;
    const s = Math.min(mapW - pad * 2, mapH - pad * 2) / 100;
    const ox = mx + (mapW - 100 * s) / 2;
    const oy = my + (mapH - 100 * s) / 2;

    const samples = sim.geometry.samples;
    ctx.beginPath();
    for (let i = 0; i < samples.length; i += 3) {
      const px = ox + samples[i].x * s;
      const py = oy + samples[i].y * s;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.lineWidth = 3.2;
    ctx.stroke();

    if (ctxState.pitDrawerCarId) {
      const pred = sim.predictPitRejoin(ctxState.pitDrawerCarId);
      if (pred) {
        const gs = sim.geometry.sample(pred.ghostProgress);
        const gx = ox + gs.x * s;
        const gy = oy + gs.y * s;
        const pulse = 4.5 + Math.sin(timeSec * 8) * 1.4;
        ctx.beginPath();
        ctx.arc(gx, gy, pulse, 0, Math.PI * 2);
        ctx.strokeStyle = pred.inTraffic ? '#ff1e3c' : '#00e5ff';
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }
    }

    for (const c of sim.cars) {
      if (c.dnf) continue;
      const cs = sim.geometry.sample(c.progress);
      const cx = ox + cs.x * s;
      const cy = oy + cs.y * s;
      ctx.beginPath();
      ctx.arc(cx, cy, c.isPlayer ? 3.2 : (targetCar?.id === c.id ? 3.0 : 1.9), 0, Math.PI * 2);
      ctx.fillStyle = c.isPlayer ? '#00e5ff' : (targetCar?.id === c.id ? '#ffd43b' : c.colors.primary);
      ctx.fill();
    }

    ctx.restore();
  }

  // Live F1 TV Elevation & Slope Telemetry Widget (altitude in meters + live uphill/downhill grade + sparkline!)
  drawElevationTelemetryHUD(ctx, vw, vh, ctxState, targetCar) {
    if (!targetCar || (this.elevConfig.maxClimbM || 0) < 16) return;
    const p = ((targetCar.progress % 1) + 1) % 1;
    const sp = this.sampleWorld(p);

    // Compute live real-world altitude (m) & realistic F1 gradient (%)
    const maxZ = Math.max(1, ...this.worldSamples.map(s => s.z));
    const minZ = Math.min(...this.worldSamples.map(s => s.z));
    const zNorm = (sp.z - minZ) / Math.max(1, maxZ - minZ);
    const altM = Math.round((this.elevConfig.baseAltM || 0) + zNorm * (this.elevConfig.maxClimbM || 0));
    const gradePct = Math.round(sp.slope * 55); // Calibrated so Spa Raidillon peaks around +14%..+18%

    const boxW = ctxState.trackExpanded ? 118 : 102;
    const boxH = 42;
    const mapW = ctxState.trackExpanded ? 92 : 76;
    const bx = 7 + mapW + 6;
    const by = vh - boxH - 30;
    if (bx + boxW > vw - 115 && !ctxState.trackExpanded) return; // avoid crowding narrow split-mode zoom bar

    ctx.save();
    ctx.fillStyle = 'rgba(9, 13, 21, 0.84)';
    ctx.strokeStyle = gradePct >= 4 ? 'rgba(255, 212, 59, 0.65)' : gradePct <= -4 ? 'rgba(56, 189, 248, 0.65)' : 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 1.2;
    roundRect(ctx, bx, by, boxW, boxH, 9);
    ctx.fill();
    ctx.stroke();

    // Top text row: Altitude (m) + Uphill/Downhill Grade Badge
    ctx.font = '900 9px monospace';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(`⛰️${altM}m`, bx + 6, by + 11);

    ctx.textAlign = 'right';
    const gradeLabel = gradePct >= 3 ? `↗+${gradePct}%` : gradePct <= -3 ? `↘${gradePct}%` : '━ 平路';
    ctx.fillStyle = gradePct >= 3 ? '#ffd43b' : gradePct <= -3 ? '#38bdf8' : '#94a3b8';
    ctx.fillText(gradeLabel, bx + boxW - 6, by + 11);

    // Mini Elevation Profile Sparkline with Live Car Position Dot!
    const sx0 = bx + 6;
    const sw = boxW - 12;
    const syBot = by + boxH - 5;
    const sh = 16;

    ctx.beginPath();
    const steps = 36;
    for (let k = 0; k <= steps; k++) {
      const f = k / steps;
      const z = sampleCircuitElevationZ(this.elevConfig, f);
      const yn = (z - minZ) / Math.max(1, maxZ - minZ);
      const px = sx0 + f * sw;
      const py = syBot - yn * sh;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Fill under curve
    ctx.lineTo(sx0 + sw, syBot);
    ctx.lineTo(sx0, syBot);
    ctx.closePath();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
    ctx.fill();

    // Live Glowing Car Marker on Elevation Profile
    const dotX = sx0 + p * sw;
    const dotY = syBot - zNorm * sh;
    ctx.beginPath();
    ctx.arc(dotX, dotY, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = gradePct >= 3 ? '#ffd43b' : '#00e5ff';
    ctx.fill();
    ctx.strokeStyle = '#090c12';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
