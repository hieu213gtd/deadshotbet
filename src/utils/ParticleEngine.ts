import { CannonAim, ShellType, SkinId } from '../types/game';

export const enum ParticleKind {
  DUST = 0,
  SMOKE = 1,
  SPARK = 2,
  FLAME = 3,
  SHOCKWAVE = 4,
  SHELL = 5,
  EMBER = 6,
  GLINT = 7,
}

interface PooledParticle {
  active: boolean;
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  ax: number;
  ay: number;
  age: number;
  life: number;
  size: number;
  endSize: number;
  rot: number;
  vRot: number;
  alpha: number;
  drag: number;
  colorR: number;
  colorG: number;
  colorB: number;
  secondaryR: number;
  secondaryG: number;
  secondaryB: number;
  floorY: number;
  bouncesLeft: number;
  phase: number;
  isGlow: boolean;
  hullStyle: 0 | 1 | 2 | 3; // 0: LIVE, 1: BLANK, 2: REVERSE, 3: HEAL
}

export interface ParticleSceneConfig {
  variant: 'arena' | 'lobby';
  skin: SkinId;
  aim: CannonAim;
  isChaos: boolean;
  isBlazing: boolean;
  allInArmed: boolean;
  gunCenterX: number;
  gunCenterY: number;
  gunScale: number;
  gazeX: number; // -1..1
  gazeY: number; // -1..1
}

const POOL_SIZE = 200;

const SKIN_SPARKLE_COLORS: Record<SkinId, [number, number, number, number, number, number, number]> = {
  // [r1, g1, b1, r2, g2, b2, count]
  // Shotgun (7)
  default: [226, 232, 240, 148, 163, 184, 0],
  golden_dragon: [254, 240, 138, 245, 158, 11, 6],
  tet_firework: [253, 224, 71, 251, 113, 133, 7],
  emerald_venom: [110, 231, 183, 16, 185, 129, 7],
  blood_ruby: [251, 113, 133, 253, 224, 71, 9],
  obsidian_skull: [251, 146, 60, 239, 68, 68, 9],
  hoa_long_vuong: [253, 186, 116, 239, 68, 68, 12],
  // Revolver (7)
  colt_classic: [226, 232, 240, 148, 163, 184, 3],
  brass_sheriff: [253, 230, 138, 217, 119, 6, 5],
  crimson_ace: [248, 113, 113, 251, 191, 36, 7],
  jade_dragon: [94, 234, 212, 20, 184, 166, 8],
  shadow_bandit: [196, 181, 253, 139, 92, 246, 9],
  royal_gold_revolver: [254, 240, 138, 255, 255, 255, 10],
  inferno_six: [253, 186, 116, 220, 38, 38, 11],
  // Railgun (6)
  laser_rail: [103, 232, 249, 56, 189, 248, 8],
  cyber_phantom: [240, 171, 252, 56, 189, 248, 10],
  celestial_platinum: [255, 255, 255, 125, 211, 252, 12],
  frost_cryo: [186, 230, 253, 56, 189, 248, 10],
  solar_eclipse: [253, 224, 71, 249, 115, 22, 11],
  void_singularity: [216, 180, 254, 244, 63, 94, 13],
};

function createPooledParticle(): PooledParticle {
  return {
    active: false,
    kind: ParticleKind.DUST,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    ax: 0,
    ay: 0,
    age: 0,
    life: 1,
    size: 4,
    endSize: 4,
    rot: 0,
    vRot: 0,
    alpha: 1,
    drag: 0,
    colorR: 255,
    colorG: 255,
    colorB: 255,
    secondaryR: 255,
    secondaryG: 255,
    secondaryB: 255,
    floorY: 400,
    bouncesLeft: 0,
    phase: 0,
    isGlow: false,
    hullStyle: 0,
  };
}

// Pre-cached radial sprite stamps (created once, reused forever -> zero ctx.filter or per-particle gradients)
let spriteWhiteSmoke: HTMLCanvasElement | null = null;
let spriteGraySmoke: HTMLCanvasElement | null = null;
let spriteWarmGlow: HTMLCanvasElement | null = null;
let spriteVioletGlow: HTMLCanvasElement | null = null;
let spriteFlameCore: HTMLCanvasElement | null = null;
let spotPoolNormal: HTMLCanvasElement | null = null;
let spotPoolChaos: HTMLCanvasElement | null = null;
let spotPoolAllIn: HTMLCanvasElement | null = null;

function buildRadialStamp(
  size: number,
  stops: Array<[number, string]>
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    const half = size * 0.5;
    const g = ctx.createRadialGradient(half, half, 0, half, half, half);
    for (let i = 0; i < stops.length; i++) {
      g.addColorStop(stops[i][0], stops[i][1]);
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  return c;
}

function ensureStamps() {
  if (!spriteWhiteSmoke) {
    spriteWhiteSmoke = buildRadialStamp(96, [
      [0, 'rgba(241, 245, 249, 0.52)'],
      [0.35, 'rgba(226, 232, 240, 0.28)'],
      [0.7, 'rgba(148, 163, 184, 0.08)'],
      [1, 'rgba(148, 163, 184, 0)'],
    ]);
  }
  if (!spriteGraySmoke) {
    spriteGraySmoke = buildRadialStamp(64, [
      [0, 'rgba(148, 163, 184, 0.42)'],
      [0.45, 'rgba(100, 116, 139, 0.18)'],
      [1, 'rgba(71, 85, 105, 0)'],
    ]);
  }
  if (!spriteWarmGlow) {
    spriteWarmGlow = buildRadialStamp(64, [
      [0, 'rgba(255, 251, 235, 0.95)'],
      [0.25, 'rgba(253, 224, 71, 0.65)'],
      [0.6, 'rgba(249, 115, 22, 0.22)'],
      [1, 'rgba(249, 115, 22, 0)'],
    ]);
  }
  if (!spriteVioletGlow) {
    spriteVioletGlow = buildRadialStamp(64, [
      [0, 'rgba(250, 245, 255, 0.95)'],
      [0.3, 'rgba(216, 180, 254, 0.62)'],
      [0.65, 'rgba(168, 85, 247, 0.22)'],
      [1, 'rgba(168, 85, 247, 0)'],
    ]);
  }
  if (!spriteFlameCore) {
    spriteFlameCore = buildRadialStamp(96, [
      [0, 'rgba(255, 255, 255, 1)'],
      [0.25, 'rgba(254, 240, 138, 0.9)'],
      [0.58, 'rgba(249, 115, 22, 0.48)'],
      [1, 'rgba(220, 38, 38, 0)'],
    ]);
  }
  if (!spotPoolNormal) {
    spotPoolNormal = buildRadialStamp(256, [
      [0, 'rgba(251, 191, 36, 0.18)'],
      [0.45, 'rgba(245, 158, 11, 0.075)'],
      [1, 'rgba(245, 158, 11, 0)'],
    ]);
  }
  if (!spotPoolChaos) {
    spotPoolChaos = buildRadialStamp(256, [
      [0, 'rgba(192, 132, 252, 0.20)'],
      [0.45, 'rgba(139, 92, 246, 0.09)'],
      [1, 'rgba(139, 92, 246, 0)'],
    ]);
  }
  if (!spotPoolAllIn) {
    spotPoolAllIn = buildRadialStamp(256, [
      [0, 'rgba(239, 68, 68, 0.22)'],
      [0.45, 'rgba(245, 158, 11, 0.11)'],
      [1, 'rgba(245, 158, 11, 0)'],
    ]);
  }
}

export class ParticleEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private pool: PooledParticle[];
  private cursor = 0;

  private width = 1280;
  private height = 720;
  private dpr = 1;

  private rafId = 0;
  private running = false;
  private lastTime = 0;
  private elapsed = 0;

  private dustTimer = 0;
  private emberTimer = 0;
  private glintTimer = 0;

  private smoothGazeX = 0;
  private smoothGazeY = 0;
  private smoothAimAngle = 0;
  private lookOffsetRef: { current: { x: number; y: number } } | null = null;

  private cachedConeGrad: CanvasGradient | null = null;
  private cachedConeW = 0;
  private cachedConeH = 0;
  private cachedConeMode = -1;
  private cachedConeTargetX = 0;

  private config: ParticleSceneConfig = {
    variant: 'arena',
    skin: 'default',
    aim: 'neutral',
    isChaos: false,
    isBlazing: false,
    allInArmed: false,
    gunCenterX: 640,
    gunCenterY: 360,
    gunScale: 1,
    gazeX: 0,
    gazeY: 0,
  };

  constructor(canvas: HTMLCanvasElement) {
    ensureStamps();
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: true });
    this.pool = new Array<PooledParticle>(POOL_SIZE);
    for (let i = 0; i < POOL_SIZE; i++) {
      this.pool[i] = createPooledParticle();
    }
  }

  public setLookOffsetRef(ref?: { current: { x: number; y: number } }) {
    this.lookOffsetRef = ref ?? null;
  }

  public updateConfig(next: Partial<ParticleSceneConfig>) {
    Object.assign(this.config, next);
  }

  public resize(width: number, height: number) {
    if (width <= 0 || height <= 0) return;
    this.width = width;
    this.height = height;
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    this.canvas.width = Math.round(width * this.dpr);
    this.canvas.height = Math.round(height * this.dpr);
    this.cachedConeGrad = null;
    if (this.ctx) {
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
  }

  public start() {
    if (this.running) return;
    this.running = true;
    this.seedAmbientDust();
    this.lastTime = performance.now();
    const tick = (now: number) => {
      if (!this.running) return;
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      if (!document.hidden) {
        this.update(dt);
        this.render();
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public stop() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  private acquire(): PooledParticle {
    for (let n = 0; n < POOL_SIZE; n++) {
      const idx = (this.cursor + n) % POOL_SIZE;
      const p = this.pool[idx];
      if (!p.active) {
        this.cursor = (idx + 1) % POOL_SIZE;
        p.active = true;
        p.age = 0;
        p.ax = 0;
        p.ay = 0;
        p.drag = 0;
        p.vRot = 0;
        p.bouncesLeft = 0;
        p.isGlow = false;
        return p;
      }
    }
    // Pool full: recycle oldest dust/spark slot deterministically
    const idx = this.cursor;
    this.cursor = (idx + 1) % POOL_SIZE;
    const p = this.pool[idx];
    p.active = true;
    p.age = 0;
    p.ax = 0;
    p.ay = 0;
    p.drag = 0;
    p.vRot = 0;
    p.bouncesLeft = 0;
    p.isGlow = false;
    return p;
  }

  private seedAmbientDust() {
    const targetCount = this.config.variant === 'lobby' ? 28 : 34;
    for (let i = 0; i < targetCount; i++) {
      this.spawnDust(true);
    }
  }

  private spawnDust(randomAge = false) {
    const p = this.acquire();
    p.kind = ParticleKind.DUST;
    const beamSpan = this.width * 0.44;
    p.x = this.width * 0.5 + (Math.random() - 0.5) * beamSpan;
    p.y = this.height * (0.08 + Math.random() * 0.72);
    p.vx = (Math.random() - 0.5) * 14;
    p.vy = -(10 + Math.random() * 16);
    p.life = 4.2 + Math.random() * 3.8;
    p.age = randomAge ? Math.random() * p.life : 0;
    p.size = 2.0 + Math.random() * 3.4;
    p.endSize = p.size;
    p.alpha = 0.26 + Math.random() * 0.44;
    p.phase = Math.random() * Math.PI * 2;
    p.isGlow = true;
    if (this.config.isChaos) {
      p.colorR = 216;
      p.colorG = 180;
      p.colorB = 254;
    } else {
      p.colorR = 253;
      p.colorG = 230;
      p.colorB = 138;
    }
  }

  private getAimAngleRad(aim: CannonAim): number {
    return aim === 'boss' ? -Math.PI * 0.5 : aim === 'player' ? Math.PI * 0.5 : 0;
  }

  private spawnBlazingEmber() {
    const { gunCenterX, gunCenterY, gunScale, allInArmed } = this.config;
    const angle = this.smoothAimAngle;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    // Distribute along top of barrel (-50..120 in SVG offset space)
    const localX = (-40 + Math.random() * 155) * gunScale;
    const localY = (-14 + Math.random() * 8) * gunScale;

    const p = this.acquire();
    p.kind = ParticleKind.EMBER;
    p.x = gunCenterX + localX * cos - localY * sin;
    p.y = gunCenterY + localX * sin + localY * cos;
    p.vx = (Math.random() - 0.5) * 26;
    p.vy = -(36 + Math.random() * 48);
    p.ax = (Math.random() - 0.5) * 18;
    p.ay = -14;
    p.life = 0.55 + Math.random() * 0.45;
    p.size = (3.2 + Math.random() * 3.6) * Math.max(0.75, gunScale);
    p.endSize = 0.6;
    p.alpha = 0.92;
    p.isGlow = true;
    if (allInArmed) {
      p.colorR = 251;
      p.colorG = 113;
      p.colorB = 60;
    } else {
      p.colorR = 254;
      p.colorG = 240;
      p.colorB = 138;
    }
  }

  private spawnSkinGlint() {
    const spec = SKIN_SPARKLE_COLORS[this.config.skin];
    if (!spec || spec[6] <= 0) return;

    const { gunCenterX, gunCenterY, gunScale } = this.config;
    const angle = this.smoothAimAngle;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const localX = (-125 + Math.random() * 255) * gunScale;
    const localY = (-24 + Math.random() * 42) * gunScale;

    const p = this.acquire();
    p.kind = ParticleKind.GLINT;
    p.x = gunCenterX + localX * cos - localY * sin;
    p.y = gunCenterY + localX * sin + localY * cos;
    p.vx = (Math.random() - 0.5) * 6;
    p.vy = -(8 + Math.random() * 10);
    p.life = 1.2 + Math.random() * 0.8;
    p.size = (5.0 + Math.random() * 3.5) * Math.max(0.8, gunScale);
    p.endSize = p.size * 0.35;
    p.alpha = 0.95;
    p.isGlow = true;
    const usePrimary = Math.random() > 0.45;
    p.colorR = usePrimary ? spec[0] : spec[3];
    p.colorG = usePrimary ? spec[1] : spec[4];
    p.colorB = usePrimary ? spec[2] : spec[5];
  }

  public emitShot(shell: ShellType, shockwave: boolean, aim: CannonAim) {
    const { gunCenterX, gunCenterY, gunScale } = this.config;
    const angle = this.getAimAngleRad(aim);
    this.smoothAimAngle = angle;

    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    // Barrel muzzle tip relative to gun SVG center (408 vs 215 = +193 out of 430 => ~0.44 * width)
    const muzzleLocalX = 148 * gunScale;
    const muzzleLocalY = -12 * gunScale;
    const muzzleX = gunCenterX + muzzleLocalX * cos - muzzleLocalY * sin;
    const muzzleY = gunCenterY + muzzleLocalX * sin + muzzleLocalY * cos;

    // Ejection breech port relative to gun center
    const breechLocalX = -14 * gunScale;
    const breechLocalY = -8 * gunScale;
    const breechX = gunCenterX + breechLocalX * cos - breechLocalY * sin;
    const breechY = gunCenterY + breechLocalX * sin + breechLocalY * cos;

    const isLive = shell === 'LIVE';
    const isReverse = shell === 'REVERSE';
    const isHeal = shell === 'HEAL';

    // 1. Muzzle Flame Flash Cone
    if (isLive || isReverse || isHeal) {
      const flame = this.acquire();
      flame.kind = ParticleKind.FLAME;
      flame.x = muzzleX;
      flame.y = muzzleY;
      flame.vx = cos * (isLive ? 95 : 55);
      flame.vy = sin * (isLive ? 95 : 55);
      flame.rot = angle;
      flame.life = isLive ? (shockwave ? 0.28 : 0.22) : 0.22;
      flame.size = (isLive ? (shockwave ? 115 : 88) : 64) * gunScale;
      flame.endSize = flame.size * (shockwave ? 1.7 : 1.35);
      flame.alpha = 1;
      flame.isGlow = true;
      if (isReverse) {
        flame.colorR = 216;
        flame.colorG = 180;
        flame.colorB = 254;
        flame.secondaryR = 147;
        flame.secondaryG = 51;
        flame.secondaryB = 234;
      } else if (isHeal) {
        flame.colorR = 167;
        flame.colorG = 243;
        flame.colorB = 208;
        flame.secondaryR = 16;
        flame.secondaryG = 185;
        flame.secondaryB = 129;
      } else {
        flame.colorR = 254;
        flame.colorG = 240;
        flame.colorB = 138;
        flame.secondaryR = 249;
        flame.secondaryG = 115;
        flame.secondaryB = 22;
      }
    }

    // 2. High-Velocity Muzzle Sparks
    const sparkCount = isLive ? (shockwave ? 24 : 16) : isReverse || isHeal ? 12 : 3;
    for (let i = 0; i < sparkCount; i++) {
      const sp = this.acquire();
      sp.kind = ParticleKind.SPARK;
      const spread = (Math.random() - 0.5) * (isLive ? 0.95 : 0.7);
      const dir = angle + spread;
      const speed = (isLive ? 260 + Math.random() * 440 : 120 + Math.random() * 200) * gunScale;
      sp.x = muzzleX + cos * 6;
      sp.y = muzzleY + sin * 6;
      sp.vx = Math.cos(dir) * speed;
      sp.vy = Math.sin(dir) * speed;
      sp.ay = 220;
      sp.drag = 3.2;
      sp.life = 0.24 + Math.random() * 0.24;
      sp.size = (2.2 + Math.random() * 2.4) * Math.max(0.8, gunScale);
      sp.endSize = 0.5;
      sp.alpha = 1;
      sp.isGlow = true;
      if (isReverse) {
        sp.colorR = 233;
        sp.colorG = 213;
        sp.colorB = 255;
      } else if (isHeal) {
        sp.colorR = 110;
        sp.colorG = 231;
        sp.colorB = 183;
      } else if (isLive) {
        sp.colorR = 253;
        sp.colorG = Math.random() > 0.4 ? 224 : 146;
        sp.colorB = Math.random() > 0.4 ? 71 : 60;
      } else {
        sp.colorR = 203;
        sp.colorG = 213;
        sp.colorB = 225;
      }
    }

    // 3. Thick Curling Gunsmoke Plumes (White for Live/Chaos, subtle Gray wisps for Blank)
    const smokeCount = isLive ? (shockwave ? 14 : 10) : isReverse || isHeal ? 7 : 3;
    for (let i = 0; i < smokeCount; i++) {
      const sm = this.acquire();
      sm.kind = ParticleKind.SMOKE;
      const spread = (Math.random() - 0.5) * 0.85;
      const dir = angle + spread;
      const speed = (isLive ? 55 + Math.random() * 145 : 32 + Math.random() * 55) * gunScale;
      sm.x = muzzleX + cos * (6 + i * 2);
      sm.y = muzzleY + sin * (6 + i * 2);
      sm.vx = Math.cos(dir) * speed;
      sm.vy = Math.sin(dir) * speed - (26 + Math.random() * 28);
      sm.ax = (Math.random() - 0.5) * 16;
      sm.ay = -22;
      sm.drag = 1.9;
      sm.life = isLive ? 1.15 + Math.random() * 0.65 : 0.65 + Math.random() * 0.35;
      sm.size = (isLive ? 26 + Math.random() * 18 : 14 + Math.random() * 8) * gunScale;
      sm.endSize = sm.size * (isLive ? 3.1 : 1.75);
      sm.rot = Math.random() * Math.PI * 2;
      sm.vRot = (Math.random() - 0.5) * 1.4;
      sm.alpha = isLive ? 0.66 : 0.36;
      sm.hullStyle = isLive ? 0 : 1; // 0 => white smoke stamp, 1 => gray smoke stamp
      sm.isGlow = false;
    }

    // 4. Dual Expanding Shockwave Rings on Critical / All-In / Overcharge Live Shot
    if (shockwave && isLive) {
      for (let r = 0; r < 2; r++) {
        const sw = this.acquire();
        sw.kind = ParticleKind.SHOCKWAVE;
        sw.x = r === 0 ? muzzleX : gunCenterX;
        sw.y = r === 0 ? muzzleY : gunCenterY;
        sw.life = r === 0 ? 0.46 : 0.62;
        sw.size = (r === 0 ? 18 : 34) * gunScale;
        sw.endSize = (r === 0 ? 220 : 320) * gunScale;
        sw.alpha = r === 0 ? 0.95 : 0.72;
        sw.isGlow = true;
        sw.colorR = r === 0 ? 253 : 239;
        sw.colorG = r === 0 ? 224 : 68;
        sw.colorB = r === 0 ? 71 : 68;
      }
    }

    // 5. Spinning 12-Gauge Spent Shell Dropping & Bouncing onto Virtual Tabletop
    if (isLive || isReverse || isHeal) {
      const sh = this.acquire();
      sh.kind = ParticleKind.SHELL;
      sh.x = breechX;
      sh.y = breechY;
      // Eject out to the right-side perpendicular to barrel
      const ejectAngle = angle + Math.PI * 0.5 + (Math.random() - 0.5) * 0.3;
      const ejectSpeed = (165 + Math.random() * 55) * gunScale;
      sh.vx = Math.cos(ejectAngle) * ejectSpeed + 55 * gunScale;
      sh.vy = Math.sin(ejectAngle) * ejectSpeed - 180 * gunScale;
      sh.ay = 1180 * gunScale;
      sh.rot = 0.25;
      sh.vRot = 16 + Math.random() * 8;
      sh.life = 1.25;
      sh.size = 24 * Math.max(0.85, gunScale);
      sh.endSize = sh.size;
      sh.alpha = 1;
      sh.floorY = gunCenterY + 62 * gunScale;
      sh.bouncesLeft = 2;
      sh.hullStyle = isReverse ? 2 : isHeal ? 3 : 0;
    }
  }

  private update(dt: number) {
    this.elapsed += dt;

    // Smooth gaze & aim interpolation synced with deltaTime
    const gazeLerp = 1 - Math.exp(-8.5 * dt);
    const rawLook = this.lookOffsetRef?.current;
    const targetGazeX = rawLook ? rawLook.x : this.config.gazeX;
    const targetGazeY = rawLook ? rawLook.y : this.config.gazeY;
    this.smoothGazeX += (targetGazeX - this.smoothGazeX) * gazeLerp;
    this.smoothGazeY += (targetGazeY - this.smoothGazeY) * gazeLerp;

    const targetAim = this.getAimAngleRad(this.config.aim);
    const aimLerp = 1 - Math.exp(-13 * dt);
    this.smoothAimAngle += (targetAim - this.smoothAimAngle) * aimLerp;

    // Continuous dust emitter
    this.dustTimer += dt;
    const dustInterval = this.config.variant === 'lobby' ? 0.24 : 0.19;
    if (this.dustTimer >= dustInterval) {
      this.dustTimer = 0;
      this.spawnDust(false);
    }

    // Continuous blazing embers when Overcharged / All-In / Rage
    if (this.config.isBlazing) {
      this.emberTimer += dt;
      if (this.emberTimer >= 0.045) {
        this.emberTimer = 0;
        this.spawnBlazingEmber();
      }
    }

    // Collectible skin diamond glints
    const sparkleSpec = SKIN_SPARKLE_COLORS[this.config.skin];
    if (sparkleSpec && sparkleSpec[6] > 0) {
      this.glintTimer += dt;
      const glintInterval = Math.max(0.14, 1.35 / sparkleSpec[6]);
      if (this.glintTimer >= glintInterval) {
        this.glintTimer = 0;
        this.spawnSkinGlint();
      }
    }

    // Update active particles in-place (zero allocation)
    for (let i = 0; i < POOL_SIZE; i++) {
      const p = this.pool[i];
      if (!p.active) continue;

      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        continue;
      }

      if (p.drag > 0) {
        const damp = Math.exp(-p.drag * dt);
        p.vx *= damp;
        p.vy *= damp;
      }

      p.vx += p.ax * dt;
      p.vy += p.ay * dt;

      if (p.kind === ParticleKind.DUST) {
        p.x += (p.vx + Math.sin(this.elapsed * 1.3 + p.phase) * 9) * dt;
        p.y += p.vy * dt;
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      p.rot += p.vRot * dt;

      // Tabletop bounce physics for ejected 12-gauge shell
      if (p.kind === ParticleKind.SHELL && p.y >= p.floorY && p.vy > 0) {
        p.y = p.floorY;
        if (p.bouncesLeft > 0) {
          p.vy = -p.vy * 0.42;
          p.vx *= 0.68;
          p.vRot *= 0.45;
          p.bouncesLeft -= 1;
        } else {
          p.vy = 0;
          p.vx *= Math.exp(-6 * dt);
          p.vRot *= Math.exp(-8 * dt);
        }
      }
    }
  }

  private renderSpotlightBackdrop(ctx: CanvasRenderingContext2D) {
    const w = this.width;
    const h = this.height;
    const cx = w * 0.5;
    const isChaos = this.config.isChaos;
    const isAllIn = this.config.allInArmed;

    // Gentle sway in lobby, gaze-reactive in arena
    const swayOffset =
      this.config.variant === 'lobby'
        ? Math.sin(this.elapsed * 0.9) * (w * 0.025)
        : this.smoothGazeX * (w * 0.085);
    const poolYOffset =
      this.config.variant === 'lobby' ? 0 : this.smoothGazeY * (h * 0.065);

    const targetX = cx + swayOffset;
    const targetY = (this.config.variant === 'lobby' ? h * 0.46 : h * 0.5) + poolYOffset;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // 1. Overhead Volumetric Spotlight Cone Polygon (cached gradient to avoid per-frame allocations)
    const topHalf = w * 0.032;
    const botHalf = w * 0.25;
    const mode = isAllIn ? 2 : isChaos ? 1 : 0;
    if (
      !this.cachedConeGrad ||
      this.cachedConeW !== w ||
      this.cachedConeH !== h ||
      this.cachedConeMode !== mode ||
      Math.abs(targetX - this.cachedConeTargetX) > 2
    ) {
      const coneGrad = ctx.createLinearGradient(cx, 0, targetX, h * 0.86);
      if (isAllIn) {
        coneGrad.addColorStop(0, 'rgba(251, 146, 60, 0.16)');
        coneGrad.addColorStop(0.5, 'rgba(239, 68, 68, 0.075)');
        coneGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
      } else if (isChaos) {
        coneGrad.addColorStop(0, 'rgba(216, 180, 254, 0.16)');
        coneGrad.addColorStop(0.5, 'rgba(192, 132, 252, 0.07)');
        coneGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');
      } else {
        coneGrad.addColorStop(0, 'rgba(254, 243, 199, 0.16)');
        coneGrad.addColorStop(0.5, 'rgba(251, 191, 36, 0.07)');
        coneGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
      }
      this.cachedConeGrad = coneGrad;
      this.cachedConeW = w;
      this.cachedConeH = h;
      this.cachedConeMode = mode;
      this.cachedConeTargetX = targetX;
    }

    ctx.fillStyle = this.cachedConeGrad;
    ctx.beginPath();
    ctx.moveTo(cx - topHalf, -8);
    ctx.lineTo(cx + topHalf, -8);
    ctx.lineTo(targetX + botHalf, h * 0.88);
    ctx.lineTo(targetX - botHalf, h * 0.88);
    ctx.closePath();
    ctx.fill();

    // 2. Elliptical Gaze-Following Tabletop Spotlight Glow Pool (pre-cached offscreen stamp)
    const rx = w * 0.24;
    const ry = h * 0.2;
    const poolStamp = isAllIn ? spotPoolAllIn : isChaos ? spotPoolChaos : spotPoolNormal;
    if (poolStamp) {
      ctx.drawImage(poolStamp, targetX - rx, targetY - ry, rx * 2, ry * 2);
    }

    ctx.restore();
  }

  private render() {
    const ctx = this.ctx;
    if (!ctx) return;

    ctx.clearRect(0, 0, this.width, this.height);

    // Draw Canvas-based Spotlight Cone & Radial Tabletop Halo
    this.renderSpotlightBackdrop(ctx);

    // Pass 1: Non-additive particles (Smoke plumes & Bouncing 12-gauge Shells)
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < POOL_SIZE; i++) {
      const p = this.pool[i];
      if (!p.active || p.isGlow) continue;

      const t = p.age / p.life;

      if (p.kind === ParticleKind.SMOKE) {
        const size = p.size + (p.endSize - p.size) * (1 - (1 - t) * (1 - t));
        const a = p.alpha * (1 - t) * (t < 0.12 ? t / 0.12 : 1);
        if (a <= 0.01) continue;
        const stamp = p.hullStyle === 0 ? spriteWhiteSmoke : spriteGraySmoke;
        if (stamp) {
          ctx.save();
          ctx.globalAlpha = a;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.drawImage(stamp, -size * 0.5, -size * 0.5, size, size);
          ctx.restore();
        }
      } else if (p.kind === ParticleKind.SHELL) {
        const fadeOut = t > 0.72 ? Math.max(0, 1 - (t - 0.72) / 0.28) : 1;
        if (fadeOut <= 0.01) continue;
        const w = p.size;
        const h = p.size * 0.48;
        ctx.save();
        ctx.globalAlpha = fadeOut;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        // Brass primer rim
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(-w * 0.5, -h * 0.5, w * 0.24, h);
        // Colored casing hull
        ctx.fillStyle =
          p.hullStyle === 2
            ? '#9333EA'
            : p.hullStyle === 3
            ? '#10B981'
            : '#DC2626';
        ctx.fillRect(-w * 0.26, -h * 0.5, w * 0.76, h);
        // Specular highlight stripe
        ctx.fillStyle = 'rgba(255,255,255,0.42)';
        ctx.fillRect(-w * 0.24, -h * 0.34, w * 0.72, h * 0.2);
        ctx.restore();
      }
    }

    // Pass 2: Additive glow particles (Dust motes, Muzzle Flame, Sparks, Shockwaves, Embers, Skin Glints)
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < POOL_SIZE; i++) {
      const p = this.pool[i];
      if (!p.active || !p.isGlow) continue;

      const t = p.age / p.life;

      if (p.kind === ParticleKind.DUST) {
        // Bell-curve fade in & out
        const fade = Math.sin(t * Math.PI);
        const a = p.alpha * fade;
        if (a <= 0.01) continue;
        const stamp = this.config.isChaos ? spriteVioletGlow : spriteWarmGlow;
        const s = p.size * 3.2;
        if (stamp) {
          ctx.globalAlpha = a;
          ctx.drawImage(stamp, p.x - s * 0.5, p.y - s * 0.5, s, s);
        }
      } else if (p.kind === ParticleKind.EMBER) {
        const a = p.alpha * (1 - t);
        if (a <= 0.01) continue;
        const r = p.size + (p.endSize - p.size) * t;
        ctx.globalAlpha = a;
        if (spriteWarmGlow) {
          const s = r * 3.4;
          ctx.drawImage(spriteWarmGlow, p.x - s * 0.5, p.y - s * 0.5, s, s);
        }
      } else if (p.kind === ParticleKind.SPARK) {
        const a = p.alpha * (1 - t);
        if (a <= 0.01) continue;
        ctx.save();
        ctx.globalAlpha = a;
        ctx.strokeStyle = `rgb(${p.colorR},${p.colorG},${p.colorB})`;
        ctx.lineWidth = Math.max(1.2, p.size * (1 - t * 0.6));
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.028, p.y - p.vy * 0.028);
        ctx.stroke();
        ctx.restore();
      } else if (p.kind === ParticleKind.FLAME) {
        const easeOut = 1 - (1 - t) * (1 - t);
        const s = p.size + (p.endSize - p.size) * easeOut;
        const a = (1 - t) * 0.96;
        if (a <= 0.01) continue;

        ctx.save();
        ctx.globalAlpha = a;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);

        // Starburst directional muzzle cone
        ctx.fillStyle = `rgb(${p.secondaryR},${p.secondaryG},${p.secondaryB})`;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(s * 0.34, -s * 0.28);
        ctx.lineTo(s * 0.25, -s * 0.08);
        ctx.lineTo(s * 0.92, -s * 0.16);
        ctx.lineTo(s * 0.52, -s * 0.03);
        ctx.lineTo(s * 1.15, 0);
        ctx.lineTo(s * 0.52, s * 0.03);
        ctx.lineTo(s * 0.92, s * 0.16);
        ctx.lineTo(s * 0.25, s * 0.08);
        ctx.lineTo(s * 0.34, s * 0.28);
        ctx.closePath();
        ctx.fill();

        // Bright incandescent inner core
        if (spriteFlameCore) {
          ctx.drawImage(spriteFlameCore, -s * 0.25, -s * 0.45, s * 0.95, s * 0.9);
        }
        ctx.restore();
      } else if (p.kind === ParticleKind.SHOCKWAVE) {
        const easeOut = 1 - (1 - t) * (1 - t);
        const radius = p.size + (p.endSize - p.size) * easeOut;
        const a = p.alpha * (1 - t);
        if (a <= 0.01) continue;
        ctx.save();
        ctx.globalAlpha = a;
        ctx.strokeStyle = `rgb(${p.colorR},${p.colorG},${p.colorB})`;
        ctx.lineWidth = Math.max(1.2, 4.2 * (1 - t));
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (p.kind === ParticleKind.GLINT) {
        const pulse = Math.sin(t * Math.PI);
        const a = p.alpha * pulse;
        if (a <= 0.01) continue;
        const r = p.size * (0.45 + 0.65 * pulse);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.translate(p.x, p.y);
        ctx.fillStyle = `rgb(${p.colorR},${p.colorG},${p.colorB})`;
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.quadraticCurveTo(0, 0, r, 0);
        ctx.quadraticCurveTo(0, 0, 0, r);
        ctx.quadraticCurveTo(0, 0, -r, 0);
        ctx.quadraticCurveTo(0, 0, 0, -r);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
}
