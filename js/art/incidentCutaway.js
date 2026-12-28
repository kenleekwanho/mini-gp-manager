// Bespoke F1 TV Q-Chibi Live Incident Cutaway Clip Renderer — 4 Major Categories × 11 Sub-Items × 3 Random Variants = 33 Clips!
//
// 1. 賽道碰撞與失控:
//    - 'pileup'          (v0: 一號彎三明治夾心, v1: 連鎖追尾骨牌, v2: 發車失誤側滑掃場)
//    - 'wheel_launch'    (v0: 開輪互咬騎乘起飛翻覆, v1: 彎心強切雙車鎖死撞牆, v2: 直道抽頭擦碰飛翼)
//    - 'spin_off'        (v0: 轉向過度360°甩尾, v1: 重煞鎖死直衝砂石區, v2: 高速失控撞入護牆)
// 2. 機械與輪胎故障:
//    - 'puncture'        (v0: 直道高溫瞬爆撞牆, v1: 輾碎片爆胎火花跛行, v2: 路肩震裂胎皮橫飛)
//    - 'suspension_fail' (v0: 高路肩震斷前懸吊, v1: 轉向柱斷裂直衝護牆, v2: 後懸吊斷裂車尾塌陷打滑)
//    - 'brake_engine_fire' (v0: 引擎爆缸白煙起火, v1: 煞車碟盤紅熱碎裂失煞, v2: 撞牆漏油烈焰逃生)
// 3. 天候與環境因素:
//    - 'aquaplaning'     (v0: 積水河道單車水漂滑水, v1: 暴雨雙車同步水漂, v2: 水漂直衝輪胎護牆)
//    - 'low_visibility'  (v0: 濃密水霧盲撞慢車, v1: 雨霧閃避吊車救援區, v2: 迷失100m煞車牌衝出)
//    - 'track_intrusion' (v0: 野生動物蜥蜴/土撥鼠闖入, v1: 馬修拾碎片驚險閃避, v2: 賽道異物布條急煞繞道)
// 4. 維修區（Pit Lane）意外:
//    - 'unsafe_release'  (v0: 過早亮綠燈擦撞快車道, v1: 急煞鎖死險追尾大塞車, v2: 爭搶出口線刮飛端板)
//    - 'pit_wheel_fire'  (v0: 輪胎未鎖緊駛出飛脫, v1: 氣動扳手卡死/千斤頂大亂, v2: 維修區煞車/油管起火滅火)

import { TYRE_SPECS } from '../engine/raceSim.js';
import { drawCanvasTopLivery } from './chibiCarSvg.js';

const BIOME_PALETTES = {
  green: {
    skyTop: '#26466d', skyBot: '#5680ad',
    grassA: '#3f8a36', grassB: '#33752c',
    gravel: '#c9b38c', gravelDark: '#9e8863',
    asphalt: '#3e4552', asphaltDark: '#2c323d',
    wallAccent: '#e10600'
  },
  desert: {
    skyTop: '#6b3a2e', skyBot: '#d98a4e',
    grassA: '#d4a36a', grassB: '#bd8c55',
    gravel: '#dfb47c', gravelDark: '#b38650',
    asphalt: '#424752', asphaltDark: '#30343d',
    wallAccent: '#ff9f1c'
  },
  night: {
    skyTop: '#0b1021', skyBot: '#1b2644',
    grassA: '#202b3d', grassB: '#17202e',
    gravel: '#4b5563', gravelDark: '#374151',
    asphalt: '#2f3644', asphaltDark: '#202530',
    wallAccent: '#00e5ff'
  },
  coastal: {
    skyTop: '#1d4e89', skyBot: '#4ea8de',
    grassA: '#368740', grassB: '#2b7034',
    gravel: '#cbb896', gravelDark: '#9d8a6a',
    asphalt: '#404754', asphaltDark: '#2e3440',
    wallAccent: '#ffd43b'
  }
};

function getBiomeForCircuit(circuit) {
  const id = circuit?.id || '';
  if (['bhr', 'sau', 'qat', 'abu', 'lvg', 'sgp'].includes(id)) {
    return ['sgp', 'lvg', 'sau'].includes(id) ? 'night' : 'desert';
  }
  if (['mon', 'aus', 'mia', 'aze', 'can', 'ned'].includes(id)) return 'coastal';
  return 'green';
}

function clamp01(v) { return Math.max(0, Math.min(1, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function easeOutCubic(t) { return 1 - Math.pow(1 - clamp01(t), 3); }
function easeInOutQuad(t) {
  const x = clamp01(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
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

const DEFAULT_CAR1 = { code: 'VER', colors: { primary: '#1e3a8a', secondary: '#e10600', accent: '#ffd43b' }, tyre: 'M', helmet: '#ffd43b' };
const DEFAULT_CAR2 = { code: 'LEC', colors: { primary: '#dc0000', secondary: '#111827', accent: '#ffd43b' }, tyre: 'S', helmet: '#ef4444' };
const DEFAULT_CAR3 = { code: 'NOR', colors: { primary: '#ff8000', secondary: '#111827', accent: '#00e5ff' }, tyre: 'M', helmet: '#ccff00' };
const DEFAULT_CAR4 = { code: 'RUS', colors: { primary: '#00d2be', secondary: '#111827', accent: '#ffffff' }, tyre: 'H', helmet: '#38bdf8' };

export class IncidentCutawayRenderer {
  constructor(sim) {
    this.sim = sim;
    this.biomeId = getBiomeForCircuit(sim.circuit);
    this.palette = BIOME_PALETTES[this.biomeId] || BIOME_PALETTES.green;
    this.activeIncidentId = null;
    this.particles = [];
    this.debris = [];
    this.skidMarks = [];
    this.impactTriggered = false;
    this.raindrops = Array.from({ length: 55 }, () => ({
      x: Math.random(), y: Math.random(), spd: 1.15 + Math.random() * 0.75, len: 0.04 + Math.random() * 0.045
    }));
  }

  resetForIncident(inc) {
    this.activeIncidentId = inc.uid;
    this.particles = [];
    this.debris = [];
    this.skidMarks = [];
    this.impactTriggered = false;
  }

  spawnParticle(p) {
    if (this.particles.length > 300) this.particles.shift();
    this.particles.push({
      x: p.x, y: p.y, vx: p.vx || 0, vy: p.vy || 0,
      size: p.size || 6, grow: p.grow ?? 8,
      color: p.color || 'rgba(226,232,240,0.8)',
      life: p.life || 0.9, maxLife: p.life || 0.9,
      gravity: p.gravity || 0,
      isSpark: Boolean(p.isSpark)
    });
  }

  spawnDebris(d) {
    if (this.debris.length > 50) this.debris.shift();
    this.debris.push({
      x: d.x, y: d.y, vx: d.vx, vy: d.vy,
      rot: d.rot || 0, vrot: d.vrot || 6,
      w: d.w || 10, h: d.h || 5,
      color: d.color || '#111827',
      shape: d.shape || 'shard', // 'shard' | 'wheel' | 'wing' | 'rubber' | 'foam'
      tyreColor: d.tyreColor || '#ef4444',
      groundY: d.groundY ?? 120,
      bounces: 0
    });
  }

  updatePhysics(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) { this.particles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      p.size = Math.max(1, p.size + p.grow * dt);
    }

    for (const d of this.debris) {
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vy += 420 * dt;
      d.rot += d.vrot * dt;
      if (d.y > d.groundY) {
        d.y = d.groundY;
        if (Math.abs(d.vy) > 45 && d.bounces < 3) {
          d.vy = -d.vy * (d.shape === 'wheel' ? 0.62 : 0.34);
          d.vx *= 0.80;
          d.vrot *= 0.75;
          d.bounces++;
        } else {
          d.vy = 0;
          d.vx *= Math.pow(0.28, dt);
          d.vrot *= Math.pow(0.18, dt);
        }
      }
    }
  }

  render(canvas, ctx, inc, dtReal, timeSec) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(rect.width * dpr);
    const h = Math.round(rect.height * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    if (this.activeIncidentId !== inc.uid) {
      this.resetForIncident(inc);
    }

    const vw = rect.width;
    const vh = rect.height;
    const elapsed = Math.max(0, (inc.maxTimer || 3.8) - (inc.timer || 0));
    const scene = inc.sceneType || this.inferSceneType(inc);
    const variant = ((inc.variant ?? 0) % 3 + 3) % 3;

    this.updatePhysics(dtReal);

    ctx.save();
    ctx.scale(dpr, dpr);

    // Impact camera shake window
    let shakeX = 0;
    let shakeY = 0;
    const impactTime = ['pileup', 'wheel_launch', 'suspension_fail', 'brake_engine_fire', 'puncture', 'unsafe_release'].includes(scene)
      ? 0.95
      : (scene === 'spin_off' && variant === 2) || (scene === 'aquaplaning' && variant === 2)
        ? 1.12
        : -1;
    if (impactTime > 0 && elapsed >= impactTime && elapsed < impactTime + 0.48) {
      const k = 1 - (elapsed - impactTime) / 0.48;
      const mag = (scene === 'pileup' || scene === 'wheel_launch' ? 10 : 7) * k;
      shakeX = (Math.random() - 0.5) * mag * 2;
      shakeY = (Math.random() - 0.5) * mag * 2;
    }

    ctx.save();
    ctx.translate(shakeX, shakeY);

    switch (scene) {
      case 'pileup':            this.renderPileupScene(ctx, vw, vh, inc, variant, elapsed, dtReal, timeSec); break;
      case 'wheel_launch':      this.renderWheelLaunchScene(ctx, vw, vh, inc, variant, elapsed, dtReal, timeSec); break;
      case 'spin_off':          this.renderSpinOffScene(ctx, vw, vh, inc, variant, elapsed, dtReal, timeSec); break;
      case 'puncture':          this.renderPunctureScene(ctx, vw, vh, inc, variant, elapsed, dtReal, timeSec); break;
      case 'suspension_fail':   this.renderSuspensionFailScene(ctx, vw, vh, inc, variant, elapsed, dtReal, timeSec); break;
      case 'brake_engine_fire': this.renderBrakeEngineFireScene(ctx, vw, vh, inc, variant, elapsed, dtReal, timeSec); break;
      case 'aquaplaning':       this.renderAquaplaningScene(ctx, vw, vh, inc, variant, elapsed, dtReal, timeSec); break;
      case 'low_visibility':    this.renderLowVisibilityScene(ctx, vw, vh, inc, variant, elapsed, dtReal, timeSec); break;
      case 'track_intrusion':   this.renderTrackIntrusionScene(ctx, vw, vh, inc, variant, elapsed, dtReal, timeSec); break;
      case 'unsafe_release':    this.renderUnsafeReleaseScene(ctx, vw, vh, inc, variant, elapsed, dtReal, timeSec); break;
      case 'pit_wheel_fire':    this.renderPitWheelFireScene(ctx, vw, vh, inc, variant, elapsed, dtReal, timeSec); break;
      default:                  this.renderSpinOffScene(ctx, vw, vh, inc, variant, elapsed, dtReal, timeSec); break;
    }

    this.drawDebris(ctx);
    this.drawParticles(ctx);
    ctx.restore(); // end shake

    // Rain streaks for rain scenes or wet track
    const rainAmt = (scene === 'aquaplaning' || scene === 'low_visibility')
      ? Math.max(78, inc.wetness || 80)
      : (inc.wetness || this.sim.wetness || 0);
    if (rainAmt > 20) {
      this.drawRainOverlay(ctx, vw, vh, dtReal, rainAmt);
    }

    this.drawBroadcastFrame(ctx, vw, vh, elapsed, timeSec, inc.flagType === 'RED');
    ctx.restore();
  }

  inferSceneType(inc) {
    if (inc.type === 'pit') return 'pit_wheel_fire';
    if (inc.type === 'engine') return 'brake_engine_fire';
    if (inc.type === 'puncture') return 'puncture';
    if (inc.type === 'contact') return 'wheel_launch';
    if (inc.type === 'crash') return inc.car2 ? 'wheel_launch' : 'spin_off';
    return 'spin_off';
  }

  // =========================================================================
  // 1A. 起跑連環追撞 (PILE-UP) — 3 Variants:
  //     v0: 三車夾心三明治 | v1: 煞車連鎖追尾骨牌 | v2: 發車側滑橫掃護牆
  // =========================================================================
  renderPileupScene(ctx, vw, vh, inc, variant, t, dt, timeSec) {
    const pal = this.palette;
    const c1 = inc.car1 || DEFAULT_CAR1;
    const c2 = inc.car2 || DEFAULT_CAR2;
    const c3 = inc.car3 || DEFAULT_CAR3;
    const c4 = inc.car4 || DEFAULT_CAR4;
    const horizon = vh * 0.22;

    this.drawScenicBackdrop(ctx, vw, vh, horizon, pal);
    ctx.fillStyle = pal.grassA;
    ctx.fillRect(0, horizon, vw, vh - horizon);

    const roadTop = vh * 0.34;
    const roadBot = vh * 0.86;
    const midY = (roadTop + roadBot) * 0.5;
    this.drawStraightRoadWithKerbs(ctx, vw, roadTop, roadBot, pal, t * 240, true);
    this.drawBarrierWall(ctx, vw, roadTop - 10, true, vw * 0.54, t > 0.95 ? 8 : 0, pal);

    const sc = Math.min(0.95, vw / 355);
    const impact = t >= 0.95;
    const pPre = easeOutCubic(t / 0.95);
    const pPost = easeOutCubic((t - 0.95) / 2.2);

    if (impact && !this.impactTriggered) {
      this.impactTriggered = true;
      for (let i = 0; i < 18; i++) {
        this.spawnDebris({
          x: vw * 0.50 + (Math.random() - 0.5) * 40,
          y: midY + (Math.random() - 0.5) * 28,
          vx: (Math.random() - 0.4) * 260,
          vy: -110 - Math.random() * 150,
          vrot: (Math.random() - 0.5) * 18,
          w: 7 + Math.random() * 8, h: 3 + Math.random() * 4,
          color: [c1.colors.primary, c2.colors.primary, c3.colors.primary, '#111827'][i % 4],
          shape: i < 2 ? 'wing' : 'shard',
          groundY: roadBot - 14 + Math.random() * 18
        });
      }
      this.spawnDebris({
        x: vw * 0.52, y: midY - 12, vx: 110, vy: -175, vrot: 12,
        w: 15, h: 15, color: '#111827', shape: 'wheel',
        tyreColor: (TYRE_SPECS[c1.tyre] || TYRE_SPECS.M).color, groundY: roadBot - 18
      });
      this.emitImpactSparksAndSmoke(vw * 0.50, midY, 34);
    }

    if (impact && Math.random() < 0.72) {
      this.spawnParticle({
        x: vw * 0.50 + (Math.random() - 0.5) * 55, y: midY - 8,
        vx: 10 + (Math.random() - 0.5) * 24, vy: -38 - Math.random() * 24,
        size: 9, grow: 16, color: 'rgba(100,116,139,0.68)', life: 0.95
      });
    }

    let cars = [];
    if (variant === 0) {
      // v0: 3-Wide Sandwich Squeeze at Turn 1!
      cars = [
        { car: c1, x: impact ? lerp(vw * 0.50, vw * 0.56, pPost) : lerp(vw * 0.14, vw * 0.50, pPre), y: impact ? lerp(midY - 26, roadTop + 14, pPost) : lerp(midY - 38, midY - 20, pPre), rot: impact ? lerp(0.1, -1.9, pPost) : 0.08, wingOff: impact, wheelOff: impact },
        { car: c2, x: impact ? lerp(vw * 0.48, vw * 0.44, pPost) : lerp(vw * 0.10, vw * 0.48, pPre), y: midY, rot: impact ? lerp(0, 2.4, pPost) : 0, wingOff: impact, wheelOff: false },
        { car: c3, x: impact ? lerp(vw * 0.52, vw * 0.64, pPost) : lerp(vw * 0.16, vw * 0.52, pPre), y: impact ? lerp(midY + 26, roadBot - 22, pPost) : lerp(midY + 38, midY + 20, pPre), rot: impact ? lerp(-0.1, 1.4, pPost) : -0.08, wingOff: impact, wheelOff: false },
        { car: c4, x: impact ? lerp(vw * 0.25, vw * 0.85, pPost) : lerp(-vw * 0.08, vw * 0.25, pPre), y: roadBot - 24, rot: 0.04, wingOff: false, wheelOff: false }
      ];
    } else if (variant === 1) {
      // v1: Domino Chain Rear-End Pile-up!
      cars = [
        { car: c1, x: impact ? lerp(vw * 0.62, vw * 0.72, pPost) : lerp(vw * 0.34, vw * 0.62, pPre), y: impact ? lerp(midY, midY - 24, pPost) : midY, rot: impact ? -0.95 * pPost : 0, wingOff: false, wheelOff: false },
        { car: c2, x: impact ? lerp(vw * 0.50, vw * 0.52, pPost) : lerp(vw * 0.18, vw * 0.50, pPre), y: impact ? lerp(midY + 4, midY + 14, pPost) : midY + 4, rot: impact ? 1.85 * pPost : 0, wingOff: impact, wheelOff: impact },
        { car: c3, x: impact ? lerp(vw * 0.37, vw * 0.36, pPost) : lerp(vw * 0.04, vw * 0.37, pPre), y: impact ? lerp(midY - 6, midY - 22, pPost) : midY - 6, rot: impact ? -2.2 * pPost : 0.06, wingOff: impact, wheelOff: false },
        { car: c4, x: impact ? lerp(vw * 0.24, vw * 0.28, pPost) : lerp(-vw * 0.10, vw * 0.24, pPre), y: impact ? lerp(midY + 12, roadBot - 24, pPost) : midY + 10, rot: impact ? 0.65 * pPost : -0.05, wingOff: impact, wheelOff: false }
      ];
    } else {
      // v2: Launch Wheelspin Sweeping Across Pack Into Barrier!
      cars = [
        { car: c1, x: impact ? lerp(vw * 0.48, vw * 0.58, pPost) : lerp(vw * 0.12, vw * 0.48, pPre), y: impact ? lerp(midY, roadTop + 10, pPost) : lerp(roadBot - 22, midY, pPre), rot: impact ? lerp(-0.85, -2.5, pPost) : lerp(-0.15, -0.85, pPre), wingOff: impact, wheelOff: impact },
        { car: c2, x: impact ? lerp(vw * 0.54, vw * 0.66, pPost) : lerp(vw * 0.18, vw * 0.54, pPre), y: impact ? lerp(midY - 12, roadTop + 14, pPost) : midY - 18, rot: impact ? -1.4 * pPost : 0, wingOff: impact, wheelOff: false },
        { car: c3, x: impact ? lerp(vw * 0.40, vw * 0.38, pPost) : lerp(vw * 0.04, vw * 0.40, pPre), y: impact ? lerp(midY + 18, roadBot - 26, pPost) : midY + 16, rot: impact ? 1.2 * pPost : 0, wingOff: impact, wheelOff: false }
      ];
    }

    cars.sort((a, b) => a.y - b.y).forEach(item => {
      this.drawChibiF1CloseUp(ctx, item.x, item.y, item.rot, item.car, {
        scale: sc, wheelSpin: impact ? 6 : t * 32,
        frontWingOff: item.wingOff, missingFLWheel: item.wheelOff,
        driverMood: impact ? 'angry' : 'focus', showCodeTag: true
      });
    });

    if (t >= 0.95 && t < 1.40) {
      const k = (t - 0.95) / 0.45;
      this.drawComicImpactBurst(ctx, vw * 0.50, midY, 58 * (0.65 + k * 0.55), 1 - k, 'PILE-UP!');
    }
    if (t >= 1.50) {
      const label = variant === 0 ? '💥 一號彎三明治夾心連環撞！' : variant === 1 ? '💥 起跑連鎖追尾大骨牌！' : '💥 起跑打滑橫掃車陣撞牆！';
      this.drawBroadcastCallout(ctx, vw * 0.5, horizon + 20, label, '#ff1e3c', '#ffffff');
    }
  }

  // =========================================================================
  // 1B. 輪對輪碰撞與騎乘起飛 (WHEEL-TO-WHEEL / LAUNCH) — 3 Variants:
  //     v0: 開輪互咬騎乘起飛翻覆(周冠宇式) | v1: 彎心強切鎖死撞牆 | v2: 直道尾流擦碰飛翼
  // =========================================================================
  renderWheelLaunchScene(ctx, vw, vh, inc, variant, t, dt, timeSec) {
    const pal = this.palette;
    const c1 = inc.car1 || DEFAULT_CAR1;
    const c2 = inc.car2 || DEFAULT_CAR2;
    const horizon = vh * 0.24;

    this.drawScenicBackdrop(ctx, vw, vh, horizon, pal);
    ctx.fillStyle = pal.gravel;
    ctx.fillRect(0, horizon, vw, vh - horizon);

    const roadTop = vh * 0.36;
    const roadBot = vh * 0.84;
    const midX = vw * 0.50;
    const midY = (roadTop + roadBot) * 0.50;
    this.drawSweepingCornerRoad(ctx, vw, roadTop, roadBot, pal, t * 260);
    if (variant === 0) this.drawBarrierWall(ctx, vw, roadTop - 16, false, vw * 0.72, t > 2.0 ? 10 : 0, pal);

    const sc = Math.min(1.06, vw / 320);
    const impact = t >= 0.95;
    const pPre = easeOutCubic(t / 0.95);
    const pPost = clamp01((t - 0.95) / 2.3);
    const pe = easeOutCubic(pPost);

    if (impact && !this.impactTriggered) {
      this.impactTriggered = true;
      for (let i = 0; i < 14; i++) {
        this.spawnDebris({
          x: midX, y: midY,
          vx: (Math.random() - 0.35) * 260, vy: -120 - Math.random() * 140,
          vrot: (Math.random() - 0.5) * 18,
          w: 7 + Math.random() * 7, h: 3 + Math.random() * 4,
          color: i % 2 === 0 ? c1.colors.primary : c2.colors.primary,
          shape: i === 0 ? 'wing' : 'shard', groundY: roadBot - 12
        });
      }
      this.emitImpactSparksAndSmoke(midX, midY, 32);
    }

    let c1x, c1y, c1r, c2x, c2y, c2r;
    let c1Flipped = false, c1ScaleY = 1, c1Lift = 0, c1WingOff = false, c1WingDrag = false, c2WingOff = false;

    if (!impact) {
      c1x = lerp(vw * 0.14, midX + 6, pPre);
      c1y = lerp(roadTop + 54, midY - 14, pPre);
      c1r = lerp(-0.06, 0.12, pPre);
      c2x = lerp(vw * 0.05, midX - 8, pPre);
      c2y = lerp(roadBot - 38, midY + 12, pPre);
      c2r = lerp(-0.16, -0.18, pPre);
    } else if (variant === 0) {
      // v0: OPEN-WHEEL LAUNCH & UPSIDE-DOWN HALO SKID! (2022 Silverstone Zhou style!)
      const airT = clamp01((t - 0.95) / 1.05);
      c1Lift = Math.sin(airT * Math.PI) * 68;
      c1x = lerp(midX + 6, vw * 0.72, pe);
      c1y = lerp(midY - 14, roadTop + 4, pe) - c1Lift;
      c1r = lerp(0.12, -Math.PI, clamp01((t - 0.95) / 0.9)); // Flips upside-down mid-air!
      c1Flipped = (t - 0.95) > 0.55;
      c1WingOff = true;
      c2x = lerp(midX - 8, vw * 0.34, pe);
      c2y = lerp(midY + 12, roadBot - 14, pe);
      c2r = lerp(-0.18, 1.8, pe);
      c2WingOff = true;
      // Halo sparks spraying violently as flipped car slides across asphalt & gravel!
      if ((t - 0.95) > 0.95 && Math.random() < 0.9) {
        this.spawnParticle({
          x: c1x, y: c1y + 10, vx: -130 - Math.random() * 80, vy: -30 - Math.random() * 60,
          size: 3.5, grow: -2, gravity: 240, color: '#ffd43b', life: 0.38, isSpark: true
        });
      }
    } else if (variant === 1) {
      // v1: Apex Wheel-Lock Double Slide Off into Gravel!
      c1x = lerp(midX + 6, vw * 0.54, pe);
      c1y = lerp(midY - 14, roadTop - 6, pe);
      c1r = lerp(0.12, -2.55, pe);
      c1WingOff = true;
      c2x = lerp(midX - 8, vw * 0.66, pe);
      c2y = lerp(midY + 12, roadTop + 14, pe);
      c2r = lerp(-0.18, -1.9, pe);
      c2WingOff = true;
    } else {
      // v2: Slipstream Wing Clip -> Dragging Sparking Front Wing + FIA Penalty!
      c1x = lerp(midX + 6, vw * 0.36, pe);
      c1y = lerp(midY - 14, midY - 22 + Math.sin(t * 16) * 4, pe);
      c1r = -0.05;
      c1WingDrag = true;
      c2x = lerp(midX - 8, vw * 0.80, pe);
      c2y = lerp(midY + 12, midY + 24, pe);
      c2r = 0.02;
      if (Math.random() < 0.88) {
        this.spawnParticle({
          x: c1x + 36 * sc, y: c1y + 8, vx: -130 - Math.random() * 70, vy: -25 - Math.random() * 45,
          size: 3.5, grow: -2, gravity: 240, color: '#ff9f1c', life: 0.35, isSpark: true
        });
      }
    }

    const pair = [
      { y: c1y + c1Lift, fn: () => this.drawChibiF1CloseUp(ctx, c1x, c1y, c1r, c1, { scale: sc, wheelSpin: t * 24, frontWingOff: c1WingOff, wingDragging: c1WingDrag, flippedHalo: c1Flipped, driverMood: impact ? 'shock' : 'focus', showCodeTag: true }) },
      { y: c2y, fn: () => this.drawChibiF1CloseUp(ctx, c2x, c2y, c2r, c2, { scale: sc, wheelSpin: t * 24, frontWingOff: c2WingOff, driverMood: impact ? 'angry' : 'focus', showCodeTag: true }) }
    ].sort((a, b) => a.y - b.y);
    pair.forEach(item => item.fn());

    if (t >= 0.95 && t < 1.38) {
      const k = (t - 0.95) / 0.43;
      this.drawComicImpactBurst(ctx, midX, midY, 54 * (0.65 + k * 0.55), 1 - k, variant === 0 ? 'LAUNCH!' : 'CONTACT!');
    }
    if (t >= 1.50) {
      const txt = variant === 0 ? '🔄 開輪騎乘起飛翻覆（HALO 保護車手！）'
        : inc.penaltySec ? `⚖️ FIA STEWARDS：${c2.code} +${inc.penaltySec}s PENALTY`
          : '💥 輪對輪彎心擦碰！碳纖碎片散落';
      this.drawBroadcastCallout(ctx, vw * 0.5, horizon + 20, txt, variant === 0 ? '#ff1e3c' : '#ffd43b', variant === 0 ? '#ffffff' : '#090c12');
    }
  }

  // =========================================================================
  // 1C. 轉向過度或不足衝出賽道 (SPIN / OFF-TRACK) — 3 Variants:
  //     v0: 油門過深360°旋轉救回 | v1: 重煞鎖死直衝砂石區深陷 | v2: 高速失控撞入護牆退賽
  // =========================================================================
  renderSpinOffScene(ctx, vw, vh, inc, variant, t, dt, timeSec) {
    const pal = this.palette;
    const car = inc.car1 || DEFAULT_CAR1;
    const isStreet = inc.subKind === 'street_wall' || inc.hazardType === 'street';
    const horizon = vh * 0.24;

    this.drawScenicBackdrop(ctx, vw, vh, horizon, pal);
    ctx.fillStyle = isStreet && variant === 2 ? '#525b6b' : pal.gravel;
    ctx.fillRect(0, horizon, vw, vh - horizon);

    // Gravel dots
    if (!(isStreet && variant === 2)) {
      ctx.fillStyle = pal.gravelDark;
      for (let i = 0; i < 65; i++) {
        ctx.beginPath();
        ctx.arc(((i * 73) % 100) / 100 * vw, horizon + 18 + ((i * 41) % 100) / 100 * (vh * 0.44), 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const roadTop = vh * 0.54;
    ctx.fillStyle = pal.asphalt;
    ctx.beginPath();
    ctx.moveTo(0, roadTop + 30);
    ctx.quadraticCurveTo(vw * 0.5, roadTop - 22, vw, roadTop + 14);
    ctx.lineTo(vw, vh); ctx.lineTo(0, vh); ctx.closePath(); ctx.fill();
    this.drawCurvedKerb(ctx, vw, roadTop + 30, 30);

    const wallY = horizon + vh * 0.14;
    if (variant === 2) {
      const hitT = clamp01((t - 1.12) / 0.35);
      const wallFlex = t >= 1.12 ? Math.sin(hitT * Math.PI) * (1 - hitT * 0.5) * 14 : 0;
      this.drawBarrierWall(ctx, vw, wallY, isStreet, vw * 0.55, wallFlex, pal);
    }
    this.drawMarshal(ctx, vw * 0.85, wallY - 8, timeSec, '#ffd43b', t > 0.75);

    const sc = Math.min(1.22, vw / 275);
    let carX, carY, carRot, wingOff = false, wheelOff = false, wheelSpin = t * 24;

    if (variant === 0) {
      // v0: Oversteer Snap 360° Spin & Rejoin!
      if (t < 0.85) {
        const p = easeOutCubic(t / 0.85);
        carX = lerp(vw * 0.14, vw * 0.44, p);
        carY = lerp(vh * 0.70, vh * 0.60, p);
        carRot = lerp(-0.1, -0.35, p);
      } else if (t < 2.35) {
        const p = easeOutCubic((t - 0.85) / 1.50);
        carX = lerp(vw * 0.44, vw * 0.56, p);
        carY = lerp(vh * 0.60, vh * 0.38, Math.sin(p * Math.PI * 0.72));
        carRot = -0.35 - p * Math.PI * 2;
        if (Math.random() < 0.9) this.emitDustOrSmoke(carX, carY + 10, carY < roadTop);
      } else {
        const p = easeInOutQuad((t - 2.35) / 1.45);
        carX = lerp(vw * 0.56, vw * 0.85, p);
        carY = lerp(vh * 0.42, vh * 0.66, p);
        carRot = 0.14;
      }
      if (t < 2.3 && this.skidMarks.length < 65) this.skidMarks.push({ x: carX, y: carY + 10, inGravel: carY < roadTop + 8 });
    } else if (variant === 1) {
      // v1: Heavy Front Lock-Up -> Straight Understeer Buried in Gravel Trap!
      const p = easeOutCubic(Math.min(1, t / 1.65));
      carX = lerp(vw * 0.14, vw * 0.60, p);
      carY = lerp(vh * 0.74, wallY + 42, p);
      carRot = lerp(-0.48, -0.38, p);
      wheelSpin = 0; // Locked front tyres!
      if (t < 0.95 && Math.random() < 0.92) {
        this.spawnParticle({
          x: carX + 26 * sc, y: carY + 6, vx: -40, vy: -30 - Math.random() * 25,
          size: 8, grow: 18, color: 'rgba(248, 250, 252, 0.9)', life: 0.65
        });
      } else if (t < 1.75 && Math.random() < 0.9) {
        this.emitDustOrSmoke(carX, carY + 12, true);
      }
      if (t < 1.7 && this.skidMarks.length < 65) this.skidMarks.push({ x: carX, y: carY + 10, inGravel: carY < roadTop + 8 });
    } else {
      // v2: High-Speed Snap Oversteer Slamming Into Tyre/Street Barrier!
      const impactX = vw * 0.55;
      const impactY = wallY + 32;
      if (t < 1.12) {
        const p = easeOutCubic(t / 1.12);
        carX = lerp(vw * 0.08, impactX, p);
        carY = lerp(vh * 0.72, impactY, p);
        carRot = lerp(-0.35, -2.15, easeInOutQuad(t / 1.12));
        if (this.skidMarks.length < 55) this.skidMarks.push({ x: carX, y: carY + 10, inGravel: carY < roadTop + 10 });
        if (Math.random() < 0.85) this.emitDustOrSmoke(carX, carY + 12, carY < roadTop + 10);
      } else {
        const reb = clamp01((t - 1.12) / 0.45);
        const bounce = Math.sin(reb * Math.PI) * 14 * (1 - reb * 0.4);
        carX = impactX - bounce * 0.6 - easeOutCubic(reb) * 8;
        carY = impactY + bounce * 0.9 + easeOutCubic(reb) * 12;
        carRot = -2.15 + easeOutCubic(reb) * 0.35;
        wingOff = true; wheelOff = true;
        if (!this.impactTriggered) {
          this.impactTriggered = true;
          this.spawnDebris({ x: impactX + 16, y: impactY - 4, vx: 95, vy: -145, vrot: 9, w: 22, h: 9, color: car.colors.primary, shape: 'wing', groundY: impactY + 48 });
          this.spawnDebris({ x: impactX - 8, y: impactY + 6, vx: -115, vy: -165, vrot: -11, w: 16, h: 16, color: '#111827', shape: 'wheel', tyreColor: (TYRE_SPECS[car.tyre] || TYRE_SPECS.M).color, groundY: impactY + 64 });
          this.emitImpactSparksAndSmoke(impactX, impactY, 30);
        }
        if (Math.random() < 0.65) {
          this.spawnParticle({ x: carX, y: carY - 4, vx: 14, vy: -42, size: 9, grow: 16, color: 'rgba(71,85,105,0.72)', life: 1.0 });
        }
      }
    }

    this.drawSkidMarks(ctx);
    this.drawChibiF1CloseUp(ctx, carX, carY, carRot, car, {
      scale: sc, wheelSpin, frontWingOff: wingOff, missingFLWheel: wheelOff,
      driverMood: t > 0.9 ? 'angry' : 'shock', showCodeTag: true
    });

    if (variant === 2 && t >= 1.12 && t < 1.50) {
      const k = (t - 1.12) / 0.38;
      this.drawComicImpactBurst(ctx, vw * 0.55, wallY + 24, 52 * (0.65 + k * 0.6), 1 - k, 'CRASH!');
    }
    if (t >= 1.35) {
      const txt = variant === 0 ? '🌀 轉向過度 360° 旋轉救回！' : variant === 1 ? '💨 前輪鎖死深陷砂石緩衝區！' : '🧱 高速失控猛撞護牆！';
      this.drawBroadcastCallout(ctx, vw * 0.5, horizon + 18, txt, variant === 2 ? '#ff1e3c' : '#ffd43b', variant === 2 ? '#ffffff' : '#090c12');
    }
  }

  // =========================================================================
  // 2A. 爆胎 (PUNCTURE / BLOWOUT) — 3 Variants:
  //     v0: 直道高速瞬爆撞牆(巴庫式) | v1: 輾壓碎片爆胎底板火花跛行 | v2: 路肩震裂胎皮橫飛打滑
  // =========================================================================
  renderPunctureScene(ctx, vw, vh, inc, variant, t, dt, timeSec) {
    const pal = this.palette;
    const car = inc.car1 || DEFAULT_CAR3;
    const horizon = vh * 0.24;
    this.drawScenicBackdrop(ctx, vw, vh, horizon, pal);
    ctx.fillStyle = pal.grassA;
    ctx.fillRect(0, horizon, vw, vh - horizon);

    const roadTop = vh * 0.40;
    const roadBot = vh * 0.88;
    const scroll = t < 0.95 ? t * 460 : (0.95 * 460 + (t - 0.95) * (variant === 0 ? 120 : 185));
    this.drawStraightRoadWithKerbs(ctx, vw, roadTop, roadBot, pal, scroll, false);
    if (variant === 0) this.drawBarrierWall(ctx, vw, roadTop - 10, true, vw * 0.68, t > 1.75 ? 10 : 0, pal);

    // For v1: sparkling carbon debris lying on track before car runs over it!
    if (variant === 1 && t < 0.95) {
      const dx = lerp(vw * 0.92, vw * 0.52, t / 0.95);
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#ffd43b';
      ctx.lineWidth = 1.6;
      ctx.fillRect(dx - 8, (roadTop + roadBot) * 0.54, 14, 7);
      ctx.strokeRect(dx - 8, (roadTop + roadBot) * 0.54, 14, 7);
    }

    const sc = Math.min(1.30, vw / 260);
    const popped = t >= 0.95;
    let carX = vw * 0.50;
    let carY = (roadTop + roadBot) * 0.54;
    let carRot = 0;

    if (popped) {
      if (!this.impactTriggered) {
        this.impactTriggered = true;
        for (let i = 0; i < 14; i++) {
          this.spawnDebris({
            x: carX + (variant === 0 ? -28 : 30) * sc, y: carY + 8,
            vx: -130 - Math.random() * 140, vy: -90 - Math.random() * 130,
            vrot: (Math.random() - 0.5) * 20, w: 11 + Math.random() * 8, h: 4 + Math.random() * 3,
            color: '#111827', shape: 'rubber', groundY: roadBot - 8
          });
        }
      }
      if (variant === 0) {
        // v0: Baku-style high-speed straight rear blowout snapping straight into concrete wall!
        const p = easeOutCubic((t - 0.95) / 1.1);
        carX = lerp(vw * 0.46, vw * 0.68, p);
        carY = lerp((roadTop + roadBot) * 0.54, roadTop + 14, p);
        carRot = lerp(0, -1.65, p);
      } else if (variant === 2) {
        // v2: Kerb blow-out violent fishtail wobble across road!
        const w = (t - 0.95);
        carX = vw * 0.50 + Math.sin(w * 4) * 14;
        carY = (roadTop + roadBot) * 0.54 + Math.sin(w * 7) * 18;
        carRot = Math.sin(w * 8) * 0.34;
      } else {
        // v1: Limping straight with massive titanium floor spark shower!
        carY += Math.sin(t * 26) * 3.5 + 6;
        carRot = 0.07 + Math.sin(t * 20) * 0.04;
      }

      // Continuous titanium sparks!
      for (let i = 0; i < 3; i++) {
        this.spawnParticle({
          x: carX + (variant === 0 ? -24 : 26) * sc, y: carY + 14 * sc,
          vx: -170 - Math.random() * 120, vy: -25 - Math.random() * 70,
          size: 3.5, grow: -2, gravity: 260,
          color: Math.random() < 0.55 ? '#ffd43b' : '#ff6b00', life: 0.35, isSpark: true
        });
      }
    }

    this.drawChibiF1CloseUp(ctx, carX, carY, carRot, car, {
      scale: sc, wheelSpin: scroll * 0.08,
      puncturedFront: popped && variant !== 0,
      frontWingOff: variant === 0 && t > 1.8,
      driverMood: popped ? 'shock' : 'focus', showCodeTag: true
    });

    if (t >= 0.95 && t < 1.38) {
      const k = (t - 0.95) / 0.43;
      this.drawComicImpactBurst(ctx, carX + (variant === 0 ? -24 : 30) * sc, carY + 6, 46 * (0.65 + k * 0.5), 1 - k, 'BLOWOUT!');
    }
    if (t >= 1.45) {
      const txt = variant === 0 ? '💥 直道爆胎失控猛撞護牆！' : variant === 1 ? '🛞 輾壓碳纖碎片爆胎・底板刮出火花！' : '🛞 路肩震裂胎皮橫飛！';
      this.drawBroadcastCallout(ctx, vw * 0.5, horizon + 20, txt, '#ff1e3c', '#ffffff');
    }
  }

  // =========================================================================
  // 2B. 懸吊或轉向系統斷裂 (SUSPENSION / STEERING FAILURE) — 3 Variants:
  //     v0: 路肩震斷前懸吊輪胎內折 | v1: 轉向柱斷裂直衝護牆 | v2: 後懸吊斷裂塌陷打滑
  // =========================================================================
  renderSuspensionFailScene(ctx, vw, vh, inc, variant, t, dt, timeSec) {
    const pal = this.palette;
    const car = inc.car1 || DEFAULT_CAR2;
    const horizon = vh * 0.24;
    this.drawScenicBackdrop(ctx, vw, vh, horizon, pal);
    ctx.fillStyle = pal.gravel;
    ctx.fillRect(0, horizon, vw, vh - horizon);

    const roadTop = vh * 0.44;
    const roadBot = vh * 0.88;
    this.drawSweepingCornerRoad(ctx, vw, roadTop, roadBot, pal, t < 0.95 ? t * 300 : 285);
    const wallY = horizon + vh * 0.13;
    this.drawBarrierWall(ctx, vw, wallY, variant === 1, vw * 0.62, variant === 1 && t > 1.65 ? 12 : 0, pal);

    const sc = Math.min(1.22, vw / 275);
    const snapped = t >= 0.95;
    let carX, carY, carRot, wingOff = false, wheelOff = false;

    if (!snapped) {
      const p = easeOutCubic(t / 0.95);
      carX = lerp(vw * 0.14, vw * 0.44, p);
      carY = lerp(roadBot - 36, (roadTop + roadBot) * 0.52, p);
      carRot = variant === 1 ? -0.22 : -0.06;
    } else {
      const pe = easeOutCubic((t - 0.95) / 1.8);
      if (!this.impactTriggered) {
        this.impactTriggered = true;
        // Snapped carbon wishbone arms flying off!
        for (let i = 0; i < 6; i++) {
          this.spawnDebris({
            x: vw * 0.46, y: (roadTop + roadBot) * 0.52,
            vx: -70 + (Math.random() - 0.5) * 180, vy: -110 - Math.random() * 110,
            vrot: (Math.random() - 0.5) * 18, w: 15, h: 3, color: '#334155', shape: 'shard', groundY: roadBot - 14
          });
        }
        this.emitImpactSparksAndSmoke(vw * 0.48, (roadTop + roadBot) * 0.52, 22);
      }

      if (variant === 0) {
        // v0: Front wishbone snaps on kerb -> front wheel collapses & car drags sparks off into gravel!
        carX = lerp(vw * 0.44, vw * 0.66, pe);
        carY = lerp((roadTop + roadBot) * 0.52, roadTop + 6, pe);
        carRot = lerp(-0.06, -0.35, pe);
        wheelOff = true;
      } else if (variant === 1) {
        // v1: Steering column fails -> wheels locked straight, car plows directly into barrier!
        const hitP = easeOutCubic((t - 0.95) / 0.85);
        carX = lerp(vw * 0.44, vw * 0.62, hitP);
        carY = lerp((roadTop + roadBot) * 0.52, wallY + 30, hitP);
        carRot = -0.35;
        wingOff = t > 1.65;
      } else {
        // v2: Rear pushrod snaps -> rear drops showering sparks & car spins off!
        carX = lerp(vw * 0.44, vw * 0.56, pe);
        carY = lerp((roadTop + roadBot) * 0.52, roadTop + 8, pe);
        carRot = lerp(-0.06, -2.1, pe);
      }

      if (Math.random() < 0.85) {
        this.spawnParticle({
          x: carX + (variant === 2 ? -24 : 24) * sc, y: carY + 10,
          vx: -120 - Math.random() * 70, vy: -25 - Math.random() * 45,
          size: 3.5, grow: -2, gravity: 240, color: '#ffd43b', life: 0.35, isSpark: true
        });
      }
    }

    this.drawChibiF1CloseUp(ctx, carX, carY, carRot, car, {
      scale: sc, wheelSpin: snapped ? 4 : t * 28,
      missingFLWheel: wheelOff, frontWingOff: wingOff,
      brokenSuspension: snapped && variant === 0,
      driverMood: snapped ? 'shock' : 'focus', showCodeTag: true
    });

    if (t >= 0.95 && t < 1.38) {
      const k = (t - 0.95) / 0.43;
      this.drawComicImpactBurst(ctx, vw * 0.48, (roadTop + roadBot) * 0.50, 48 * (0.65 + k * 0.5), 1 - k, 'SNAP!');
    }
    if (t >= 1.40) {
      const txt = variant === 0 ? '🔧 高路肩震斷前懸吊支臂！' : variant === 1 ? '⚠️ 轉向系統斷裂・無法轉向撞牆！' : '🔧 後懸吊支臂斷裂・車尾塌陷打滑！';
      this.drawBroadcastCallout(ctx, vw * 0.5, horizon + 18, txt, '#ff1e3c', '#ffffff');
    }
  }

  // =========================================================================
  // 2C. 煞車失效與動力單元起火 (BRAKE / ENGINE FIRE) — 3 Variants:
  //     v0: 引擎爆缸白煙＋火焰 | v1: 煞車碟盤紅熱碎裂失煞衝泡棉牆 | v2: 撞牆漏油烈焰驚險逃生
  // =========================================================================
  renderBrakeEngineFireScene(ctx, vw, vh, inc, variant, t, dt, timeSec) {
    const pal = this.palette;
    const car = inc.car1 || DEFAULT_CAR2;
    const horizon = vh * 0.25;
    this.drawScenicBackdrop(ctx, vw, vh, horizon, pal);
    ctx.fillStyle = pal.grassA;
    ctx.fillRect(0, horizon, vw, vh - horizon);

    const roadTop = vh * 0.44;
    const roadBot = vh * 0.86;
    const speedScroll = t < 0.90 ? t * 480 : (0.90 * 480 + easeOutCubic((t - 0.90) / 2.4) * 220);
    this.drawStraightRoadWithKerbs(ctx, vw, roadTop, roadBot, pal, speedScroll, false);

    // 100m Braking Board
    const bx = vw * 0.72;
    ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#090c12'; ctx.lineWidth = 2;
    ctx.fillRect(bx, roadTop - 30, 34, 20); ctx.strokeRect(bx, roadTop - 30, 34, 20);
    ctx.fillStyle = '#090c12'; ctx.font = '900 10px monospace'; ctx.textAlign = 'center';
    ctx.fillText('100m', bx + 17, roadTop - 16);

    if (variant === 2) {
      this.drawBarrierWall(ctx, vw, roadTop - 8, true, vw * 0.58, t > 0.95 ? 12 : 0, pal);
    }

    const sc = Math.min(1.22, vw / 275);
    let carX = vw * 0.50, carY = (roadTop + roadBot) * 0.50, carRot = 0;

    if (variant === 0) {
      // v0: Classic Power Unit Explosion + Oil Smoke + Fire Marshal!
      if (t < 0.90) {
        carX = lerp(vw * 0.26, vw * 0.50, easeOutCubic(t / 0.90));
      } else {
        const p = easeOutCubic((t - 0.90) / 2.4);
        carX = lerp(vw * 0.50, vw * 0.58, p);
        carY = lerp((roadTop + roadBot) * 0.50, roadTop - 8, p);
        carRot = lerp(0, -0.22, Math.sin(clamp01((t - 0.90) / 1.6) * Math.PI));
        if (!this.impactTriggered) {
          this.impactTriggered = true;
          this.emitFireExplosion(carX - 28 * sc, carY - 4, 28);
        }
        this.emitOngoingEngineFire(carX - 28 * sc, carY - 6, lerp(-140, -14, p));
      }
      if (t > 1.35) this.drawFireMarshal(ctx, lerp(vw * 0.92, carX + 54, easeOutCubic((t - 1.35) / 1.8)), roadTop - 16, timeSec);
    } else if (variant === 1) {
      // v1: Overheated Glowing Red Brake Discs Exploding -> Blasting Through Escape Foam Blocks!
      const p = easeOutCubic(Math.min(1, t / 2.2));
      carX = lerp(vw * 0.16, vw * 0.78, p);
      carY = lerp((roadTop + roadBot) * 0.52, roadTop + 2, Math.max(0, (t - 0.95) / 1.6));
      carRot = t > 0.95 ? -0.18 : 0;
      if (t < 0.95) {
        // Glowing molten red front brake glow!
        ctx.save();
        ctx.fillStyle = 'rgba(255, 45, 0, 0.75)';
        ctx.beginPath(); ctx.arc(carX + 28 * sc, carY + 10, 14, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (!this.impactTriggered) {
        this.impactTriggered = true;
        for (let i = 0; i < 12; i++) {
          this.spawnDebris({
            x: carX + 32 * sc, y: carY,
            vx: 60 + Math.random() * 140, vy: -90 - Math.random() * 130,
            vrot: (Math.random() - 0.5) * 14, w: 14, h: 10, color: i % 2 === 0 ? '#f8fafc' : '#ff1e3c',
            shape: 'foam', groundY: roadBot - 16
          });
        }
        this.emitFireExplosion(carX + 28 * sc, carY + 6, 26);
      }
      if (t >= 0.95 && Math.random() < 0.8) {
        this.spawnParticle({
          x: carX + 26 * sc, y: carY + 6, vx: -110, vy: -35,
          size: 6, grow: 12, color: Math.random() < 0.5 ? '#ff5400' : 'rgba(203,213,225,0.8)', life: 0.6
        });
      }
    } else {
      // v2: Barrier Fireball + Dramatic Driver Safe Escape (Grosjean style, safe comic tone!)
      if (t < 0.95) {
        const p = easeOutCubic(t / 0.95);
        carX = lerp(vw * 0.14, vw * 0.56, p);
        carY = lerp(roadBot - 24, roadTop + 14, p);
        carRot = lerp(-0.2, -0.8, p);
      } else {
        carX = vw * 0.56;
        carY = roadTop + 14;
        carRot = -0.8;
        if (!this.impactTriggered) {
          this.impactTriggered = true;
          this.emitFireExplosion(carX, carY - 6, 40);
        }
        // Bright dramatic flames + black smoke
        this.emitOngoingEngineFire(carX, carY - 8, 10);
        // Driver leaps safely clear after 1.7s & Fire Marshal rushes in!
        if (t > 1.55) {
          const escP = easeOutCubic((t - 1.55) / 1.2);
          const dx = lerp(carX, vw * 0.30, escP);
          const dy = lerp(carY, roadBot - 26, escP) - Math.sin(escP * Math.PI) * 28;
          this.drawEscapingDriver(ctx, dx, dy, car.colors.primary, car.helmet);
          this.drawFireMarshal(ctx, lerp(vw * 0.92, carX + 44, escP), roadTop + 26, timeSec);
        }
      }
    }

    this.drawChibiF1CloseUp(ctx, carX, carY, carRot, car, {
      scale: sc, wheelSpin: t < 0.95 ? t * 36 : 8,
      engineOnFire: t >= 0.95, frontWingOff: variant === 2 && t >= 0.95,
      driverMood: t >= 0.95 ? 'angry' : 'focus', showCodeTag: true
    });

    if (t >= 0.92 && t < 1.35) {
      const k = (t - 0.92) / 0.43;
      this.drawComicImpactBurst(ctx, carX + (variant === 1 ? 26 : -20) * sc, carY - 8, 48 * (0.65 + k * 0.5), 1 - k, variant === 1 ? 'NO BRAKES!' : 'FIRE!');
    }
    if (t >= 1.45) {
      const txt = variant === 0 ? '🔥 引擎過熱爆缸・動力單元起火！'
        : variant === 1 ? '🔥 煞車碟盤碎裂・衝穿緩衝泡棉牆！'
          : '🔥 漏油起火驚魂・車手迅速跳車平安無事！';
      this.drawBroadcastCallout(ctx, vw * 0.5, horizon + 18, txt, '#ff5400', '#ffffff');
    }
  }

  // =========================================================================
  // 3A. 水漂效應 (AQUAPLANING) — 3 Variants:
  //     v0: 積水河道單車滑水 | v1: 暴雨雙車同步水漂漂移 | v2: 水漂衝撞輪胎護牆
  // =========================================================================
  renderAquaplaningScene(ctx, vw, vh, inc, variant, t, dt, timeSec) {
    const pal = this.palette;
    const c1 = inc.car1 || DEFAULT_CAR1;
    const c2 = inc.car2 || DEFAULT_CAR2;
    const horizon = vh * 0.24;

    // Stormy dark rain sky
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#0f172a'); sky.addColorStop(1, '#334155');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, vw, horizon + 4);
    ctx.fillStyle = '#254a2b'; ctx.fillRect(0, horizon, vw, vh - horizon);

    const roadTop = vh * 0.42;
    const roadBot = vh * 0.86;
    this.drawStraightRoadWithKerbs(ctx, vw, roadTop, roadBot, { ...pal, asphalt: '#253042' }, t * 220, false);

    // Standing Water River Puddle gleaming right across the track!
    ctx.save();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.36)';
    ctx.beginPath();
    ctx.ellipse(vw * 0.50, (roadTop + roadBot) * 0.52, vw * 0.28, (roadBot - roadTop) * 0.44, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    if (variant === 2) {
      this.drawBarrierWall(ctx, vw, roadTop - 12, false, vw * 0.62, t > 1.15 ? 12 : 0, pal);
    }

    const sc = Math.min(1.14, vw / 295);
    const emitWaterPlume = (x, y) => {
      for (let i = 0; i < 2; i++) {
        this.spawnParticle({
          x: x + (Math.random() - 0.5) * 28, y: y + 10,
          vx: -80 + (Math.random() - 0.5) * 90, vy: -45 - Math.random() * 65,
          size: 8 + Math.random() * 5, grow: 18, gravity: 140,
          color: 'rgba(186, 230, 253, 0.78)', life: 0.65
        });
      }
    };

    if (variant === 0) {
      // v0: Solo Aquaplaning Sideways Like a Speedboat!
      const p = easeOutCubic(Math.min(1, t / 2.6));
      const x = lerp(vw * 0.14, vw * 0.76, p);
      const y = (roadTop + roadBot) * 0.52 - Math.sin(p * Math.PI) * 58;
      const r = -0.85 * Math.sin(p * Math.PI * 1.4);
      emitWaterPlume(x, y);
      this.drawChibiF1CloseUp(ctx, x, y, r, c1, { scale: sc, wheelSpin: 12, driverMood: 'shock', showCodeTag: true });
    } else if (variant === 1) {
      // v1: Tandem Double-Car Synchronized Aquaplane Drift!
      const p = easeOutCubic(Math.min(1, t / 2.6));
      const x1 = lerp(vw * 0.18, vw * 0.78, p), y1 = roadTop + 34 + Math.sin(p * Math.PI) * 26;
      const x2 = lerp(vw * 0.08, vw * 0.62, p), y2 = roadBot - 38 - Math.sin(p * Math.PI) * 22;
      emitWaterPlume(x1, y1); emitWaterPlume(x2, y2);
      this.drawChibiF1CloseUp(ctx, x1, y1, -0.75 * Math.sin(p * Math.PI), c1, { scale: sc * 0.94, wheelSpin: 10, driverMood: 'shock', showCodeTag: true });
      this.drawChibiF1CloseUp(ctx, x2, y2, 0.7 * Math.sin(p * Math.PI), c2, { scale: sc * 0.94, wheelSpin: 10, driverMood: 'shock', showCodeTag: true });
    } else {
      // v2: Aquaplane Straight Into Tyre Barrier!
      const p = easeOutCubic(Math.min(1, t / 1.15));
      const x = lerp(vw * 0.14, vw * 0.62, p);
      const y = lerp(roadBot - 32, roadTop + 14, p);
      const r = lerp(-0.25, -1.75, p);
      if (t < 1.4) emitWaterPlume(x, y);
      if (t >= 1.15 && !this.impactTriggered) {
        this.impactTriggered = true;
        this.emitImpactSparksAndSmoke(x, y, 24);
      }
      this.drawChibiF1CloseUp(ctx, x, y, r, c1, { scale: sc, wheelSpin: 6, frontWingOff: t >= 1.15, driverMood: 'angry', showCodeTag: true });
    }

    this.drawBroadcastCallout(
      ctx, vw * 0.5, horizon + 18,
      variant === 0 ? '🌊 積水河道打水漂・轉向完全失效！' : variant === 1 ? '🌊 暴雨雙車同步水漂驚險漂移！' : '🌊 嚴重水漂直衝輪胎護牆！',
      '#0284c7', '#ffffff'
    );
  }

  // =========================================================================
  // 3B. 視線受阻 (LOW VISIBILITY / SPRAY) — 3 Variants:
  //     v0: 濃密水霧盲撞慢車 | v1: 雨霧急閃吊車救援區 | v2: 雨幕迷失100m煞車點衝出
  // =========================================================================
  renderLowVisibilityScene(ctx, vw, vh, inc, variant, t, dt, timeSec) {
    const pal = this.palette;
    const c1 = inc.car1 || DEFAULT_CAR1;
    const c2 = inc.car2 || DEFAULT_CAR4;
    const horizon = vh * 0.24;

    ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, vw, horizon);
    ctx.fillStyle = '#253c2c'; ctx.fillRect(0, horizon, vw, vh - horizon);
    const roadTop = vh * 0.42;
    const roadBot = vh * 0.86;
    const midY = (roadTop + roadBot) * 0.5;
    this.drawStraightRoadWithKerbs(ctx, vw, roadTop, roadBot, { ...pal, asphalt: '#283244' }, t * 280, false);

    const sc = Math.min(1.12, vw / 300);

    if (variant === 0) {
      // v0: Dense Spray Wall + Pulsing Red Rain Tail-Light -> Blind Rear Clip!
      const p = easeOutCubic(Math.min(1, t / 1.25));
      const xSlow = vw * 0.66, ySlow = midY;
      const xFast = lerp(vw * 0.10, vw * 0.54, p), yFast = t > 1.15 ? midY + 26 * easeOutCubic((t - 1.15) / 1.2) : midY;
      // Pulsing bright FIA red rain light behind slow car!
      const blink = Math.floor(timeSec * 8) % 2 === 0;
      if (blink) {
        ctx.fillStyle = 'rgba(255, 30, 60, 0.55)';
        ctx.beginPath(); ctx.arc(xSlow - 38 * sc, ySlow, 16, 0, Math.PI * 2); ctx.fill();
      }
      this.drawChibiF1CloseUp(ctx, xSlow, ySlow, 0, c2, { scale: sc, wheelSpin: t * 18, showCodeTag: true });
      this.drawChibiF1CloseUp(ctx, xFast, yFast, t > 1.15 ? 0.35 : 0, c1, { scale: sc, wheelSpin: t * 30, frontWingOff: t > 1.15, driverMood: 'shock', showCodeTag: true });
    } else if (variant === 1) {
      // v1: Blinding Spray -> Last-Second Swerve Around Flashing Recovery Crane Zone!
      // Yellow-black recovery tractor crane parked safely off-track with amber strobe!
      const cx = vw * 0.72, cy = roadTop + 8;
      ctx.fillStyle = '#eab308'; ctx.strokeStyle = '#090c12'; ctx.lineWidth = 2;
      roundRect(ctx, cx - 26, cy - 22, 52, 24, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = Math.floor(timeSec * 8) % 2 === 0 ? '#ffd43b' : '#ff5400';
      ctx.beginPath(); ctx.arc(cx, cy - 26, 6, 0, Math.PI * 2); ctx.fill();

      const p = easeOutCubic(Math.min(1, t / 2.4));
      const x = lerp(vw * 0.10, vw * 0.76, p);
      const swerve = t > 0.9 ? Math.sin(clamp01((t - 0.9) / 1.2) * Math.PI) * 52 : 0;
      this.drawChibiF1CloseUp(ctx, x, roadTop + 30 + swerve, swerve > 5 ? 0.32 : 0, c1, { scale: sc, wheelSpin: t * 24, driverMood: 'shock', showCodeTag: true });
    } else {
      // v2: Missed 100m Braking Board in Fog -> Sliding Deep Into Wet Runoff!
      const p = easeOutCubic(Math.min(1, t / 2.2));
      const x = lerp(vw * 0.14, vw * 0.72, p);
      const y = lerp(midY, roadTop - 16, clamp01((t - 0.8) / 1.5));
      this.drawChibiF1CloseUp(ctx, x, y, t > 0.8 ? -0.45 : 0, c1, { scale: sc, wheelSpin: 4, driverMood: 'shock', showCodeTag: true });
    }

    // Heavy Rolling White Mist / Spray Veil over the whole scene!
    const fogGrad = ctx.createLinearGradient(0, roadTop - 20, vw, roadBot + 20);
    fogGrad.addColorStop(0, 'rgba(203, 213, 225, 0.42)');
    fogGrad.addColorStop(0.5, 'rgba(226, 232, 240, 0.24)');
    fogGrad.addColorStop(1, 'rgba(203, 213, 225, 0.46)');
    ctx.fillStyle = fogGrad;
    ctx.fillRect(0, horizon, vw, vh - horizon);

    this.drawBroadcastCallout(
      ctx, vw * 0.5, horizon + 18,
      variant === 0 ? '🌫️ 巨型水霧視線為零・險象環生！' : variant === 1 ? '🚧 雨霧低能見度・急閃救援吊車區！' : '🌫️ 雨幕遮蔽煞車點・衝入濕地緩衝區！',
      '#475569', '#ffffff'
    );
  }

  // =========================================================================
  // 3C. 外物入侵賽道 (TRACK INTRUSION) — 3 Variants:
  //     v0: 野生大蜥蜴/土撥鼠橫越賽道 | v1: 馬修撿碎片驚險閃避 | v2: 異物布條飄落急煞繞道
  // =========================================================================
  renderTrackIntrusionScene(ctx, vw, vh, inc, variant, t, dt, timeSec) {
    const pal = this.palette;
    const car = inc.car1 || DEFAULT_CAR3;
    const horizon = vh * 0.24;
    this.drawScenicBackdrop(ctx, vw, vh, horizon, pal);
    ctx.fillStyle = pal.grassA; ctx.fillRect(0, horizon, vw, vh - horizon);

    const roadTop = vh * 0.42;
    const roadBot = vh * 0.86;
    const midY = (roadTop + roadBot) * 0.52;
    this.drawStraightRoadWithKerbs(ctx, vw, roadTop, roadBot, pal, t * 240, false);

    const sc = Math.min(1.16, vw / 290);
    const obsX = vw * 0.58;

    if (variant === 0) {
      // v0: Cute Q-Chibi Giant Monitor Lizard (Singapore!) / Groundhog (Canada!) scurrying across asphalt!
      const animalY = lerp(roadTop + 10, roadBot - 16, easeInOutQuad(Math.min(1, t / 2.6)));
      const isLizard = this.biomeId === 'night' || this.biomeId === 'desert';
      this.drawChibiAnimal(ctx, obsX, animalY, isLizard, timeSec);
    } else if (variant === 1) {
      // v1: Marshal dashing onto track to pick up a wing shard & sprinting back to barrier!
      const mY = t < 1.2 ? lerp(roadTop - 10, midY - 6, easeOutCubic(t / 1.2)) : lerp(midY - 6, roadTop - 16, easeOutCubic((t - 1.2) / 1.2));
      this.drawMarshal(ctx, obsX, mY, timeSec, '#ffd43b', true);
    } else {
      // v2: Large blown-in sponsor banner / debris tumbling across racing line!
      ctx.save();
      ctx.translate(obsX + Math.sin(t * 5) * 14, midY - 6 + Math.cos(t * 4) * 8);
      ctx.rotate(Math.sin(t * 4) * 0.4);
      ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#090c12'; ctx.lineWidth = 2;
      roundRect(ctx, -20, -10, 40, 20, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#090c12'; ctx.font = '900 9px monospace'; ctx.textAlign = 'center';
      ctx.fillText('⚠️ DEBRIS', 0, 3);
      ctx.restore();
    }

    // F1 Car slams brakes & dramatically swerves around the intruder!
    const p = easeOutCubic(Math.min(1, t / 2.5));
    const carX = lerp(vw * 0.10, vw * 0.86, p);
    const swerve = Math.sin(clamp01((t - 0.55) / 1.25) * Math.PI) * 44;
    const carY = midY + swerve;
    const carRot = swerve > 6 ? (t < 1.15 ? 0.32 : -0.26) : 0;

    if (t > 0.55 && t < 1.25 && Math.random() < 0.78) {
      this.spawnParticle({
        x: carX + 22 * sc, y: carY + 8, vx: -50, vy: -22, size: 7, grow: 14,
        color: 'rgba(248,250,252,0.82)', life: 0.5
      });
    }

    this.drawChibiF1CloseUp(ctx, carX, carY, carRot, car, {
      scale: sc, wheelSpin: t * 24, driverMood: swerve > 8 ? 'shock' : 'focus', showCodeTag: true
    });

    const txt = variant === 0 ? '🦎 野生動物闖入賽道・車手緊急閃避！'
      : variant === 1 ? '🏃 工作人員拾碎片驚險閃避！'
        : '🚧 大型異物飄落賽道・急煞繞行！';
    this.drawBroadcastCallout(ctx, vw * 0.5, horizon + 18, txt, '#ffd43b', '#090c12');
  }

  // =========================================================================
  // 4A. 不安全放車 (UNSAFE RELEASE) — 3 Variants:
  //     v0: 過早放行擦撞快車道對手 | v1: 急煞鎖死險追尾 | v2: 爭搶出口刮飛前翼端板
  // =========================================================================
  renderUnsafeReleaseScene(ctx, vw, vh, inc, variant, t, dt, timeSec) {
    const c1 = inc.car1 || DEFAULT_CAR1; // Released car
    const c2 = inc.car2 || DEFAULT_CAR4; // Fast-lane rival
    const garageH = vh * 0.28;

    this.drawPitLaneBackdrop(ctx, vw, vh, garageH, c1.colors.primary);
    const boxX = vw * 0.42;
    const boxY = vh * 0.48;
    const fastY = vh * 0.72;
    const sc = Math.min(1.06, vw / 320);

    // Overhead Pit Light flashes GREEN too early!
    this.drawPitGantry(ctx, vw * 0.5, garageH + 10, Math.min(200, vw * 0.62), t >= 0.35, 2.4, true);

    const p = easeOutCubic(Math.min(1, (t - 0.2) / 1.8));
    const c1x = lerp(boxX, vw * 0.72, p);
    const c1y = lerp(boxY, fastY - 12, easeInOutQuad(clamp01((t - 0.3) / 1.0)));
    const c1r = t > 0.3 && t < 1.25 ? 0.34 : 0.04;

    const c2x = lerp(vw * 0.06, variant === 1 ? vw * 0.48 : vw * 0.66, easeOutCubic(Math.min(1, t / 1.6)));
    const c2y = fastY + (t > 0.95 ? 10 : 0);
    const c2r = variant === 1 && t > 0.85 ? -0.14 : 0;

    if (t >= 0.95 && !this.impactTriggered) {
      this.impactTriggered = true;
      if (variant !== 1) {
        this.emitImpactSparksAndSmoke((c1x + c2x) * 0.5, fastY - 4, 24);
        if (variant === 2) {
          this.spawnDebris({ x: c2x + 30, y: c2y, vx: 130, vy: -120, vrot: 12, w: 16, h: 7, color: c2.colors.primary, shape: 'wing', groundY: fastY + 34 });
        }
      }
    }
    if (variant === 1 && t > 0.75 && t < 1.8 && Math.random() < 0.88) {
      this.spawnParticle({ x: c2x + 24 * sc, y: c2y + 8, vx: -50, vy: -22, size: 8, grow: 16, color: 'rgba(248,250,252,0.88)', life: 0.55 });
    }

    this.drawPitMechanic(ctx, boxX - 28, boxY - 26, c1.colors.primary, 'panic', timeSec);
    this.drawPitMechanic(ctx, boxX + 28, boxY - 26, c1.colors.primary, 'panic', timeSec);

    this.drawChibiF1CloseUp(ctx, c1x, c1y, c1r, c1, { scale: sc, wheelSpin: t * 24, driverMood: 'shock', showCodeTag: true });
    this.drawChibiF1CloseUp(ctx, c2x, c2y, c2r, c2, { scale: sc, wheelSpin: variant === 1 && t > 0.8 ? 0 : t * 26, frontWingOff: variant === 2 && t >= 0.95, driverMood: 'angry', showCodeTag: true });

    if (t >= 1.2) {
      const txt = variant === 0 ? `⚖️ 不安全放車擦撞！${c1.code} FIA +5s`
        : variant === 1 ? `⚖️ 維修道急煞險撞！${c1.code} FIA +5s`
          : `⚖️ 爭搶出口刮斷端板！${c1.code} FIA +5s`;
      this.drawBroadcastCallout(ctx, vw * 0.5, vh * 0.77, txt, '#ffd43b', '#090c12');
    }
  }

  // =========================================================================
  // 4B. 輪胎未鎖緊與維修區起火 (PIT WHEEL / FIRE) — 3 Variants:
  //     v0: 輪胎未鎖緊駛出飛脫 | v1: 氣動扳手卡死/千斤頂大亂 | v2: 維修區煞車/油管起火滅火
  // =========================================================================
  renderPitWheelFireScene(ctx, vw, vh, inc, variant, t, dt, timeSec) {
    const car = inc.car1 || DEFAULT_CAR4;
    const isJackSlip = inc.subKind === 'jack_slip';
    const extraSec = inc.extraSec || 3.8;
    const targetStopSec = +(2.5 + extraSec).toFixed(1);
    const garageH = vh * 0.30;

    this.drawPitLaneBackdrop(ctx, vw, vh, garageH, car.colors.primary);
    const boxX = vw * 0.50;
    const boxY = vh * 0.56;
    const sc = Math.min(1.20, vw / 280);

    const isGreen = variant === 0 ? t >= 0.75 : t >= 2.85;
    const stopTimer = t < 0.45 ? 0 : (isGreen && variant !== 0 ? targetStopSec : Math.min(targetStopSec, ((t - 0.45) / 2.35) * targetStopSec));
    this.drawPitGantry(ctx, boxX, garageH + 10, Math.min(200, vw * 0.62), isGreen, stopTimer, false);

    let carX = boxX, carY = boxY, carRot = 0, wheelSpin = 0, missingWheel = false;

    if (variant === 0) {
      // v0: Loose Wheel Detaches & Bounces Down Pit Lane Right After Release!
      if (t < 0.75) {
        carX = boxX;
      } else {
        const p = easeOutCubic((t - 0.75) / 2.2);
        carX = lerp(boxX, vw * 0.82, p);
        wheelSpin = (t - 0.75) * 28;
        if (t >= 1.25) {
          missingWheel = true;
          carY = boxY + 5;
          carRot = 0.08;
          if (!this.impactTriggered) {
            this.impactTriggered = true;
            this.spawnDebris({
              x: carX + 26 * sc, y: carY - 8, vx: 135, vy: -145, vrot: 14,
              w: 16, h: 16, color: '#111827', shape: 'wheel',
              tyreColor: (TYRE_SPECS[car.tyre] || TYRE_SPECS.M).color, groundY: boxY + 46
            });
          }
          if (Math.random() < 0.75) {
            this.spawnParticle({ x: carX + 26 * sc, y: carY + 12, vx: -85, vy: -22, size: 3.5, grow: -2, gravity: 240, color: '#ffd43b', life: 0.35, isSpark: true });
          }
        }
      }
    } else if (variant === 1) {
      // v1: Classic Jammed Wheel Gun / Jack Slip Chaos!
      if (t < 0.55) {
        carX = lerp(vw * 0.08, boxX, easeOutCubic(t / 0.55));
        wheelSpin = t * 24;
      } else if (t < 2.85) {
        if (isJackSlip && t >= 1.0 && t < 2.2) { carY = boxY + 5; carRot = 0.06; }
        else if (t >= 1.0 && t < 2.65) {
          carX = boxX + Math.sin(t * 55) * 1.8;
          if (Math.random() < 0.75) {
            this.spawnParticle({ x: boxX + 34 * sc, y: boxY - 12 * sc, vx: (Math.random() - 0.5) * 110, vy: -40 - Math.random() * 80, size: 3.5, grow: -2, gravity: 240, color: Math.random() < 0.5 ? '#ff1e3c' : '#ffd43b', life: 0.35, isSpark: true });
          }
        }
      } else {
        carX = lerp(boxX, vw * 1.12, easeInOutQuad((t - 2.85) / 0.95));
        wheelSpin = (t - 2.85) * 42;
      }
    } else {
      // v2: Pit Box Brake / Classic Fuel-Hose Flash Fire + CO2 Extinguisher Cloud!
      if (t < 0.55) {
        carX = lerp(vw * 0.08, boxX, easeOutCubic(t / 0.55));
        wheelSpin = t * 24;
      } else {
        if (t >= 0.85 && t < 2.15) {
          this.emitOngoingEngineFire(boxX - 18 * sc, boxY - 6, 15);
        }
        if (t >= 1.75) {
          // White CO2 Fire Extinguisher Fog blasts out the fire!
          for (let i = 0; i < 2; i++) {
            this.spawnParticle({
              x: boxX - 24 * sc + (Math.random() - 0.5) * 32, y: boxY - 4,
              vx: (Math.random() - 0.5) * 80, vy: -30 - Math.random() * 45,
              size: 11, grow: 22, color: 'rgba(248, 250, 252, 0.88)', life: 0.75
            });
          }
        }
      }
    }

    const jammed = t >= 0.95 && t < 2.7;
    const crewColor = car.colors.primary;
    this.drawPitMechanic(ctx, boxX - 34 * sc, boxY - 30, crewColor, variant === 2 && jammed ? 'panic' : 'ok', timeSec);
    this.drawPitMechanic(ctx, boxX + 32 * sc, boxY - 30, crewColor, jammed ? 'panic' : 'work', timeSec);
    this.drawChibiF1CloseUp(ctx, carX, carY, carRot, car, { scale: sc, wheelSpin, missingFLWheel: missingWheel, engineOnFire: variant === 2 && t >= 0.85 && t < 2.2, driverMood: jammed ? 'angry' : 'focus', showCodeTag: true });
    this.drawPitMechanic(ctx, boxX - 64 * sc, boxY + 6, crewColor, 'work', timeSec);
    this.drawPitMechanic(ctx, boxX + 64 * sc, boxY + 6, crewColor, (isJackSlip && jammed) ? 'panic' : 'work', timeSec);
    this.drawPitMechanic(ctx, boxX - 32 * sc, boxY + 34, crewColor, 'ok', timeSec);
    this.drawPitMechanic(ctx, boxX + 32 * sc, boxY + 34, crewColor, 'ok', timeSec);

    if (t >= 1.0) {
      const txt = variant === 0 ? '🛞 輪胎未鎖緊・駛出維修區直接飛脫！'
        : variant === 2 ? '🔥 維修區起火驚魂・技師緊急噴灑滅火器！'
          : (isJackSlip ? '⚠️ 千斤頂滑落・換胎嚴重延誤！' : '🔧 氣動扳手螺帽卡死・換胎延誤！');
      this.drawBroadcastCallout(ctx, boxX, boxY + 62, txt, '#ff1e3c', '#ffffff');
    }
  }

  // =========================================================================
  // SHARED SCENE & COMIC PRIMITIVES
  // =========================================================================
  emitImpactSparksAndSmoke(x, y, count) {
    for (let i = 0; i < count; i++) {
      this.spawnParticle({
        x: x + (Math.random() - 0.5) * 24, y: y + (Math.random() - 0.5) * 16,
        vx: (Math.random() - 0.5) * 220, vy: -35 - Math.random() * 145,
        size: i % 2 === 0 ? 4.5 : 10, grow: i % 2 === 0 ? -3 : 16,
        gravity: i % 2 === 0 ? 240 : -18,
        color: i % 2 === 0 ? '#ffd43b' : (i % 3 === 0 ? 'rgba(241,245,249,0.85)' : 'rgba(71,85,105,0.78)'),
        life: 0.5 + Math.random() * 0.55, isSpark: i % 2 === 0
      });
    }
  }

  emitFireExplosion(x, y, count) {
    for (let i = 0; i < count; i++) {
      this.spawnParticle({
        x: x + (Math.random() - 0.5) * 18, y: y + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 190, vy: -40 - Math.random() * 120,
        size: i % 2 === 0 ? 12 : 5, grow: i % 2 === 0 ? 18 : -2,
        gravity: i % 2 === 0 ? -25 : 170,
        color: i % 3 === 0 ? '#ffd43b' : (i % 3 === 1 ? '#ff5400' : 'rgba(248,250,252,0.88)'),
        life: 0.65 + Math.random() * 0.45, isSpark: i % 3 === 0
      });
    }
  }

  emitOngoingEngineFire(x, y, windVx) {
    if (Math.random() < 0.9) {
      this.spawnParticle({
        x: x + (Math.random() - 0.5) * 12, y: y + (Math.random() - 0.5) * 8,
        vx: windVx + (Math.random() - 0.5) * 24, vy: -44 - Math.random() * 34,
        size: 10 + Math.random() * 7, grow: 20,
        color: Math.random() < 0.6 ? 'rgba(226,232,240,0.82)' : 'rgba(71,85,105,0.78)', life: 1.05
      });
    }
    if (Math.random() < 0.7) {
      this.spawnParticle({
        x: x + (Math.random() - 0.5) * 10, y: y,
        vx: windVx * 0.4 + (Math.random() - 0.5) * 16, vy: -46 - Math.random() * 30,
        size: 8 + Math.random() * 5, grow: -5,
        color: Math.random() < 0.5 ? '#ff5400' : '#ffd43b', life: 0.42
      });
    }
  }

  emitDustOrSmoke(x, y, inGravel) {
    this.spawnParticle({
      x: x + (Math.random() - 0.5) * 26, y,
      vx: (Math.random() - 0.5) * 65 - 15,
      vy: inGravel ? (-70 - Math.random() * 80) : (-22 - Math.random() * 25),
      size: inGravel ? 4.5 : 9, grow: inGravel ? 1 : 14,
      gravity: inGravel ? 290 : -15,
      color: inGravel ? '#b09162' : 'rgba(235, 240, 246, 0.76)', life: 0.6
    });
  }

  drawStraightRoadWithKerbs(ctx, vw, topY, botY, pal, scroll, gridBoxes) {
    ctx.fillStyle = pal.asphalt;
    ctx.fillRect(0, topY, vw, botY - topY);
    for (let i = -1; i < 14; i++) {
      const kx = ((i * 36 - scroll % 72) + vw + 72) % (vw + 72) - 36;
      ctx.fillStyle = i % 2 === 0 ? '#ef233c' : '#f8fafc';
      ctx.fillRect(kx, topY - 4, 36, 9);
      ctx.fillRect(kx, botY - 5, 36, 9);
    }
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.26)';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([20, 20]);
    ctx.lineDashOffset = scroll % 40;
    ctx.beginPath();
    ctx.moveTo(0, (topY + botY) * 0.5);
    ctx.lineTo(vw, (topY + botY) * 0.5);
    ctx.stroke();
    ctx.restore();
    if (gridBoxes) {
      ctx.strokeStyle = 'rgba(255,255,255,0.32)';
      ctx.lineWidth = 2;
      for (let g = 0; g < 3; g++) {
        ctx.strokeRect(vw * (0.15 + g * 0.22), topY + 24 + (g % 2) * 34, 24, 18);
      }
    }
  }

  drawSweepingCornerRoad(ctx, vw, roadTop, roadBot, pal, scroll) {
    ctx.fillStyle = pal.asphalt;
    ctx.beginPath();
    ctx.moveTo(0, roadTop + 26);
    ctx.quadraticCurveTo(vw * 0.5, roadTop - 20, vw, roadTop + 18);
    ctx.lineTo(vw, roadBot + 16);
    ctx.quadraticCurveTo(vw * 0.5, roadBot - 16, 0, roadBot + 24);
    ctx.closePath();
    ctx.fill();
    this.drawCurvedKerb(ctx, vw, roadTop + 26, 24);
    this.drawCurvedKerb(ctx, vw, roadBot + 24, 22);
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 3;
    ctx.setLineDash([16, 16]);
    ctx.lineDashOffset = scroll % 32;
    ctx.beginPath();
    ctx.moveTo(0, (roadTop + roadBot) * 0.5 + 22);
    ctx.quadraticCurveTo(vw * 0.5, (roadTop + roadBot) * 0.5 - 16, vw, (roadTop + roadBot) * 0.5 + 18);
    ctx.stroke();
    ctx.restore();
  }

  drawCurvedKerb(ctx, vw, baseY, arcH) {
    for (let i = 0; i < 16; i++) {
      const f0 = i / 16, f1 = (i + 1) / 16;
      ctx.strokeStyle = i % 2 === 0 ? '#ef233c' : '#f8fafc';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(f0 * vw, baseY - Math.sin(f0 * Math.PI) * arcH);
      ctx.lineTo(f1 * vw, baseY - Math.sin(f1 * Math.PI) * arcH);
      ctx.stroke();
    }
  }

  drawPitLaneBackdrop(ctx, vw, vh, garageH, teamColor) {
    ctx.fillStyle = '#111827'; ctx.fillRect(0, 0, vw, garageH);
    ctx.fillStyle = teamColor; ctx.fillRect(0, garageH - 12, vw, 12);
    ctx.fillStyle = '#1e293b';
    for (let i = 0; i < 3; i++) {
      const gx = 14 + i * ((vw - 28) / 3);
      ctx.fillRect(gx, 14, (vw - 44) / 3, garageH - 28);
    }
    ctx.fillStyle = '#333b48'; ctx.fillRect(0, garageH, vw, vh - garageH);
    ctx.fillStyle = '#252c37'; ctx.fillRect(0, vh * 0.64, vw, vh * 0.36);
    ctx.strokeStyle = '#ff9f1c'; ctx.lineWidth = 3; ctx.setLineDash([12, 8]);
    ctx.beginPath(); ctx.moveTo(0, vh * 0.64); ctx.lineTo(vw, vh * 0.64); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 3;
    ctx.strokeRect(vw * 0.50 - 76, vh * 0.56 - 32, 152, 64);
  }

  drawPitGantry(ctx, cx, gy, gw, isGreen, stopSec, warnEarly) {
    const gx = cx - gw / 2;
    ctx.save();
    ctx.fillStyle = '#090c12';
    ctx.strokeStyle = warnEarly ? '#ff1e3c' : (isGreen ? '#22e584' : (stopSec > 3.2 ? '#ff1e3c' : '#ffd43b'));
    ctx.lineWidth = 2.4;
    roundRect(ctx, gx, gy, gw, 30, 8);
    ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(gx + 18, gy + 15, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = isGreen ? '#22e584' : '#ff1e3c'; ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '900 11px monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(warnEarly ? 'EARLY GO! ⚠️' : (isGreen ? 'GO! 🟢' : 'HOLD 🔴'), gx + 31, gy + 15);
    ctx.textAlign = 'right';
    ctx.fillStyle = isGreen ? '#22e584' : (stopSec > 3.2 ? '#ff4d6d' : '#ffd43b');
    ctx.font = '900 13px monospace';
    ctx.fillText(`${stopSec.toFixed(1)}s`, gx + gw - 10, gy + 15);
    ctx.restore();
  }

  drawChibiAnimal(ctx, x, y, isLizard, timeSec) {
    const wig = Math.sin(timeSec * 18) * 3;
    ctx.save();
    ctx.translate(x, y);
    if (isLizard) {
      // Cute Q-Chibi Giant Monitor Lizard (Singapore GP icon!)
      ctx.strokeStyle = '#090c12'; ctx.lineWidth = 2;
      ctx.fillStyle = '#65a30d';
      ctx.beginPath(); ctx.ellipse(0, 0, 18, 7, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Wiggling tail
      ctx.strokeStyle = '#65a30d'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-16, -2); ctx.quadraticCurveTo(-28, -4 + wig, -36, wig); ctx.stroke();
      // Cute eyes
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(14, -3, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#090c12'; ctx.beginPath(); ctx.arc(15, -3, 1.8, 0, Math.PI * 2); ctx.fill();
    } else {
      // Cute Q-Chibi Groundhog / Marmot (Montreal GP icon!)
      ctx.fillStyle = '#92400e'; ctx.strokeStyle = '#090c12'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 2, 13, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(9, -4, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.fillRect(12, -1, 4, 4);
      ctx.fillStyle = '#090c12'; ctx.beginPath(); ctx.arc(11, -6, 1.8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#ffd43b'; ctx.font = '900 12px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('❗', 0, -16);
    ctx.restore();
  }

  drawEscapingDriver(ctx, x, y, suitColor, helmetCol) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = suitColor; ctx.strokeStyle = '#090c12'; ctx.lineWidth = 1.8;
    roundRect(ctx, -6, -4, 12, 13, 4); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -10, 7, 0, Math.PI * 2);
    ctx.fillStyle = helmetCol || '#ffd43b'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#22e584'; ctx.font = '900 10px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('✅ OK!', 0, -22);
    ctx.restore();
  }

  drawScenicBackdrop(ctx, vw, vh, horizon, pal) {
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, pal.skyTop); sky.addColorStop(1, pal.skyBot);
    ctx.fillStyle = sky; ctx.fillRect(0, 0, vw, horizon + 4);
    ctx.fillStyle = 'rgba(9, 13, 21, 0.35)';
    for (let i = 0; i < 9; i++) {
      const bx = i * (vw / 8) - 10;
      if (this.biomeId === 'night' || this.biomeId === 'coastal') {
        const bh = 24 + (i * 17) % 34;
        ctx.fillRect(bx, horizon - bh, 32, bh);
      } else {
        ctx.beginPath(); ctx.moveTo(bx + 18, horizon - 32 - (i % 3) * 8);
        ctx.lineTo(bx + 36, horizon + 2); ctx.lineTo(bx, horizon + 2); ctx.closePath(); ctx.fill();
      }
    }
    ctx.fillStyle = '#1e293b'; ctx.fillRect(0, horizon - 8, vw, 10);
    ctx.fillStyle = pal.wallAccent; ctx.fillRect(0, horizon - 3, vw, 3);
  }

  drawBarrierWall(ctx, vw, wallY, isStreet, impactX, flexPx, pal) {
    ctx.save();
    if (isStreet) {
      ctx.fillStyle = '#cbd5e1'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, wallY - 14); ctx.quadraticCurveTo(impactX, wallY - 14 - flexPx, vw, wallY - 14);
      ctx.lineTo(vw, wallY + 8); ctx.quadraticCurveTo(impactX, wallY + 8 - flexPx, 0, wallY + 8);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      for (let x = 0; x < vw; x += 28) {
        const dy = Math.abs(x - impactX) < 55 ? -flexPx * (1 - Math.abs(x - impactX) / 55) : 0;
        ctx.fillStyle = (Math.floor(x / 28) % 2 === 0) ? '#e10600' : '#f8fafc';
        ctx.fillRect(x, wallY - 4 + dy, 24, 10);
      }
    } else {
      const count = Math.ceil(vw / 18) + 1;
      for (let i = 0; i < count; i++) {
        const tx = i * 18;
        const dist = Math.abs(tx - impactX);
        const push = dist < 52 ? -flexPx * (1 - dist / 52) : 0;
        ctx.fillStyle = Math.floor(i / 2) % 2 === 0 ? '#dc2626' : '#f8fafc';
        ctx.strokeStyle = '#090c12'; ctx.lineWidth = 1.6;
        roundRect(ctx, tx - 9, wallY - 12 + push, 18, 22, 6);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(tx - 7, wallY - 2 + push, 14, 3);
      }
    }
    ctx.restore();
  }

  drawMarshal(ctx, x, y, timeSec, flagColor, waving) {
    const wave = waving ? Math.sin(timeSec * 16) * 0.55 : 0.1;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#f97316'; ctx.strokeStyle = '#090c12'; ctx.lineWidth = 1.8;
    roundRect(ctx, -6, -4, 12, 14, 4); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -10, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = '#fde68a'; ctx.fill(); ctx.stroke();
    ctx.rotate(wave);
    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(5, -2); ctx.lineTo(14, -22); ctx.stroke();
    ctx.fillStyle = flagColor;
    ctx.beginPath();
    ctx.moveTo(14, -22); ctx.lineTo(30, -18 + Math.sin(timeSec * 20) * 3);
    ctx.lineTo(26, -8 + Math.sin(timeSec * 20) * 2); ctx.lineTo(11, -12);
    ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#090c12'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.restore();
  }

  drawFireMarshal(ctx, x, y, timeSec) {
    const bob = Math.abs(Math.sin(timeSec * 14)) * 3;
    ctx.save();
    ctx.translate(x, y - bob);
    ctx.fillStyle = '#ef4444'; ctx.strokeStyle = '#090c12'; ctx.lineWidth = 1.8;
    roundRect(ctx, -6, -4, 12, 14, 4); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -10, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = '#f8fafc'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#dc2626'; roundRect(ctx, -13, -3, 7, 11, 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  drawPitMechanic(ctx, x, y, suitColor, state, timeSec) {
    const panicBob = state === 'panic' ? Math.sin(timeSec * 30) * 3.5 : Math.sin(timeSec * 8 + x) * 1;
    ctx.save();
    ctx.translate(x, y + panicBob);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(0, 9, 9, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = suitColor; ctx.strokeStyle = '#090c12'; ctx.lineWidth = 1.8;
    roundRect(ctx, -7, -4, 14, 13, 4); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -10, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(-4, -12, 8, 3.5);
    if (state === 'panic') {
      ctx.fillStyle = '#ff1e3c'; ctx.font = '900 13px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('💢', 0, -21);
    } else if (state === 'ok') {
      ctx.fillStyle = '#22e584'; ctx.font = '900 12px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('✓', 0, -20);
    }
    ctx.restore();
  }

  drawChibiF1CloseUp(ctx, x, y, rot, car, opts = {}) {
    const sc = opts.scale || 1.1;
    const primary = car.colors?.primary || '#e10600';
    const secondary = car.colors?.secondary || '#111827';
    const accent = car.colors?.accent || '#ffd43b';
    const helmetCol = car.helmet || '#ffd43b';
    const tyreSpec = TYRE_SPECS[car.tyre] || TYRE_SPECS.M;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sc, sc);

    ctx.save();
    ctx.rotate(rot);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath(); ctx.ellipse(0, 12, 54, 18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.rotate(rot);

    this.drawCloseUpWheel(ctx, -30, -14, 13, 9, tyreSpec.color, opts.wheelSpin || 0, false);
    if (!opts.missingFLWheel) {
      this.drawCloseUpWheel(ctx, 29, -13, 12, 8, tyreSpec.color, opts.wheelSpin || 0, opts.puncturedFront);
    }

    ctx.fillStyle = '#111827'; ctx.strokeStyle = '#090c12'; ctx.lineWidth = 2.2;
    roundRect(ctx, -40, -11, 76, 22, 5); ctx.fill(); ctx.stroke();

    ctx.fillStyle = secondary;
    roundRect(ctx, -48, -17, 13, 34, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = accent; ctx.fillRect(-46, -15, 4, 30);

    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.moveTo(-36, -13); ctx.lineTo(2, -13);
    ctx.quadraticCurveTo(18, -11, 44, -5); ctx.lineTo(44, 5);
    ctx.quadraticCurveTo(18, 11, 2, 13); ctx.lineTo(-36, 13);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    ctx.save();
    ctx.clip();
    drawCanvasTopLivery(ctx, car.pattern, car.colors, -36, 44, 12.5);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.20)';
    ctx.beginPath(); ctx.moveTo(-32, -9); ctx.lineTo(34, -3); ctx.lineTo(34, 0); ctx.lineTo(-32, -4); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#090c12'; ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-36, -13); ctx.lineTo(2, -13);
    ctx.quadraticCurveTo(18, -11, 44, -5); ctx.lineTo(44, 5);
    ctx.quadraticCurveTo(18, 11, 2, 13); ctx.lineTo(-36, 13);
    ctx.closePath(); ctx.stroke();

    if (opts.engineOnFire) {
      ctx.fillStyle = 'rgba(255, 84, 0, 0.72)';
      ctx.beginPath(); ctx.ellipse(-24, 0, 11, 7, 0, 0, Math.PI * 2); ctx.fill();
    }

    if (!opts.frontWingOff) {
      ctx.save();
      if (opts.wingDragging) { ctx.translate(42, 6); ctx.rotate(0.38); ctx.translate(-42, -6); }
      ctx.fillStyle = secondary;
      roundRect(ctx, 38, -18, 12, 36, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = primary; ctx.fillRect(41, -15, 6, 30);
      ctx.restore();
    }

    this.drawCloseUpWheel(ctx, -30, 14, 13, 9, tyreSpec.color, opts.wheelSpin || 0, false);
    if (opts.brokenSuspension) {
      ctx.save(); ctx.translate(29, 15); ctx.rotate(0.7);
      this.drawCloseUpWheel(ctx, 0, 0, 12, 8, tyreSpec.color, 0, false);
      ctx.restore();
    } else {
      this.drawCloseUpWheel(ctx, 29, 13, 12, 8, tyreSpec.color, opts.wheelSpin || 0, false);
    }

    ctx.strokeStyle = opts.flippedHalo ? '#ffd43b' : '#0f172a';
    ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.arc(4, 0, 12, -Math.PI * 0.6, Math.PI * 0.6); ctx.stroke();
    ctx.fillStyle = '#ffd43b'; ctx.fillRect(-13, -4, 4, 8);

    ctx.beginPath(); ctx.arc(0, -2, 11.5, 0, Math.PI * 2);
    ctx.fillStyle = helmetCol; ctx.fill();
    ctx.strokeStyle = '#090c12'; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.beginPath(); ctx.arc(3, -2, 8, -0.75, 0.75); ctx.lineTo(3, -2); ctx.closePath();
    ctx.fillStyle = '#0f172a'; ctx.fill();
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(3, -2, 6.2, -0.6, 0.5); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath(); ctx.ellipse(-3, -6, 3.5, 2, -0.4, 0, Math.PI * 2); ctx.fill();

    ctx.restore();

    if (opts.showCodeTag) {
      const moodIcon = opts.driverMood === 'angry' ? '💢' : opts.driverMood === 'shock' ? '💦' : '';
      const label = `${moodIcon}${car.code || 'F1'}`;
      ctx.fillStyle = 'rgba(9, 13, 21, 0.90)'; ctx.strokeStyle = primary; ctx.lineWidth = 1.8;
      roundRect(ctx, -24, -36, 48, 16, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.font = '900 9.5px monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, -28);
    }
    ctx.restore();
  }

  drawCloseUpWheel(ctx, x, y, w, h, tyreColor, spin, isPunctured) {
    ctx.save();
    ctx.translate(x, y);
    if (isPunctured) {
      ctx.fillStyle = '#94a3b8'; ctx.strokeStyle = '#090c12'; ctx.lineWidth = 1.8;
      roundRect(ctx, -w * 0.42, -h * 0.45, w * 0.84, h * 0.9, 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#111827';
      ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(4, -7); ctx.lineTo(7, -1); ctx.lineTo(-4, 5); ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = '#181c24'; ctx.strokeStyle = '#05070b'; ctx.lineWidth = 1.8;
      roundRect(ctx, -w / 2, -h / 2, w, h, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = tyreColor; ctx.fillRect(-w * 0.34, -h * 0.24, w * 0.68, h * 0.48);
      const tickX = ((spin * 3) % (w - 4)) - (w - 4) / 2;
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(tickX, -h * 0.4, 2, h * 0.8);
    }
    ctx.restore();
  }

  drawSkidMarks(ctx) {
    if (this.skidMarks.length < 2) return;
    ctx.save();
    for (let i = 1; i < this.skidMarks.length; i++) {
      const a = this.skidMarks[i - 1], b = this.skidMarks[i];
      ctx.strokeStyle = b.inGravel ? 'rgba(92, 72, 46, 0.55)' : 'rgba(15, 18, 24, 0.58)';
      ctx.lineWidth = b.inGravel ? 10 : 6;
      ctx.beginPath();
      ctx.moveTo(a.x - 10, a.y - 4); ctx.lineTo(b.x - 10, b.y - 4);
      ctx.moveTo(a.x + 10, a.y + 4); ctx.lineTo(b.x + 10, b.y + 4);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawDebris(ctx) {
    for (const d of this.debris) {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.rot);
      if (d.shape === 'wheel') {
        ctx.beginPath(); ctx.arc(0, 0, d.w * 0.55, 0, Math.PI * 2);
        ctx.fillStyle = '#181c24'; ctx.fill(); ctx.strokeStyle = '#090c12'; ctx.lineWidth = 2; ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, d.w * 0.34, 0, Math.PI * 2);
        ctx.strokeStyle = d.tyreColor; ctx.lineWidth = 2.6; ctx.stroke();
      } else if (d.shape === 'wing' || d.shape === 'foam') {
        ctx.fillStyle = d.color; ctx.strokeStyle = '#090c12'; ctx.lineWidth = 1.8;
        roundRect(ctx, -d.w / 2, -d.h / 2, d.w, d.h, 2); ctx.fill(); ctx.stroke();
      } else {
        ctx.fillStyle = d.color; ctx.strokeStyle = '#090c12'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(-d.w / 2, -d.h / 2); ctx.lineTo(d.w / 2, -d.h * 0.2);
        ctx.lineTo(d.w * 0.3, d.h / 2); ctx.lineTo(-d.w * 0.4, d.h * 0.3); ctx.closePath();
        ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    }
  }

  drawParticles(ctx) {
    for (const p of this.particles) {
      const alpha = clamp01(p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.isSpark) {
        ctx.strokeStyle = p.color; ctx.lineWidth = Math.max(1.5, p.size * 0.65);
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045); ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }

  drawComicImpactBurst(ctx, x, y, radius, alpha, text) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = clamp01(alpha);
    ctx.beginPath();
    for (let i = 0; i < 24; i++) {
      const r = i % 2 === 0 ? radius : radius * 0.52;
      const a = (i / 24) * Math.PI * 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = '#ffd43b'; ctx.fill(); ctx.strokeStyle = '#ff1e3c'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#090c12'; ctx.font = '900 11.5px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, 1);
    ctx.restore();
  }

  drawBroadcastCallout(ctx, cx, cy, text, bg, fg) {
    ctx.save();
    ctx.font = '900 10px sans-serif';
    const tw = Math.min(310, ctx.measureText(text).width + 20);
    ctx.fillStyle = bg; ctx.strokeStyle = '#090c12'; ctx.lineWidth = 2;
    roundRect(ctx, cx - tw / 2, cy - 12, tw, 24, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, cx, cy + 0.5);
    ctx.restore();
  }

  drawRainOverlay(ctx, vw, vh, dt, wetness) {
    const intensity = clamp01((wetness - 15) / 70);
    ctx.save();
    ctx.strokeStyle = `rgba(186, 230, 253, ${0.28 + intensity * 0.44})`;
    ctx.lineWidth = 1.5;
    const count = Math.round(this.raindrops.length * intensity);
    for (let i = 0; i < count; i++) {
      const r = this.raindrops[i];
      r.y = (r.y + r.spd * dt) % 1;
      r.x = (r.x - r.spd * 0.28 * dt + 1) % 1;
      ctx.beginPath();
      ctx.moveTo(r.x * vw, r.y * vh);
      ctx.lineTo(r.x * vw - 6, (r.y + r.len) * vh);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawBroadcastFrame(ctx, vw, vh, elapsed, timeSec, isRedFlag) {
    ctx.save();
    const vig = ctx.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.34, vw / 2, vh / 2, Math.max(vw, vh) * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, isRedFlag ? 'rgba(217, 4, 41, 0.48)' : 'rgba(150, 10, 28, 0.32)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, vw, vh);

    ctx.strokeStyle = Math.floor(timeSec * 5) % 2 === 0 ? '#ff1e3c' : '#ffd43b';
    ctx.lineWidth = isRedFlag ? 3.2 : 2.5;
    const m = 8, len = 18;
    ctx.beginPath();
    ctx.moveTo(m, m + len); ctx.lineTo(m, m); ctx.lineTo(m + len, m);
    ctx.moveTo(vw - m - len, m); ctx.lineTo(vw - m, m); ctx.lineTo(vw - m, m + len);
    ctx.moveTo(m, vh - m - len); ctx.lineTo(m, vh - m); ctx.lineTo(m + len, vh - m);
    ctx.moveTo(vw - m - len, vh - m); ctx.lineTo(vw - m, vh - m); ctx.lineTo(vw - m, vh - m - len);
    ctx.stroke();

    if (elapsed < 0.14) {
      const k = 1 - elapsed / 0.14;
      ctx.fillStyle = `rgba(255, 255, 255, ${k * 0.65})`; ctx.fillRect(0, 0, vw, vh);
      ctx.fillStyle = '#e10600';
      ctx.fillRect(0, 0, vw * k, 8);
      ctx.fillRect(vw * (1 - k), vh - 8, vw * k, 8);
    }
    ctx.restore();
  }
}
