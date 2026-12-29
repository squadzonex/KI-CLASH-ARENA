import bundledSpriteUrls from 'virtual:sprite-urls';
import { resolveSuperSpritePose } from './rules';
import { ArenaThemeKey, BossPoseKey, Fighter, FighterStyleKey, SpritePoseKey } from './types';

export type { SpritePoseKey };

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

const BASE_POSE_KEYS: SpritePoseKey[] = ['idle', 'attack', 'kick', 'beam', 'hurt'];
const EXTRA_BASE_ONLY_POSES: SpritePoseKey[] = ['walk', 'jump', 'punch_l', 'kick_l'];
const STYLES_WITH_UPPERCUT = new Set<FighterStyleKey>(['emerald', 'crimson', 'amber']);

const ARENA_BG_FILES: Record<ArenaThemeKey, string> = {
  canyon: 'arena_bg.webp',
  temple: 'arena_temple.webp',
  cyber: 'arena_cyber.webp',
  volcano: 'arena_volcano.webp',
};

const BOSS_POSE_FILES: Record<BossPoseKey, string> = {
  idle: 'boss_titan.webp',
  walk: 'boss_walk.webp',
  punch_r: 'boss_punch_r.webp',
  punch_l: 'boss_punch_l.webp',
  kick_r: 'boss_kick_r.webp',
  kick_l: 'boss_kick_l.webp',
  jump: 'boss_jump.webp',
  laser: 'boss_laser.webp',
  hurt: 'boss_hurt.webp',
};

function resolveSpriteUrl(filename: string): string {
  return bundledSpriteUrls[filename] || `/src/assets/sprites/${filename}`;
}

interface SpriteEntry {
  filename: string;
  baseUrl: string;
  img: HTMLImageElement;
  status: 'queued' | 'loading' | 'loaded' | 'failed';
  retries: number;
  nextRetryAt: number;
  priority: number;
}

const MAX_CONCURRENT_LOADS = 3;
const MAX_RETRIES = 1;
const RETRY_DELAY_MS = 4500;
const FAILED_COOLDOWN_MS = 10000;

const allEntries = new Map<string, SpriteEntry>();
const pendingQueue: SpriteEntry[] = [];
let activeLoads = 0;

function isImageReady(img: HTMLImageElement | null | undefined): img is HTMLImageElement {
  return Boolean(img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0);
}

function hasSuperPoseFile(styleKey: FighterStyleKey, pose: SpritePoseKey): boolean {
  if (pose === 'uppercut') return STYLES_WITH_UPPERCUT.has(styleKey);
  return BASE_POSE_KEYS.includes(pose);
}

function hasBasePoseFile(styleKey: FighterStyleKey, pose: SpritePoseKey): boolean {
  if (pose === 'uppercut') return STYLES_WITH_UPPERCUT.has(styleKey);
  return BASE_POSE_KEYS.includes(pose) || EXTRA_BASE_ONLY_POSES.includes(pose);
}

function startNextLoads(): void {
  if (typeof Image === 'undefined') return;
  while (activeLoads < MAX_CONCURRENT_LOADS && pendingQueue.length > 0) {
    let bestIdx = 0;
    for (let i = 1; i < pendingQueue.length; i++) {
      if (pendingQueue[i].priority < pendingQueue[bestIdx].priority) {
        bestIdx = i;
      }
    }
    const entry = pendingQueue.splice(bestIdx, 1)[0];
    if (!entry || entry.status === 'loaded' || entry.status === 'loading') continue;

    entry.status = 'loading';
    activeLoads += 1;

    const handleDone = (ok: boolean) => {
      activeLoads = Math.max(0, activeLoads - 1);
      if (ok && isImageReady(entry.img)) {
        entry.status = 'loaded';
        if (typeof entry.img.decode === 'function') {
          entry.img.decode().catch(() => {});
        }
        startNextLoads();
        scheduleIdlePreload();
        return;
      }

      if (entry.retries < MAX_RETRIES) {
        entry.retries += 1;
        entry.status = 'queued';
        entry.nextRetryAt = Date.now() + RETRY_DELAY_MS;
        window.setTimeout(() => {
          entry.nextRetryAt = 0;
          if (entry.status === 'queued' && !pendingQueue.includes(entry)) {
            pendingQueue.unshift(entry);
            startNextLoads();
          }
        }, RETRY_DELAY_MS);
      } else {
        entry.status = 'failed';
        entry.nextRetryAt = Date.now() + FAILED_COOLDOWN_MS;
      }
      startNextLoads();
    };

    entry.img.onload = () => handleDone(true);
    entry.img.onerror = () => handleDone(false);
    // Keep clean URL without cache-busting params so browser HTTP cache and proxy rate-limits are respected
    entry.img.src = entry.baseUrl;
  }
}

function registerSprite(filename: string, priority: number): HTMLImageElement {
  const existing = allEntries.get(filename);
  if (existing) {
    if (priority < existing.priority) {
      existing.priority = priority;
    }
    return existing.img;
  }

  const img = new Image();
  img.decoding = 'async';
  const entry: SpriteEntry = {
    filename,
    baseUrl: resolveSpriteUrl(filename),
    img,
    status: 'queued',
    retries: 0,
    nextRetryAt: 0,
    priority,
  };
  allEntries.set(filename, entry);
  pendingQueue.push(entry);
  return img;
}

function ensureAndPrioritizeSprite(
  filename: string,
  priority = 0,
  autoStart = true,
): HTMLImageElement | null {
  let entry = allEntries.get(filename);
  if (!entry) {
    registerSprite(filename, priority);
    entry = allEntries.get(filename);
    if (!entry) return null;
    if (autoStart) startNextLoads();
    return null;
  }

  if (entry.status === 'loaded' && isImageReady(entry.img)) {
    return entry.img;
  }

  if (entry.status === 'queued') {
    if (priority < entry.priority) {
      entry.priority = priority;
    }
    if (entry.nextRetryAt <= Date.now()) {
      if (!pendingQueue.includes(entry)) {
        pendingQueue.unshift(entry);
      }
      if (autoStart) startNextLoads();
    }
  } else if (entry.status === 'failed' && entry.nextRetryAt <= Date.now()) {
    entry.status = 'queued';
    entry.retries = 0;
    entry.nextRetryAt = Date.now() + FAILED_COOLDOWN_MS;
    entry.priority = priority;
    window.setTimeout(() => {
      entry.nextRetryAt = 0;
      if (entry.status === 'queued' && !pendingQueue.includes(entry)) {
        pendingQueue.unshift(entry);
        startNextLoads();
      }
    }, 1500);
  }
  return isImageReady(entry.img) ? entry.img : null;
}

function createEmptySpriteMap(): Record<
  FighterStyleKey,
  Partial<Record<SpritePoseKey, HTMLImageElement>>
> {
  return {
    solar: {},
    azure: {},
    violet: {},
    emerald: {},
    crimson: {},
    amber: {},
  };
}

const arenaBgImages: Partial<Record<ArenaThemeKey, HTMLImageElement>> = {};
const fighterSprites = createEmptySpriteMap();
const superFighterSprites = createEmptySpriteMap();
const vfxSprites: Partial<Record<VfxSpriteKey, HTMLImageElement>> = {};
const bossPoseImages: Partial<Record<BossPoseKey, HTMLImageElement>> = {};

// Boot-preload ONLY the 3 core opening sprites immediately so window.load isn't stalled
arenaBgImages.canyon = registerSprite(ARENA_BG_FILES.canyon, 0);
fighterSprites.solar.idle = registerSprite('solar_idle.webp', 0);
fighterSprites.emerald.idle = registerSprite('emerald_idle.webp', 0);

function queueSecondaryOpeningSprites(): void {
  if (!vfxSprites.fx_impact_burst) {
    vfxSprites.fx_impact_burst = registerSprite('fx_impact_burst.webp', 1);
  }
  if (!vfxSprites.fx_kiblast) {
    vfxSprites.fx_kiblast = registerSprite('fx_kiblast.webp', 2);
  }
  for (const style of ['solar', 'emerald'] as const) {
    if (!superFighterSprites[style].idle) {
      superFighterSprites[style].idle = registerSprite(`${style}_super_idle.webp`, 2);
    }
    for (const pose of ['walk', 'attack', 'kick', 'hurt'] as const) {
      if (!fighterSprites[style][pose]) {
        fighterSprites[style][pose] = registerSprite(`${style}_${pose}.webp`, 1);
      }
    }
  }
  startNextLoads();
}

const IDLE_WARM_FILES: string[] = [
  'aura_solar.webp',
  'aura_azure.webp',
  'aura_violet.webp',
  'fx_beam_solar.webp',
  'fx_beam_azure.webp',
  'fx_clash_core.webp',
  'fx_orb_violet.webp',
  'azure_idle.webp',
  'violet_idle.webp',
  'crimson_idle.webp',
  'amber_idle.webp',
  'boss_titan.webp',
  'solar_super_attack.webp',
  'solar_super_kick.webp',
  'solar_super_beam.webp',
  'emerald_super_attack.webp',
  'emerald_super_kick.webp',
  'emerald_super_beam.webp',
];
let idleWarmIdx = 0;
let idleWarmTimer: number | null = null;

function scheduleIdlePreload(): void {
  if (typeof window === 'undefined' || typeof Image === 'undefined') return;
  if (idleWarmTimer !== null || idleWarmIdx >= IDLE_WARM_FILES.length) return;
  if (activeLoads > 0 || pendingQueue.length > 0) return;

  idleWarmTimer = window.setTimeout(() => {
    idleWarmTimer = null;
    if (activeLoads > 0 || pendingQueue.length > 0) return;
    while (idleWarmIdx < IDLE_WARM_FILES.length) {
      const file = IDLE_WARM_FILES[idleWarmIdx++];
      if (!allEntries.has(file)) {
        registerSprite(file, 3);
        startNextLoads();
        return;
      }
    }
  }, 420);
}

startNextLoads();

if (typeof window !== 'undefined') {
  window.setTimeout(queueSecondaryOpeningSprites, 180);
}

const IS_MOBILE_VIEWPORT =
  typeof window !== 'undefined' &&
  (window.innerWidth <= 540 ||
    (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches));
const MAX_TINTED_CACHE = IS_MOBILE_VIEWPORT ? 64 : 160;
const MAX_FILTERED_CACHE = IS_MOBILE_VIEWPORT ? 48 : 120;
const tintedCache = new Map<string, HTMLCanvasElement>();
const filteredCache = new Map<string, HTMLCanvasElement>();
let lastReadyArenaTheme: ArenaThemeKey | null = null;

export function getSpriteLoadStats(): {
  total: number;
  loaded: number;
  loading: number;
  queued: number;
  failed: number;
  failedFiles: string[];
} {
  let loaded = 0;
  let loading = 0;
  let queued = 0;
  let failed = 0;
  const failedFiles: string[] = [];
  for (const e of allEntries.values()) {
    if (e.status === 'loaded' && isImageReady(e.img)) loaded += 1;
    else if (e.status === 'loading') loading += 1;
    else if (e.status === 'failed') {
      failed += 1;
      failedFiles.push(e.filename);
    } else queued += 1;
  }
  return { total: allEntries.size, loaded, loading, queued, failed, failedFiles };
}

export function getArenaBgSprite(theme: ArenaThemeKey = 'canyon'): HTMLImageElement | null {
  const targetFile = ARENA_BG_FILES[theme] || ARENA_BG_FILES.canyon;
  if (!arenaBgImages[theme]) {
    arenaBgImages[theme] = registerSprite(targetFile, 0);
  }
  const target = ensureAndPrioritizeSprite(targetFile, 0) || arenaBgImages[theme];
  if (isImageReady(target)) {
    lastReadyArenaTheme = theme;
    return target;
  }

  // Keep showing the previously loaded painted arena while a new stage loads
  if (lastReadyArenaTheme) {
    const prev = arenaBgImages[lastReadyArenaTheme];
    if (isImageReady(prev)) return prev;
  }

  const canyon = arenaBgImages.canyon;
  if (isImageReady(canyon)) return canyon;

  // Last resort: any ready arena image so the backdrop never drops to flat colors
  for (const t of Object.keys(arenaBgImages) as ArenaThemeKey[]) {
    if (isImageReady(arenaBgImages[t])) return arenaBgImages[t]!;
  }
  return null;
}

export function getBossSprite(): HTMLImageElement | null {
  return getBossPoseSprite('idle');
}

export function getBossPoseSprite(pose: BossPoseKey): HTMLImageElement | null {
  const targetFile = BOSS_POSE_FILES[pose] || BOSS_POSE_FILES.idle;
  if (!bossPoseImages[pose]) {
    bossPoseImages[pose] = registerSprite(targetFile, 0);
  }
  const target = ensureAndPrioritizeSprite(targetFile, 0) || bossPoseImages[pose];
  if (isImageReady(target)) return target;

  if (!bossPoseImages.idle) {
    bossPoseImages.idle = registerSprite(BOSS_POSE_FILES.idle, 0);
  }
  const idle = ensureAndPrioritizeSprite(BOSS_POSE_FILES.idle, 0) || bossPoseImages.idle;
  if (isImageReady(idle)) return idle;

  // Fallback to any loaded Voidrax pose so the boss never vanishes
  for (const k of Object.keys(bossPoseImages) as BossPoseKey[]) {
    if (isImageReady(bossPoseImages[k])) return bossPoseImages[k]!;
  }
  return null;
}

export function getBossCutinSprite(): HTMLImageElement | null {
  const ready = ensureAndPrioritizeSprite('cutin_boss.webp', 0);
  return isImageReady(ready) ? ready : null;
}

export function getCutinSpriteUrl(styleKey: FighterStyleKey): string {
  return resolveSpriteUrl(`cutin_${styleKey}.webp`);
}

function getFallbackPoseList(resolvedPose: SpritePoseKey): SpritePoseKey[] {
  const list: SpritePoseKey[] = [];
  if (resolvedPose === 'punch_l') list.push('attack');
  if (resolvedPose === 'kick_l') list.push('kick');
  if (resolvedPose === 'uppercut') list.push('punch_l', 'attack');
  if (resolvedPose === 'walk' || resolvedPose === 'jump') list.push('idle');
  list.push('idle', 'attack', 'kick', 'beam', 'hurt', 'walk', 'jump', 'punch_l', 'kick_l');
  return list;
}

export function prefetchSuperSprites(styleKey: FighterStyleKey): void {
  const poses: SpritePoseKey[] = STYLES_WITH_UPPERCUT.has(styleKey)
    ? ['idle', 'attack', 'kick', 'beam', 'hurt', 'uppercut']
    : ['idle', 'attack', 'kick', 'beam', 'hurt'];
  let queuedNew = false;
  for (const p of poses) {
    if (!superFighterSprites[styleKey][p]) {
      superFighterSprites[styleKey][p] = registerSprite(`${styleKey}_super_${p}.webp`, p === 'idle' ? 0 : 1);
      queuedNew = true;
    } else {
      ensureAndPrioritizeSprite(`${styleKey}_super_${p}.webp`, p === 'idle' ? 0 : 1, false);
    }
  }
  if (queuedNew) startNextLoads();
}

export function getFighterSprite(
  styleKey: FighterStyleKey,
  pose: SpritePoseKey,
  superMode = false,
): HTMLImageElement | null {
  const resolvedPose: SpritePoseKey =
    pose === 'uppercut' && !STYLES_WITH_UPPERCUT.has(styleKey) ? 'punch_l' : pose;

  if (superMode) {
    const superPose = resolveSuperSpritePose(styleKey, resolvedPose);
    if (hasSuperPoseFile(styleKey, superPose)) {
      const superFile = `${styleKey}_super_${superPose}.webp`;
      if (!superFighterSprites[styleKey][superPose]) {
        superFighterSprites[styleKey][superPose] = registerSprite(superFile, 0);
      }
      const superReady = ensureAndPrioritizeSprite(superFile, 0);
      if (isImageReady(superReady)) return superReady;
    }

    // Pre-warm remaining Super sprites and fall back to ANY ready Super sprite first
    // so enraged hair color stays consistent across walk, jump, punch_l, and kick_l frames.
    prefetchSuperSprites(styleKey);
    const superFallbacks = getFallbackPoseList(superPose);
    for (const fp of superFallbacks) {
      const cand = superFighterSprites[styleKey]?.[fp];
      if (isImageReady(cand)) return cand;
    }
    for (const img of Object.values(superFighterSprites[styleKey])) {
      if (isImageReady(img)) return img;
    }
  }

  if (hasBasePoseFile(styleKey, resolvedPose)) {
    const baseFile = `${styleKey}_${resolvedPose}.webp`;
    if (!fighterSprites[styleKey][resolvedPose]) {
      fighterSprites[styleKey][resolvedPose] = registerSprite(baseFile, 0);
    }
    const baseReady = ensureAndPrioritizeSprite(baseFile, 0);
    if (isImageReady(baseReady)) return baseReady;
  }

  // Ensure idle is queued as the reliable fallback for newly switched styles
  if (!fighterSprites[styleKey].idle) {
    fighterSprites[styleKey].idle = registerSprite(`${styleKey}_idle.webp`, 0);
    startNextLoads();
  }

  const fallbacks = getFallbackPoseList(resolvedPose);
  if (superMode) {
    for (const fp of fallbacks) {
      const cand = superFighterSprites[styleKey]?.[fp];
      if (isImageReady(cand)) return cand;
    }
  }
  for (const fp of fallbacks) {
    const cand = fighterSprites[styleKey]?.[fp];
    if (isImageReady(cand)) return cand;
  }

  for (const img of Object.values(fighterSprites[styleKey])) {
    if (isImageReady(img)) return img;
  }
  for (const img of Object.values(superFighterSprites[styleKey])) {
    if (isImageReady(img)) return img;
  }
  return null;
}

export function getVfxSprite(key: VfxSpriteKey): HTMLImageElement | null {
  if (!vfxSprites[key]) {
    vfxSprites[key] = registerSprite(`${key}.webp`, 1);
  }
  const ready = ensureAndPrioritizeSprite(`${key}.webp`, 1) || vfxSprites[key];
  return isImageReady(ready) ? ready : null;
}

/**
 * Generates and caches a solid-tinted silhouette offscreen canvas for crisp
 * anime hit-flashes, rim-light aura backlights, and Z-Vanish afterimages.
 * Keyed by the actual resolved image URL so fallback frames never poison the cache.
 */
export function getTintedSprite(
  styleKey: FighterStyleKey,
  pose: SpritePoseKey,
  color: string,
  superMode = false,
): HTMLCanvasElement | null {
  const src = getFighterSprite(styleKey, pose, superMode);
  if (!isImageReady(src)) return null;

  const srcKey = src.currentSrc || src.src;
  const key = `${srcKey}::${color}`;
  const cached = tintedCache.get(key);
  if (cached) {
    tintedCache.delete(key);
    tintedCache.set(key, cached);
    return cached;
  }

  try {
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

    // LRU cap to avoid unbounded memory growth on long TikTok lives
    if (tintedCache.size >= MAX_TINTED_CACHE) {
      const oldest = tintedCache.keys().next().value;
      if (oldest) tintedCache.delete(oldest);
    }
    tintedCache.set(key, off);
    return off;
  } catch {
    return null;
  }
}

/**
 * Offscreen LRU cache for CSS filter effects (hue-rotate, brightness, saturate, contrast).
 * Eliminates per-frame ctx.filter rasterization on the main Canvas2D render path.
 */
export function getFilteredSprite(
  src: HTMLImageElement | HTMLCanvasElement | null | undefined,
  cacheKey: string,
  filterCss: string,
  targetSize = 256,
): HTMLCanvasElement | HTMLImageElement | null {
  if (!src) return null;
  if (!filterCss || filterCss === 'none') return src;
  if (src instanceof HTMLImageElement && !isImageReady(src)) return null;

  const srcKey = src instanceof HTMLImageElement ? src.currentSrc || src.src : cacheKey;
  const key = `${srcKey}::${filterCss}::${targetSize}`;
  const cached = filteredCache.get(key);
  if (cached) {
    filteredCache.delete(key);
    filteredCache.set(key, cached);
    return cached;
  }

  try {
    const w = Math.max(
      32,
      targetSize > 0
        ? targetSize
        : src instanceof HTMLImageElement
          ? src.naturalWidth
          : src.width,
    );
    const h = Math.max(
      32,
      targetSize > 0
        ? targetSize
        : src instanceof HTMLImageElement
          ? src.naturalHeight
          : src.height,
    );
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const octx = off.getContext('2d');
    if (!octx) return src;

    octx.filter = filterCss;
    octx.drawImage(src, 0, 0, w, h);
    octx.filter = 'none';

    if (filteredCache.size >= MAX_FILTERED_CACHE) {
      const oldest = filteredCache.keys().next().value;
      if (oldest) filteredCache.delete(oldest);
    }
    filteredCache.set(key, off);
    return off;
  } catch {
    return src;
  }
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
    if (t === 'roundhouse') return 'kick';
    if (t === 'axeKick' || t === 'dropkick' || t === 'sweepKick') return 'kick_l';
    if (t === 'risingKnee') return f.action.step % 2 === 0 ? 'kick_l' : 'kick';
    if (t === 'uppercut') return 'uppercut';
    if (t === 'jab') return f.action.step % 2 === 0 ? 'punch_l' : 'attack';
    if (t === 'cross') return 'attack';
    if (t === 'meteorHook') {
      return f.action.phase === 'anticipation' || f.action.phase === 'windup'
        ? 'punch_l'
        : 'attack';
    }
    if (t === 'rush') {
      const stepMod = f.action.step % 4;
      if (stepMod === 0) return 'punch_l';
      if (stepMod === 1) return 'attack';
      if (stepMod === 2) return 'kick';
      return 'kick_l';
    }
    if (t === 'flurry') {
      const phaseIdx = Math.floor(f.action.timer * 24) % 4;
      if (phaseIdx === 0) return 'punch_l';
      if (phaseIdx === 1) return 'attack';
      if (phaseIdx === 2) return 'kick';
      return 'kick_l';
    }
    return 'attack';
  }
  if (f.state === 'flurry') {
    const cycle = Math.floor(f.bounce * 3) % 4;
    return cycle === 0 ? 'punch_l' : cycle === 1 ? 'attack' : cycle === 2 ? 'kick' : 'kick_l';
  }
  if (f.isAirborne) return 'jump';
  if (f.state === 'dash' || Math.abs(f.vx) > 24) return 'walk';
  return 'idle';
}

export function clearSpriteCaches(): { tinted: number; filtered: number } {
  const tinted = tintedCache.size;
  const filtered = filteredCache.size;
  tintedCache.clear();
  filteredCache.clear();
  return { tinted, filtered };
}

