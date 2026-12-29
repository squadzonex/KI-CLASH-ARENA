import { ARENA_META, BOSS_PHASE_META, ELEMENT_PERKS, FIGHTER_STYLES, colorForName, computeChampionBounty, computeKiAuraTransition, isFighterEnraged, layoutNameplates } from './rules';
import {
  SpritePoseKey,
  VfxSpriteKey,
  getArenaBgSprite,
  getBossCutinSprite,
  getBossPoseSprite,
  getFighterSprite,
  getFilteredSprite,
  getTintedSprite,
  getVfxSprite,
  resolveSpritePose,
} from './sprites';
import { ArenaWorld, Fighter, FighterStyleKey } from './types';

const INK = '#0a0f18';
const SPRITE_SIZE = 192;
const SPRITE_FOOT_OFFSET = SPRITE_SIZE * 0.94;
const BEAM_HEIGHT_OFFSET = 90;

function safeDrawImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | HTMLCanvasElement | null | undefined,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
): boolean {
  if (!img || !Number.isFinite(dx) || !Number.isFinite(dy) || !Number.isFinite(dw) || !Number.isFinite(dh)) {
    return false;
  }
  if (dw <= 0 || dh <= 0) return false;
  if (img instanceof HTMLImageElement && (!img.complete || img.naturalWidth <= 0 || img.naturalHeight <= 0)) {
    return false;
  }
  try {
    ctx.drawImage(img, dx, dy, dw, dh);
    return true;
  } catch {
    return false;
  }
}

function drawFloorDestruction(ctx: CanvasRenderingContext2D, world: ArenaWorld): void {
  const { w, floorY, floorDamage, time, arenaTheme } = world;
  const meta = ARENA_META[arenaTheme];
  const aerialFade = world.flurryClash ? 0.28 : 1;

  if (floorDamage > 6) {
    const pct = Math.min(1, floorDamage / 100);
    const fractureCount = 2 + Math.floor(pct * 7);
    const glowPulse = (0.28 + Math.sin(time * 5.2) * 0.1) * aerialFade;

    ctx.save();
    ctx.globalAlpha = aerialFade;
    for (let i = 0; i < fractureCount; i++) {
      const fx = w * (0.16 + ((i * 0.19 + 0.08) % 0.68));
      const spread = 22 + pct * 44;
      const depth = 4 + pct * 14;

      // Glowing under-crack (magma / neon / Ki energy seeping from shattered ground)
      if (pct >= 0.28) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = meta.fissureGlow;
        ctx.globalAlpha = glowPulse * pct;
        ctx.lineWidth = 2.8 + pct * 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(fx, floorY + 2);
        ctx.lineTo(fx - spread * 0.42, floorY + depth * 0.55);
        ctx.lineTo(fx + spread * 0.26, floorY + depth);
        ctx.moveTo(fx, floorY + 2);
        ctx.lineTo(fx + spread * 0.46, floorY + depth * 0.48);
        ctx.stroke();
        ctx.restore();
      }

      // Sharp anime ink fracture network anchored flush to the ground plane
      ctx.strokeStyle = meta.fissureColor;
      ctx.lineWidth = 1.6 + pct * 1.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(fx - spread * 0.64, floorY + 2);
      ctx.lineTo(fx - spread * 0.2, floorY);
      ctx.lineTo(fx, floorY + 3);
      ctx.lineTo(fx + spread * 0.32, floorY + depth * 0.65);
      ctx.lineTo(fx + spread * 0.7, floorY + 4);
      ctx.moveTo(fx, floorY + 3);
      ctx.lineTo(fx - spread * 0.32, floorY + depth);
      ctx.stroke();

      // Low, grounded rubble chips when stage damage >= 44%
      if (pct >= 0.44 && i % 2 === 0) {
        const tilt = i % 4 === 0 ? -0.18 : 0.16;
        const slabW = 8 + pct * 7;
        const slabH = 2.5 + pct * 3.5;
        ctx.save();
        ctx.translate(fx + (i % 4 === 0 ? -10 : 10), floorY + 3);
        ctx.rotate(tilt);
        ctx.fillStyle = meta.rockColor;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(-slabW, 2);
        ctx.lineTo(-slabW * 0.52, -slabH);
        ctx.lineTo(slabW * 0.66, -slabH * 0.7);
        ctx.lineTo(slabW, 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // Persistent battle craters scorched onto the rocky plateau
  for (const cr of world.craters) {
    ctx.save();
    ctx.globalAlpha = cr.alpha * 0.88;
    ctx.translate(cr.x, floorY + 4);
    ctx.fillStyle = meta.fissureColor;
    ctx.beginPath();
    ctx.ellipse(0, 2, cr.width * 0.58, cr.width * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();

    if (floorDamage >= 35) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.28 + Math.sin(time * 6) * 0.1;
      ctx.fillStyle = meta.fissureGlow;
      ctx.beginPath();
      ctx.ellipse(0, 2, cr.width * 0.32, cr.width * 0.06, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.7;
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + cr.seed;
      const r1 = cr.width * 0.3;
      const r2 = cr.width * (0.66 + ((i * 37) % 10) * 0.035);
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * r1, Math.sin(ang) * r1 * 0.25);
      ctx.lineTo(Math.cos(ang + 0.08) * r2, Math.sin(ang + 0.08) * r2 * 0.25);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawAnimeBackdrop(ctx: CanvasRenderingContext2D, world: ArenaWorld): void {
  const { w, h, floorY, time, backgroundMode, arenaTheme } = world;
  const meta = ARENA_META[arenaTheme];
  const padX = w * 0.25;
  const padY = h * 0.25;

  if (backgroundMode === 'transparent') {
    return;
  }

  if (backgroundMode === 'chroma') {
    ctx.fillStyle = '#00ff00';
    ctx.fillRect(-padX, -padY, w + padX * 2, h + padY * 2);
    return;
  }

  const dramatic = world.beamClash
    ? world.beamClash.phase === 'firing'
      ? 0.56
      : 0.3
    : world.ultimateSeq
      ? 0.48
      : world.flurryClash
        ? 0.24
        : 0;

  const bg = getArenaBgSprite(arenaTheme);
  if (bg && bg.naturalWidth > 0 && bg.naturalHeight > 0) {
    // Cover-fit painted anime arena with gentle camera parallax overscan
    const targetW = w + padX * 2;
    const targetH = h + padY * 2;
    const imgAspect = bg.naturalWidth / Math.max(1, bg.naturalHeight);
    const boxAspect = targetW / Math.max(1, targetH);
    let drawW = targetW;
    let drawH = targetH;
    if (boxAspect > imgAspect) {
      drawH = drawW / imgAspect;
    } else {
      drawW = drawH * imgAspect;
    }
    const drawX = (w - drawW) * 0.5;
    const drawY = (h - drawH) * 0.5 - 8;
    safeDrawImage(ctx, bg, drawX, drawY, drawW, drawH);

    // Stage-themed atmospheric lighting bloom
    const pulse = 0.14 + Math.sin(time * 1.5) * 0.04;
    const bloom = ctx.createRadialGradient(
      w * 0.5,
      arenaTheme === 'volcano' ? floorY * 0.78 : floorY * 0.64,
      10,
      w * 0.5,
      floorY * 0.68,
      w * 0.65,
    );
    if (arenaTheme === 'cyber') {
      bloom.addColorStop(0, `rgba(56, 189, 248, ${pulse * 1.1})`);
      bloom.addColorStop(0.5, `rgba(232, 121, 249, ${pulse * 0.55})`);
      bloom.addColorStop(1, 'rgba(56, 189, 248, 0)');
    } else if (arenaTheme === 'volcano') {
      bloom.addColorStop(0, `rgba(251, 146, 60, ${pulse * 1.25})`);
      bloom.addColorStop(0.55, `rgba(239, 68, 68, ${pulse * 0.6})`);
      bloom.addColorStop(1, 'rgba(239, 68, 68, 0)');
    } else if (arenaTheme === 'temple') {
      bloom.addColorStop(0, `rgba(254, 249, 195, ${pulse * 1.2})`);
      bloom.addColorStop(0.55, `rgba(125, 211, 252, ${pulse * 0.4})`);
      bloom.addColorStop(1, 'rgba(125, 211, 252, 0)');
    } else {
      bloom.addColorStop(0, `rgba(255, 245, 200, ${pulse})`);
      bloom.addColorStop(0.5, `rgba(251, 146, 60, ${pulse * 0.45})`);
      bloom.addColorStop(1, 'rgba(251, 146, 60, 0)');
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = bloom;
    ctx.fillRect(-padX, -padY, w + padX * 2, floorY + padY + 40);
    ctx.restore();
  } else {
    // Minimal gradient fallback while image loads
    const sky = ctx.createLinearGradient(0, -padY, 0, floorY);
    sky.addColorStop(0, '#1e3a8a');
    sky.addColorStop(0.65, '#3b82f6');
    sky.addColorStop(1, '#fb923c');
    ctx.fillStyle = sky;
    ctx.fillRect(-padX, -padY, w + padX * 2, floorY + padY + 4);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(-padX, floorY, w + padX * 2, h - floorY + padY);
  }

  // Drifting anime atmosphere particles (embers on volcano, neon scan motes on cyber, dust/petals on temple/canyon)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const moteCount = arenaTheme === 'volcano' ? 14 : 9;
  for (let i = 0; i < moteCount; i++) {
    const px = ((i * 67 + time * (arenaTheme === 'volcano' ? 16 : 22)) % (w + 40)) - 20;
    const pyRaw = (i * 93 - time * (arenaTheme === 'volcano' ? 48 : 18)) % (h * 0.72);
    const py = (pyRaw < 0 ? pyRaw + h * 0.72 : pyRaw) + h * 0.14;
    ctx.globalAlpha = 0.25 + ((i * 19) % 5) * 0.08;
    ctx.fillStyle = meta.ambientEmber;
    ctx.beginPath();
    ctx.arc(px, py, arenaTheme === 'volcano' ? 2.1 : 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Subtle ambient pulse during active random Arena Event
  if (world.arenaEvent) {
    const ev = world.arenaEvent;
    const evPulse = 0.08 + Math.sin(time * 7.5) * 0.03;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = evPulse;
    ctx.fillStyle = ev.accentColor;
    ctx.fillRect(-padX, -padY, w + padX * 2, floorY + padY);
    ctx.restore();
  }

  // Dramatic sky darkening during Beam Clash / Ultimate / Flurry
  if (dramatic > 0) {
    ctx.fillStyle = `rgba(6, 10, 24, ${dramatic})`;
    ctx.fillRect(-padX, -padY, w + padX * 2, h + padY * 2);
  }

  drawFloorDestruction(ctx, world);
}

let speedLinesLightStamp: HTMLCanvasElement | null = null;
let speedLinesDarkStamp: HTMLCanvasElement | null = null;
const SPEEDLINE_STAMP_SIZE = 760;

function getSpeedLinesStamp(darkMode: boolean): HTMLCanvasElement | null {
  if (darkMode && speedLinesDarkStamp) return speedLinesDarkStamp;
  if (!darkMode && speedLinesLightStamp) return speedLinesLightStamp;
  if (typeof document === 'undefined') return null;
  try {
    const size = SPEEDLINE_STAMP_SIZE;
    const half = size * 0.5;
    const maxR = half * 1.42;
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    const octx = off.getContext('2d');
    if (!octx) return null;

    octx.translate(half, half);
    const count = 36;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const wave = Math.sin(i * 5.7);
      const innerR = 78 + (wave * 0.5 + 0.5) * 60;
      const width = 0.011 + (i % 3) * 0.008;
      octx.fillStyle = darkMode
        ? i % 2 === 0
          ? '#0a0f18'
          : '#ffffff'
        : i % 4 === 0
          ? 'rgba(255, 251, 235, 0.72)'
          : 'rgba(255, 255, 255, 0.34)';
      octx.beginPath();
      octx.moveTo(Math.cos(angle) * innerR, Math.sin(angle) * innerR);
      octx.lineTo(Math.cos(angle - width) * maxR, Math.sin(angle - width) * maxR);
      octx.lineTo(Math.cos(angle + width) * maxR, Math.sin(angle + width) * maxR);
      octx.closePath();
      octx.fill();
    }
    if (darkMode) speedLinesDarkStamp = off;
    else speedLinesLightStamp = off;
    return off;
  } catch {
    return null;
  }
}

function drawSpeedLines(
  ctx: CanvasRenderingContext2D,
  world: ArenaWorld,
  cx: number,
  cy: number,
  alpha: number,
  darkMode: boolean,
): void {
  if (alpha <= 0.02 || world.backgroundMode === 'transparent') return;
  const stamp = getSpeedLinesStamp(darkMode);
  const maxDim = Math.hypot(world.w, world.h) * 1.9;
  const drawSize = Math.max(SPEEDLINE_STAMP_SIZE, maxDim);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(world.time * (darkMode ? 2.6 : 1.0));
  ctx.globalAlpha = Math.min(1, alpha);
  if (stamp) {
    safeDrawImage(ctx, stamp, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
  }
  ctx.restore();
}

function drawTierBattleAura(
  ctx: CanvasRenderingContext2D,
  f: Fighter,
  time: number,
  bgMode: ArenaWorld['backgroundMode'],
): void {
  const tier = f.auraTier;
  if (!tier || tier === 'none' || f.state === 'ko' || bgMode === 'transparent') return;

  ctx.save();
  ctx.globalCompositeOperation = bgMode === 'normal' ? 'lighter' : 'source-over';
  const pulse = 0.5 + 0.5 * Math.sin(time * 5.2 + f.auraPhase);
  const ringColor =
    tier === 'mythic' ? '#facc15' : tier === 'flame' ? '#fb923c' : f.style.spark;

  // Ground energy ring
  ctx.save();
  ctx.globalAlpha = tier === 'mythic' ? 0.62 : tier === 'flame' ? 0.48 : 0.36;
  ctx.strokeStyle = ringColor;
  ctx.lineWidth = tier === 'mythic' ? 2.4 : 1.7;
  const rx = (tier === 'mythic' ? 38 : tier === 'flame' ? 33 : 28) + pulse * 4;
  const ry = (tier === 'mythic' ? 12 : 9.5) + pulse * 1.5;
  ctx.beginPath();
  ctx.ellipse(f.x, f.y - 2, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  if (tier === 'flame' || tier === 'mythic') {
    // Rising halo aura around torso
    const halo = ctx.createRadialGradient(f.x, f.y - 62, 6, f.x, f.y - 62, tier === 'mythic' ? 76 : 64);
    halo.addColorStop(0, tier === 'mythic' ? 'rgba(250, 204, 21, 0.24)' : f.style.auraMid + '0.2)');
    halo.addColorStop(0.55, f.style.auraOuter + '0.1)');
    halo.addColorStop(1, f.style.auraOuter + '0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.ellipse(f.x, f.y - 62, tier === 'mythic' ? 54 : 44, tier === 'mythic' ? 84 : 72, 0, 0, Math.PI * 2);
    ctx.fill();

    // Orbiting energy motes
    const moteCount = tier === 'mythic' ? 4 : 3;
    for (let i = 0; i < moteCount; i++) {
      const ang = time * (tier === 'mythic' ? 3.2 : 2.3) + (i * Math.PI * 2) / moteCount;
      const mx = f.x + Math.cos(ang) * (tier === 'mythic' ? 34 : 27);
      const my = f.y - 54 + Math.sin(ang * 1.4) * 26 - ((time * 28 + i * 18) % 24) * 0.4;
      ctx.globalAlpha = 0.78;
      ctx.fillStyle = i % 2 === 0 ? ringColor : f.style.spark;
      ctx.beginPath();
      ctx.arc(mx, my, tier === 'mythic' ? 3.1 : 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (tier === 'mythic') {
    // Rotating golden mythic rune ring at feet
    ctx.save();
    ctx.translate(f.x, f.y - 2);
    ctx.scale(1, 0.34);
    ctx.rotate(time * 1.7);
    ctx.globalAlpha = 0.65;
    ctx.strokeStyle = f.style.spark;
    ctx.lineWidth = 2.4;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  ctx.restore();
}

function drawOrganicKiAura(
  ctx: CanvasRenderingContext2D,
  f: Fighter,
  time: number,
  floorY: number,
  bgMode: ArenaWorld['backgroundMode'] = 'normal',
): void {
  if (f.state === 'ko') return;
  drawTierBattleAura(ctx, f, time, bgMode);
  const enraged = isFighterEnraged(f);
  const transition = computeKiAuraTransition({
    enraged,
    powerTimer: f.powerTimer,
    transformFlash: f.transformFlash,
    transformDuration: f.transformDuration,
  });

  // Calm state: NO blazing Ki aura! Only a faint tense warning glow once Rage >= 65%
  if (!transition.active) {
    if (f.rage >= 65 && bgMode !== 'transparent') {
      const chargeRatio = (f.rage - 65) / 35;
      ctx.save();
      ctx.globalCompositeOperation = bgMode === 'normal' ? 'lighter' : 'source-over';
      ctx.globalAlpha = 0.18 + chargeRatio * 0.25 + Math.sin(time * 24) * 0.08;
      const g = ctx.createRadialGradient(f.x, f.y - 68, 8, f.x, f.y - 68, 74);
      g.addColorStop(0, f.style.spark);
      g.addColorStop(1, f.style.auraOuter + '0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(f.x, f.y - 68, 56, 82, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    return;
  }

  // Dramatic radial spotlight contrast around fighter during Ki gather & eruption
  if (transition.vignetteAlpha > 0.01 && bgMode === 'normal') {
    ctx.save();
    const vig = ctx.createRadialGradient(f.x, f.y - 68, 46, f.x, f.y - 68, 280);
    vig.addColorStop(0, 'rgba(4, 8, 18, 0)');
    vig.addColorStop(0.55, `rgba(4, 8, 18, ${(transition.vignetteAlpha * 0.55).toFixed(3)})`);
    vig.addColorStop(1, `rgba(2, 5, 14, ${transition.vignetteAlpha.toFixed(3)})`);
    ctx.fillStyle = vig;
    ctx.fillRect(f.x - 420, f.y - 640, 840, 740);
    ctx.restore();
  }

  const s = Math.max(0.75, f.auraScale * transition.scaleBoost);
  const auraKey: VfxSpriteKey =
    f.style.key === 'solar' || f.style.key === 'crimson' || f.style.key === 'amber'
      ? 'aura_solar'
      : f.style.key === 'azure' || f.style.key === 'emerald'
        ? 'aura_azure'
        : 'aura_violet';
  const auraImg = getVfxSprite(auraKey);
  const auraFilter =
    f.style.key === 'emerald'
      ? 'hue-rotate(-38deg) saturate(1.15)'
      : f.style.key === 'crimson'
        ? 'hue-rotate(-18deg) saturate(1.2)'
        : f.hueShift
          ? `hue-rotate(${f.hueShift}deg)`
          : 'none';

  ctx.save();
  // Use additive glow on the rich painted canyon; keep source-over on chroma/transparent so colors never clip into green!
  ctx.globalCompositeOperation = bgMode === 'normal' ? 'lighter' : 'source-over';

  // Phase 1 (Gather): Contracting spinning Ki compression core & inward needles
  if (transition.gatherIntensity > 0.02 && bgMode !== 'transparent') {
    const gPow = transition.gatherIntensity;
    const shrink = 1 - transition.gatherProgress * 0.68;
    const coreX = f.x;
    const coreY = f.y - 66;
    const ringR = 54 * shrink + Math.sin(time * 42) * 3;
    ctx.save();
    ctx.globalAlpha = 0.85 * gPow;
    const coreGrad = ctx.createRadialGradient(coreX, coreY, 2, coreX, coreY, ringR * 1.45);
    coreGrad.addColorStop(0, '#ffffff');
    coreGrad.addColorStop(0.35, f.style.spark);
    coreGrad.addColorStop(1, f.style.auraOuter + '0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(coreX, coreY, ringR * 1.45, 0, Math.PI * 2);
    ctx.fill();

    // Rotating compression halo ring
    ctx.translate(coreX, coreY);
    ctx.rotate(-time * 9.5);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(10, ringR), 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Inward converging rays
    ctx.strokeStyle = f.style.spark;
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rIn = Math.max(8, ringR * 0.35);
      const rOut = Math.max(18, ringR * 1.85);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
      ctx.lineTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Phase 2 (Eruption): Multi-layered tapered anime Ki eruption pillar + rising streaks
  if (transition.pillarIntensity > 0.01 && bgMode !== 'transparent') {
    const tf = transition.pillarIntensity;
    const pulseW = 1 + Math.sin(time * 48) * 0.08;
    const outerHalfW = (54 + tf * 28) * pulseW;
    const innerHalfW = (18 + tf * 10) * pulseW;
    const topY = f.y - 440;
    ctx.save();

    // Soft outer elemental energy column (fades gracefully vertically toward top)
    const beamGrad = ctx.createLinearGradient(f.x - outerHalfW, 0, f.x + outerHalfW, 0);
    beamGrad.addColorStop(0, f.style.auraOuter + '0)');
    beamGrad.addColorStop(0.28, f.style.auraMid + '0.52)');
    beamGrad.addColorStop(0.5, f.style.spark);
    beamGrad.addColorStop(0.72, f.style.auraMid + '0.52)');
    beamGrad.addColorStop(1, f.style.auraOuter + '0)');
    ctx.globalAlpha = tf * 0.88;
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(f.x - outerHalfW * 1.12, f.y + 8);
    ctx.lineTo(f.x - outerHalfW * 0.56, topY);
    ctx.lineTo(f.x + outerHalfW * 0.56, topY);
    ctx.lineTo(f.x + outerHalfW * 1.12, f.y + 8);
    ctx.closePath();
    ctx.fill();

    // Blazing white-hot inner plasma shaft
    const coreGrad = ctx.createLinearGradient(f.x - innerHalfW, 0, f.x + innerHalfW, 0);
    coreGrad.addColorStop(0, 'rgba(255,255,255,0)');
    coreGrad.addColorStop(0.5, '#ffffff');
    coreGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = Math.min(1, tf * 1.05);
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.moveTo(f.x - innerHalfW, f.y + 4);
    ctx.lineTo(f.x - innerHalfW * 0.45, topY + 40);
    ctx.lineTo(f.x + innerHalfW * 0.45, topY + 40);
    ctx.lineTo(f.x + innerHalfW, f.y + 4);
    ctx.closePath();
    ctx.fill();

    // Upward kinetic pillar light streaks
    ctx.strokeStyle = '#ffffff';
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const offsetFrac = ((i * 0.37) % 1) - 0.5;
      const sx = f.x + offsetFrac * outerHalfW * 1.15;
      const cycle = ((time * 4.4 + i * 0.23) % 1);
      const sy = f.y + 10 - cycle * 360;
      ctx.globalAlpha = tf * (1 - cycle) * 0.85;
      ctx.lineWidth = i % 2 === 0 ? 2.4 : 1.5;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - offsetFrac * 8, sy - 42 - (i % 3) * 16);
      ctx.stroke();
    }

    // Ground eruption blast disk
    const groundBlast = ctx.createRadialGradient(f.x, f.y + 2, 4, f.x, f.y + 2, outerHalfW * 1.65);
    groundBlast.addColorStop(0, '#ffffff');
    groundBlast.addColorStop(0.38, f.style.spark);
    groundBlast.addColorStop(1, f.style.auraOuter + '0)');
    ctx.globalAlpha = tf * 0.9;
    ctx.fillStyle = groundBlast;
    ctx.beginPath();
    ctx.ellipse(f.x, f.y + 2, outerHalfW * 1.65, 22 + tf * 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Swirling ground Ki vortex anchored cleanly to the arena floor plane (never floats mid-air!)
  const opacity = transition.auraOpacity;
  if (opacity > 0.04 && bgMode !== 'transparent') {
    const heightAbove = Math.max(0, floorY - f.y);
    const groundScale = Math.max(0.45, 1 - heightAbove / 260);
    const vortexR = 38 * Math.min(1.45, s * 0.86) * groundScale;
    ctx.save();
    ctx.translate(f.x, floorY + 2);
    ctx.scale(1, 0.28);
    ctx.rotate(time * 4.8);
    ctx.globalAlpha = opacity * groundScale * (0.52 + Math.sin(time * 18) * 0.12);
    ctx.strokeStyle = f.style.spark;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, vortexR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(-time * 8.4);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([8, 12]);
    ctx.beginPath();
    ctx.arc(0, 0, vortexR * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Rising helical Ki energy ribbons wrapping smoothly around the fighter
  if (opacity > 0.15 && bgMode !== 'transparent') {
    const ribbonBoost = transition.pillarIntensity > 0 ? 1 + transition.pillarIntensity * 0.85 : 1;
    const clampedS = Math.min(1.45, s);
    ctx.save();
    for (let rIdx = 0; rIdx < 2; rIdx++) {
      const phaseOffset = rIdx * Math.PI;
      ctx.strokeStyle = rIdx === 0 ? f.style.spark : '#ffffff';
      ctx.lineWidth = (rIdx === 0 ? 2.6 : 1.5) * ribbonBoost;
      ctx.lineCap = 'round';
      ctx.globalAlpha = opacity * (rIdx === 0 ? 0.56 : 0.42) * Math.min(1.2, ribbonBoost);
      ctx.beginPath();
      const steps = 14;
      for (let k = 0; k <= steps; k++) {
        const t = k / steps;
        const ry = f.y + 4 - t * (128 * clampedS * (transition.pillarIntensity > 0 ? 1.25 : 1));
        const rx =
          f.x +
          Math.sin(t * 7.2 - time * 11 + phaseOffset) *
            (28 * clampedS * (1 - t * 0.35));
        if (k === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  if (auraImg && opacity > 0.02) {
    const flickerX = 1 + Math.sin(time * 24 + f.bounce) * 0.05;
    const flickerY = 1 + Math.cos(time * 29 + f.auraPhase) * 0.065;
    const clampedS = Math.min(1.48, s);
    const baseW = (f.style.key === 'solar' ? 150 : 140) * clampedS;
    const baseH = 212 * clampedS;

    if (bgMode === 'normal') {
      const haloR = 102 * clampedS;
      const halo = ctx.createRadialGradient(f.x, f.y - 80, 10, f.x, f.y - 80, haloR);
      halo.addColorStop(0, f.style.auraCore + `${(0.36 * opacity).toFixed(3)})`);
      halo.addColorStop(0.45, f.style.auraMid + `${(0.2 * opacity).toFixed(3)})`);
      halo.addColorStop(1, f.style.auraOuter + '0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.ellipse(f.x, f.y - 80, haloR * 0.78, haloR * 1.1, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Outer blazing anime flame aura sprite (offscreen filter cached, zero main-ctx filter)
    const auraDraw =
      auraFilter !== 'none'
        ? getFilteredSprite(auraImg, `aura:${auraKey}`, auraFilter, 256)
        : auraImg;

    ctx.save();
    ctx.globalAlpha = (bgMode === 'chroma' ? 0.92 : 0.72) * opacity;
    ctx.translate(f.x, f.y + 16);
    ctx.scale(flickerX, flickerY);
    safeDrawImage(ctx, auraDraw, -baseW * 0.5, -baseH, baseW, baseH);

    // Secondary fast counter-pulsing inner flare
    ctx.globalAlpha = (bgMode === 'chroma' ? 0.45 : 0.28 + Math.sin(time * 32) * 0.09) * opacity;
    ctx.scale(-0.84, 0.94);
    safeDrawImage(ctx, auraDraw, -baseW * 0.5, -baseH * 0.96, baseW, baseH);
    ctx.restore();

    // Dynamic rising procedural anime flame tongues & Ki wind wisps
    if (bgMode !== 'transparent') {
      ctx.save();
      for (let i = 0; i < 4; i++) {
        const sideSign = i % 2 === 0 ? -1 : 1;
        const speed = 2.9 + i * 0.75;
        const cycle = (time * speed + i * 0.31) % 1;
        const xSpread = (16 + (i >> 1) * 14) * clampedS * sideSign;
        const sway = Math.sin(time * 16 + i * 2.1) * 7;
        const wx = f.x + xSpread + sway;
        const wyBase = f.y - 12 - cycle * 95 * clampedS;
        const wHeight = (36 + (i % 2) * 16) * (1 - cycle * 0.45) * clampedS;
        const wWidth = (7 + (1 - cycle) * 5) * clampedS;
        ctx.globalAlpha = opacity * Math.sin(cycle * Math.PI) * 0.62;
        ctx.fillStyle = i % 2 === 0 ? f.style.spark : '#ffffff';
        ctx.beginPath();
        ctx.moveTo(wx, wyBase);
        ctx.quadraticCurveTo(wx + wWidth * sideSign, wyBase - wHeight * 0.5, wx + sway * 0.4, wyBase - wHeight);
        ctx.quadraticCurveTo(wx - wWidth * 0.55 * sideSign, wyBase - wHeight * 0.45, wx, wyBase);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.restore();
    return;
  }

  const haloR = 104 * s;
  ctx.globalAlpha = opacity;
  const halo = ctx.createRadialGradient(f.x, f.y - 78, 8, f.x, f.y - 78, haloR);
  halo.addColorStop(0, f.style.auraCore + '0.52)');
  halo.addColorStop(1, f.style.auraOuter + '0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.ellipse(f.x, f.y - 78, haloR * 0.82, haloR * 1.15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSpriteAfterimage(
  ctx: CanvasRenderingContext2D,
  styleKey: FighterStyleKey,
  pose: SpritePoseKey,
  x: number,
  y: number,
  facing: 1 | -1,
  tilt: number,
  tint: string,
  alpha: number,
  superMode = false,
  hueShift = 0,
): void {
  const sil = getTintedSprite(styleKey, pose, tint, superMode);
  if (!sil) return;
  const drawSil = hueShift
    ? getFilteredSprite(sil, `after:${styleKey}:${pose}:${tint}:${superMode ? 1 : 0}`, `hue-rotate(${hueShift}deg)`, 256)
    : sil;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(0.85, alpha));
  ctx.globalCompositeOperation = 'lighter';
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  ctx.rotate(tilt * 0.28);
  safeDrawImage(ctx, drawSil, -SPRITE_SIZE * 0.5, -SPRITE_FOOT_OFFSET, SPRITE_SIZE, SPRITE_SIZE);
  ctx.restore();
}

interface CombatTransform {
  offsetX: number;
  offsetY: number;
  rot: number;
  scaleX: number;
  scaleY: number;
}

function computeCombatTransform(f: Fighter): CombatTransform {
  const t: CombatTransform = { offsetX: 0, offsetY: 0, rot: 0, scaleX: 1, scaleY: 1 };
  const act = f.action;
  if (!act) return t;

  const p = act.phase;
  const isWindup = p === 'anticipation' || p === 'windup';
  const isStrike = p === 'impact' || p === 'follow';

  let kind = act.type;
  if (kind === 'rush') {
    const stepMod = act.step % 4;
    kind = stepMod === 0 ? 'jab' : stepMod === 1 ? 'uppercut' : stepMod === 2 ? 'roundhouse' : 'meteorHook';
  }

  switch (kind) {
    case 'jab':
      if (isWindup) {
        t.offsetX = -5;
        t.rot = -0.12;
      } else if (isStrike) {
        t.offsetX = act.step % 2 === 0 ? 12 : 10;
        t.rot = act.step % 2 === 0 ? 0.14 : 0.2;
        t.scaleX = act.step % 2 === 0 ? 1.12 : 1.09;
        t.scaleY = 0.96;
      }
      break;
    case 'cross':
      if (isWindup) {
        t.offsetX = -9;
        t.rot = -0.22;
        t.scaleX = 0.94;
      } else if (isStrike) {
        t.offsetX = 16;
        t.rot = 0.32;
        t.scaleX = 1.22;
        t.scaleY = 0.91;
      }
      break;
    case 'uppercut':
      if (isWindup) {
        t.offsetY = 9;
        t.rot = -0.16;
        t.scaleY = 0.9;
      } else if (isStrike) {
        t.offsetX = 8;
        t.offsetY = -22;
        t.rot = -0.32;
        t.scaleX = 0.95;
        t.scaleY = 1.15;
      }
      break;
    case 'meteorHook':
      if (isWindup) {
        t.offsetY = -24;
        t.rot = -0.22;
      } else if (isStrike) {
        t.offsetX = 14;
        t.offsetY = -6;
        t.rot = 0.42;
        t.scaleX = 1.15;
        t.scaleY = 0.92;
      }
      break;
    case 'roundhouse':
      if (isWindup) {
        t.offsetX = -7;
        t.rot = -0.2;
      } else if (isStrike) {
        t.offsetX = 14;
        t.offsetY = -9;
        t.rot = -0.16;
        t.scaleX = 1.18;
        t.scaleY = 0.96;
      }
      break;
    case 'axeKick':
      if (p === 'anticipation') {
        t.offsetY = -14;
        t.rot = -0.38;
      } else if (p === 'windup') {
        t.offsetY = -26;
        t.rot = -2.2;
      } else if (isStrike) {
        t.offsetX = 12;
        t.offsetY = -6;
        t.rot = 0.44;
        t.scaleY = 1.1;
      }
      break;
    case 'risingKnee':
      if (isWindup) {
        t.offsetY = 8;
        t.rot = 0.12;
      } else if (isStrike) {
        t.offsetX = 13;
        t.offsetY = -20;
        t.rot = -0.34;
        t.scaleX = 1.06;
        t.scaleY = 1.14;
      }
      break;
    case 'dropkick':
      if (isWindup) {
        t.offsetY = -14;
        t.rot = -0.18;
      } else if (isStrike) {
        t.offsetX = 15;
        t.offsetY = -17;
        t.rot = 0.54;
        t.scaleX = 1.22;
        t.scaleY = 0.88;
      }
      break;
    case 'sweepKick':
      if (isWindup) {
        t.offsetY = 9;
        t.rot = -0.12;
      } else if (isStrike) {
        t.offsetX = 14;
        t.offsetY = 13;
        t.rot = -0.26;
        t.scaleX = 1.2;
        t.scaleY = 0.84;
      }
      break;
  }
  return t;
}

function drawFighter(ctx: CanvasRenderingContext2D, world: ArenaWorld, f: Fighter): void {
  const heightAbove = Math.max(0, world.floorY - f.y);
  const shadowScale = Math.max(0.32, 1 - heightAbove / 280);

  if (world.backgroundMode !== 'transparent') {
    ctx.fillStyle =
      world.backgroundMode === 'chroma'
        ? 'rgba(0, 80, 0, 0.26)'
        : `rgba(18, 12, 10, ${0.46 * shadowScale})`;
    ctx.beginPath();
    ctx.ellipse(f.x, world.floorY + 6, 40 * shadowScale, 10 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawOrganicKiAura(ctx, f, world.time, world.floorY, world.backgroundMode);

  // Z-Vanish streak beam
  if (f.vanishFlash > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = f.vanishFlash / 0.14;
    ctx.fillStyle = f.style.spark;
    ctx.beginPath();
    ctx.ellipse(f.x, f.y - 78, 7, 110, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(f.x, f.y - 78, 3, 86, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const pose = resolveSpritePose(f);
  const superMode = isFighterEnraged(f);
  const sprite = getFighterSprite(f.style.key, pose, superMode);
  if (!sprite) return;

  const breathY = f.state === 'idle' || f.state === 'hover' ? Math.sin(f.bounce) * 0.024 : 0;
  const breathX = f.state === 'idle' || f.state === 'hover' ? -Math.sin(f.bounce) * 0.015 : 0;
  const isWalking = pose === 'walk';
  const isJumping = pose === 'jump';
  const stridePhase = world.time * 13.5 + (f.side === 'p1' ? 0 : 1.7);
  const walkBob = isWalking ? -Math.abs(Math.sin(stridePhase)) * 4.5 : 0;
  const walkTilt = isWalking ? Math.sin(stridePhase) * 0.055 + 0.08 : 0;
  const jumpTilt = isJumping ? Math.max(-0.18, Math.min(0.2, f.vy * 0.00045)) : 0;
  const bob = (f.state === 'hover' ? Math.sin(f.bounce) * 5 : 0) + walkBob;

  // Dynamic directional lean & per-move punch/kick choreography transform
  const combat = f.state === 'ko' ? { offsetX: 0, offsetY: -24, rot: -1.25, scaleX: 1, scaleY: 1 } : computeCombatTransform(f);
  const baseRot = f.state === 'ko' ? 0 : Math.max(-0.24, Math.min(0.24, f.torsoTilt * 0.28 + f.vx * 0.00038 + walkTilt + jumpTilt));
  const rot = baseRot + combat.rot;

  ctx.save();
  ctx.translate(f.x + combat.offsetX * f.facing, f.y + bob + combat.offsetY);
  ctx.scale(f.facing * (f.squashX + breathX) * combat.scaleX, (f.squashY + breathY) * combat.scaleY);
  ctx.rotate(rot);

  // Subtle rim-light aura silhouette glowing directly around the enraged Super fighter
  if (superMode && f.state !== 'ko') {
    const auraTrans = computeKiAuraTransition({
      enraged: superMode,
      powerTimer: f.powerTimer,
      transformFlash: f.transformFlash,
      transformDuration: f.transformDuration,
    });
    const rim = getTintedSprite(f.style.key, pose, f.style.spark, superMode);
    if (rim && auraTrans.auraOpacity > 0.02) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = (0.42 + Math.sin(world.time * 24) * 0.1) * auraTrans.auraOpacity;
      const pulse = 1.055;
      safeDrawImage(
        ctx,
        rim,
        -SPRITE_SIZE * 0.5 * pulse,
        -SPRITE_FOOT_OFFSET * pulse + 6,
        SPRITE_SIZE * pulse,
        SPRITE_SIZE * pulse,
      );
      ctx.restore();
    }
  }

  // Crisp theatrical anime character sprite (Base calm hair vs Super transformed hair)
  const mainSprite = f.hueShift
    ? getFilteredSprite(sprite, `fighter:${f.style.key}:${pose}:${superMode ? 1 : 0}`, `hue-rotate(${f.hueShift}deg)`, 256)
    : sprite;
  safeDrawImage(
    ctx,
    mainSprite,
    -SPRITE_SIZE * 0.5,
    -SPRITE_FOOT_OFFSET,
    SPRITE_SIZE,
    SPRITE_SIZE,
  );

  // Anime golden-white silhouette flash on impact hit or Super transformation burst
  if (f.hitFlash > 0 || f.transformFlash > 0.35) {
    const flashCol = f.transformFlash > 0.35 ? f.style.spark : '#fef08a';
    const flashSil = getTintedSprite(f.style.key, pose, flashCol, superMode);
    if (flashSil) {
      ctx.save();
      const hitA = f.hitFlash > 0 ? Math.min(0.75, (f.hitFlash / 0.14) * 0.85) : 0;
      const trA = f.transformFlash > 0.35 ? (f.transformFlash - 0.35) / 0.35 * 0.72 : 0;
      ctx.globalAlpha = Math.max(hitA, trA);
      safeDrawImage(
        ctx,
        flashSil,
        -SPRITE_SIZE * 0.5,
        -SPRITE_FOOT_OFFSET,
        SPRITE_SIZE,
        SPRITE_SIZE,
      );
      ctx.restore();
    }
  }

  // Subtle elemental status overlay (Burn / Frost Chill / Thunder Shock)
  if (f.state !== 'ko' && (f.burnTimer > 0 || f.chillTimer > 0 || f.shockTimer > 0)) {
    const statusCol = f.shockTimer > 0 ? '#fde047' : f.burnTimer > 0 ? '#fb923c' : '#38bdf8';
    const statusSil = getTintedSprite(f.style.key, pose, statusCol, superMode);
    if (statusSil) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.24 + Math.sin(world.time * 18) * 0.08;
      safeDrawImage(
        ctx,
        statusSil,
        -SPRITE_SIZE * 0.5,
        -SPRITE_FOOT_OFFSET,
        SPRITE_SIZE,
        SPRITE_SIZE,
      );
      ctx.restore();
    }
  }

  // Elemental Infusion Affliction indicator & glow
  if (f.state !== 'ko' && f.elementalAffliction && f.elementalAffliction.timer > 0) {
    const affCol = FIGHTER_STYLES[f.elementalAffliction.style].spark;
    const affSil = getTintedSprite(f.style.key, pose, affCol, superMode);
    if (affSil) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.32 + Math.sin(world.time * 22) * 0.12;
      safeDrawImage(
        ctx,
        affSil,
        -SPRITE_SIZE * 0.5,
        -SPRITE_FOOT_OFFSET,
        SPRITE_SIZE,
        SPRITE_SIZE,
      );
      ctx.restore();
    }

    // Floating elemental diamond badge above head with timer arc
    const badgeY = -SPRITE_FOOT_OFFSET - 14;
    const pulse = 1 + Math.sin(world.time * 16) * 0.16;
    ctx.save();
    ctx.translate(0, badgeY);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = affCol;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(6, 0);
    ctx.lineTo(0, 6);
    ctx.lineTo(-6, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const ratio = Math.max(0, Math.min(1, f.elementalAffliction.timer / f.elementalAffliction.maxTimer));
    ctx.beginPath();
    ctx.arc(0, 0, 9, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * ratio);
    ctx.strokeStyle = affCol;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawAssistStrikers(ctx: CanvasRenderingContext2D, world: ArenaWorld): void {
  if (!world.assistStrikers || world.assistStrikers.length === 0) return;
  for (const st of world.assistStrikers) {
    const pose = st.slashDone ? 'attack' : 'jump';
    const sprite = getFighterSprite(st.style.key, pose, false);
    if (!sprite) continue;

    const progress = 1 - Math.max(0, st.timer / st.maxTimer);
    const fade = Math.min(1, st.timer * 3.5, progress * 4);
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, fade));
    ctx.translate(st.x, st.y);
    ctx.scale(st.facing * 0.9, 0.9);

    // Glowing aura ring behind assist striker
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const grad = ctx.createRadialGradient(0, -68, 6, 0, -68, 48);
    grad.addColorStop(0, '#38bdf8');
    grad.addColorStop(0.5, 'rgba(56, 189, 248, 0.45)');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -68, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    safeDrawImage(
      ctx,
      sprite,
      -SPRITE_SIZE * 0.5,
      -SPRITE_FOOT_OFFSET,
      SPRITE_SIZE,
      SPRITE_SIZE,
    );
    ctx.restore();

    // Crisp tag above striker
    ctx.save();
    ctx.translate(st.x, st.y - 146);
    ctx.fillStyle = 'rgba(11, 18, 28, 0.88)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-48, -10, 96, 20, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.font = "900 8.5px 'Segoe UI', sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`ASSIST · ${st.supporter.toUpperCase()}`, 0, 1);
    ctx.restore();
  }
}

function drawSingleNameplate(
  ctx: CanvasRenderingContext2D,
  f: Fighter,
  time: number,
  rect: { x: number; y: number; w: number; h: number; badgeX: number; badgeY: number; showBadge: boolean },
): void {
  const { x, y, w: pw } = rect;
  const hpPct = Math.max(0, f.hp / f.maxHp);
  const trailPct = Math.max(hpPct, Math.min(1, f.displayHp / f.maxHp));

  ctx.save();
  // Compact Level & Win Streak pill floating cleanly above nameplate
  const lv = f.level || 1;
  const streak = f.winStreak || 0;
  const tierBorder =
    f.auraTier === 'mythic'
      ? '#facc15'
      : f.auraTier === 'flame'
        ? '#fb923c'
        : f.auraTier === 'spark'
          ? '#38bdf8'
          : 'rgba(148, 163, 184, 0.45)';
  const lvLabel = `LV.${lv}`;
  ctx.font = "900 6.5px 'Segoe UI', sans-serif";
  const lvW = Math.max(24, Math.ceil(ctx.measureText(lvLabel).width) + 7);
  ctx.fillStyle = 'rgba(10, 16, 28, 0.92)';
  ctx.strokeStyle = tierBorder;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y - 12.5, lvW, 10.5, 3.5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = f.auraTier === 'mythic' ? '#fde047' : '#e2e8f0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(lvLabel, x + lvW * 0.5, y - 7);

  if (streak >= 2) {
    const streakLabel = `W${streak}`;
    const stW = Math.max(20, Math.ceil(ctx.measureText(streakLabel).width) + 7);
    const stX = x + lvW + 3;
    ctx.fillStyle = 'rgba(180, 83, 9, 0.95)';
    ctx.strokeStyle = '#fde047';
    ctx.beginPath();
    ctx.roundRect(stX, y - 12.5, stW, 10.5, 3.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.fillText(streakLabel, stX + stW * 0.5, y - 7);
  }

  ctx.fillStyle = 'rgba(10, 16, 26, 0.88)';
  ctx.strokeStyle = f.powerTimer > 0 ? f.style.spark : 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = f.powerTimer > 0 ? 1.8 : 1;
  ctx.beginPath();
  ctx.roundRect(x, y, pw, 20, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = colorForName(f.name);
  ctx.beginPath();
  ctx.arc(x + 10.5, y + 10, 6.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = "900 8px 'Segoe UI', sans-serif";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(f.name.charAt(0).toUpperCase(), x + 10.5, y + 10.5);

  const perk = ELEMENT_PERKS[f.style.key];
  const badgeText = perk.shortBadge;
  ctx.font = "900 6.5px 'Segoe UI', sans-serif";
  const badgeW = Math.max(18, Math.ceil(ctx.measureText(badgeText).width) + 6);
  const badgeX = x + pw - badgeW - 3;

  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 19, y + 1, Math.max(20, badgeX - (x + 21)), 18);
  ctx.clip();
  ctx.fillStyle = '#f8fafc';
  ctx.font = "800 10px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = 'left';
  ctx.fillText(f.name.slice(0, 10), x + 20, y + 10.5);
  ctx.restore();

  ctx.fillStyle = perk.badgeColor;
  ctx.beginPath();
  ctx.roundRect(badgeX, y + 4.5, badgeW, 11, 3.5);
  ctx.fill();
  ctx.fillStyle = f.style.key === 'amber' ? '#090e18' : '#ffffff';
  ctx.font = "900 6.5px 'Segoe UI', sans-serif";
  ctx.textAlign = 'center';
  ctx.fillText(badgeText, badgeX + badgeW * 0.5, y + 10.3);

  const barX = x + 2;
  const barY = y + 22.5;
  const barW = pw - 4;
  ctx.fillStyle = '#090e16';
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, 10, 4);
  ctx.fill();

  if (trailPct > hpPct) {
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.roundRect(barX + 1.5, barY + 1.5, (barW - 3) * trailPct, 7, 3);
    ctx.fill();
  }

  if (hpPct > 0) {
    const barGrad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
    if (hpPct > 0.35) {
      barGrad.addColorStop(0, '#16a34a');
      barGrad.addColorStop(1, '#4ade80');
    } else {
      barGrad.addColorStop(0, '#b91c1c');
      barGrad.addColorStop(1, '#f87171');
    }
    ctx.fillStyle = barGrad;
    ctx.beginPath();
    ctx.roundRect(barX + 1.5, barY + 1.5, (barW - 3) * hpPct, 7, 3);
    ctx.fill();
  }

  ctx.fillStyle = '#ffffff';
  ctx.font = "900 8px 'Segoe UI', sans-serif";
  ctx.textAlign = 'center';
  ctx.fillText(Math.ceil(f.hp).toLocaleString(), x + pw * 0.5, barY + 5.2);

  // Rage / Super Awakening gauge bar below HP bar
  const superMode = isFighterEnraged(f);
  const ragePct = superMode ? Math.max(0.08, Math.min(1, f.powerTimer / 10.5)) : Math.max(0, Math.min(1, f.rage / 100));
  const rageY = barY + 12;
  ctx.fillStyle = '#090e16';
  ctx.beginPath();
  ctx.roundRect(barX, rageY, barW, 5.5, 3);
  ctx.fill();
  if (ragePct > 0) {
    const rageGrad = ctx.createLinearGradient(barX, rageY, barX + barW, rageY);
    if (superMode) {
      rageGrad.addColorStop(0, f.style.spark);
      rageGrad.addColorStop(1, '#ffffff');
    } else {
      rageGrad.addColorStop(0, '#f59e0b');
      rageGrad.addColorStop(1, '#ef4444');
    }
    ctx.fillStyle = rageGrad;
    ctx.beginPath();
    ctx.roundRect(barX + 1, rageY + 1, (barW - 2) * ragePct, 3.5, 2);
    ctx.fill();
  }

  if (rect.showBadge) {
    const bx = rect.badgeX;
    const by = rect.badgeY + Math.sin(time * 4.5) * 2;
    ctx.fillStyle = '#0b1019';
    ctx.beginPath();
    ctx.roundRect(bx - 15.5, by - 15.5, 31, 31, 8);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.roundRect(bx - 13.5, by - 13.5, 27, 27, 6.5);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.font = "900 13px 'Impact', 'Arial Black', sans-serif";
    ctx.fillText(String(f.wins), bx, by - 2);
    ctx.font = "900 6.5px 'Segoe UI', sans-serif";
    ctx.fillText('WINS', bx, by + 8.5);

    const bounty = computeChampionBounty(f.wins);
    if (bounty.active) {
      const btyY = by + 22;
      ctx.fillStyle = '#090e18';
      ctx.beginPath();
      ctx.roundRect(bx - 21, btyY - 5.5, 42, 11, 4);
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.font = "900 6.2px 'Segoe UI', sans-serif";
      ctx.fillText(`★ +${bounty.bountyPoints}`, bx, btyY + 0.5);
    }
  }
  ctx.restore();
}

function drawNameplates(ctx: CanvasRenderingContext2D, world: ArenaWorld, hideWinBadge: boolean): void {
  const layout = layoutNameplates({
    stageW: world.w,
    stageH: world.h,
    camX: world.camera.x,
    camY: world.camera.y,
    camZoom: world.camera.zoom,
    p1X: world.p1.x,
    p1Y: world.p1.y,
    p1Wins: world.p1.wins,
    p2X: world.p2.x,
    p2Y: world.p2.y,
    p2Wins: world.p2.wins,
    hideWinBadge,
    topSafePx: 168,
    leftObstacle: {
      right: 126,
      top: world.h * 0.30,
      bottom: world.h * 0.54,
    },
  });
  drawSingleNameplate(ctx, world.p1, world.time, layout.p1);
  drawSingleNameplate(ctx, world.p2, world.time, layout.p2);
}

function drawBeamShaft(
  ctx: CanvasRenderingContext2D,
  xStart: number,
  xEnd: number,
  y: number,
  halfW: number,
  outerCol: string,
  midCol: string,
  dir: 1 | -1,
  time: number,
  electricMode = false,
  bgMode: ArenaWorld['backgroundMode'] = 'normal',
  hueFilter = 'none',
): void {
  const beamImg = getVfxSprite(electricMode ? 'fx_beam_azure' : 'fx_beam_solar');
  const len = Math.max(24, Math.abs(xEnd - xStart));

  if (beamImg) {
    const beamDraw =
      hueFilter !== 'none'
        ? getFilteredSprite(beamImg, `beam:${electricMode ? 'azure' : 'solar'}`, hueFilter, 320)
        : beamImg;
    const pulseY = 1 + Math.sin(time * 38) * 0.08;
    const beamH = halfW * 5.2 * pulseY;
    ctx.save();
    ctx.globalCompositeOperation = bgMode === 'normal' ? 'lighter' : 'source-over';
    ctx.translate(xStart, y);
    ctx.scale(dir, 1);
    // Align muzzle ring flare cleanly right over caster's palms
    safeDrawImage(ctx, beamDraw, -len * 0.11, -beamH * 0.5, len * 1.14, beamH);
    // Secondary shimmering core pass on canyon background
    if (bgMode === 'normal') {
      ctx.globalAlpha = 0.55 + Math.sin(time * 46) * 0.15;
      safeDrawImage(ctx, beamDraw, -len * 0.09, -beamH * 0.38, len * 1.1, beamH * 0.76);
    }
    ctx.restore();
    return;
  }

  // Fallback thin gradient bar while image initializes
  ctx.save();
  ctx.fillStyle = outerCol;
  ctx.fillRect(Math.min(xStart, xEnd), y - halfW, len, halfW * 2);
  ctx.fillStyle = midCol;
  ctx.fillRect(Math.min(xStart, xEnd), y - halfW * 0.55, len, halfW * 1.1);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(Math.min(xStart, xEnd), y - halfW * 0.25, len, halfW * 0.5);
  ctx.restore();
}

function drawUltimateSequence(ctx: CanvasRenderingContext2D, world: ArenaWorld): void {
  const ult = world.ultimateSeq;
  if (!ult) return;
  const caster = ult.side === 'p1' ? world.p1 : world.p2;
  const target = ult.side === 'p1' ? world.p2 : world.p1;
  const { time } = world;
  const by = world.floorY - BEAM_HEIGHT_OFFSET;

  if (ult.phase === 'charge') {
    const p = 1 - Math.max(0, ult.timer / Math.max(0.1, ult.maxTimer || 0.78));
    const ox = caster.x + caster.facing * (ult.styleKey === 'violet' ? 0 : 48);
    const oy = ult.styleKey === 'violet' ? caster.y - 184 : by;
    const r = (ult.styleKey === 'violet' ? 20 : 14) + p * (ult.styleKey === 'violet' ? 40 : 28);

    drawSpeedLines(ctx, world, ox, oy, 0.36, false);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(ox, oy, 4, ox, oy, r * 1.9);
    g.addColorStop(0, ult.styleKey === 'violet' ? '#1e1b4b' : '#ffffff');
    g.addColorStop(0.35, caster.style.spark);
    g.addColorStop(1, caster.style.auraOuter + '0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(ox, oy, r * 1.9, 0, Math.PI * 2);
    ctx.fill();

    if (ult.styleKey === 'violet') {
      ctx.strokeStyle = '#f0abfc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(ox, oy, r * 1.4, r * 0.45, time * 4, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (ult.styleKey === 'violet') {
    const sx = ult.sphereX;
    const sy = ult.sphereY;
    const r = 64 + Math.sin(time * 28) * 6;
    drawSpeedLines(ctx, world, sx, sy, 0.48, false);
    const orbImg = getVfxSprite('fx_orb_violet');
    ctx.save();
    if (orbImg) {
      // Keep source-over so the obsidian gravity core stays deep & crisp!
      ctx.translate(sx, sy);
      ctx.rotate(time * 1.6);
      safeDrawImage(ctx, orbImg, -r * 1.4, -r * 1.4, r * 2.8, r * 2.8);
    } else {
      const outer = ctx.createRadialGradient(sx, sy, 8, sx, sy, r * 1.4);
      outer.addColorStop(0, '#1e1b4b');
      outer.addColorStop(0.55, '#7c3aed');
      outer.addColorStop(1, 'rgba(147,51,234,0)');
      ctx.fillStyle = outer;
      ctx.beginPath();
      ctx.arc(sx, sy, r * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else {
    const xStart = caster.x + caster.facing * 52;
    const xEnd = target.x + caster.facing * 48;
    const useElectricBeam = ult.styleKey === 'azure' || ult.styleKey === 'emerald';
    const hueFilter =
      ult.styleKey === 'emerald'
        ? 'hue-rotate(-38deg) saturate(1.2)'
        : ult.styleKey === 'amber'
          ? 'hue-rotate(12deg) brightness(1.12)'
          : ult.styleKey === 'crimson'
            ? 'hue-rotate(-14deg) saturate(1.25)'
            : 'none';

    drawSpeedLines(ctx, world, target.x, by, 0.5, false);
    drawBeamShaft(
      ctx,
      xStart,
      xEnd,
      by,
      useElectricBeam ? 35 : 38,
      caster.style.beamOuter + '0.72)',
      caster.style.beamMid + '0.94)',
      caster.facing,
      time,
      useElectricBeam,
      world.backgroundMode,
      hueFilter,
    );

    if (world.backgroundMode === 'normal') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const glow = ctx.createRadialGradient(
        (xStart + xEnd) * 0.5,
        world.floorY + 12,
        8,
        (xStart + xEnd) * 0.5,
        world.floorY + 12,
        195,
      );
      glow.addColorStop(0, caster.style.auraMid + '0.42)');
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse((xStart + xEnd) * 0.5, world.floorY + 12, 215, 44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

function drawBeamClash(ctx: CanvasRenderingContext2D, world: ArenaWorld): void {
  const bc = world.beamClash;
  if (!bc) return;
  const { p1, p2, time } = world;
  const by = world.floorY - BEAM_HEIGHT_OFFSET;

  if (bc.phase === 'charge') {
    const progress = 1 - Math.max(0, bc.chargeTimer / 0.58);
    const drawChargeBall = (f: Fighter) => {
      const bx = f.x + f.facing * 48;
      const r = 12 + progress * 24 + Math.sin(time * 40) * 3;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(bx, by, 2, bx, by, r * 1.8);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.35, f.style.spark);
      g.addColorStop(1, f.style.auraOuter + '0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bx, by, r * 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + time * 10;
        const rOut = r * 2.2 * (1 - ((time * 3 + i * 0.2) % 0.7));
        ctx.beginPath();
        ctx.moveTo(bx + Math.cos(a) * rOut, by + Math.sin(a) * rOut);
        ctx.lineTo(bx + Math.cos(a) * r * 0.4, by + Math.sin(a) * r * 0.4);
        ctx.stroke();
      }
      ctx.restore();
    };
    drawChargeBall(p1);
    drawChargeBall(p2);
    return;
  }

  const sx = p1.x + 56;
  const ex = p2.x - 56;
  const cx = sx + (ex - sx) * bc.ratio;

  if (world.backgroundMode !== 'transparent') {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const groundGlow = ctx.createRadialGradient(cx, world.floorY + 12, 8, cx, world.floorY + 12, 150);
    groundGlow.addColorStop(0, 'rgba(255, 245, 190, 0.56)');
    groundGlow.addColorStop(
      0.45,
      bc.ratio >= 0.5 ? p1.style.auraMid + '0.28)' : p2.style.auraMid + '0.28)',
    );
    groundGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = groundGlow;
    ctx.beginPath();
    ctx.ellipse(cx, world.floorY + 12, 170, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawSpeedLines(ctx, world, cx, by, 0.44, false);
  drawBeamShaft(ctx, sx, cx, by, 26, p1.style.beamOuter + '0.68)', p1.style.beamMid + '0.9)', 1, time, p1.style.key === 'azure', world.backgroundMode);
  drawBeamShaft(ctx, ex, cx, by, 26, p2.style.beamOuter + '0.68)', p2.style.beamMid + '0.9)', -1, time, p2.style.key === 'azure', world.backgroundMode);

  const clashImg = getVfxSprite('fx_clash_core');
  ctx.save();
  ctx.translate(cx, by);
  ctx.globalCompositeOperation = world.backgroundMode === 'normal' ? 'lighter' : 'source-over';
  const pulse = 58 + Math.sin(time * 34) * 9;
  if (clashImg) {
    ctx.rotate(time * 1.4);
    safeDrawImage(ctx, clashImg, -pulse * 1.25, -pulse * 1.25, pulse * 2.5, pulse * 2.5);
  } else {
    const core = ctx.createRadialGradient(0, 0, 4, 0, 0, pulse * 1.4);
    core.addColorStop(0, '#ffffff');
    core.addColorStop(0.45, '#fef08a');
    core.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, pulse * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function renderArena(ctx: CanvasRenderingContext2D, world: ArenaWorld): void {
  const { w, h, camera } = world;
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return;

  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.shadowBlur = 0;
  ctx.setLineDash([]);
  ctx.clearRect(0, 0, w, h);

  const safeZoom = Math.max(0.9, Math.min(1.8, Number.isFinite(camera.zoom) ? camera.zoom : 1));
  const safeCamX = Number.isFinite(camera.x) ? camera.x : w * 0.5;
  const safeCamY = Number.isFinite(camera.y) ? camera.y : h * 0.5;
  const safeShakeX = Number.isFinite(camera.shakeX) ? camera.shakeX : 0;
  const safeShakeY = Number.isFinite(camera.shakeY) ? camera.shakeY : 0;

  ctx.save();
  try {
    ctx.translate(w * 0.5 + safeShakeX, h * 0.5 + safeShakeY);
    ctx.scale(safeZoom, safeZoom);
    ctx.translate(-safeCamX, -safeCamY);

  drawAnimeBackdrop(ctx, world);

  if (world.speedLineAlpha > 0.02 && !world.beamClash && !world.ultimateSeq) {
    const midX = (world.p1.x + world.p2.x) * 0.5;
    const midY = (world.p1.y + world.p2.y) * 0.5 - 82;
    drawSpeedLines(ctx, world, midX, midY, world.speedLineAlpha, false);
  }

  for (const sr of world.shockRings) {
    const p = Math.max(0, sr.life / sr.maxLife);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = p * 0.88;
    ctx.strokeStyle = sr.color;
    ctx.lineWidth = sr.lineWidth * (0.4 + p * 0.6);
    ctx.beginPath();
    ctx.ellipse(sr.x, sr.y, sr.rx, sr.ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (sr.innerColor) {
      ctx.globalAlpha = p * 0.72;
      ctx.strokeStyle = sr.innerColor;
      ctx.lineWidth = Math.max(1.2, sr.lineWidth * 0.45 * p);
      ctx.beginPath();
      ctx.ellipse(sr.x, sr.y, sr.rx * 0.72, sr.ry * 0.72, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  for (const d of world.dustClouds) {
    const p = Math.max(0, d.life / d.maxLife);
    ctx.save();
    ctx.globalAlpha = p * 0.52;
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (const r of world.rocks) {
    const p = Math.max(0, r.life / r.maxLife);
    ctx.save();
    ctx.globalAlpha = Math.min(1, p * 1.6);
    ctx.translate(r.x, r.y);
    ctx.rotate(r.rot);
    ctx.fillStyle = r.color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-r.size, -r.size * 0.4);
    ctx.lineTo(-r.size * 0.2, -r.size);
    ctx.lineTo(r.size * 0.9, -r.size * 0.3);
    ctx.lineTo(r.size * 0.6, r.size * 0.8);
    ctx.lineTo(-r.size * 0.7, r.size * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = r.shade;
    ctx.beginPath();
    ctx.moveTo(-r.size * 0.2, -r.size);
    ctx.lineTo(r.size * 0.9, -r.size * 0.3);
    ctx.lineTo(r.size * 0.2, r.size * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Crisp anime sprite afterimages for Z-Vanish & rush combos
  for (const ai of world.afterimages) {
    drawSpriteAfterimage(
      ctx,
      ai.style.key,
      ai.pose || (ai.powered ? 'attack' : 'idle'),
      ai.x,
      ai.y,
      ai.facing,
      ai.torsoTilt,
      ai.style.spark,
      (ai.life / ai.maxLife) * ai.alpha,
      ai.powered,
      ai.hueShift || 0,
    );
  }

  // Floating Dragon Energy & Senzu Orb Drops in the arena
  for (const orb of world.orbPickups) {
    const pulse = 1 + Math.sin(world.time * 8 + orb.bobPhase) * 0.14;
    const col =
      orb.kind === 'senzu' ? '#34d399' : orb.kind === 'rage' ? '#f97316' : '#c084fc';
    const label = orb.kind === 'senzu' ? '+HP' : orb.kind === 'rage' ? 'RAGE' : 'KI';
    ctx.save();
    ctx.translate(orb.x, orb.y + Math.sin(world.time * 4 + orb.bobPhase) * 4);
    ctx.globalAlpha = Math.min(1, orb.life * 2);
    if (world.backgroundMode === 'normal') {
      ctx.globalCompositeOperation = 'lighter';
      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 26 * pulse);
      glow.addColorStop(0, '#ffffff');
      glow.addColorStop(0.4, col);
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 26 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = col;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 11 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = "900 7.5px 'Segoe UI', sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 0.5);
    ctx.restore();
  }

  drawBossRaid(ctx, world);
  drawFighter(ctx, world, world.p1);
  drawFighter(ctx, world, world.p2);
  drawAssistStrikers(ctx, world);

  // Falling Meteor Storm hazards + ground telegraph rings
  for (const m of world.meteors) {
    const totalDist = Math.max(1, m.targetY - m.startY);
    const prog = Math.max(0, Math.min(1, (m.y - m.startY) / totalDist));
    const impactX = m.x + m.vx * Math.max(0, (m.targetY - m.y) / Math.max(1, m.vy));

    // Ground danger warning ellipse
    ctx.save();
    ctx.globalCompositeOperation = world.backgroundMode === 'normal' ? 'lighter' : 'source-over';
    ctx.strokeStyle = `rgba(249, 115, 22, ${0.35 + prog * 0.6})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(
      impactX,
      m.targetY + 4,
      Math.max(8, 34 - prog * 14),
      Math.max(3, 9 - prog * 3),
      0,
      0,
      Math.PI * 2,
    );
    ctx.stroke();

    // Angled meteor flame trail
    const tailX = m.x - m.vx * 0.14;
    const tailY = m.y - m.vy * 0.14;
    const tailGrad = ctx.createLinearGradient(tailX, tailY, m.x, m.y);
    tailGrad.addColorStop(0, 'rgba(251, 146, 60, 0)');
    tailGrad.addColorStop(0.55, 'rgba(249, 115, 22, 0.72)');
    tailGrad.addColorStop(1, '#fef08a');
    ctx.strokeStyle = tailGrad;
    ctx.lineWidth = Math.max(6, m.radius * 1.45);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tailX, tailY);
    ctx.lineTo(m.x, m.y);
    ctx.stroke();

    // Glowing meteor boulder core
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#ea580c';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(m.x, m.y, Math.max(4, m.radius), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(m.x, m.y, Math.max(2, m.radius * 0.45), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (const s of world.smearArcs) {
    const p = Math.max(0, s.life / s.maxLife);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(s.x, s.y - 16);
    ctx.scale(s.facing, 1);
    ctx.rotate(s.angle);
    ctx.globalAlpha = p;
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 18 * p;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, s.radius * 1.12, -s.sweep * 0.55, s.sweep * 0.45);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 7 * p;
    ctx.beginPath();
    ctx.arc(0, 0, s.radius * 1.12, -s.sweep * 0.48, s.sweep * 0.38);
    ctx.stroke();
    ctx.restore();
  }

  const impactImg = getVfxSprite('fx_impact_burst');
  for (const st of world.impactStars) {
    const p = Math.max(0, st.life / st.maxLife);
    ctx.save();
    ctx.translate(st.x, st.y - 18);
    ctx.rotate(st.rot);
    ctx.globalCompositeOperation = world.backgroundMode === 'normal' ? 'lighter' : 'source-over';
    ctx.globalAlpha = Math.min(1, p * 1.25);
    if (impactImg) {
      const sz = st.outerR * 2.55 * (1.18 - p * 0.25);
      safeDrawImage(ctx, impactImg, -sz * 0.5, -sz * 0.5, sz, sz);
    } else {
      ctx.fillStyle = st.color;
      ctx.beginPath();
      ctx.arc(0, 0, st.outerR * 0.6 * p, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawUltimateSequence(ctx, world);
  drawBeamClash(ctx, world);

  const blastImg = getVfxSprite('fx_kiblast');
  for (const o of world.kiOrbs) {
    ctx.save();
    ctx.globalCompositeOperation = world.backgroundMode === 'normal' ? 'lighter' : 'source-over';
    if (o.element) {
      const ang = Math.atan2(o.vy, o.vx);
      const sz = Math.max(36, o.r * 3.4);
      ctx.translate(o.x, o.y - 16);
      ctx.rotate(ang);

      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, sz);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.35, o.color);
      g.addColorStop(0.7, `${o.color}66`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, sz, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(0, 0, sz * 0.65, sz * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (blastImg) {
      const ang = Math.atan2(o.vy, o.vx);
      const sz = Math.max(46, o.r * 5.6);
      ctx.translate(o.x, o.y - 16);
      ctx.rotate(ang);
      safeDrawImage(ctx, blastImg, -sz * 0.72, -sz * 0.5, sz, sz);
    } else {
      const g = ctx.createRadialGradient(o.x, o.y - 16, 1, o.x, o.y - 16, o.r * 2.4);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.35, o.color);
      g.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(o.x, o.y - 16, o.r * 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  for (const arc of world.lightningArcs) {
    const p = Math.max(0, arc.life / arc.maxLife);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = p;
    ctx.strokeStyle = arc.color;
    ctx.lineWidth = 3.2;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(arc.pts[0].x, arc.pts[0].y);
    for (let i = 1; i < arc.pts.length; i++) {
      ctx.lineTo(arc.pts[i].x, arc.pts[i].y);
    }
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }

  for (const pt of world.sparks) {
    const p = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = p;
    if (pt.kind === 'ember') {
      const glowR = pt.r * (1.8 + Math.sin(world.time * 18 + (pt.swirlPhase || 0)) * 0.35);
      const grad = ctx.createRadialGradient(pt.x, pt.y, 0.5, pt.x, pt.y, glowR);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.42, pt.color);
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, glowR, 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.kind === 'shard') {
      const len = pt.r * (0.9 + p * 0.8);
      const wid = pt.r * 0.34;
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot !== undefined ? pt.rot : Math.atan2(pt.vy, pt.vx));
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.moveTo(len, 0);
      ctx.lineTo(0, wid);
      ctx.lineTo(-len * 0.7, 0);
      ctx.lineTo(0, -wid);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(1, wid * 0.75), 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.kind === 'inward') {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = pt.r * (0.6 + p * 0.5);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
      ctx.lineTo(pt.x - pt.vx * 0.036, pt.y - pt.vy * 0.036);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, Math.max(1.1, pt.r * 0.55), 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.streak) {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = pt.r;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
      ctx.lineTo(pt.x - pt.vx * 0.045, pt.y - pt.vy * 0.045);
      ctx.stroke();
    } else {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  const hideWinBadge = Boolean(world.beamClash || world.ultimateSeq);
  if (!world.bossRaid?.active) {
    drawNameplates(ctx, world, hideWinBadge);
  }

  for (const ft of world.floatTexts) {
    const p = Math.max(0, ft.life / ft.maxLife);
    ctx.save();
    ctx.translate(ft.x, ft.y);
    ctx.scale(ft.scale, ft.scale);
    ctx.globalAlpha = Math.min(1, p * 1.4);
    ctx.font = `900 ${ft.size}px 'Impact', 'Arial Black', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK;
    ctx.strokeText(ft.text, 0, 0);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, 0, 0);
    ctx.restore();
  }
  } finally {
    ctx.restore();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.shadowBlur = 0;
    ctx.setLineDash([]);
  }

  if (world.koSlowMoTimer > 0 && world.backgroundMode === 'normal') {
    const slowStrength = Math.min(1, world.koSlowMoTimer / 0.65);
    ctx.save();
    const fx = Math.max(w * 0.25, Math.min(w * 0.75, world.koZoomFocusX));
    const fy = Math.max(h * 0.28, Math.min(h * 0.78, world.koZoomFocusY));
    const vig = ctx.createRadialGradient(fx, fy, w * 0.18, w * 0.5, h * 0.54, h * 0.75);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, `rgba(4, 8, 18, ${0.68 * slowStrength})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
    drawSpeedLines(ctx, world, fx, fy, 0.52 * slowStrength, true);
    ctx.restore();
  }

  if (world.mangaSlashFlash > 0 && world.backgroundMode !== 'transparent') {
    const p = Math.min(1, world.mangaSlashFlash / 0.28);
    const len = Math.hypot(w, h) * 1.3;
    ctx.save();
    ctx.translate(w * 0.5, h * 0.54);
    ctx.rotate(world.mangaSlashAngle);
    ctx.globalAlpha = Math.min(0.95, p * 1.15);
    ctx.fillStyle = '#090e18';
    ctx.fillRect(-len * 0.5, -24 * p, len, 48 * p);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-len * 0.5, -10 * p, len, 20 * p);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-len * 0.5, -4.5 * p, len, 9 * p);
    ctx.restore();
  }

  if (world.impactFlash > 0 && world.backgroundMode === 'normal') {
    ctx.save();
    ctx.fillStyle = world.impactFlashInvert
      ? `rgba(255, 255, 255, ${Math.min(0.75, world.impactFlash * 8.5)})`
      : `rgba(255, 248, 220, ${Math.min(0.45, world.impactFlash * 6)})`;
    ctx.fillRect(0, 0, w, h);
    drawSpeedLines(
      ctx,
      world,
      w * 0.5,
      h * 0.5,
      Math.min(0.78, world.impactFlash * 8),
      world.impactFlashInvert,
    );
    ctx.restore();
  }

  if (world.koBanner) {
    ctx.save();
    const x = -w * 0.55 + w * 1.05 * world.koBanner.slide;
    ctx.translate(x, h * 0.52);
    ctx.rotate(-0.06);
    ctx.fillStyle = '#0b1019';
    ctx.beginPath();
    ctx.roundRect(-130, -29, 260, 58, 12);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#0b1019';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-126, -25, 252, 50, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0b1019';
    ctx.font = "900 28px 'Impact', 'Arial Black', sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(world.koBanner.text, 0, 1);
    ctx.restore();
  }

  drawBossRaidHud(ctx, world);
}

function drawBossRaid(ctx: CanvasRenderingContext2D, world: ArenaWorld): void {
  const boss = world.bossRaid;
  if (!boss || !boss.active) return;

  const { time, floorY } = world;
  const sprite = getBossPoseSprite(boss.pose);
  const aspect =
    sprite && sprite.naturalWidth > 0 && sprite.naturalHeight > 0
      ? sprite.naturalWidth / sprite.naturalHeight
      : 1;
  const bossH = Math.min(305, world.h * 0.43);
  const bossW = bossH * aspect;
  const isWalking = boss.pose === 'walk';
  const stompBob = isWalking ? -Math.abs(Math.sin(boss.stepPhase)) * 7.5 : 0;
  const walkTilt = isWalking ? Math.sin(boss.stepPhase) * 0.032 : 0;
  const idleBob = boss.pose === 'idle' ? Math.sin(time * (boss.phase === 3 ? 4.4 : 3.0)) * (boss.phase === 3 ? 5.5 : 4.0) : 0;
  const bx = boss.x + boss.lungeX;
  const by = floorY + idleBob + stompBob + boss.lungeY;
  const chestY = by - bossH * 0.52;

  ctx.save();

  // Dark pulsing vortex aura centered on Voidrax's torso (escalates per Phase 1/2/3)
  const pMeta = BOSS_PHASE_META[boss.phase];
  const auraR = Math.max(
    40,
    bossH * (boss.phase === 3 ? 0.68 : boss.phase === 2 ? 0.62 : 0.56) +
      Math.sin(time * (boss.phase === 3 ? 7.2 : 5.2)) * 14,
  );
  const auraGrad = ctx.createRadialGradient(bx, chestY, 24, bx, chestY, auraR);
  auraGrad.addColorStop(0, pMeta.auraPrimary);
  auraGrad.addColorStop(0.52, pMeta.auraSecondary);
  auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = auraGrad;
  ctx.beginPath();
  ctx.arc(bx, chestY, auraR, 0, Math.PI * 2);
  ctx.fill();

  // Phase 2 & 3 rotating overdrive / supernova rings & orbiting shards
  if (boss.phase >= 2) {
    ctx.save();
    ctx.translate(bx, chestY);
    ctx.rotate(time * (boss.phase === 3 ? 2.1 : 1.25));
    ctx.strokeStyle = boss.phase === 3 ? 'rgba(250, 204, 21, 0.58)' : 'rgba(244, 63, 94, 0.5)';
    ctx.lineWidth = boss.phase === 3 ? 3 : 2.2;
    ctx.setLineDash(boss.phase === 3 ? [14, 10] : [18, 14]);
    ctx.beginPath();
    ctx.arc(0, 0, bossH * (boss.phase === 3 ? 0.44 : 0.39), 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    const shardCount = boss.phase === 3 ? 5 : 3;
    for (let s = 0; s < shardCount; s++) {
      const sa = (s * Math.PI * 2) / shardCount;
      const sr = bossH * (boss.phase === 3 ? 0.46 : 0.41);
      ctx.fillStyle = s % 2 === 0 ? pMeta.accentHex : '#ffffff';
      ctx.beginPath();
      ctx.arc(Math.cos(sa) * sr, Math.sin(sa) * sr, boss.phase === 3 ? 4.5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (boss.phase === 3) {
      ctx.save();
      ctx.translate(bx, chestY);
      ctx.rotate(-time * 1.65);
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.48)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 12]);
      ctx.beginPath();
      ctx.arc(0, 0, bossH * 0.52, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  // Purple/Crimson/Gold crackling lightning arcs from boss chest
  const arcCount = boss.phase === 3 ? 7 : boss.phase === 2 ? 5 : 4;
  for (let i = 0; i < arcCount; i++) {
    const ang = (i * Math.PI * 2) / arcCount + Math.sin(time * 7 + i) * 0.45;
    const len = (boss.phase === 3 ? 74 : 62) + Math.sin(time * 12 + i) * 26;
    ctx.strokeStyle =
      boss.phase === 3
        ? i % 2 === 0
          ? '#facc15'
          : '#c084fc'
        : i % 2 === 0
          ? '#c084fc'
          : '#f43f5e';
    ctx.lineWidth = boss.phase === 3 ? 2.8 : 2.2;
    ctx.beginPath();
    ctx.moveTo(bx, chestY);
    const midX = bx + Math.cos(ang) * len * 0.52 + Math.sin(time * 22 + i) * 8;
    const midY = chestY + Math.sin(ang) * len * 0.52;
    ctx.lineTo(midX, midY);
    ctx.lineTo(bx + Math.cos(ang) * len, chestY + Math.sin(ang) * len);
    ctx.stroke();
  }
  ctx.restore();

  // Floor danger telegraph zones before Boss attacks land
  if (boss.attack && boss.attack.active && boss.attack.phase === 'telegraph') {
    const prog = Math.max(0, Math.min(1, 1 - boss.attack.timer / Math.max(0.01, boss.attack.maxTimer)));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (boss.attack.type === 'meteor') {
      for (let i = 0; i < 3; i++) {
        const mx = Math.max(36, Math.min(world.w - 36, world.w * (0.14 + i * 0.14)));
        ctx.strokeStyle = `rgba(192, 132, 252, ${0.45 + prog * 0.5})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(mx, floorY, Math.max(8, 28 - prog * 6), 8, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (boss.attack.type === 'stomp') {
      ctx.strokeStyle = `rgba(239, 68, 68, ${0.4 + prog * 0.55})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(bx, floorY, Math.max(12, 40 + prog * 70), Math.max(4, 12 + prog * 14), 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (boss.attack.type === 'laser') {
      const chargeR = Math.max(8, 16 + prog * 30);
      const orbX = bx - bossW * 0.36;
      const orbY = by - bossH * 0.56;
      const orbGrad = ctx.createRadialGradient(orbX, orbY, 2, orbX, orbY, chargeR);
      orbGrad.addColorStop(0, '#ffffff');
      orbGrad.addColorStop(0.4, '#f43f5e');
      orbGrad.addColorStop(1, 'rgba(126, 34, 206, 0)');
      ctx.fillStyle = orbGrad;
      ctx.beginPath();
      ctx.arc(orbX, orbY, chargeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(244, 63, 94, ${0.28 + prog * 0.45})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(orbX, orbY);
      ctx.lineTo(0, orbY);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      // Melee telegraph eye/aura flare
      const flareR = Math.max(10, 20 + prog * 24);
      ctx.fillStyle = `rgba(239, 68, 68, ${0.28 + prog * 0.45})`;
      ctx.beginPath();
      ctx.arc(bx - bossW * 0.14, by - bossH * 0.72, flareR, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Ground shadow scaled smoothly with Boss height above floor
  const heightLift = Math.max(0, -boss.lungeY);
  const shadowScale = Math.max(0.55, 1 - heightLift / 260);
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
  ctx.beginPath();
  ctx.ellipse(bx, floorY - 2, Math.max(20, bossW * 0.34 * shadowScale), 15 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Grounded Boss Titan Sprite with natural lunge, stomp tilt, motion-blur ghost & squash-stretch pivoted at feet
  if (sprite) {
    // Anime motion-blur afterimage trailing behind Voidrax during high-speed strikes
    if (
      boss.attack &&
      boss.attack.active &&
      boss.attack.phase === 'strike' &&
      (boss.pose === 'punch_r' || boss.pose === 'punch_l' || boss.pose === 'kick_r' || boss.pose === 'kick_l')
    ) {
      const ghostFilter = boss.phase === 3 ? 'hue-rotate(-25deg) brightness(1.5)' : 'brightness(1.4) saturate(1.6)';
      const ghostSprite = getFilteredSprite(sprite, `boss:${boss.pose}:ghost:${boss.phase}`, ghostFilter, 320);
      for (const [dx, alpha] of [[34, 0.22], [18, 0.36]] as const) {
        ctx.save();
        ctx.translate(bx + dx, by - (boss.pose === 'kick_l' ? 12 : 0));
        ctx.rotate(boss.tilt * 0.8 + walkTilt);
        ctx.scale(boss.squashX, boss.squashY);
        ctx.globalAlpha = alpha;
        ctx.globalCompositeOperation = 'lighter';
        safeDrawImage(ctx, ghostSprite, -bossW * 0.5, -bossH * 0.94, bossW, bossH);
        ctx.restore();
      }
    }

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(boss.tilt + walkTilt);
    const phasePulse = boss.phase === 3 ? 1.03 + Math.sin(time * 6) * 0.02 : 1;
    ctx.scale(boss.squashX * phasePulse, boss.squashY * phasePulse);
    let bossFilter = 'none';
    if (boss.victoryTimer > 0) {
      ctx.globalAlpha = Math.max(0.15, Math.min(1, boss.victoryTimer / 3.5));
      bossFilter = 'brightness(2.1) saturate(0.4)';
    } else if (boss.hitFlash > 0) {
      bossFilter = 'brightness(2.2) contrast(1.35)';
    } else if (boss.attack && boss.attack.active && boss.attack.phase === 'telegraph') {
      bossFilter = 'brightness(1.35) saturate(1.4)';
    }
    const bossDraw =
      bossFilter !== 'none'
        ? getFilteredSprite(sprite, `boss:${boss.pose}`, bossFilter, 320)
        : sprite;
    safeDrawImage(ctx, bossDraw, -bossW * 0.5, -bossH * 0.94, bossW, bossH);
    ctx.restore();
  }

  // Boss Strike visual effects (clamped radii to prevent Canvas IndexSizeError)
  if (boss.attack && boss.attack.active && boss.attack.phase === 'strike') {
    const progress = Math.max(
      0.02,
      Math.min(1, 1 - boss.attack.timer / Math.max(0.01, boss.attack.maxTimer)),
    );
    const atkType = boss.attack.type;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (atkType === 'stomp') {
      ctx.globalAlpha = Math.max(0.1, 1 - progress * 0.72);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(
        bx,
        floorY,
        Math.max(4, 210 * progress),
        Math.max(2, 42 * progress),
        0,
        0,
        Math.PI * 2,
      );
      ctx.stroke();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(
        bx,
        floorY,
        Math.max(4, 150 * progress),
        Math.max(2, 26 * progress),
        0,
        0,
        Math.PI * 2,
      );
      ctx.stroke();
    } else if (atkType === 'meteor') {
      for (let i = 0; i < 3; i++) {
        const mx = Math.max(36, Math.min(world.w - 36, world.w * (0.14 + i * 0.14)));
        const my = floorY - 290 + progress * 290;
        const tailGrad = ctx.createLinearGradient(mx + 22, my - 72, mx, my);
        tailGrad.addColorStop(0, 'rgba(168, 85, 247, 0)');
        tailGrad.addColorStop(1, 'rgba(244, 63, 94, 0.9)');
        ctx.strokeStyle = tailGrad;
        ctx.lineWidth = 14;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(mx + 22, my - 72);
        ctx.lineTo(mx, my);
        ctx.stroke();

        ctx.fillStyle = '#a855f7';
        ctx.beginPath();
        ctx.arc(mx, my, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.6;
        ctx.stroke();
      }
    } else if (atkType === 'punch') {
      const targetX = world.p2.x + 12;
      const targetY = world.p2.y - 68;
      const fistX = bx - 52 + (targetX - (bx - 52)) * progress;
      ctx.globalAlpha = Math.max(0.15, 1 - progress * 0.45);
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(fistX, targetY, Math.max(12, 26 + progress * 24), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(fistX, targetY, Math.max(18, 36 + progress * 34), Math.PI * 0.58, Math.PI * 1.42);
      ctx.stroke();
    } else if (atkType === 'kick') {
      const sweepX = bx - 90 - progress * 95;
      const sweepY = floorY - 78;
      ctx.globalAlpha = Math.max(0.12, 1 - progress * 0.5);
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 12 * (1 - progress * 0.4);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(sweepX, sweepY, Math.max(24, 92), Math.PI * 0.72, Math.PI * 1.52);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sweepX, sweepY, Math.max(24, 92), Math.PI * 0.8, Math.PI * 1.44);
      ctx.stroke();
    } else if (atkType === 'slash') {
      ctx.globalAlpha = Math.max(0.12, 1 - progress * 0.65);
      for (let i = 0; i < 3; i++) {
        const sx = world.w * (0.14 + i * 0.11);
        const sy = floorY - 125 + i * 16;
        ctx.strokeStyle = i === 1 ? '#ffffff' : '#f43f5e';
        ctx.lineWidth = 7 - i;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx + 68, sy - 58);
        ctx.lineTo(sx - 54, sy + 72);
        ctx.stroke();
      }
    } else if (atkType === 'laser') {
      const orbX = bx - bossW * 0.36;
      const beamY = by - bossH * 0.56;
      const beamH = (44 + Math.sin(time * 52) * 8) * Math.max(0.25, 1 - progress * 0.25);
      const beamGrad = ctx.createLinearGradient(0, beamY - beamH, 0, beamY + beamH);
      beamGrad.addColorStop(0, 'rgba(168, 85, 247, 0)');
      beamGrad.addColorStop(0.25, '#dc2626');
      beamGrad.addColorStop(0.5, '#ffffff');
      beamGrad.addColorStop(0.75, '#a855f7');
      beamGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = beamGrad;
      ctx.fillRect(0, beamY - beamH, Math.max(10, orbX), beamH * 2);

      // Muzzle eclipse sphere
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(orbX, beamY, Math.max(12, beamH * 0.72), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  ctx.restore();
}

function drawBossRaidHud(ctx: CanvasRenderingContext2D, world: ArenaWorld): void {
  const boss = world.bossRaid;
  if (!boss || !boss.active) return;
  const { w, h } = world;

  // Boss Cut-in banner during initial summon (positioned clearly below top HUD & Top Raiders)
  if (boss.cutinTimer > 0) {
    const cutin = getBossCutinSprite();
    const bannerH = 92;
    const bannerY = h * 0.33;
    ctx.save();
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, bannerY - 4, w, bannerH + 8);
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(0, bannerY - 4, w, bannerH + 8);
    if (cutin) {
      safeDrawImage(ctx, cutin, (w - bannerH * 1.77) * 0.5, bannerY, bannerH * 1.77, bannerH);
    }
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, bannerY + bannerH + 4, w, 26);
    ctx.fillStyle = '#f87171';
    ctx.font = "900 13px 'Impact', sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PERINGATAN! VOIDRAX THE ECLIPSE KING!', w * 0.5, bannerY + bannerH + 17);
    ctx.restore();
  }

  // Phase 2 / Phase 3 dramatic escalation banner
  if (boss.phaseTransitionTimer > 0 && boss.cutinTimer <= 0 && boss.victoryTimer <= 0 && boss.defeatTimer <= 0) {
    const pMeta = BOSS_PHASE_META[boss.phase];
    const alpha = Math.min(1, boss.phaseTransitionTimer / 0.45);
    const bannerY = h * 0.34;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(7, 10, 19, 0.92)';
    ctx.fillRect(0, bannerY, w, 58);
    ctx.fillStyle = pMeta.accentHex;
    ctx.fillRect(0, bannerY, w, 3);
    ctx.fillRect(0, bannerY + 55, w, 3);
    ctx.fillStyle = pMeta.accentHex;
    ctx.font = "900 11px 'Segoe UI', sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`VOIDRAX · ${pMeta.badgeLabel}`, w * 0.5, bannerY + 18);
    ctx.fillStyle = '#ffffff';
    ctx.font = "900 21px 'Impact', 'Arial Black', sans-serif";
    ctx.fillText(pMeta.title, w * 0.5, bannerY + 38);
    ctx.restore();
  }

  // Boss Defeated Victory Banner
  if (boss.victoryTimer > 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(7, 12, 22, 0.94)';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(w * 0.08, h * 0.36, w * 0.84, 92, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#facc15';
    ctx.font = "900 25px 'Impact', sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BOSS DEFEATED!', w * 0.5, h * 0.36 + 29);

    ctx.fillStyle = '#ffffff';
    ctx.font = "800 12px 'Segoe UI', sans-serif";
    ctx.fillText(
      `MVP: ${boss.mvpName || 'RAIDERS'} (${boss.mvpDamage.toLocaleString()} DMG)`,
      w * 0.5,
      h * 0.36 + 54,
    );

    ctx.fillStyle = '#38bdf8';
    ctx.font = "800 10px 'Segoe UI', sans-serif";
    ctx.fillText('+500 KOIN & SPOTLIGHT MVP!', w * 0.5, h * 0.36 + 74);
    ctx.restore();
  }

  // Raid Failed (Team Wipe) Banner
  if (boss.defeatTimer > 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(20, 7, 12, 0.95)';
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(w * 0.08, h * 0.36, w * 0.84, 92, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ef4444';
    ctx.font = "900 25px 'Impact', sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('RAID GAGAL!', w * 0.5, h * 0.36 + 29);

    ctx.fillStyle = '#ffffff';
    ctx.font = "800 12px 'Segoe UI', sans-serif";
    ctx.fillText('VOIDRAX MENGHABISI TIM PENONTON!', w * 0.5, h * 0.36 + 54);

    ctx.fillStyle = '#fca5a5';
    ctx.font = "800 10px 'Segoe UI', sans-serif";
    ctx.fillText('Kembali ke duel berikutnya...', w * 0.5, h * 0.36 + 74);
    ctx.restore();
  }
}
