import {
  ActionType,
  ArenaSelectionMode,
  ArenaThemeKey,
  BackgroundMode,
  BossRaiderEntry,
  BossRaidAttackType,
  BossRaidState,
  ChatHypeState,
  FighterSide,
  FighterState,
  FighterStyle,
  FighterStyleKey,
  FpsTarget,
  GiftActionKey,
  GiftMappingRule,
  GifterEntry,
  IncomingEvent,
  LeaderboardEntry,
  LikeGoalState,
  StudioPreset,
  StudioSettings,
  UltimateMoveMeta,
} from './types';

export const ALL_ARENA_THEMES: ArenaThemeKey[] = [
  'canyon',
  'temple',
  'cyber',
  'volcano',
];

export const ARENA_META: Record<
  ArenaThemeKey,
  {
    key: ArenaThemeKey;
    name: string;
    rockColor: string;
    rockShade: string;
    fissureColor: string;
    fissureGlow: string;
    dustColor: string;
    ambientEmber: string;
  }
> = {
  canyon: {
    key: 'canyon',
    name: 'Ngarai Senja',
    rockColor: '#a3714d',
    rockShade: '#59392a',
    fissureColor: '#29150e',
    fissureGlow: '#fb923c',
    dustColor: '#e6c5a0',
    ambientEmber: '#fde68a',
  },
  temple: {
    key: 'temple',
    name: 'Kuil Langit',
    rockColor: '#94a3b8',
    rockShade: '#475569',
    fissureColor: '#1e293b',
    fissureGlow: '#fde047',
    dustColor: '#e2e8f0',
    ambientEmber: '#fef08a',
  },
  cyber: {
    key: 'cyber',
    name: 'Kota Cyber',
    rockColor: '#475569',
    rockShade: '#1e293b',
    fissureColor: '#090d16',
    fissureGlow: '#38bdf8',
    dustColor: '#94a3b8',
    ambientEmber: '#e879f9',
  },
  volcano: {
    key: 'volcano',
    name: 'Kawah Magma',
    rockColor: '#57534e',
    rockShade: '#292524',
    fissureColor: '#1c1917',
    fissureGlow: '#f97316',
    dustColor: '#a8a29e',
    ambientEmber: '#fb923c',
  },
};

export const ALL_STYLE_KEYS: FighterStyleKey[] = [
  'solar',
  'azure',
  'violet',
  'emerald',
  'crimson',
  'amber',
];

export const STYLE_DISPLAY_NAMES: Record<FighterStyleKey, string> = {
  solar: 'Solar',
  azure: 'Azure',
  violet: 'Violet',
  emerald: 'Emerald',
  crimson: 'Crimson',
  amber: 'Thunder',
};

export const DEFAULT_NAMES = [
  'Kairo',
  'Sora',
  'Raka',
  'Freya',
  'Zane',
  'Nia',
  'Hana',
  'Leo',
  'Enzo',
  'Ruby',
  'Nova',
  'Bima',
];

export const AVATAR_COLORS = [
  '#f97316',
  '#0284c7',
  '#7c3aed',
  '#059669',
  '#e11d48',
  '#d97706',
  '#2563eb',
];

export const SUPER_FORMS: Record<
  FighterStyleKey,
  { formName: string; color: string; hairLabel: string }
> = {
  solar: {
    formName: 'SUPER SOLAR',
    color: '#facc15',
    hairLabel: 'Rambut Emas',
  },
  azure: {
    formName: 'SUPER AZURE BLUE',
    color: '#38bdf8',
    hairLabel: 'Rambut Biru',
  },
  violet: {
    formName: 'SUPER VIOLET ROSE',
    color: '#f472b6',
    hairLabel: 'Rambut Rose',
  },
  emerald: {
    formName: 'SUPER EMERALD',
    color: '#34d399',
    hairLabel: 'Rambut Zamrud',
  },
  crimson: {
    formName: 'SUPER CRIMSON',
    color: '#fb923c',
    hairLabel: 'Rambut Api',
  },
  amber: {
    formName: 'SUPER THUNDER',
    color: '#fde047',
    hairLabel: 'Rambut Petir',
  },
};

export const ULTIMATE_MOVES: Record<FighterStyleKey, UltimateMoveMeta> = {
  solar: {
    styleKey: 'solar',
    name: 'SOLAR FLARE BEAM',
    shortLabel: 'Solar Beam',
    color: '#ef4444',
    accent: '#fef08a',
    damage: 210,
  },
  azure: {
    styleKey: 'azure',
    name: 'AZURE NOVA CANNON',
    shortLabel: 'Nova Cannon',
    color: '#0ea5e9',
    accent: '#e0f2fe',
    damage: 225,
  },
  violet: {
    styleKey: 'violet',
    name: 'VOID ECLIPSE ORB',
    shortLabel: 'Void Eclipse',
    color: '#9333ea',
    accent: '#f5d0fe',
    damage: 235,
  },
  emerald: {
    styleKey: 'emerald',
    name: 'JADE TEMPEST BEAM',
    shortLabel: 'Jade Tempest',
    color: '#10b981',
    accent: '#a7f3d0',
    damage: 220,
  },
  crimson: {
    styleKey: 'crimson',
    name: 'INFERNO CANNON',
    shortLabel: 'Inferno',
    color: '#ea580c',
    accent: '#fed7aa',
    damage: 230,
  },
  amber: {
    styleKey: 'amber',
    name: 'THUNDER NOVA BLAST',
    shortLabel: 'Thunder Blast',
    color: '#ca8a04',
    accent: '#fef9c3',
    damage: 225,
  },
};

export const FIGHTER_STYLES: Record<FighterStyleKey, FighterStyle> = {
  solar: {
    key: 'solar',
    gi: '#dc2626',
    giLight: '#f87171',
    giDark: '#7f1d1d',
    undershirt: '#18181b',
    sash: '#facc15',
    scarf: '#facc15',
    wristband: '#991b1b',
    boot: '#18181b',
    bootSole: '#facc15',
    skin: '#fcd9b6',
    skinShade: '#dc9f72',
    skinLight: '#fff3e2',
    hair: '#1c1917',
    hairPowered: '#fde047',
    hairHi: '#57534e',
    hairHiPowered: '#fef9c3',
    auraOuter: 'rgba(249, 115, 22, ',
    auraMid: 'rgba(250, 204, 21, ',
    auraCore: 'rgba(255, 253, 232, ',
    beamOuter: 'rgba(239, 68, 68, ',
    beamMid: 'rgba(253, 224, 71, ',
    spark: '#fde047',
    iris: '#0f172a',
    irisPowered: '#06b6d4',
  },
  azure: {
    key: 'azure',
    gi: '#0284c7',
    giLight: '#e0f2fe',
    giDark: '#0f172a',
    undershirt: '#0f172a',
    sash: '#f8fafc',
    scarf: '#38bdf8',
    wristband: '#cbd5e1',
    boot: '#0f172a',
    bootSole: '#38bdf8',
    skin: '#fde0c2',
    skinShade: '#dba37a',
    skinLight: '#fff6eb',
    hair: '#94a3b8',
    hairPowered: '#7dd3fc',
    hairHi: '#e2e8f0',
    hairHiPowered: '#f0f9ff',
    auraOuter: 'rgba(2, 132, 199, ',
    auraMid: 'rgba(56, 189, 248, ',
    auraCore: 'rgba(240, 249, 255, ',
    beamOuter: 'rgba(14, 165, 233, ',
    beamMid: 'rgba(125, 211, 252, ',
    spark: '#67e8f9',
    iris: '#0369a1',
    irisPowered: '#e0f2fe',
  },
  violet: {
    key: 'violet',
    gi: '#7c3aed',
    giLight: '#d8b4fe',
    giDark: '#3b0764',
    undershirt: '#1e1b4b',
    sash: '#f472b6',
    scarf: '#e879f9',
    wristband: '#4c1d95',
    boot: '#1e1b4b',
    bootSole: '#e879f9',
    skin: '#fbe0c4',
    skinShade: '#d59e78',
    skinLight: '#fff5ea',
    hair: '#2e1065',
    hairPowered: '#f472b6',
    hairHi: '#a855f7',
    hairHiPowered: '#fce7f3',
    auraOuter: 'rgba(147, 51, 234, ',
    auraMid: 'rgba(232, 121, 249, ',
    auraCore: 'rgba(255, 245, 255, ',
    beamOuter: 'rgba(168, 85, 247, ',
    beamMid: 'rgba(244, 114, 182, ',
    spark: '#f0abfc',
    iris: '#6b21a8',
    irisPowered: '#fae8ff',
  },
  emerald: {
    key: 'emerald',
    gi: '#059669',
    giLight: '#6ee7b7',
    giDark: '#064e3b',
    undershirt: '#022c22',
    sash: '#facc15',
    scarf: '#34d399',
    wristband: '#065f46',
    boot: '#064e3b',
    bootSole: '#34d399',
    skin: '#fde0c2',
    skinShade: '#dba37a',
    skinLight: '#fff6eb',
    hair: '#115e59',
    hairPowered: '#34d399',
    hairHi: '#2dd4bf',
    hairHiPowered: '#d1fae5',
    auraOuter: 'rgba(5, 150, 105, ',
    auraMid: 'rgba(52, 211, 153, ',
    auraCore: 'rgba(236, 253, 245, ',
    beamOuter: 'rgba(16, 185, 129, ',
    beamMid: 'rgba(110, 231, 183, ',
    spark: '#34d399',
    iris: '#047857',
    irisPowered: '#a7f3d0',
  },
  crimson: {
    key: 'crimson',
    gi: '#991b1b',
    giLight: '#fca5a5',
    giDark: '#450a0a',
    undershirt: '#18181b',
    sash: '#ea580c',
    scarf: '#fb923c',
    wristband: '#f8fafc',
    boot: '#450a0a',
    bootSole: '#fb923c',
    skin: '#f6c89f',
    skinShade: '#cc8f62',
    skinLight: '#ffedd9',
    hair: '#451a03',
    hairPowered: '#fb923c',
    hairHi: '#92400e',
    hairHiPowered: '#fed7aa',
    auraOuter: 'rgba(234, 88, 12, ',
    auraMid: 'rgba(251, 146, 60, ',
    auraCore: 'rgba(255, 247, 237, ',
    beamOuter: 'rgba(220, 38, 38, ',
    beamMid: 'rgba(251, 146, 60, ',
    spark: '#fb923c',
    iris: '#7c2d12',
    irisPowered: '#fed7aa',
  },
  amber: {
    key: 'amber',
    gi: '#f8fafc',
    giLight: '#fef08a',
    giDark: '#334155',
    undershirt: '#0f172a',
    sash: '#eab308',
    scarf: '#fde047',
    wristband: '#1e293b',
    boot: '#1e293b',
    bootSole: '#fde047',
    skin: '#fcd9b6',
    skinShade: '#dc9f72',
    skinLight: '#fff3e2',
    hair: '#334155',
    hairPowered: '#fde047',
    hairHi: '#64748b',
    hairHiPowered: '#fef9c3',
    auraOuter: 'rgba(202, 138, 4, ',
    auraMid: 'rgba(250, 204, 21, ',
    auraCore: 'rgba(254, 252, 232, ',
    beamOuter: 'rgba(234, 179, 8, ',
    beamMid: 'rgba(253, 224, 71, ',
    spark: '#fde047',
    iris: '#1e293b',
    irisPowered: '#67e8f9',
  },
};

export const GIFT_ACTION_OPTIONS: Array<{ key: GiftActionKey; label: string }> = [
  { key: 'heal', label: '+250 HP' },
  { key: 'powerup', label: 'Power Up' },
  { key: 'rush', label: 'Rush Combo' },
  { key: 'vanish', label: 'Z-Vanish' },
  { key: 'barrage', label: 'Ki Barrage' },
  { key: 'flurry', label: 'Clash Flurry' },
  { key: 'ultimate', label: 'Ultimate' },
  { key: 'clash', label: 'Beam Clash' },
];

export const DEFAULT_GIFT_MAPPINGS: GiftMappingRule[] = [
  { id: 'rose', giftName: 'rose', label: 'Mawar', coins: 1, action: 'heal', target: 'auto' },
  { id: 'fingerheart', giftName: 'fingerheart', label: 'Finger Heart', coins: 5, action: 'rush', target: 'auto' },
  { id: 'tiktok', giftName: 'tiktok', label: 'TikTok', coins: 10, action: 'vanish', target: 'auto' },
  { id: 'doughnut', giftName: 'doughnut', label: 'Donat', coins: 30, action: 'powerup', target: 'auto' },
  { id: 'cap', giftName: 'cap', label: 'Topi', coins: 99, action: 'barrage', target: 'auto' },
  { id: 'galaxy', giftName: 'galaxy', label: 'Galaxy', coins: 1000, action: 'ultimate', target: 'auto' },
  { id: 'lion', giftName: 'lion', label: 'Singa', coins: 29999, action: 'clash', target: 'auto' },
];

export const STUDIO_PRESETS: StudioPreset[] = [
  {
    id: 'standard',
    name: 'Standar Live',
    description: 'Seimbang untuk siaran TikTok harian',
    likeGoalTarget: 100,
    fpsTarget: 60,
    defaultP1Name: 'Kairo',
    defaultP2Name: 'Freya',
    giftMappings: DEFAULT_GIFT_MAPPINGS,
  },
  {
    id: 'tournament',
    name: 'Turnamen Cepat',
    description: 'Hemat CPU 30fps, target like cepat 50',
    likeGoalTarget: 50,
    fpsTarget: 30,
    defaultP1Name: 'Raka',
    defaultP2Name: 'Sora',
    giftMappings: [
      { id: 'rose', giftName: 'rose', label: 'Mawar', coins: 1, action: 'rush', target: 'auto' },
      { id: 'doughnut', giftName: 'doughnut', label: 'Donat', coins: 30, action: 'ultimate', target: 'auto' },
      { id: 'cap', giftName: 'cap', label: 'Topi', coins: 99, action: 'flurry', target: 'auto' },
      { id: 'galaxy', giftName: 'galaxy', label: 'Galaxy', coins: 1000, action: 'clash', target: 'auto' },
    ],
  },
  {
    id: 'gift_party',
    name: 'Pesta Gift',
    description: 'Kombo heboh tiap gift & target like 200',
    likeGoalTarget: 200,
    fpsTarget: 60,
    defaultP1Name: 'Zane',
    defaultP2Name: 'Nova',
    giftMappings: [
      { id: 'rose', giftName: 'rose', label: 'Mawar', coins: 1, action: 'powerup', target: 'auto' },
      { id: 'tiktok', giftName: 'tiktok', label: 'TikTok', coins: 10, action: 'flurry', target: 'auto' },
      { id: 'doughnut', giftName: 'doughnut', label: 'Donat', coins: 30, action: 'ultimate', target: 'auto' },
      { id: 'lion', giftName: 'lion', label: 'Singa', coins: 29999, action: 'clash', target: 'auto' },
    ],
  },
];

export const DEFAULT_STUDIO_SETTINGS: StudioSettings = {
  backgroundMode: 'normal',
  arenaMode: 'auto',
  fpsTarget: 60,
  likeGoalTarget: 100,
  showChatFeed: true,
  bgmEnabled: true,
  announcerEnabled: true,
  autoBossRaid: true,
  defaultP1Name: 'Kairo',
  defaultP2Name: 'Freya',
  giftMappings: DEFAULT_GIFT_MAPPINGS,
  activePresetId: 'standard',
};

export function pickNextArenaTheme(
  current: ArenaThemeKey,
  mode: ArenaSelectionMode,
): ArenaThemeKey {
  if (mode !== 'auto') return mode;
  const idx = ALL_ARENA_THEMES.indexOf(current);
  return ALL_ARENA_THEMES[(idx + 1 + ALL_ARENA_THEMES.length) % ALL_ARENA_THEMES.length];
}

export function advanceFloorDamage(current: number, amount: number): number {
  if (!Number.isFinite(current) || !Number.isFinite(amount)) return 0;
  return Math.max(0, Math.min(100, current + Math.max(0, amount)));
}

export function computeTimeScale(koSlowMoTimer: number): number {
  if (!Number.isFinite(koSlowMoTimer) || koSlowMoTimer <= 0) return 1;
  if (koSlowMoTimer > 0.25) return 0.22;
  const t = 1 - koSlowMoTimer / 0.25;
  return 0.22 + t * 0.78;
}

export const BOSS_RAID_CONFIG = {
  name: 'VOIDRAX',
  title: 'THE ECLIPSE KING',
  defaultHp: 6000,
  maxTimer: 90,
};

export interface BossPhaseMeta {
  title: string;
  badgeLabel: string;
  attackCd: number;
  telegraphMult: number;
  damageMult: number;
  walkSpeed: number;
  comboChance: number;
  comboCd: number;
  auraPrimary: string;
  auraSecondary: string;
  accentHex: string;
}

export const BOSS_PHASE_META: Record<1 | 2 | 3, BossPhaseMeta> = {
  1: {
    title: 'THE ECLIPSE KING',
    badgeLabel: 'PHASE 1',
    attackCd: 2.35,
    telegraphMult: 1.0,
    damageMult: 1.0,
    walkSpeed: 72,
    comboChance: 0,
    comboCd: 1.5,
    auraPrimary: 'rgba(168, 85, 247, 0.44)',
    auraSecondary: 'rgba(185, 28, 28, 0.30)',
    accentHex: '#f43f5e',
  },
  2: {
    title: 'CRIMSON OVERDRIVE',
    badgeLabel: 'PHASE 2 OVERDRIVE',
    attackCd: 1.8,
    telegraphMult: 0.94,
    damageMult: 1.1,
    walkSpeed: 84,
    comboChance: 0.32,
    comboCd: 0.85,
    auraPrimary: 'rgba(225, 29, 72, 0.50)',
    auraSecondary: 'rgba(168, 85, 247, 0.36)',
    accentHex: '#fb7185',
  },
  3: {
    title: 'SUPERNOVA BERSERK',
    badgeLabel: 'PHASE 3 BERSERK',
    attackCd: 1.32,
    telegraphMult: 0.86,
    damageMult: 1.22,
    walkSpeed: 98,
    comboChance: 0.48,
    comboCd: 0.62,
    auraPrimary: 'rgba(245, 158, 11, 0.54)',
    auraSecondary: 'rgba(192, 132, 252, 0.40)',
    accentHex: '#facc15',
  },
};

export interface BossAttackMeta {
  label: string;
  telegraph: number;
  strike: number;
  recovery: number;
  damage: number;
  target: FighterSide | 'both';
  knockVx: number;
  knockVy: number;
}

export const BOSS_ATTACK_META: Record<BossRaidAttackType, BossAttackMeta> = {
  punch: {
    label: 'ECLIPSE FIST',
    telegraph: 0.42,
    strike: 0.34,
    recovery: 0.24,
    damage: 145,
    target: 'p2',
    knockVx: -270,
    knockVy: -115,
  },
  kick: {
    label: 'VOID ROUNDHOUSE',
    telegraph: 0.46,
    strike: 0.36,
    recovery: 0.26,
    damage: 165,
    target: 'p1',
    knockVx: -310,
    knockVy: -195,
  },
  slash: {
    label: 'SHADOW CLAW REND',
    telegraph: 0.5,
    strike: 0.42,
    recovery: 0.28,
    damage: 135,
    target: 'both',
    knockVx: -240,
    knockVy: -140,
  },
  stomp: {
    label: 'EARTH CRUSHER',
    telegraph: 0.56,
    strike: 0.48,
    recovery: 0.3,
    damage: 130,
    target: 'both',
    knockVx: -220,
    knockVy: -220,
  },
  meteor: {
    label: 'OBSIDIAN METEOR',
    telegraph: 0.65,
    strike: 0.58,
    recovery: 0.3,
    damage: 160,
    target: 'both',
    knockVx: -190,
    knockVy: -260,
  },
  laser: {
    label: 'ECLIPSE ANNIHILATOR',
    telegraph: 0.72,
    strike: 0.68,
    recovery: 0.34,
    damage: 215,
    target: 'both',
    knockVx: -360,
    knockVy: -180,
  },
};

export function pickNextBossAttack(
  phase: 1 | 2 | 3,
  prev?: BossRaidAttackType | null,
  rng: () => number = Math.random,
): BossRaidAttackType {
  const pool: BossRaidAttackType[] =
    phase === 1
      ? ['punch', 'kick', 'stomp', 'slash']
      : phase === 2
        ? ['punch', 'kick', 'slash', 'stomp', 'meteor']
        : ['punch', 'kick', 'slash', 'stomp', 'meteor', 'laser', 'laser'];
  const filtered = prev ? pool.filter((m) => m !== prev) : pool;
  const candidates = filtered.length > 0 ? filtered : pool;
  const raw = rng();
  const safe = Number.isFinite(raw) ? Math.max(0, Math.min(0.999999, raw)) : 0;
  return candidates[Math.floor(safe * candidates.length)];
}

export function initBossRaidState(
  maxHp = BOSS_RAID_CONFIG.defaultHp,
  maxTimer = BOSS_RAID_CONFIG.maxTimer,
): BossRaidState {
  const hp = Math.max(500, Math.round(maxHp));
  return {
    active: true,
    name: BOSS_RAID_CONFIG.name,
    title: BOSS_RAID_CONFIG.title,
    hp,
    maxHp: hp,
    phase: 1,
    timer: maxTimer,
    maxTimer,
    x: 180,
    y: 340,
    homeX: 180,
    targetX: 180,
    stepPhase: 0,
    pose: 'idle',
    scale: 1,
    lungeX: 0,
    lungeY: 0,
    tilt: 0,
    squashX: 1,
    squashY: 1,
    hitFlash: 0,
    attackCd: BOSS_PHASE_META[1].attackCd,
    lastAttackType: null,
    attack: null,
    raiders: {},
    topRaiders: [],
    cutinTimer: 1.6,
    phaseTransitionTimer: 0,
    victoryTimer: 0,
    defeatTimer: 0,
    mvpName: null,
    mvpDamage: 0,
  };
}

export function computeBossPhase(currentHp: number, maxHp: number): 1 | 2 | 3 {
  if (!Number.isFinite(currentHp) || !Number.isFinite(maxHp) || maxHp <= 0) return 1;
  const ratio = Math.max(0, Math.min(1, currentHp / maxHp));
  if (ratio > 0.6) return 1;
  if (ratio > 0.25) return 2;
  return 3;
}

export function getTopRaidersList(
  raiders: Record<string, BossRaiderEntry>,
  limit = 3,
): BossRaiderEntry[] {
  if (!raiders || typeof raiders !== 'object') return [];
  return Object.values(raiders)
    .filter((r): r is BossRaiderEntry => Boolean(r && typeof r === 'object'))
    .sort(
      (a, b) =>
        b.damage - a.damage ||
        b.hits - a.hits ||
        String(a.name || '').localeCompare(String(b.name || '')),
    )
    .slice(0, limit);
}

export function recordBossRaidDamage(
  raiders: Record<string, BossRaiderEntry>,
  rawName: string,
  damage: number,
): { raiders: Record<string, BossRaiderEntry>; topRaiders: BossRaiderEntry[] } {
  const clean = sanitizeViewerName(rawName, 12) || 'Penonton';
  const key = clean.toLowerCase();
  const safeDmg = Math.max(1, Math.round(Number.isFinite(damage) ? damage : 1));

  const existing = raiders[key] || { name: clean, damage: 0, hits: 0 };
  const updated: Record<string, BossRaiderEntry> = {
    ...raiders,
    [key]: {
      name: existing.name || clean,
      damage: existing.damage + safeDmg,
      hits: existing.hits + 1,
    },
  };
  return {
    raiders: updated,
    topRaiders: getTopRaidersList(updated, 3),
  };
}

export function resolveChatRaidDamage(cmdKind: string): number {
  switch (cmdKind) {
    case 'ultimate':
      return 320;
    case 'flurry':
      return 140;
    case 'kiblast':
      return 75;
    case 'attack':
      return 55;
    case 'rage':
      return 95;
    case 'push':
      return 65;
    case 'element':
      return 45;
    default:
      return 40;
  }
}

export function resolveGiftRaidDamage(coins: number): number {
  const c = Math.max(1, Math.round(Number.isFinite(coins) ? coins : 1));
  if (c >= 1000) return 3500;
  if (c >= 99) return 950;
  if (c >= 30) return 420;
  if (c >= 10) return 210;
  if (c >= 5) return 120;
  return 70;
}

export function colorForName(name: string): string {
  const str = String(name || 'A');
  let sum = 0;
  for (let i = 0; i < str.length; i++) {
    sum += str.charCodeAt(i);
  }
  return AVATAR_COLORS[sum % AVATAR_COLORS.length];
}

function hashViewerName(name: string): number {
  const str = String(name || 'viewer').trim().toLowerCase() || 'viewer';
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

export function pickStyleForViewer(
  name: string,
  excludeStyle?: FighterStyleKey,
  usedStyles: FighterStyleKey[] = [],
): FighterStyleKey {
  const startIdx = hashViewerName(name) % ALL_STYLE_KEYS.length;
  const blocked = new Set<FighterStyleKey>(usedStyles);
  if (excludeStyle) blocked.add(excludeStyle);

  // First pass: pick an unused style not matching opponent or recently joined viewers
  for (let offset = 0; offset < ALL_STYLE_KEYS.length; offset++) {
    const candidate = ALL_STYLE_KEYS[(startIdx + offset) % ALL_STYLE_KEYS.length];
    if (!blocked.has(candidate)) {
      return candidate;
    }
  }

  // Fallback: at least guarantee it differs from the current opponent
  for (let offset = 0; offset < ALL_STYLE_KEYS.length; offset++) {
    const candidate = ALL_STYLE_KEYS[(startIdx + offset) % ALL_STYLE_KEYS.length];
    if (candidate !== excludeStyle) {
      return candidate;
    }
  }
  return ALL_STYLE_KEYS[startIdx];
}

export function pickHueShiftForViewer(name: string, activeViewerCount = 0): number {
  if (activeViewerCount <= ALL_STYLE_KEYS.length) return 0;
  const shifts = [0, 28, -32, 64, -68, 130];
  return shifts[hashViewerName(name) % shifts.length];
}

const CLOSE_MELEE_MOVES: ActionType[] = [
  'jab',
  'cross',
  'uppercut',
  'meteorHook',
  'roundhouse',
  'axeKick',
  'risingKnee',
  'sweepKick',
  'rush',
];

const MID_MELEE_MOVES: ActionType[] = [
  'dropkick',
  'risingKnee',
  'cross',
  'meteorHook',
];

export function pickNextMeleeAction(
  dist: number,
  lastAction?: ActionType,
  randomVal = Math.random(),
): ActionType {
  const pool = dist < 130 ? CLOSE_MELEE_MOVES : MID_MELEE_MOVES;
  const filtered = pool.filter((m) => m !== lastAction);
  const candidates = filtered.length > 0 ? filtered : pool;
  const idx = Math.min(candidates.length - 1, Math.floor(Math.max(0, Math.min(0.9999, randomVal)) * candidates.length));
  return candidates[idx];
}

export function sanitizeViewerName(raw: unknown, maxLen = 12): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen);
}

export function ensureQueueSize(queue: string[], minSize = 6, names: string[] = DEFAULT_NAMES): string[] {
  const next = queue.slice();
  let guard = 0;
  while (next.length < minSize && guard < 40) {
    guard++;
    const pick = names[guard % names.length];
    const randPick = names[Math.floor(Math.random() * names.length)];
    const candidate = next.includes(randPick) ? pick : randPick;
    if (!next.includes(candidate)) {
      next.push(candidate);
    }
  }
  return next;
}

export function addChallengerToQueue(queue: string[], rawName: string): { queue: string[]; added: string | null } {
  const clean = sanitizeViewerName(rawName, 12);
  if (!clean) return { queue, added: null };
  return { queue: [clean, ...queue], added: clean };
}

export function recordLeaderboardWin(
  leaderboard: LeaderboardEntry[],
  winnerName: string,
): LeaderboardEntry[] {
  const clean = sanitizeViewerName(winnerName, 12);
  if (!clean) return leaderboard.slice();
  const next = leaderboard.map((entry) => ({ ...entry }));
  const found = next.find((row) => row.name.toLowerCase() === clean.toLowerCase());
  if (found) {
    found.wins += 1;
  } else {
    next.push({ name: clean, wins: 1 });
  }
  return next;
}

export function getTopLeaderboard(leaderboard: LeaderboardEntry[], limit = 4): LeaderboardEntry[] {
  return leaderboard
    .slice()
    .sort((a, b) => b.wins - a.wins || a.name.localeCompare(b.name))
    .slice(0, limit);
}

export function recordGifterContribution(
  gifters: GifterEntry[],
  rawName: string,
  coins: number,
): GifterEntry[] {
  const clean = sanitizeViewerName(rawName, 12);
  const safeCoins = Math.max(1, Math.round(Number.isFinite(coins) ? coins : 1));
  if (!clean) return gifters.slice();
  const next = gifters.map((g) => ({ ...g }));
  const found = next.find((g) => g.name.toLowerCase() === clean.toLowerCase());
  if (found) {
    found.coins += safeCoins;
    found.gifts += 1;
  } else {
    next.push({ name: clean, coins: safeCoins, gifts: 1 });
  }
  return next;
}

export function getTopGifters(gifters: GifterEntry[], limit = 3): GifterEntry[] {
  return gifters
    .slice()
    .sort((a, b) => b.coins - a.coins || b.gifts - a.gifts || a.name.localeCompare(b.name))
    .slice(0, limit);
}

export function isTopGifter(gifters: GifterEntry[], name: string, coinsAdded: number): boolean {
  if (!name) return false;
  if (coinsAdded >= 99) return true;
  const top = getTopGifters(gifters, 1)[0];
  return Boolean(top && top.name.toLowerCase() === name.toLowerCase() && top.coins >= 30);
}

export function resolveGiftAction(
  mappings: GiftMappingRule[],
  rawGift: string,
): { action: GiftActionKey; coins: number; label: string; target: 'auto' | FighterSide } | null {
  const clean = String(rawGift || '').trim().toLowerCase();
  if (!clean) return null;

  const exact = mappings.find(
    (m) => m.giftName.toLowerCase() === clean || m.label.toLowerCase() === clean,
  );
  if (exact) {
    return {
      action: exact.action,
      coins: exact.coins,
      label: exact.label || exact.giftName,
      target: exact.target,
    };
  }

  // Fallback aliases compatible with original HTML & common TikTok bridges
  if (clean === 'heal' || clean === 'rose' || clean === 'mawar') {
    return { action: 'heal', coins: 1, label: 'Mawar', target: 'auto' };
  }
  if (clean === 'power' || clean === 'powerup') {
    return { action: 'powerup', coins: 30, label: 'Power Up', target: 'auto' };
  }
  if (clean === 'rush') {
    return { action: 'rush', coins: 5, label: 'Rush', target: 'auto' };
  }
  if (clean === 'vanish') {
    return { action: 'vanish', coins: 10, label: 'Vanish', target: 'auto' };
  }
  if (clean === 'barrage') {
    return { action: 'barrage', coins: 99, label: 'Ki Barrage', target: 'auto' };
  }
  if (clean === 'flurry') {
    return { action: 'flurry', coins: 50, label: 'Flurry', target: 'auto' };
  }
  if (clean === 'ultimate' || clean === 'ult') {
    return { action: 'ultimate', coins: 1000, label: 'Ultimate', target: 'auto' };
  }
  if (clean === 'clash') {
    return { action: 'clash', coins: 500, label: 'Beam Clash', target: 'auto' };
  }
  return null;
}

export type ChatCommandAction =
  | { kind: 'vote'; side: FighterSide }
  | { kind: 'join'; side: FighterSide | 'auto' }
  | { kind: 'attack'; side: FighterSide | 'auto' }
  | { kind: 'kiblast'; side: FighterSide | 'auto' }
  | { kind: 'rage'; side: FighterSide | 'auto' }
  | { kind: 'heal'; side: FighterSide | 'auto' }
  | { kind: 'ultimate'; side: FighterSide | 'auto' }
  | { kind: 'push'; side: FighterSide | 'auto' }
  | { kind: 'element'; style: FighterStyleKey; side: FighterSide | 'auto' }
  | { kind: 'flurry' }
  | { kind: 'none' };

const ELEMENT_ALIAS_RULES: Array<{ style: FighterStyleKey; pattern: RegExp }> = [
  { style: 'solar', pattern: /\b(solar|api|fire|matahari)\b/i },
  { style: 'azure', pattern: /\b(azure|es|ice|frost|samudra)\b/i },
  { style: 'violet', pattern: /\b(violet|bayangan|shadow|void|ungu|gelap|rose)\b/i },
  { style: 'emerald', pattern: /\b(emerald|angin|wind|hijau|alam|jade|zamrud)\b/i },
  { style: 'crimson', pattern: /\b(crimson|magma|lava|bara|inferno)\b/i },
  { style: 'amber', pattern: /\b(amber|petir|thunder|kilat|listrik|emas|kuning)\b/i },
];

export function parseElementFromChat(text: string): FighterStyleKey | null {
  const normalized = String(text || '').trim().toLowerCase();
  if (!normalized) return null;
  for (const rule of ELEMENT_ALIAS_RULES) {
    if (rule.pattern.test(normalized)) return rule.style;
  }
  return null;
}

function extractOptionalSide(text: string): FighterSide | 'auto' {
  if (/(?:\b1\b|\bp1\b|\bkiri\b|\bleft\b|\bmerah\b)/i.test(text)) return 'p1';
  if (/(?:\b2\b|\bp2\b|\bkanan\b|\bright\b|\bbiru\b)/i.test(text)) return 'p2';
  return 'auto';
}

export function parseChatCommand(text: string): ChatCommandAction {
  const normalized = String(text || '').trim().toLowerCase();
  if (!normalized) return { kind: 'none' };

  if (/^(1|p1|kiri|left|vote\s*1|tim\s*1|team\s*1|pilih\s*1)\b/.test(normalized)) {
    return { kind: 'vote', side: 'p1' };
  }
  if (/^(2|p2|kanan|right|vote\s*2|tim\s*2|team\s*2|pilih\s*2)\b/.test(normalized)) {
    return { kind: 'vote', side: 'p2' };
  }
  if (/^[!]?(dorong|push|tekan|maju)\b/.test(normalized)) {
    return { kind: 'push', side: extractOptionalSide(normalized) };
  }
  if (/^[!]?(elemen|element|ganti|pilih|mode)\s+/.test(normalized)) {
    const style = parseElementFromChat(normalized);
    if (style) {
      return { kind: 'element', style, side: extractOptionalSide(normalized) };
    }
  }
  if (/^[!]?(join|ikut|antri|masuk|hadir|absen|main)\b/.test(normalized)) {
    return { kind: 'join', side: extractOptionalSide(normalized) };
  }
  if (/^[!]?(marah|ngamuk|rage|super|amuk|ssj|berubah|emosi|murka|aura)\b/.test(normalized)) {
    return { kind: 'rage', side: extractOptionalSide(normalized) };
  }
  if (/^[!]?(ult|ulti|ultimate|pamungkas|jurus)\b/.test(normalized)) {
    return { kind: 'ultimate', side: extractOptionalSide(normalized) };
  }
  if (/^[!]?(serang|attack|rush|hajar|gas|gaskeun|pukul|tinju|tendang|sikat|bantai|kombo|combo)\b/.test(normalized)) {
    return { kind: 'attack', side: extractOptionalSide(normalized) };
  }
  if (/^[!]?(ki|kiblast|tembak|blast|laser|bola)\b/.test(normalized)) {
    return { kind: 'kiblast', side: extractOptionalSide(normalized) };
  }
  if (/^[!]?(heal|sembuh|senzu|obat|darah|isi|tolong)\b/.test(normalized)) {
    return { kind: 'heal', side: extractOptionalSide(normalized) };
  }
  if (/^[!]?(clash|flurry|adu|duel|bentrok|tabrak)\b/.test(normalized)) {
    return { kind: 'flurry' };
  }
  const bareElement = normalized.match(/^[!]?([a-z]+)(?:\s+(?:1|2|p1|p2|kiri|kanan|left|right|merah|biru))?$/i);
  if (bareElement) {
    const style = parseElementFromChat(bareElement[1]);
    if (style) {
      return { kind: 'element', style, side: extractOptionalSide(normalized) };
    }
  }
  return { kind: 'none' };
}

export function parseTeamVoteFromChat(text: string): FighterSide | null {
  const parsed = parseChatCommand(text);
  return parsed.kind === 'vote' ? parsed.side : null;
}

export function advanceChatHype(
  state: ChatHypeState,
  add = 1,
): { next: ChatHypeState; triggered: boolean } {
  const target = Math.max(3, Math.round(state.target || 8));
  let total = state.current + Math.max(0, Math.round(add));
  let bursts = state.burstsTriggered;
  let triggered = false;
  while (total >= target) {
    total -= target;
    bursts += 1;
    triggered = true;
  }
  return {
    next: { current: total, target, burstsTriggered: bursts },
    triggered,
  };
}

export function clampRage(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

export function isFighterEnraged(f: { powerTimer: number; state: FighterState }): boolean {
  return (
    f.powerTimer > 0 ||
    f.state === 'transform' ||
    f.state === 'beam' ||
    f.state === 'beamCharge' ||
    f.state === 'ultimateCharge' ||
    f.state === 'ultimateFire'
  );
}

export function advanceLikeGoal(
  state: LikeGoalState,
  addedLikes: number,
): { next: LikeGoalState; triggered: boolean } {
  const safeAdd = Math.max(0, Math.round(Number.isFinite(addedLikes) ? addedLikes : 0));
  const target = Math.max(10, Math.round(state.target || 100));
  let total = state.current + safeAdd;
  let combos = state.combosTriggered;
  let triggered = false;
  while (total >= target) {
    total -= target;
    combos += 1;
    triggered = true;
  }
  return {
    next: { current: total, target, combosTriggered: combos },
    triggered,
  };
}

export function clampBeamRatio(ratio: number): number {
  if (!Number.isFinite(ratio)) return 0.5;
  return Math.max(0.06, Math.min(0.94, ratio));
}

export function pushBeamRatio(currentRatio: number, side: FighterSide, amount = 0.085): number {
  const delta = side === 'p1' ? amount : -amount;
  return clampBeamRatio(currentRatio + delta);
}

export function resolveBeamWinner(ratio: number): FighterSide {
  return ratio >= 0.5 ? 'p1' : 'p2';
}

export function computeDamage(base: number, isPowered: boolean, isCrit: boolean): number {
  const mult = (isPowered ? 1.4 : 1) * (isCrit ? 1.2 : 1);
  return Math.max(1, Math.round(base * mult));
}

export function clampDt(rawDt: number): number {
  if (!Number.isFinite(rawDt) || rawDt <= 0) return 0;
  return Math.min(rawDt, 0.05);
}

export function parseIncomingEvent(raw: unknown): IncomingEvent | null {
  if (!raw || typeof raw !== 'object') return null;
  const payload = raw as Record<string, unknown>;
  const type = String(payload.type || '').toLowerCase();
  const user = sanitizeViewerName(payload.user ?? 'Viewer', 12) || 'Viewer';

  if (type === 'join') {
    return { type: 'join', user };
  }
  if (type === 'chat') {
    const text = String(payload.text || '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, 32);
    if (!text) return null;
    return { type: 'chat', user, text };
  }
  if (type === 'like') {
    const count = Math.max(1, Math.min(500, Math.round(Number(payload.count ?? 1) || 1)));
    return { type: 'like', user, count };
  }
  if (type === 'gift') {
    const gift = String(payload.gift || '').trim().toLowerCase().slice(0, 24);
    if (!gift) return null;
    const coins = Math.max(1, Math.round(Number(payload.coins ?? 1) || 1));
    const rawTarget = String(payload.target || '').toLowerCase();
    const target: FighterSide | undefined =
      rawTarget === 'p1' ? 'p1' : rawTarget === 'p2' ? 'p2' : undefined;
    return { type: 'gift', user, gift, coins, target };
  }
  return null;
}

export function parseLiveStudioParams(search: string): {
  liveMode: boolean;
  wsUrl: string | null;
  backgroundMode: BackgroundMode | null;
  fpsTarget: FpsTarget | null;
  showChatFeed: boolean | null;
  tiktokHandle: string | null;
} {
  const params = new URLSearchParams(search);
  const liveVal = params.get('live');
  const liveMode = liveVal === '1' || liveVal === 'true';

  const rawWs = params.get('ws');
  const wsUrl = rawWs && /^wss?:\/\//i.test(rawWs.trim()) ? rawWs.trim() : null;

  const rawBg = (params.get('bg') || '').toLowerCase();
  const backgroundMode: BackgroundMode | null =
    rawBg === 'chroma' ? 'chroma' : rawBg === 'transparent' ? 'transparent' : rawBg === 'normal' ? 'normal' : null;

  const rawFps = Number(params.get('fps'));
  const fpsTarget: FpsTarget | null = rawFps === 30 ? 30 : rawFps === 60 ? 60 : null;

  const rawChat = params.get('chat');
  const showChatFeed = rawChat === '0' || rawChat === 'false' ? false : rawChat === '1' || rawChat === 'true' ? true : null;

  const rawTiktok = (params.get('tiktok') || '').trim().replace(/^@+/, '').slice(0, 40);
  const tiktokHandle = rawTiktok ? `@${rawTiktok}` : null;

  return { liveMode, wsUrl, backgroundMode, fpsTarget, showChatFeed, tiktokHandle };
}

export function isValidWsUrl(url: string): boolean {
  const trimmed = url.trim();
  return /^wss?:\/\/[^\s]+$/i.test(trimmed);
}

export interface NameplateLayoutInput {
  stageW: number;
  stageH: number;
  camX: number;
  camY: number;
  camZoom: number;
  p1X: number;
  p1Y: number;
  p1Wins: number;
  p2X: number;
  p2Y: number;
  p2Wins: number;
  hideWinBadge: boolean;
  topSafePx?: number;
  leftObstacle?: { right: number; top: number; bottom: number } | null;
}

export interface NameplateLayoutResult {
  p1: { x: number; y: number; w: number; h: number; badgeX: number; badgeY: number; showBadge: boolean };
  p2: { x: number; y: number; w: number; h: number; badgeX: number; badgeY: number; showBadge: boolean };
}

function rectsOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number,
  pad = 0,
): boolean {
  return ax - pad < bx + bw && ax + aw + pad > bx && ay - pad < by + bh && ay + ah + pad > by;
}

export function layoutNameplates(input: NameplateLayoutInput): NameplateLayoutResult {
  const pw = 96;
  const ph = 52;
  const edgePad = 8;
  const safeGap = 10;
  const safeZoom = Math.max(0.9, Math.min(1.8, Number.isFinite(input.camZoom) ? input.camZoom : 1));
  const topSafe = input.topSafePx ?? 138;
  const minWorldY = input.camY + (topSafe - input.stageH * 0.5) / safeZoom;
  const maxWorldY = input.camY + (input.stageH - 110 - input.stageH * 0.5) / safeZoom - ph;

  const worldToScreenY = (wy: number) => (wy - input.camY) * safeZoom + input.stageH * 0.5;
  const worldToScreenX = (wx: number) => (wx - input.camX) * safeZoom + input.stageW * 0.5;
  const screenToWorldX = (sx: number) => input.camX + (sx - input.stageW * 0.5) / safeZoom;

  const clampX = (rawX: number) => Math.max(edgePad, Math.min(input.stageW - pw - edgePad, rawX));
  const clampY = (rawY: number) => Math.max(126, minWorldY, Math.min(Math.max(126, minWorldY, maxWorldY), rawY));

  let x1 = clampX(input.p1X - pw * 0.5);
  let y1 = clampY(input.p1Y - 210);
  let x2 = clampX(input.p2X - pw * 0.5);
  let y2 = clampY(input.p2Y - 210);

  // Keep left side clear of TOP WINNERS / TOP GIFTER overlay when vertical bands intersect
  const obs = input.leftObstacle;
  let minAllowedX = edgePad;
  if (obs) {
    const obsWorldRight = screenToWorldX(obs.right + 8);
    const p1IntersectsBand = worldToScreenY(y1) < obs.bottom && worldToScreenY(y1 + ph) > obs.top;
    const p2IntersectsBand = worldToScreenY(y2) < obs.bottom && worldToScreenY(y2 + ph) > obs.top;
    if (p1IntersectsBand || p2IntersectsBand) {
      minAllowedX = Math.max(edgePad, Math.min(input.stageW - pw * 2 - safeGap - edgePad, obsWorldRight));
    }
  }

  // Keep P1 on the left and P2 on the right when they approach each other
  const leftIsP1 = x1 <= x2;
  let leftX = leftIsP1 ? x1 : x2;
  let rightX = leftIsP1 ? x2 : x1;
  let leftY = leftIsP1 ? y1 : y2;
  let rightY = leftIsP1 ? y2 : y1;

  if (leftX < minAllowedX) leftX = minAllowedX;

  const vertOverlap = Math.abs(leftY - rightY) < ph + 6;
  if (vertOverlap && rightX < leftX + pw + safeGap) {
    const overlap = leftX + pw + safeGap - rightX;
    const shiftLeft = Math.min(Math.max(0, leftX - minAllowedX), overlap * 0.5);
    leftX -= shiftLeft;
    rightX += overlap - shiftLeft;
    if (rightX + pw > input.stageW - edgePad) {
      const overRight = rightX + pw - (input.stageW - edgePad);
      rightX -= overRight;
      leftX = Math.max(minAllowedX, leftX - overRight);
    }
    // Fallback vertical stagger if arena width is still too narrow
    if (rightX < leftX + pw + safeGap) {
      if (leftY <= rightY) {
        rightY = clampY(leftY + ph + 8);
      } else {
        leftY = clampY(rightY + ph + 8);
      }
      if (Math.abs(leftY - rightY) < ph + 4) {
        const upper = Math.max(126, minWorldY, leftY - ph - 8);
        if (leftY <= rightY) {
          leftY = upper;
        } else {
          rightY = upper;
        }
      }
    }
  }

  x1 = leftIsP1 ? leftX : rightX;
  x2 = leftIsP1 ? rightX : leftX;
  y1 = leftIsP1 ? leftY : rightY;
  y2 = leftIsP1 ? rightY : leftY;

  const makeBadge = (
    selfSide: 'p1' | 'p2',
    selfX: number,
    selfY: number,
    wins: number,
    oppX: number,
    oppY: number,
  ) => {
    if (wins < 1 || input.hideWinBadge) {
      return { badgeX: selfX, badgeY: selfY, showBadge: false };
    }
    const rawBx = selfSide === 'p1' ? selfX - 18 : selfX + pw + 18;
    const badgeX = Math.max(20, Math.min(input.stageW - 20, rawBx));
    const badgeY = selfY + 26;
    const bLeft = badgeX - 16;
    const bTop = badgeY - 16;
    const hitsOpp = rectsOverlap(bLeft, bTop, 32, 32, oppX, oppY, pw, ph, 2);
    const hitsObs = obs
      ? worldToScreenX(bLeft) < obs.right + 4 &&
        worldToScreenY(bTop) < obs.bottom + 4 &&
        worldToScreenY(bTop + 32) > obs.top - 4
      : false;
    return { badgeX, badgeY, showBadge: !hitsOpp && !hitsObs };
  };

  const b1 = makeBadge('p1', x1, y1, input.p1Wins, x2, y2);
  const b2 = makeBadge('p2', x2, y2, input.p2Wins, x1, y1);

  return {
    p1: { x: x1, y: y1, w: pw, h: ph, ...b1 },
    p2: { x: x2, y: y2, w: pw, h: ph, ...b2 },
  };
}
