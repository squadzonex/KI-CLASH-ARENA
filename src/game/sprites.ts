import { ArenaThemeKey, Fighter, FighterStyleKey } from './types';

export type SpritePoseKey = 'idle' | 'attack' | 'uppercut' | 'kick' | 'beam' | 'hurt';
export type VfxSpriteKey =
  | 'aura_solar'
  | 'aura_azure'
  | 'aura_violet'
  | 'fx_beam_solar'
  | 'fx_beam_azure'
  | 'fx_orb_violet'
  | 'fx_clash_core'
  | 'fx_kiblast'
  | 'fx_impact_burst';

const STYLE_KEYS: FighterStyleKey[] = [
  'solar',
  'azure',
  'violet',
  'emerald',
  'crimson',
  'amber',
];
const BASE_POSE_KEYS: SpritePoseKey[] = ['idle', 'attack', 'kick', 'beam', 'hurt'];
const STYLES_WITH_UPPERCUT = new Set<FighterStyleKey>(['emerald', 'crimson', 'amber']);
const VFX_KEYS: VfxSpriteKey[] = [
  'aura_solar',
  'aura_azure',
  'aura_violet',
  'fx_beam_solar',
  'fx_beam_azure',
  'fx_orb_violet',
  'fx_clash_core',
  'fx_kiblast',
  'fx_impact_burst',
];

const ARENA_BG_SOURCES: Record<ArenaThemeKey, string> = {
  canyon: '/src/assets/sprites/arena_bg.webp',
  temple: '/src/assets/sprites/arena_temple.webp',
  cyber: '/src/assets/sprites/arena_cyber.webp',
  volcano: '/src/assets/sprites/arena_volcano.webp',
};

const arenaBgImages: Record<ArenaThemeKey, HTMLImageElement> = {} as Record<
  ArenaThemeKey,
  HTMLImageElement
>;

for (const theme of Object.keys(ARENA_BG_SOURCES) as ArenaThemeKey[]) {
  const img = new Image();
  img.decoding = 'async';
  img.src = ARENA_BG_SOURCES[theme];
  arenaBgImages[theme] = img;
}

function createEmptySpriteMap(): Record<FighterStyleKey, Partial<Record<SpritePoseKey, HTMLImageElement>>> {
  return {
    solar: {},
    azure: {},
    violet: {},
    emerald: {},
    crimson: {},
    amber: {},
  };
}

const fighterSprites = createEmptySpriteMap();
const superFighterSprites = createEmptySpriteMap();

const cutinSprites: Record<FighterStyleKey, HTMLImageElement> = {} as Record<
  FighterStyleKey,
  HTMLImageElement
>;

for (const style of STYLE_KEYS) {
  const cutin = new Image();
  cutin.decoding = 'async';
  cutin.src = `/src/assets/sprites/cutin_${style}.webp`;
  cutinSprites[style] = cutin;

  const poses: SpritePoseKey[] = STYLES_WITH_UPPERCUT.has(style)
    ? ['idle', 'attack', 'uppercut', 'kick', 'beam', 'hurt']
    : BASE_POSE_KEYS;

  for (const pose of poses) {
    const baseImg = new Image();
    baseImg.decoding = 'async';
    baseImg.src = `/src/assets/sprites/${style}_${pose}.webp`;
    fighterSprites[style][pose] = baseImg;

    const superImg = new Image();
    superImg.decoding = 'async';
    superImg.src = `/src/assets/sprites/${style}_super_${pose}.webp`;
    superFighterSprites[style][pose] = superImg;
  }
}

const vfxSprites: Record<VfxSpriteKey, HTMLImageElement> = {} as Record<
  VfxSpriteKey,
  HTMLImageElement
>;

for (const key of VFX_KEYS) {
  const img = new Image();
  img.decoding = 'async';
  img.src = `/src/assets/sprites/${key}.webp`;
  vfxSprites[key] = img;
}

const tintedCache = new Map<string, HTMLCanvasElement>();

export function getArenaBgSprite(theme: ArenaThemeKey = 'canyon'): HTMLImageElement | null {
  const img = arenaBgImages[theme] || arenaBgImages.canyon;
  return img && img.complete && img.naturalWidth > 0 ? img : null;
}

const bossTitanImg = new Image();
bossTitanImg.decoding = 'async';
bossTitanImg.src = '/src/assets/sprites/boss_titan.webp';

const bossCutinImg = new Image();
bossCutinImg.decoding = 'async';
bossCutinImg.src = '/src/assets/sprites/cutin_boss.webp';

export function getBossSprite(): HTMLImageElement | null {
  return bossTitanImg.complete && bossTitanImg.naturalWidth > 0 ? bossTitanImg : null;
}

export function getBossCutinSprite(): HTMLImageElement | null {
  return bossCutinImg.complete && bossCutinImg.naturalWidth > 0 ? bossCutinImg : null;
}

export function getCutinSpriteUrl(styleKey: FighterStyleKey): string {
  return `/src/assets/sprites/cutin_${styleKey}.webp`;
}

export function getFighterSprite(
  styleKey: FighterStyleKey,
  pose: SpritePoseKey,
  superMode = false,
): HTMLImageElement | null {
  const resolvedPose: SpritePoseKey =
    pose === 'uppercut' && !STYLES_WITH_UPPERCUT.has(styleKey) ? 'attack' : pose;

  if (superMode) {
    const superImg = superFighterSprites[styleKey]?.[resolvedPose];
    if (superImg && superImg.complete && superImg.naturalWidth > 0) {
      return superImg;
    }
  }
  const img = fighterSprites[styleKey]?.[resolvedPose];
  return img && img.complete && img.naturalWidth > 0 ? img : null;
}

export function getVfxSprite(key: VfxSpriteKey): HTMLImageElement | null {
  const img = vfxSprites[key];
  return img && img.complete && img.naturalWidth > 0 ? img : null;
}

/**
 * Generates and caches a solid-tinted silhouette offscreen canvas for crisp
 * anime hit-flashes, rim-light aura backlights, and Z-Vanish afterimages.
 */
export function getTintedSprite(
  styleKey: FighterStyleKey,
  pose: SpritePoseKey,
  color: string,
  superMode = false,
): HTMLCanvasElement | null {
  const resolvedPose: SpritePoseKey =
    pose === 'uppercut' && !STYLES_WITH_UPPERCUT.has(styleKey) ? 'attack' : pose;
  const key = `${styleKey}_${superMode ? 'super' : 'base'}_${resolvedPose}_${color}`;
  const cached = tintedCache.get(key);
  if (cached) return cached;

  const src = getFighterSprite(styleKey, resolvedPose, superMode);
  if (!src) return null;

  const size = 256;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  if (!octx) return null;

  octx.drawImage(src, 0, 0, size, size);
  octx.globalCompositeOperation = 'source-in';
  octx.fillStyle = color;
  octx.fillRect(0, 0, size, size);

  tintedCache.set(key, off);
  return off;
}

export function resolveSpritePose(f: Fighter): SpritePoseKey {
  if (f.state === 'hurt' || f.state === 'ko') return 'hurt';
  if (
    f.state === 'transform' ||
    f.state === 'beam' ||
    f.state === 'beamCharge' ||
    f.state === 'ultimateCharge' ||
    f.state === 'ultimateFire' ||
    f.state === 'deflect'
  ) {
    return 'beam';
  }
  if (f.action) {
    const t = f.action.type;
    if (
      t === 'roundhouse' ||
      t === 'axeKick' ||
      t === 'risingKnee' ||
      t === 'dropkick' ||
      t === 'sweepKick'
    ) {
      return 'kick';
    }
    if (t === 'uppercut') {
      return 'uppercut';
    }
    if (t === 'meteorHook') {
      return f.action.phase === 'anticipation' || f.action.phase === 'windup'
        ? 'uppercut'
        : 'attack';
    }
    if (t === 'rush') {
      const stepMod = f.action.step % 4;
      if (stepMod === 1) return 'uppercut';
      if (stepMod === 2) return 'kick';
      return 'attack';
    }
    return 'attack';
  }
  if (f.state === 'dash' || f.state === 'flurry') return 'attack';
  return 'idle';
}
