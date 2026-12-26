import { ARENA_META, colorForName, isFighterEnraged } from './rules';
import {
  SpritePoseKey,
  VfxSpriteKey,
  getArenaBgSprite,
  getBossCutinSprite,
  getBossSprite,
  getFighterSprite,
  getTintedSprite,
  getVfxSprite,
  resolveSpritePose,
} from './sprites';
import { ArenaWorld, Fighter, FighterStyleKey } from './types';

const INK = '#0a0f18';
const SPRITE_SIZE = 192;
const SPRITE_FOOT_OFFSET = SPRITE_SIZE * 0.94;
const BEAM_HEIGHT_OFFSET = 90;

function drawFloorDestruction(ctx: CanvasRenderingContext2D, world: ArenaWorld): void {
  const { w, floorY, floorDamage, time, arenaTheme } = world;
  const meta = ARENA_META[arenaTheme];

  if (floorDamage > 6) {
    const pct = Math.min(1, floorDamage / 100);
    const fractureCount = 3 + Math.floor(pct * 9);
    const glowPulse = 0.32 + Math.sin(time * 5.2) * 0.12;

    ctx.save();
    for (let i = 0; i < fractureCount; i++) {
      const fx = w * (0.14 + ((i * 0.19 + 0.07) % 0.74));
      const spread = 24 + pct * 58;
      const depth = 6 + pct * 22;

      // Glowing under-crack (magma / neon / Ki energy seeping from shattered ground)
      if (pct >= 0.25) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = meta.fissureGlow;
        ctx.globalAlpha = glowPulse * pct;
        ctx.lineWidth = 3.5 + pct * 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(fx, floorY + 2);
        ctx.lineTo(fx - spread * 0.45, floorY + depth * 0.55);
        ctx.lineTo(fx + spread * 0.28, floorY + depth);
        ctx.moveTo(fx, floorY + 2);
        ctx.lineTo(fx + spread * 0.5, floorY + depth * 0.48);
        ctx.stroke();
        ctx.restore();
      }

      // Sharp anime ink fracture network
      ctx.strokeStyle = meta.fissureColor;
      ctx.lineWidth = 2 + pct * 1.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(fx - spread * 0.7, floorY + 3);
      ctx.lineTo(fx - spread * 0.22, floorY - 1);
      ctx.lineTo(fx, floorY + 4);
      ctx.lineTo(fx + spread * 0.35, floorY + depth * 0.65);
      ctx.lineTo(fx + spread * 0.78, floorY + 5);
      ctx.moveTo(fx, floorY + 4);
      ctx.lineTo(fx - spread * 0.35, floorY + depth);
      ctx.stroke();

      // Upturned shattered stone slabs when stage damage >= 32%
      if (pct >= 0.32 && i % 2 === 0) {
        const tilt = i % 4 === 0 ? -0.34 : 0.32;
        const slabW = 10 + pct * 11;
        const slabH = 5 + pct * 7;
        ctx.save();
        ctx.translate(fx + (i % 4 === 0 ? -12 : 12), floorY + 2);
        ctx.rotate(tilt);
        ctx.fillStyle = meta.rockColor;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-slabW, 2);
        ctx.lineTo(-slabW * 0.55, -slabH);
        ctx.lineTo(slabW * 0.7, -slabH * 0.75);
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
  if (bg) {
    // Cover-fit painted anime arena with gentle camera parallax overscan
    const targetW = w + padX * 2;
    const targetH = h + padY * 2;
    const imgAspect = bg.naturalWidth / bg.naturalHeight;
    const boxAspect = targetW / targetH;
    let drawW = targetW;
    let drawH = targetH;
    if (boxAspect > imgAspect) {
      drawH = drawW / imgAspect;
    } else {
      drawW = drawH * imgAspect;
    }
    const drawX = (w - drawW) * 0.5;
    const drawY = (h - drawH) * 0.5 - 8;
    ctx.drawImage(bg, drawX, drawY, drawW, drawH);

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

  // Dramatic sky darkening during Beam Clash / Ultimate / Flurry
  if (dramatic > 0) {
    ctx.fillStyle = `rgba(6, 10, 24, ${dramatic})`;
    ctx.fillRect(-padX, -padY, w + padX * 2, h + padY * 2);
  }

  drawFloorDestruction(ctx, world);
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
  const maxR = Math.hypot(world.w, world.h) * 0.95;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = Math.min(1, alpha);
  const count = 36;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + world.time * (darkMode ? 2.6 : 1.0);
    const wave = Math.sin(i * 5.7 + world.time * 20);
    const innerR = 78 + (wave * 0.5 + 0.5) * 60;
    const width = 0.011 + (i % 3) * 0.008;
    ctx.fillStyle = darkMode
      ? i % 2 === 0
        ? '#0a0f18'
        : '#ffffff'
      : i % 4 === 0
        ? 'rgba(255, 251, 235, 0.72)'
        : 'rgba(255, 255, 255, 0.34)';
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * innerR, Math.sin(angle) * innerR);
    ctx.lineTo(Math.cos(angle - width) * maxR, Math.sin(angle - width) * maxR);
    ctx.lineTo(Math.cos(angle + width) * maxR, Math.sin(angle + width) * maxR);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawOrganicKiAura(
  ctx: CanvasRenderingContext2D,
  f: Fighter,
  time: number,
  bgMode: ArenaWorld['backgroundMode'],
): void {
  if (f.state === 'ko') return;
  const enraged = isFighterEnraged(f);

  // Calm state: NO blazing Ki aura! Only a faint tense warning glow once Rage >= 65%
  if (!enraged) {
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

  const s = Math.max(1.15, f.auraScale);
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

  // Vertical golden/cyan/pink Ki eruption pillar during initial transformation flash
  if (f.transformFlash > 0 && bgMode !== 'transparent') {
    const tf = Math.min(1, f.transformFlash / 0.7);
    ctx.save();
    ctx.globalAlpha = tf * 0.85;
    const beamGrad = ctx.createLinearGradient(f.x - 58, 0, f.x + 58, 0);
    beamGrad.addColorStop(0, f.style.auraOuter + '0)');
    beamGrad.addColorStop(0.5, f.style.spark);
    beamGrad.addColorStop(1, f.style.auraOuter + '0)');
    ctx.fillStyle = beamGrad;
    ctx.fillRect(f.x - 58 * tf, -60, 116 * tf, f.y + 80);
    ctx.restore();
  }

  if (auraImg) {
    const flickerX = 1 + Math.sin(time * 24 + f.bounce) * 0.05;
    const flickerY = 1 + Math.cos(time * 29 + f.auraPhase) * 0.065;
    const baseW = (f.style.key === 'solar' ? 182 : 162) * s * 1.12;
    const baseH = 248 * s * 1.12;

    if (bgMode === 'normal') {
      const haloR = 122 * s;
      const halo = ctx.createRadialGradient(f.x, f.y - 84, 10, f.x, f.y - 84, haloR);
      halo.addColorStop(0, f.style.auraCore + '0.48)');
      halo.addColorStop(0.45, f.style.auraMid + '0.28)');
      halo.addColorStop(1, f.style.auraOuter + '0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.ellipse(f.x, f.y - 84, haloR * 0.85, haloR * 1.15, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Outer blazing anime flame aura sprite
    ctx.filter = auraFilter;
    ctx.globalAlpha = bgMode === 'chroma' ? 1.0 : 0.96;
    ctx.translate(f.x, f.y + 18);
    ctx.scale(flickerX, flickerY);
    ctx.drawImage(auraImg, -baseW * 0.5, -baseH, baseW, baseH);

    // Secondary fast counter-pulsing inner flare
    ctx.globalAlpha = bgMode === 'chroma' ? 0.65 : 0.45 + Math.sin(time * 32) * 0.14;
    ctx.scale(-0.84, 0.94);
    ctx.drawImage(auraImg, -baseW * 0.5, -baseH * 0.96, baseW, baseH);
    ctx.filter = 'none';
    ctx.restore();
    return;
  }

  const haloR = 104 * s;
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
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(0.85, alpha));
  ctx.globalCompositeOperation = 'lighter';
  if (hueShift) ctx.filter = `hue-rotate(${hueShift}deg)`;
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  ctx.rotate(tilt * 0.28);
  ctx.drawImage(sil, -SPRITE_SIZE * 0.5, -SPRITE_FOOT_OFFSET, SPRITE_SIZE, SPRITE_SIZE);
  ctx.filter = 'none';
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
        t.offsetX = 11;
        t.rot = 0.16;
        t.scaleX = 1.1;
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

  drawOrganicKiAura(ctx, f, world.time, world.backgroundMode);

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
  const bob = f.state === 'hover' ? Math.sin(f.bounce) * 5 : 0;

  // Dynamic directional lean & per-move punch/kick choreography transform
  const combat = f.state === 'ko' ? { offsetX: 0, offsetY: -24, rot: -1.25, scaleX: 1, scaleY: 1 } : computeCombatTransform(f);
  const baseRot = f.state === 'ko' ? 0 : Math.max(-0.22, Math.min(0.22, f.torsoTilt * 0.3 + f.vx * 0.0004));
  const rot = baseRot + combat.rot;

  ctx.save();
  ctx.translate(f.x + combat.offsetX * f.facing, f.y + bob + combat.offsetY);
  ctx.scale(f.facing * (f.squashX + breathX) * combat.scaleX, (f.squashY + breathY) * combat.scaleY);
  ctx.rotate(rot);

  // Subtle rim-light aura silhouette glowing directly around the enraged Super fighter
  if (superMode && f.state !== 'ko') {
    const rim = getTintedSprite(f.style.key, pose, f.style.spark, superMode);
    if (rim) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.42 + Math.sin(world.time * 24) * 0.1;
      const pulse = 1.055;
      ctx.drawImage(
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
  if (f.hueShift) {
    ctx.filter = `hue-rotate(${f.hueShift}deg)`;
  }
  ctx.drawImage(
    sprite,
    -SPRITE_SIZE * 0.5,
    -SPRITE_FOOT_OFFSET,
    SPRITE_SIZE,
    SPRITE_SIZE,
  );
  if (f.hueShift) {
    ctx.filter = 'none';
  }

  // Anime golden-white silhouette flash on impact hit or Super transformation burst
  if (f.hitFlash > 0 || f.transformFlash > 0.35) {
    const flashCol = f.transformFlash > 0.35 ? f.style.spark : '#fef08a';
    const flashSil = getTintedSprite(f.style.key, pose, flashCol, superMode);
    if (flashSil) {
      ctx.save();
      const hitA = f.hitFlash > 0 ? Math.min(0.75, (f.hitFlash / 0.14) * 0.85) : 0;
      const trA = f.transformFlash > 0.35 ? (f.transformFlash - 0.35) / 0.35 * 0.72 : 0;
      ctx.globalAlpha = Math.max(hitA, trA);
      ctx.drawImage(
        flashSil,
        -SPRITE_SIZE * 0.5,
        -SPRITE_FOOT_OFFSET,
        SPRITE_SIZE,
        SPRITE_SIZE,
      );
      ctx.restore();
    }
  }

  ctx.restore();
}

function drawNameplate(
  ctx: CanvasRenderingContext2D,
  f: Fighter,
  time: number,
  stageW: number,
  hideWinBadge = false,
): void {
  const pw = 96;
  const x = Math.max(8, Math.min(stageW - pw - 8, f.x - pw * 0.5));
  const y = f.y - 208;
  const hpPct = Math.max(0, f.hp / f.maxHp);
  const trailPct = Math.max(hpPct, Math.min(1, f.displayHp / f.maxHp));

  ctx.save();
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

  ctx.fillStyle = '#f8fafc';
  ctx.font = "800 10.5px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = 'left';
  ctx.fillText(f.name.slice(0, 10), x + 21, y + 10.5);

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

  if (f.wins >= 1 && !hideWinBadge) {
    const rawBx = f.side === 'p1' ? x - 19 : x + pw + 19;
    const bx = Math.max(22, Math.min(stageW - 22, rawBx));
    const by = y + 58 + Math.sin(time * 4.5) * 2.5;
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
  }
  ctx.restore();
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
    const pulseY = 1 + Math.sin(time * 38) * 0.08;
    const beamH = halfW * 5.2 * pulseY;
    ctx.save();
    ctx.globalCompositeOperation = bgMode === 'normal' ? 'lighter' : 'source-over';
    if (hueFilter !== 'none') ctx.filter = hueFilter;
    ctx.translate(xStart, y);
    ctx.scale(dir, 1);
    // Align muzzle ring flare cleanly right over caster's palms
    ctx.drawImage(beamImg, -len * 0.11, -beamH * 0.5, len * 1.14, beamH);
    // Secondary shimmering core pass on canyon background
    if (bgMode === 'normal') {
      ctx.globalAlpha = 0.55 + Math.sin(time * 46) * 0.15;
      ctx.drawImage(beamImg, -len * 0.09, -beamH * 0.38, len * 1.1, beamH * 0.76);
    }
    ctx.filter = 'none';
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
    const p = 1 - Math.max(0, ult.timer / 0.65);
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
      ctx.drawImage(orbImg, -r * 1.4, -r * 1.4, r * 2.8, r * 2.8);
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
    ctx.drawImage(clashImg, -pulse * 1.25, -pulse * 1.25, pulse * 2.5, pulse * 2.5);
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
  ctx.clearRect(0, 0, w, h);

  ctx.save();
  ctx.translate(w * 0.5 + camera.shakeX, h * 0.5 + camera.shakeY);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);

  drawAnimeBackdrop(ctx, world);

  if (world.speedLineAlpha > 0.02 && !world.beamClash && !world.ultimateSeq) {
    const midX = (world.p1.x + world.p2.x) * 0.5;
    const midY = (world.p1.y + world.p2.y) * 0.5 - 82;
    drawSpeedLines(ctx, world, midX, midY, world.speedLineAlpha, false);
  }

  for (const sr of world.shockRings) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.max(0, (sr.life / sr.maxLife) * 0.85);
    ctx.strokeStyle = sr.color;
    ctx.lineWidth = sr.lineWidth * (0.4 + (sr.life / sr.maxLife) * 0.6);
    ctx.beginPath();
    ctx.ellipse(sr.x, sr.y, sr.rx, sr.ry, 0, 0, Math.PI * 2);
    ctx.stroke();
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
      ctx.drawImage(impactImg, -sz * 0.5, -sz * 0.5, sz, sz);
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
    if (blastImg) {
      const ang = Math.atan2(o.vy, o.vx);
      const sz = Math.max(46, o.r * 5.6);
      ctx.translate(o.x, o.y - 16);
      ctx.rotate(ang);
      ctx.drawImage(blastImg, -sz * 0.72, -sz * 0.5, sz, sz);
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
    if (pt.streak) {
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
  drawNameplate(ctx, world.p1, world.time, world.w, hideWinBadge);
  drawNameplate(ctx, world.p2, world.time, world.w, hideWinBadge);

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

  ctx.restore();

  if (world.koSlowMoTimer > 0 && world.backgroundMode === 'normal') {
    const slowStrength = Math.min(1, world.koSlowMoTimer / 0.55);
    ctx.save();
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.54, w * 0.24, w * 0.5, h * 0.54, h * 0.72);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, `rgba(4, 8, 18, ${0.58 * slowStrength})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
    drawSpeedLines(ctx, world, w * 0.5, h * 0.52, 0.44 * slowStrength, true);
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
  const bob = Math.sin(time * 3.2) * 5;
  const bx = boss.x;
  const by = boss.y + bob;
  const bossW = 230;
  const bossH = 230;

  ctx.save();

  // Dark pulsing vortex aura behind boss
  const auraR = 145 + Math.sin(time * 5) * 14;
  const auraGrad = ctx.createRadialGradient(bx, by, 30, bx, by, auraR);
  auraGrad.addColorStop(0, 'rgba(168, 85, 247, 0.45)');
  auraGrad.addColorStop(0.5, 'rgba(185, 28, 28, 0.35)');
  auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = auraGrad;
  ctx.beginPath();
  ctx.arc(bx, by, auraR, 0, Math.PI * 2);
  ctx.fill();

  // Purple/Crimson crackling lightning arcs from boss
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2 + Math.sin(time * 7 + i) * 0.4;
    const len = 70 + Math.sin(time * 12 + i) * 25;
    ctx.strokeStyle = i % 2 === 0 ? '#c084fc' : '#ef4444';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(bx, by - 30);
    const midX = bx + Math.cos(ang) * len * 0.5;
    const midY = by - 30 + Math.sin(ang) * len * 0.5;
    ctx.lineTo(midX, midY);
    ctx.lineTo(bx + Math.cos(ang) * len, by - 30 + Math.sin(ang) * len);
    ctx.stroke();
  }
  ctx.restore();

  // Boss Titan Sprite
  const sprite = getBossSprite();
  if (sprite) {
    ctx.save();
    if (boss.hitFlash > 0) {
      ctx.filter = 'brightness(2.2) contrast(1.4)';
    }
    // Shadow under boss
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.ellipse(bx, floorY - 6, 80, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.drawImage(sprite, bx - bossW * 0.5, by - bossH * 0.72, bossW, bossH);
    ctx.restore();
  }

  // Boss Attack visual effects
  if (boss.attack && boss.attack.active) {
    if (boss.attack.type === 'stomp') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(bx, floorY, 130 * (1 - boss.attack.timer), 32 * (1 - boss.attack.timer), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (boss.attack.type === 'meteor') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) {
        const mx = bx - 100 + i * 100;
        const my = floorY - 180 + (1 - boss.attack.timer) * 180;
        ctx.fillStyle = '#a855f7';
        ctx.beginPath();
        ctx.arc(mx, my, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  ctx.restore();
}

function drawBossRaidHud(ctx: CanvasRenderingContext2D, world: ArenaWorld): void {
  const boss = world.bossRaid;
  if (!boss || !boss.active) return;
  const { w, h } = world;

  // Boss Cut-in banner during initial summon
  if (boss.cutinTimer > 0) {
    const cutin = getBossCutinSprite();
    const bannerH = 92;
    const bannerY = h * 0.28;
    ctx.save();
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, bannerY - 4, w, bannerH + 8);
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(0, bannerY - 4, w, bannerH + 8);
    if (cutin) {
      ctx.drawImage(cutin, (w - bannerH * 1.77) * 0.5, bannerY, bannerH * 1.77, bannerH);
    }
    ctx.fillStyle = '#ef4444';
    ctx.font = "900 13px 'Impact', sans-serif";
    ctx.textAlign = 'center';
    ctx.fillText('WARNING! RAID BOSS VOIDRAX EMERGES!', w * 0.5, bannerY + bannerH + 22);
    ctx.restore();
  }

  // Sleek JRPG Raid Boss Health Bar (Top Center)
  ctx.save();
  const barW = Math.min(320, w - 32);
  const barH = 14;
  const barX = (w - barW) * 0.5;
  const barY = 48;

  // Outer dark background card
  ctx.fillStyle = 'rgba(9, 14, 24, 0.94)';
  ctx.strokeStyle = boss.phase === 3 ? '#ea580c' : boss.phase === 2 ? '#a855f7' : '#ef4444';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(barX - 6, barY - 18, barW + 12, barH + 28, 8);
  ctx.fill();
  ctx.stroke();

  // Header info: Name, Phase, Timer
  ctx.font = "900 9px 'Segoe UI', sans-serif";
  ctx.fillStyle = '#f87171';
  ctx.textAlign = 'left';
  ctx.fillText('VOIDRAX · THE ECLIPSE KING', barX, barY - 5);

  ctx.textAlign = 'center';
  ctx.fillStyle = boss.phase === 3 ? '#facc15' : boss.phase === 2 ? '#c084fc' : '#fbbf24';
  ctx.fillText(`PHASE ${boss.phase} ${boss.phase === 3 ? '[BERSERK]' : ''}`, barX + barW * 0.5, barY - 5);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#f1f5f9';
  ctx.fillText(`${Math.ceil(boss.hp)} / ${boss.maxHp}`, barX + barW, barY - 5);

  // Health bar fill
  const pct = Math.max(0, Math.min(1, boss.hp / boss.maxHp));
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, 4);
  ctx.fill();

  const barGrad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
  if (boss.phase === 3) {
    barGrad.addColorStop(0, '#f97316');
    barGrad.addColorStop(1, '#facc15');
  } else if (boss.phase === 2) {
    barGrad.addColorStop(0, '#9333ea');
    barGrad.addColorStop(1, '#f43f5e');
  } else {
    barGrad.addColorStop(0, '#dc2626');
    barGrad.addColorStop(1, '#f87171');
  }
  ctx.fillStyle = barGrad;
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW * pct, barH, 4);
  ctx.fill();

  // Segment markers every 20%
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  for (let s = 1; s < 5; s++) {
    ctx.fillRect(barX + (barW / 5) * s - 0.5, barY, 1, barH);
  }

  // Top Raiders / MVP Leaderboard preview during raid
  if (boss.topRaiders.length > 0) {
    const raiderX = barX;
    const raiderY = barY + barH + 4;
    ctx.font = "800 8px 'Segoe UI', sans-serif";
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fde047';
    const topStr = boss.topRaiders.map((r, i) => `${i + 1}.${r.name} (${r.damage})`).join('  ·  ');
    ctx.fillText(`TOP RAID: ${topStr}`, raiderX, raiderY + 6);
  }

  // Boss Defeated Victory Banner
  if (boss.victoryTimer > 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(7, 12, 22, 0.94)';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(w * 0.1, h * 0.42, w * 0.8, 86, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#facc15';
    ctx.font = "900 24px 'Impact', sans-serif";
    ctx.textAlign = 'center';
    ctx.fillText('BOSS DEFEATED!', w * 0.5, h * 0.42 + 32);

    ctx.fillStyle = '#ffffff';
    ctx.font = "800 12px 'Segoe UI', sans-serif";
    ctx.fillText(`MVP: ${boss.mvpName || 'RAIDERS'} (${boss.mvpDamage} DMG)`, w * 0.5, h * 0.42 + 54);

    ctx.fillStyle = '#38bdf8';
    ctx.font = "700 10px 'Segoe UI', sans-serif";
    ctx.fillText('+500 KOIN & 100 RAGE DIBAGIKAN!', w * 0.5, h * 0.42 + 72);
    ctx.restore();
  }

  ctx.restore();
}
