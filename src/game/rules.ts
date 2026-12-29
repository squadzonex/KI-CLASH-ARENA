import {
  ActionType,
  ArenaEventType,
  ArenaSelectionMode,
  ArenaThemeKey,
  AuraTier,
  BackgroundMode,
  BossRaiderEntry,
  BossRaidAttackType,
  BossRaidState,
  ChatHypeState,
  ElementPerkMeta,
  FighterSide,
  FighterState,
  FighterStyle,
  FighterStyleKey,
  FpsTarget,
  GiftActionKey,
  GiftGoalState,
  GiftMappingRule,
  GifterEntry,
  HudSnapshot,
  IncomingEvent,
  LeaderboardEntry,
  LikeGoalState,
  ReturningViewerProfile,
  RoundDamageEntry,
  RoundModifierKey,
  RoundModifierMeta,
  RoundRecapInfo,
  SpritePoseKey,
  StudioPreset,
  StudioSettings,
  SupporterEntry,
  TournamentMatch,
  TournamentSize,
  TournamentState,
  UltimateMoveMeta,
  ViewerProgressProfile,
  ViewerRankMeta,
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

export const ELEMENT_PERKS: Record<FighterStyleKey, ElementPerkMeta> = {
  solar: {
    styleKey: 'solar',
    shortBadge: 'API',
    perkName: 'Solar Burn',
    perkSummary: 'Bakar target (14 dmg/dtk) +4% DMG',
    damageMult: 1.04,
    critBonus: 0,
    tempoMult: 1.0,
    lifestealRatio: 0,
    burnDps: 14,
    burnDuration: 2.7,
    chillDuration: 0,
    rageSiphon: 0,
    badgeColor: '#f97316',
  },
  crimson: {
    styleKey: 'crimson',
    shortBadge: 'LAVA',
    perkName: 'Magma Sear',
    perkSummary: 'Bakar berat (18 dmg/dtk) +8% DMG',
    damageMult: 1.08,
    critBonus: 0,
    tempoMult: 1.0,
    lifestealRatio: 0,
    burnDps: 18,
    burnDuration: 3.0,
    chillDuration: 0,
    rageSiphon: 0,
    badgeColor: '#ef4444',
  },
  azure: {
    styleKey: 'azure',
    shortBadge: 'ES',
    perkName: 'Frost Chill',
    perkSummary: 'Beku lambatkan gerak & rage lawan',
    damageMult: 1.0,
    critBonus: 0,
    tempoMult: 1.0,
    lifestealRatio: 0,
    burnDps: 0,
    burnDuration: 0,
    chillDuration: 2.8,
    rageSiphon: 0,
    badgeColor: '#38bdf8',
  },
  amber: {
    styleKey: 'amber',
    shortBadge: 'PETIR',
    perkName: 'Thunder Crit',
    perkSummary: '+22% peluang CRIT & kejut petir',
    damageMult: 1.03,
    critBonus: 0.22,
    tempoMult: 1.0,
    lifestealRatio: 0,
    burnDps: 0,
    burnDuration: 0,
    chillDuration: 0,
    rageSiphon: 0,
    badgeColor: '#eab308',
  },
  emerald: {
    styleKey: 'emerald',
    shortBadge: 'ANGIN',
    perkName: 'Jade Gale',
    perkSummary: 'Serangan +18% cepat & serap HP 18%',
    damageMult: 1.0,
    critBonus: 0,
    tempoMult: 1.18,
    lifestealRatio: 0.18,
    burnDps: 0,
    burnDuration: 0,
    chillDuration: 0,
    rageSiphon: 0,
    badgeColor: '#10b981',
  },
  violet: {
    styleKey: 'violet',
    shortBadge: 'VOID',
    perkName: 'Void Siphon',
    perkSummary: '+12% DMG & hisap +6 Rage tiap hit',
    damageMult: 1.12,
    critBonus: 0,
    tempoMult: 1.0,
    lifestealRatio: 0,
    burnDps: 0,
    burnDuration: 0,
    chillDuration: 0,
    rageSiphon: 6,
    badgeColor: '#a855f7',
  },
};

export const VIEWER_RANKS: ViewerRankMeta[] = [
  { tier: 1, label: 'PEMULA', minPoints: 0, color: '#475569', textColor: '#f8fafc' },
  { tier: 2, label: 'PETARUNG', minPoints: 3, color: '#0284c7', textColor: '#ffffff' },
  { tier: 3, label: 'KSATRIA', minPoints: 8, color: '#7c3aed', textColor: '#ffffff' },
  { tier: 4, label: 'MASTER', minPoints: 16, color: '#ea580c', textColor: '#ffffff' },
  { tier: 5, label: 'LEGEND', minPoints: 30, color: '#facc15', textColor: '#090e18' },
];

export function getViewerRank(points: number): ViewerRankMeta {
  const safePts = Number.isFinite(points) ? Math.max(0, points) : 0;
  let matched = VIEWER_RANKS[0];
  for (const r of VIEWER_RANKS) {
    if (safePts >= r.minPoints) matched = r;
  }
  return matched;
}

export function awardViewerPoints(
  map: Record<string, number>,
  rawName: string,
  pts: number,
): Record<string, number> {
  const clean = sanitizeViewerName(rawName, 12);
  if (!clean) return map;
  const safePts = Math.max(0, Math.round(Number.isFinite(pts) ? pts : 0));
  if (safePts <= 0) return map;
  const key = clean.toLowerCase();
  return {
    ...map,
    [key]: (map[key] || 0) + safePts,
  };
}

export const BOSS_AUTO_INTERVAL = 3;
export const BOSS_INTERVAL_OPTIONS = [2, 3, 5, 8] as const;
export const FIGHTER_HP_OPTIONS = [600, 1000, 1500, 2000] as const;

export function sanitizeBossInterval(raw: unknown): number {
  const n = Math.round(Number(raw));
  if (!Number.isFinite(n) || n < 2) return BOSS_AUTO_INTERVAL;
  return Math.min(12, n);
}

export function sanitizeFighterMaxHp(raw: unknown): number {
  const n = Math.round(Number(raw));
  if (!Number.isFinite(n) || n < 400) return 1000;
  return Math.min(5000, n);
}

export function sanitizeGiftGoalTarget(raw: unknown): number {
  const n = Math.round(Number(raw));
  if (!Number.isFinite(n) || n < 20) return 200;
  return Math.min(50000, n);
}

export function computeRoundsUntilBoss(
  roundsPlayed: number,
  autoBossRaid: boolean,
  interval = BOSS_AUTO_INTERVAL,
): number | null {
  if (!autoBossRaid) return null;
  const safeInterval = sanitizeBossInterval(interval);
  const safeRounds = Number.isFinite(roundsPlayed) ? Math.max(0, Math.floor(roundsPlayed)) : 0;
  const rem = safeRounds % safeInterval;
  return rem === 0 ? safeInterval : safeInterval - rem;
}

export const ROUND_MODIFIER_META: Record<RoundModifierKey, RoundModifierMeta> = {
  normal: {
    key: 'normal',
    label: 'DUEL STANDAR',
    shortTag: 'STANDAR',
    description: 'Duel 1v1 klasik dengan pasif elemen aktif.',
    badgeBg: '#334155',
    badgeText: '#f8fafc',
    rageGainMult: 1,
    damageMult: 1,
    hpStartRatio: 1,
  },
  double_rage: {
    key: 'double_rage',
    label: 'RONDE AMUKAN x2',
    shortTag: 'RAGE x2',
    description: 'Rage terisi 2x lebih cepat untuk Super Transformation!',
    badgeBg: '#e11d48',
    badgeText: '#ffffff',
    rageGainMult: 2,
    damageMult: 1.05,
    hpStartRatio: 1,
  },
  sudden_death: {
    key: 'sudden_death',
    label: 'SUDDEN DEATH',
    shortTag: 'SUDDEN',
    description: 'HP awal 60% & damage +35% — KO secepat kilat!',
    badgeBg: '#dc2626',
    badgeText: '#fef08a',
    rageGainMult: 1.25,
    damageMult: 1.35,
    hpStartRatio: 0.6,
  },
  element_overload: {
    key: 'element_overload',
    label: 'OVERLOAD ELEMEN',
    shortTag: 'OVERLOAD',
    description: 'Damage elemen & peluang CRIT melonjak +22%!',
    badgeBg: '#7c3aed',
    badgeText: '#f5d0fe',
    rageGainMult: 1.2,
    damageMult: 1.22,
    hpStartRatio: 1,
  },
};

const SPECIAL_ROUND_MODIFIERS: RoundModifierKey[] = [
  'double_rage',
  'sudden_death',
  'element_overload',
];

export function pickNextRoundModifier(
  roundsPlayed: number,
  prev: RoundModifierKey,
  rng: () => number = Math.random,
): RoundModifierKey {
  if (roundsPlayed <= 0) return 'normal';
  const raw = Number.isFinite(rng()) ? Math.max(0, Math.min(0.9999, rng())) : 0;
  // ~60% chance for an exciting special round modifier after round 1
  if (raw < 0.4) return 'normal';
  const pool = SPECIAL_ROUND_MODIFIERS.filter((m) => m !== prev);
  const candidates = pool.length > 0 ? pool : SPECIAL_ROUND_MODIFIERS;
  const idx = Math.floor(((raw - 0.4) / 0.6) * candidates.length);
  return candidates[Math.min(candidates.length - 1, Math.max(0, idx))];
}

export interface ChampionBountyInfo {
  active: boolean;
  bountyPoints: number;
  tierLabel: string;
}

export function computeChampionBounty(wins: number): ChampionBountyInfo {
  const safeWins = Number.isFinite(wins) ? Math.max(0, Math.floor(wins)) : 0;
  if (safeWins < 2) {
    return { active: false, bountyPoints: 0, tierLabel: '' };
  }
  const bountyPoints = Math.min(40, 10 + (safeWins - 2) * 5);
  const tierLabel =
    safeWins >= 5 ? 'RAJA TAK TERKALAHKAN' : safeWins >= 3 ? 'RAJA ARENA' : 'JUARA BERTAHAN';
  return { active: true, bountyPoints, tierLabel };
}

export const ARENA_EVENT_META: Record<
  ArenaEventType,
  {
    type: ArenaEventType;
    label: string;
    subtitle: string;
    accentColor: string;
    duration: number;
  }
> = {
  orb_rain: {
    type: 'orb_rain',
    label: 'HUJAN ORB BONUS!',
    subtitle: 'Rebut Senzu, Rage & Ki!',
    accentColor: '#34d399',
    duration: 5.5,
  },
  meteor_storm: {
    type: 'meteor_storm',
    label: 'BADAI METEOR!',
    subtitle: 'Hujan meteor menghantam arena!',
    accentColor: '#f97316',
    duration: 5.8,
  },
  ki_surge: {
    type: 'ki_surge',
    label: 'BADAI ENERGI KI!',
    subtitle: 'Semua petarung +Rage deras!',
    accentColor: '#facc15',
    duration: 5.0,
  },
};

const ALL_ARENA_EVENTS: ArenaEventType[] = ['orb_rain', 'meteor_storm', 'ki_surge'];

export function pickRandomArenaEvent(
  prev?: ArenaEventType | null,
  rng: () => number = Math.random,
): ArenaEventType {
  const pool = prev ? ALL_ARENA_EVENTS.filter((e) => e !== prev) : ALL_ARENA_EVENTS;
  const candidates = pool.length > 0 ? pool : ALL_ARENA_EVENTS;
  const raw = Number.isFinite(rng()) ? Math.max(0, Math.min(0.9999, rng())) : 0;
  return candidates[Math.floor(raw * candidates.length)];
}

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
  { key: 'assist', label: 'Bantuan Assist' },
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
  giftGoalTarget: 200,
  showChatFeed: true,
  showNewViewerGuide: true,
  bgmEnabled: true,
  announcerEnabled: true,
  autoBossRaid: true,
  bossAutoInterval: BOSS_AUTO_INTERVAL,
  fighterMaxHp: 1000,
  adaptiveQuality: true,
  autoCrowdEnabled: true,
  autoPilotTournament: true,
  autoPilotTournamentSize: 4,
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
  if (koSlowMoTimer > 0.35) return 0.18;
  const t = 1 - koSlowMoTimer / 0.35;
  return 0.18 + t * 0.82;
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
  if (clean === 'bantu' || clean === 'assist' || clean === 'bantuan') {
    return { action: 'assist', coins: 15, label: 'Assist Strike', target: 'auto' };
  }
  if (clean === 'clash') {
    return { action: 'clash', coins: 500, label: 'Beam Clash', target: 'auto' };
  }
  return null;
}

export type ChatCommandAction =
  | { kind: 'vote'; side: FighterSide }
  | { kind: 'join'; side: FighterSide | 'auto'; element?: FighterStyleKey }
  | { kind: 'challenge'; targetUser: string; element?: FighterStyleKey; side: FighterSide | 'auto' }
  | { kind: 'element_spell'; style: FighterStyleKey; side: FighterSide | 'auto' }
  | { kind: 'attack'; side: FighterSide | 'auto' }
  | { kind: 'kiblast'; side: FighterSide | 'auto' }
  | { kind: 'rage'; side: FighterSide | 'auto' }
  | { kind: 'heal'; side: FighterSide | 'auto' }
  | { kind: 'assist'; side: FighterSide | 'auto' }
  | { kind: 'ultimate'; side: FighterSide | 'auto' }
  | { kind: 'push'; side: FighterSide | 'auto' }
  | { kind: 'element'; style: FighterStyleKey; side: FighterSide | 'auto' }
  | { kind: 'arena_vote'; theme: ArenaThemeKey }
  | { kind: 'tag_swap'; side: FighterSide | 'auto' }
  | { kind: 'mode_survival' }
  | { kind: 'flurry' }
  | { kind: 'like' }
  | { kind: 'event' }
  | { kind: 'boss' }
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

const ZERO_WIDTH_RE = /[\u200B-\u200D\uFEFF\u2060\u00AD]/g;
const LEADING_NOISE_RE = /^[^a-z0-9]+/i;
const TRAILING_NOISE_RE = /[^a-z0-9]+$/i;
const FILLER_PREFIX_RE = /^(?:(?:@[a-z0-9_.]+\s+)|(?:(?:ayo|ayoo|ayok|yuk|yukk|hayuk|buruan|cepet|cepat|plis|pls|please|min|mimin|bang|bg|bro|kak|kk|gan|om|sis|woy|wei|hey|hei|dong|nih|lah|tolong(?=\s+(?:bantu|bantuin|bantuan|assist|asist|cover|support|heal|sembuh|obat|darah|ult|ulti|ultimate|gas|serang|hajar|tembak|marah|dorong|revive|bangkit)))\s+))+/i;

function collapseElongatedToken(token: string): string {
  // Collapse repeated digits (e.g. "1111" -> "1", "222" -> "2")
  if (/^1{2,}$/.test(token)) return '1';
  if (/^2{2,}$/.test(token)) return '2';

  // Squash 3+ consecutive identical letters to 1 (e.g. "gassss" -> "gas", "healll" -> "heal")
  let t = token.replace(/([a-z])\1{2,}/g, '$1');

  // Map common Indonesian double-letter / vowel elongations to canonical tokens
  if (/^g+a+s+$/.test(t) || /^g+a+s+z+$/.test(t) || t === 'gass') return 'gas';
  if (/^g+a+s+k+e+u*n+$/.test(t)) return 'gaskeun';
  if (/^h+e+a*l+$/.test(t) || /^h+i+e+l+$/.test(t)) return 'heal';
  if (/^u+l+t+i*$/.test(t) || /^u+l+t+t+$/.test(t)) return t.endsWith('i') ? 'ulti' : 'ult';
  if (/^u+l+t+i+m+a+t+e*$/.test(t)) return 'ultimate';
  if (/^b+a+n+t+u+$/.test(t) || t === 'bntu') return 'bantu';
  if (/^b+a+n+t+u+i+n+$/.test(t)) return 'bantuin';
  if (/^a+s+i+s+t?$/.test(t) || t === 'assit' || t === 'asist') return 'assist';
  if (/^s+a+t+u+$/.test(t)) return 'satu';
  if (/^d+u+a+$/.test(t)) return 'dua';
  if (/^a+y+o+$/.test(t)) return 'ayo';
  return t;
}

export function normalizeChatCommandText(text: string): string {
  let s = String(text || '');
  if (!s) return '';

  // Normalize fullwidth digits/letters & fancy TikTok fonts (e.g. "１", "𝐠𝐚𝐬")
  try {
    s = s.normalize('NFKC');
  } catch {
    // Fallback if runtime lacks NFKC
  }

  s = s
    .replace(ZERO_WIDTH_RE, '')
    .replace(/[\r\n\t]+/g, ' ')
    .toLowerCase();

  // Separate attached letter+1/2 suffixes like "gas1", "heal2", "ult1", "bantu2"
  // while keeping numeric tokens like "100", "1k", "p1", "v1" intact
  s = s.replace(/\b([a-z]{2,})([12])(?![0-9a-z])/g, '$1 $2');

  // Remove punctuation noise between tokens (keep @ for leading mentions, digits, letters, decimals like 1.5)
  s = s
    .replace(/(\d)\.(\d)/g, '$1_DOT_$2')
    .replace(/(\d)-(\d)/g, '$1_DASH_$2')
    .replace(/[^a-z0-9@\s_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!s) return '';

  // Collapse elongated letters token by token
  s = s
    .split(' ')
    .map((tok) => (tok.startsWith('@') ? tok : collapseElongatedToken(tok)))
    .join(' ');

  // Strip leading mentions and polite hype words when followed by real content
  s = s.replace(FILLER_PREFIX_RE, '').replace(LEADING_NOISE_RE, '').replace(TRAILING_NOISE_RE, '').trim();

  return s.replace(/_DOT_/g, '.').replace(/_DASH_/g, '-');
}

function extractOptionalSide(text: string): FighterSide | 'auto' {
  if (/(?:\b(?:1|p1|p 1|satu|kiri|left|merah|tim 1|team 1|no 1|nomor 1)\b)/i.test(text)) {
    return 'p1';
  }
  if (/(?:\b(?:2|p2|p 2|dua|kanan|right|biru|tim 2|team 2|no 2|nomor 2)\b)/i.test(text)) {
    return 'p2';
  }
  return 'auto';
}

function stripLeadingSidePrefix(text: string): { stripped: string; side: FighterSide | null } {
  const m1 = text.match(/^(?:(?:vote|pilih|tim|team|no|nomor)\s+)?(1|p1|p 1|satu|kiri|left|merah)\s+(.+)$/i);
  if (m1) return { stripped: m1[2].trim(), side: 'p1' };
  const m2 = text.match(/^(?:(?:vote|pilih|tim|team|no|nomor)\s+)?(2|p2|p 2|dua|kanan|right|biru)\s+(.+)$/i);
  if (m2) return { stripped: m2[2].trim(), side: 'p2' };
  return { stripped: text, side: null };
}

function parseActionOnly(
  text: string,
  forcedSide: FighterSide | null = null,
): ChatCommandAction | null {
  const sideFromText = extractOptionalSide(text);
  const resolvedSide: FighterSide | 'auto' =
    forcedSide && sideFromText === 'auto' ? forcedSide : sideFromText;

  if (/^(?:dorong|push|tekan|maju)\b/.test(text)) {
    return { kind: 'push', side: resolvedSide };
  }
  // Grudge Challenge command: e.g. "tantang Freya", "lawan @Kairo", "challenge Zane petir", "duel Ruby es", "vs Freya"
  const challengeMatch = text.match(/^(?:tantang|lawan|challenge|duel|vs)\s+@?([a-z0-9_.-]+)(?:\s+(.+))?$/i);
  if (challengeMatch) {
    const rawTarget = challengeMatch[1].trim();
    const elemStr = challengeMatch[2] ? challengeMatch[2].trim() : '';
    const style = elemStr ? parseElementFromChat(elemStr) : undefined;
    return { kind: 'challenge', targetUser: rawTarget, element: style || undefined, side: resolvedSide };
  }

  // Explicit stance / permanent element switch
  if (/^(?:mode|ganti|ubah|stance)\s+/.test(text)) {
    const style = parseElementFromChat(text);
    if (style) {
      return { kind: 'element', style, side: resolvedSide };
    }
  }
  // Join queue with optional elemental preference (e.g. "ikut api", "join es", "antri 1 petir", "ikut")
  if (/^(?:join|ikut|antri|masuk|hadir|absen|main)\b/.test(text)) {
    const element = parseElementFromChat(text);
    return { kind: 'join', side: resolvedSide, element: element || undefined };
  }
  if (/^(?:marah|ngamuk|rage|super|amuk|ssj|berubah|emosi|murka|aura)\b/.test(text)) {
    return { kind: 'rage', side: resolvedSide };
  }
  if (/^(?:ult|ulti|ultimate|ultimat|ultimet|pamungkas|jurus\s+pamungkas|finisher|spesial|special|beam|kamehameha)\b/.test(text)) {
    return { kind: 'ultimate', side: resolvedSide };
  }
  if (/^(?:serang|attack|atk|rush|hajar|gas|gaskeun|gasken|gaspol|gz|pukul|tinju|tendang|sikat|bantai|kombo|combo)\b/.test(text)) {
    return { kind: 'attack', side: resolvedSide };
  }
  // Explicit elemental spell command: e.g. "jurus api", "spell es", "tembak petir", "sihir angin"
  if (/^(?:jurus|spell|tembak\s+elemen|sihir|cast)\s+/.test(text)) {
    const style = parseElementFromChat(text);
    if (style) {
      return { kind: 'element_spell', style, side: resolvedSide };
    }
  }
  if (/^(?:ki|kiblast|tembak|blast|laser|bola)\b/.test(text)) {
    return { kind: 'kiblast', side: resolvedSide };
  }
  if (/^(?:tag|tukar|switch|2v2)\b/.test(text)) {
    return { kind: 'tag_swap', side: resolvedSide };
  }
  if (/^(?:survival|bertahan)\b/.test(text)) {
    return { kind: 'mode_survival' };
  }
  if (/^(?:bantu|bantuin|bantuan|assist|asist|asis|cover|kover|support|suport|supp|backup)\b/.test(text)) {
    return { kind: 'assist', side: resolvedSide };
  }
  if (/^(?:heal|heel|hel|hl|sembuh|senzu|obat|darah|hp|nyawa|isi|medkit|ramuan|pot|potion|recover|revive|bangkit|tolong)\b/.test(text)) {
    return { kind: 'heal', side: resolvedSide };
  }
  if (/^(?:clash|flurry|adu|duel|bentrok|tabrak)\b/.test(text)) {
    return { kind: 'flurry' };
  }
  if (/^(?:like|tap|love|suka|hati|semangat)\b/.test(text)) {
    return { kind: 'like' };
  }
  if (/^(?:meteor|hujan|badai|event|bencana)\b/.test(text)) {
    return { kind: 'event' };
  }
  if (/^(?:boss|raid|voidrax)\b/.test(text)) {
    return { kind: 'boss' };
  }
  if (/^(?:arena\s+)?(?:ngarai|canyon)\b/.test(text)) {
    return { kind: 'arena_vote', theme: 'canyon' };
  }
  if (/^(?:arena\s+)?(?:kuil|temple|dojo)\b/.test(text)) {
    return { kind: 'arena_vote', theme: 'temple' };
  }
  if (/^(?:arena\s+)?(?:cyber|kota|neon|city)\b/.test(text)) {
    return { kind: 'arena_vote', theme: 'cyber' };
  }
  if (/^(?:arena\s+)?(?:kawah|volcano|gunung|vulkanik)\b/.test(text)) {
    return { kind: 'arena_vote', theme: 'volcano' };
  }
  // Standalone element command: "api", "es", "petir", "angin", "void", "lava", "api 1", "es 2"
  const bareElement = text.match(/^([a-z]+)(?:\s+(?:1|2|p1|p 1|p2|p 2|satu|dua|kiri|kanan|left|right|merah|biru))?$/i);
  if (bareElement) {
    const style = parseElementFromChat(bareElement[1]);
    if (style) {
      return { kind: 'element_spell', style, side: resolvedSide };
    }
  }
  return null;
}

export function parseChatCommand(text: string): ChatCommandAction {
  const normalized = normalizeChatCommandText(text);
  if (!normalized) return { kind: 'none' };

  // Avoid false positives on standalone numbers/ratios like "100", "1.5", "1-2", "1 menit", "2 kali"
  if (/^(?:1|2)(?:[.,-]\d+|k\b|rb\b|jt\b|\s*(?:vs|menit|jam|detik|dtk|kali|x|ronde|win)\b)/i.test(normalized)) {
    return { kind: 'none' };
  }

  // If message starts with side token followed by an action (e.g. "1 gas", "2 ult", "tim 1 heal"),
  // prioritize the action targeted to that side instead of discarding it as a plain vote!
  const { stripped, side: leadingSide } = stripLeadingSidePrefix(normalized);
  if (leadingSide) {
    const prefixedAction = parseActionOnly(stripped, leadingSide);
    if (prefixedAction) {
      return prefixedAction;
    }
  }

  // Explicit or pure vote commands ("1", "111", "🔥1", "satu", "p1", "tim 1", "vote 1", "pilih 1", "no 1")
  if (/^(?:(?:vote|pilih|tim|team|no|nomor)\s+)?(?:1|p1|p 1|satu|kiri|left|merah)(?:\s+(?:gas|gaskeun|menang|win|dong|aja|yuk|pls|bang|kak|bos|semangat))?$/i.test(normalized)) {
    // Wait: "1 gas" / "1 gaskeun" already matched above as attack!
    return { kind: 'vote', side: 'p1' };
  }
  if (/^(?:(?:vote|pilih|tim|team|no|nomor)\s+)?(?:2|p2|p 2|dua|kanan|right|biru)(?:\s+(?:gas|gaskeun|menang|win|dong|aja|yuk|pls|bang|kak|bos|semangat))?$/i.test(normalized)) {
    return { kind: 'vote', side: 'p2' };
  }

  // Direct action command ("gas", "gasss!", "heal 1", "ult 2", "bantuin 1", "🔥 gas 2")
  const direct = parseActionOnly(normalized);
  if (direct) return direct;

  // Fallback for "1 go", "tim 1 dong", etc. starting strictly with explicit vote keyword
  if (/^(?:vote|pilih|tim|team|no|nomor)\s+(?:1|p1|satu|kiri|merah)\b/i.test(normalized)) {
    return { kind: 'vote', side: 'p1' };
  }
  if (/^(?:vote|pilih|tim|team|no|nomor)\s+(?:2|p2|dua|kanan|biru)\b/i.test(normalized)) {
    return { kind: 'vote', side: 'p2' };
  }

  return { kind: 'none' };
}

export function parseTeamVoteFromChat(text: string): FighterSide | null {
  const parsed = parseChatCommand(text);
  if (parsed.kind === 'vote') return parsed.side;
  if ('side' in parsed && (parsed.side === 'p1' || parsed.side === 'p2')) {
    return parsed.side;
  }
  return null;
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

const STYLES_WITH_SUPER_UPPERCUT = new Set<FighterStyleKey>(['emerald', 'crimson', 'amber']);

export function resolveSuperSpritePose(
  styleKey: FighterStyleKey,
  pose: SpritePoseKey,
): SpritePoseKey {
  if (pose === 'punch_l') return 'attack';
  if (pose === 'kick_l') return 'kick';
  if (pose === 'walk' || pose === 'jump') return 'idle';
  if (pose === 'uppercut') {
    return STYLES_WITH_SUPER_UPPERCUT.has(styleKey) ? 'uppercut' : 'attack';
  }
  return pose;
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

export function computeDamage(
  base: number,
  isPowered: boolean,
  isCrit: boolean,
  styleMult = 1,
): number {
  const safeStyle = Number.isFinite(styleMult) && styleMult > 0 ? styleMult : 1;
  const mult = (isPowered ? 1.4 : 1) * (isCrit ? 1.2 : 1) * safeStyle;
  return Math.max(1, Math.round(base * mult));
}

export function clampDt(rawDt: number): number {
  if (!Number.isFinite(rawDt) || rawDt <= 0) return 0;
  return Math.min(rawDt, 0.05);
}

export function parseIncomingEvent(raw: unknown): IncomingEvent | null {
  if (!raw || typeof raw !== 'object') return null;
  const root = raw as Record<string, unknown>;
  const nested =
    root.data && typeof root.data === 'object' ? (root.data as Record<string, unknown>) : null;
  const payload = nested ?? root;
  const type = String(root.type || root.event || '').toLowerCase();
  const userObj =
    payload.user && typeof payload.user === 'object'
      ? (payload.user as Record<string, unknown>)
      : null;
  const rawUser =
    payload.user && typeof payload.user === 'string'
      ? payload.user
      : payload.nickname ??
        payload.uniqueId ??
        userObj?.nickname ??
        userObj?.uniqueId ??
        root.user ??
        'Viewer';
  const user = sanitizeViewerName(rawUser, 12) || 'Viewer';

  if (type === 'join' || type === 'member' || type === 'follow') {
    return { type: 'join', user };
  }
  if (type === 'chat' || type === 'comment') {
    const text = String(payload.text ?? payload.comment ?? payload.content ?? payload.message ?? '')
      .replace(/[\u200B-\u200D\uFEFF\u2060\r\n\t]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 80);
    if (!text) return null;
    return { type: 'chat', user, text };
  }
  if (type === 'like') {
    const count = Math.max(
      1,
      Math.min(500, Math.round(Number(payload.count ?? payload.likeCount ?? 1) || 1)),
    );
    return { type: 'like', user, count };
  }
  if (type === 'gift') {
    const gift = String(payload.gift ?? payload.giftName ?? payload.name ?? '')
      .trim()
      .toLowerCase()
      .slice(0, 24);
    if (!gift) return null;
    const perUnit = Math.max(1, Number(payload.coins ?? payload.diamondCount ?? 1) || 1);
    const repeatCount = Math.max(1, Math.round(Number(payload.repeatCount ?? 1) || 1));
    const coins = Math.max(1, Math.round(perUnit * (payload.coins !== undefined ? 1 : repeatCount)));
    const rawTarget = String(payload.target ?? root.target ?? '').toLowerCase();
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
    const badgeX = Math.max(25, Math.min(input.stageW - 25, rawBx));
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

export function clampParticleCount(
  requested: number,
  qualityScale: number,
  currentCount: number,
  maxBudget: number,
): number {
  if (!Number.isFinite(requested) || requested <= 0) return 0;
  const remaining = Math.max(0, Math.floor(maxBudget - currentCount));
  if (remaining <= 0) return 0;
  const safeScale = Number.isFinite(qualityScale) ? Math.max(0.25, Math.min(1, qualityScale)) : 1;
  const scaled = Math.max(1, Math.round(requested * safeScale));
  return Math.min(remaining, scaled);
}

export function shouldThrottleSfx(
  lastPlayedMs: number,
  nowMs: number,
  cooldownMs: number,
): boolean {
  if (!Number.isFinite(cooldownMs) || cooldownMs <= 0) return false;
  if (!Number.isFinite(lastPlayedMs) || lastPlayedMs <= 0) return false;
  if (!Number.isFinite(nowMs)) return false;
  return nowMs - lastPlayedMs < cooldownMs;
}

export function computeHudSignature(hud: HudSnapshot): string {
  const notifsSig = hud.notifs.map((n) => `${n.id}:${n.text}`).join(',');
  const chatSig = hud.chatLogs.map((c) => `${c.id}`).join(',');
  const lbSig = hud.leaderboard.map((l) => `${l.name}:${l.wins}:${l.rankLabel || ''}`).join(',');
  const gifterSig = hud.topGifters.map((g) => `${g.name}:${g.coins}:${g.gifts}`).join(',');
  const bossSig = hud.bossRaid
    ? [
        hud.bossRaid.active ? 1 : 0,
        hud.bossRaid.hp,
        hud.bossRaid.maxHp,
        hud.bossRaid.phase,
        hud.bossRaid.timer,
        hud.bossRaid.victory ? 1 : 0,
        hud.bossRaid.defeated ? 1 : 0,
        hud.bossRaid.mvpName || '',
        hud.bossRaid.mvpDamage,
        hud.bossRaid.activeSkillLabel || '',
        (hud.bossRaid.phaseTransitionTimer || 0) > 0 ? 1 : 0,
        hud.bossRaid.topRaiders.map((r) => `${r.name}:${r.damage}`).join(','),
      ].join('|')
    : '0';

  const bountySig = hud.championBounty
    ? `${hud.championBounty.side}:${hud.championBounty.name}:${hud.championBounty.wins}:${hud.championBounty.bountyPoints}`
    : '0';
  const eventSig = hud.arenaEvent
    ? `${hud.arenaEvent.type}:${hud.arenaEvent.remaining}`
    : '0';
  const cutinSig = hud.transformCutin
    ? `${hud.transformCutin.side}:${hud.transformCutin.styleKey}:${hud.transformCutin.fighterName}`
    : '0';

  const recapSig = hud.roundRecap
    ? `${hud.roundRecap.winnerName}:${hud.roundRecap.mvpName}:${hud.roundRecap.topDamagerName}:${hud.roundRecap.topDamagerValue}:${hud.roundRecap.topGifterName || ''}:${hud.roundRecap.topGifterCoins}:${hud.roundRecap.topSupporterName || ''}:${hud.roundRecap.topSupporterCount || 0}`
    : '0';
  const arenaVoteSig = hud.arenaVotes
    ? ALL_ARENA_THEMES.map((t) => `${t}:${hud.arenaVotes?.[t] || 0}`).join(',')
    : '';
  const supporterSig = hud.topSupporters
    .map((s) => `${s.name}:${s.count}:${s.roleLabel || ''}`)
    .join(',');
  const tourneySig = hud.tournament
    ? `${hud.tournament.active ? 1 : 0}:${hud.tournament.size}:${hud.tournament.round}:${hud.tournament.matchIndex}:${hud.tournament.champion || ''}`
    : '0';
  const returningSig = hud.returningBanner
    ? `${hud.returningBanner.id}:${hud.returningBanner.name}:${hud.returningBanner.visits}`
    : '0';
  const survivalSig = hud.survival
    ? `${hud.survival.active ? 1 : 0}:${hud.survival.wave}:${hud.survival.bestWave}:${hud.survival.championName}`
    : '0';
  const tagSig = hud.tagTeam
    ? `${hud.tagTeam.active ? 1 : 0}:${hud.tagTeam.p1Partner.name}:${hud.tagTeam.p1Partner.hp}:${hud.tagTeam.p1Partner.ko ? 1 : 0}:${hud.tagTeam.p2Partner.name}:${hud.tagTeam.p2Partner.hp}:${hud.tagTeam.p2Partner.ko ? 1 : 0}`
    : '0';
  const introSig = hud.duelIntro
    ? `${hud.duelIntro.active ? 1 : 0}:${hud.duelIntro.p1Name}:${hud.duelIntro.p2Name}:${hud.duelIntro.modeLabel}`
    : '0';

  return [
    hud.p1Name,
    hud.p2Name,
    hud.p1Style,
    hud.p2Style,
    hud.p1Level,
    hud.p2Level,
    hud.p1Streak,
    hud.p2Streak,
    hud.p1Hp,
    hud.p2Hp,
    hud.p1MaxHp,
    hud.p2MaxHp,
    hud.p1Rage,
    hud.p2Rage,
    hud.p1Super ? 1 : 0,
    hud.p2Super ? 1 : 0,
    hud.p1Combo,
    hud.p2Combo,
    hud.p1Wins,
    hud.p2Wins,
    hud.matchMode,
    hud.autoPilotActive ? 1 : 0,
    survivalSig,
    tagSig,
    introSig,
    hud.arenaTheme,
    arenaVoteSig,
    hud.floorDamage,
    hud.roundsToNextBoss ?? '',
    hud.roundModifier,
    hud.koFinisherActive ? 1 : 0,
    hud.autoCrowdIdleActive ? 1 : 0,
    hud.winnerText || '',
    hud.beamActive ? 1 : 0,
    hud.beamPhase,
    Math.round(hud.beamRatio * 100),
    hud.flurryActive ? 1 : 0,
    hud.ultimateActive ? 1 : 0,
    hud.ultimateLabel || '',
    hud.votes.p1,
    hud.votes.p2,
    hud.likeGoal.current,
    hud.likeGoal.target,
    hud.likeGoal.combosTriggered,
    hud.giftGoal.current,
    hud.giftGoal.target,
    hud.giftGoal.milestonesTriggered,
    hud.chatHype.current,
    hud.chatHype.target,
    hud.chatHype.burstsTriggered,
    hud.spotlight ? `${hud.spotlight.id}:${hud.spotlight.coins}` : '0',
    hud.commanderWelcome ? `${hud.commanderWelcome.id}` : '0',
    returningSig,
    tourneySig,
    cutinSig,
    bountySig,
    eventSig,
    recapSig,
    bossSig,
    hud.queue.join(','),
    lbSig,
    gifterSig,
    supporterSig,
    hud.elementalReactionBanner ? `${hud.elementalReactionBanner.id}:${hud.elementalReactionBanner.name}` : '0',
    hud.recentChallenge ? `${hud.recentChallenge.challenger}:${hud.recentChallenge.target}:${hud.recentChallenge.time}` : '0',
    notifsSig,
    chatSig,
  ].join('~');
}

export function advanceGiftGoal(
  state: GiftGoalState,
  addedCoins: number,
): { next: GiftGoalState; triggered: boolean } {
  const safeAdd = Math.max(0, Math.round(Number.isFinite(addedCoins) ? addedCoins : 0));
  const target = sanitizeGiftGoalTarget(state.target || 200);
  let total = state.current + safeAdd;
  let milestones = state.milestonesTriggered;
  let triggered = false;
  while (total >= target) {
    total -= target;
    milestones += 1;
    triggered = true;
  }
  return {
    next: { current: total, target, milestonesTriggered: milestones },
    triggered,
  };
}

export function evaluateAssistNeed(
  selfHp: number,
  selfMaxHp: number,
  oppHp: number,
  oppMaxHp: number,
): { urgent: boolean; healAmount: number; damageAmount: number; rageBonus: number } {
  const sMax = Math.max(1, selfMaxHp);
  const oMax = Math.max(1, oppMaxHp);
  const selfRatio = Math.max(0, Math.min(1, selfHp / sMax));
  const oppRatio = Math.max(0, Math.min(1, oppHp / oMax));
  const urgent = selfRatio <= 0.55 || oppRatio - selfRatio >= 0.15;
  if (urgent) {
    return { urgent: true, healAmount: 115, damageAmount: 95, rageBonus: 20 };
  }
  return { urgent: false, healAmount: 35, damageAmount: 42, rageBonus: 10 };
}

export function recordRoundDamage(
  entries: Record<string, RoundDamageEntry>,
  rawName: string,
  damage: number,
  side: FighterSide,
): Record<string, RoundDamageEntry> {
  const clean = sanitizeViewerName(rawName, 12) || 'Penonton';
  const key = clean.toLowerCase();
  const safeDmg = Math.max(0, Math.round(Number.isFinite(damage) ? damage : 0));
  if (safeDmg <= 0) return entries;
  const prev = entries[key] || { name: clean, damage: 0, actions: 0, side };
  return {
    ...entries,
    [key]: {
      name: prev.name || clean,
      damage: prev.damage + safeDmg,
      actions: prev.actions + 1,
      side,
    },
  };
}

export function buildRoundRecap(input: {
  winnerName: string;
  winnerSide: FighterSide;
  winnerWins: number;
  fighterDamage: { p1: number; p2: number };
  p1Name: string;
  p2Name: string;
  viewerDamage: Record<string, RoundDamageEntry>;
  roundGifters: GifterEntry[];
  overallGifters: GifterEntry[];
  chatCounts?: Record<string, { name: string; count: number }>;
}): RoundRecapInfo {
  const viewerList = Object.values(input.viewerDamage)
    .filter((v) => v && v.damage > 0)
    .sort((a, b) => b.damage - a.damage || b.actions - a.actions || a.name.localeCompare(b.name));

  const topViewer = viewerList[0] || null;
  const winningSideSupporter =
    viewerList.find((v) => v.side === input.winnerSide) || topViewer;

  const p1Dmg = Math.max(0, Math.round(input.fighterDamage.p1));
  const p2Dmg = Math.max(0, Math.round(input.fighterDamage.p2));
  const topFighterName = p1Dmg >= p2Dmg ? input.p1Name : input.p2Name;
  const topFighterValue = Math.max(p1Dmg, p2Dmg);

  const topDamagerName = topViewer ? topViewer.name : topFighterName;
  const topDamagerValue = topViewer ? topViewer.damage : topFighterValue;

  const topRoundGifter = getTopGifters(input.roundGifters, 1)[0] || null;
  const topOverallGifter = getTopGifters(input.overallGifters, 1)[0] || null;
  const activeGifter = topRoundGifter || topOverallGifter;

  const supporterList = input.chatCounts
    ? Object.values(input.chatCounts)
        .filter((s) => s && s.count > 0)
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    : [];
  const topSupporter = supporterList[0] || null;

  const mvpName = winningSideSupporter ? winningSideSupporter.name : input.winnerName;
  const mvpDetail = winningSideSupporter
    ? `${winningSideSupporter.damage.toLocaleString()} DMG · ${winningSideSupporter.actions} Aksi`
    : `${input.winnerWins} Win · ${Math.max(p1Dmg, p2Dmg).toLocaleString()} DMG`;

  return {
    winnerName: input.winnerName,
    winnerSide: input.winnerSide,
    winnerWins: input.winnerWins,
    mvpName,
    mvpDetail,
    topDamagerName,
    topDamagerValue,
    topGifterName: activeGifter ? activeGifter.name : null,
    topGifterCoins: activeGifter ? activeGifter.coins : 0,
    topSupporterName: topSupporter ? topSupporter.name : null,
    topSupporterCount: topSupporter ? topSupporter.count : 0,
  };
}

const AUTO_CROWD_USERS = [
  'Bima',
  'Sari',
  'Dika',
  'Nadia',
  'Rafi',
  'Tania',
  'Yoga',
  'Putri',
  'Fajar',
  'Kiki',
];

export function pickAutoCrowdMessage(ctx: {
  p1HpRatio: number;
  p2HpRatio: number;
  beamActive: boolean;
  bossActive: boolean;
  rng?: () => number;
}): { user: string; text: string } {
  const rand = ctx.rng || Math.random;
  const r1 = Math.max(0, Math.min(0.9999, Number(rand()) || 0));
  const r2 = Math.max(0, Math.min(0.9999, Number(rand()) || 0));
  const user = AUTO_CROWD_USERS[Math.floor(r1 * AUTO_CROWD_USERS.length)];

  if (ctx.bossActive) {
    const cmds = ['gas', 'tembak', 'bantu', 'ult', 'heal', 'api'];
    return { user, text: cmds[Math.floor(r2 * cmds.length)] };
  }
  if (ctx.beamActive) {
    const side = r2 < 0.5 ? '1' : '2';
    return { user, text: r1 < 0.5 ? `dorong ${side}` : side };
  }
  if (ctx.p1HpRatio <= 0.48 && ctx.p1HpRatio < ctx.p2HpRatio - 0.08) {
    return { user, text: r2 < 0.65 ? 'bantu 1' : 'heal 1' };
  }
  if (ctx.p2HpRatio <= 0.48 && ctx.p2HpRatio < ctx.p1HpRatio - 0.08) {
    return { user, text: r2 < 0.65 ? 'bantu 2' : 'heal 2' };
  }
  const general = ['gas', '1', '2', 'marah', 'tembak', 'api', 'es', 'petir', 'bantu', 'ikut'];
  return { user, text: general[Math.floor(r2 * general.length)] };
}

/**
 * Caps canvas devicePixelRatio cleanly for mobile GPUs and adaptive load.
 * Prevents 3x DPR Android/iOS screens from stalling the 2D canvas compositor.
 */
export function computeOptimalDpr(
  rawDpr: number,
  isMobile: boolean,
  adaptiveQuality: boolean,
  avgFrameMs: number,
): number {
  const safeRaw = Number.isFinite(rawDpr) && rawDpr > 0 ? rawDpr : 1;
  const baseCap = isMobile ? 1.5 : 2;
  let dpr = Math.min(safeRaw, baseCap);
  if (adaptiveQuality && avgFrameMs > 28) {
    dpr = Math.min(dpr, isMobile ? 1.15 : 1.5);
  }
  return Math.max(1, Number(dpr.toFixed(2)));
}

/**
 * Returns true when a Web AudioContext state requires resume().
 * Includes iOS Safari's 'interrupted' state after phone calls, locks, or tab switches.
 */
export function shouldResumeAudioContext(state: string | null | undefined): boolean {
  return state === 'suspended' || state === 'interrupted';
}

export type AnnouncerCue =
  | 'boss_incoming'
  | 'boss_defeated'
  | 'raid_failed'
  | 'ko'
  | 'beam_clash'
  | 'ultimate'
  | 'super';

/**
 * Formats announcer speech so winner cues clearly announce victory
 * (never sounding like the winner got knocked out).
 */
export function formatAnnouncerLine(cue: AnnouncerCue, label?: string): string {
  const cleanLabel = sanitizeViewerName(label || '', 24);
  switch (cue) {
    case 'boss_incoming':
      return 'Warning! Raid Boss Voidrax appears!';
    case 'boss_defeated':
      return `Raid cleared! Victory to ${cleanLabel || 'Raiders'}!`;
    case 'raid_failed':
      return 'Raid failed! Voidrax wins!';
    case 'ko':
      return cleanLabel ? `K.O.! ${cleanLabel} wins!` : 'K.O.!';
    case 'beam_clash':
      return 'Beam Clash! Push!';
    case 'ultimate':
      return `${cleanLabel || 'Ultimate'}!`;
    case 'super':
      return `${cleanLabel || 'Super'} Awakening!`;
  }
}

/**
 * Priority score so lower-tier move cues never cut off KO or Boss outcome speech.
 */
export function getAnnouncerPriority(cue: AnnouncerCue): number {
  switch (cue) {
    case 'ko':
    case 'boss_defeated':
    case 'raid_failed':
      return 3;
    case 'boss_incoming':
      return 2;
    case 'beam_clash':
    case 'ultimate':
    case 'super':
      return 1;
  }
}

export function getUltimatePhaseTimings(styleKey: FighterStyleKey): {
  chargeSec: number;
  fireSec: number;
  impactProgress: number;
} {
  if (styleKey === 'violet') {
    return { chargeSec: 0.84, fireSec: 1.08, impactProgress: 0.5 };
  }
  return { chargeSec: 0.78, fireSec: 1.05, impactProgress: 0.48 };
}

export function resolveAnnouncerDuckDurationMs(cue: AnnouncerCue): number {
  switch (cue) {
    case 'boss_defeated':
      return 2100;
    case 'ko':
    case 'raid_failed':
      return 1900;
    case 'boss_incoming':
      return 1700;
    case 'ultimate':
      return 1650;
    case 'beam_clash':
      return 1500;
    case 'super':
      return 1400;
  }
}

export function computeSpeechDelayMs(wasSpeaking: boolean): number {
  return wasSpeaking ? 55 : 0;
}

export type ElementalReactionEffect =
  | 'melt'
  | 'swirl'
  | 'superconduct'
  | 'stun'
  | 'freeze'
  | 'siphon'
  | 'vortex'
  | 'overload';

export interface ElementalReaction {
  id: string;
  name: string;
  label: string;
  color: string;
  secondaryColor?: string;
  damage: number;
  heal: number;
  rageDelta: number;
  effect: ElementalReactionEffect;
  description: string;
}

export interface ActiveElementalSpell {
  style: FighterStyleKey;
  name: string;
  projectileName: string;
  color: string;
  damage: number;
  rageGain: number;
  description: string;
}

export const ELEMENTAL_SPELLS: Record<FighterStyleKey, ActiveElementalSpell> = {
  solar: {
    style: 'solar',
    name: 'Bola Api Solar',
    projectileName: 'Solar Flare',
    color: '#f97316',
    damage: 65,
    rageGain: 12,
    description: 'Menembakkan bola api panas membakar target.',
  },
  crimson: {
    style: 'crimson',
    name: 'Semburan Magma',
    projectileName: 'Magma Eruption',
    color: '#ef4444',
    damage: 70,
    rageGain: 14,
    description: 'Menembakkan magma cair kental bertemperatur ekstrem.',
  },
  azure: {
    style: 'azure',
    name: 'Tombak Es Frost',
    projectileName: 'Ice Lance',
    color: '#38bdf8',
    damage: 62,
    rageGain: 12,
    description: 'Menembakkan kristal tombak es yang membekukan gerak.',
  },
  amber: {
    style: 'amber',
    name: 'Kilat Petir Volt',
    projectileName: 'Thunder Jolt',
    color: '#eab308',
    damage: 72,
    rageGain: 15,
    description: 'Menyambar target dengan tegangan tinggi berpeluang CRIT.',
  },
  emerald: {
    style: 'emerald',
    name: 'Bilah Angin Gale',
    projectileName: 'Wind Blade',
    color: '#10b981',
    damage: 64,
    rageGain: 13,
    description: 'Menembakkan bilah sabit angin berkecepatan tinggi.',
  },
  violet: {
    style: 'violet',
    name: 'Retakan Void Singularity',
    projectileName: 'Void Rift',
    color: '#a855f7',
    damage: 75,
    rageGain: 16,
    description: 'Membuka singularitas kehampaan penghisap energi.',
  },
};

const ELEMENTAL_REACTIONS: Record<string, ElementalReaction> = {
  'azure+solar': {
    id: 'steam_burst',
    name: 'Melt (Leleh Panas)',
    label: 'STEAM BURST!',
    color: '#38bdf8',
    secondaryColor: '#f97316',
    damage: 125,
    heal: 0,
    rageDelta: 24,
    effect: 'melt',
    description: 'Uap panas membongkar pertahanan (+15% dmg) & ledakan 125 DMG',
  },
  'emerald+solar': {
    id: 'inferno',
    name: 'Badai Api (Swirl)',
    label: 'INFERNO!',
    color: '#fb923c',
    secondaryColor: '#facc15',
    damage: 130,
    heal: 0,
    rageDelta: 26,
    effect: 'swirl',
    description: 'Pusaran angin kobarkan api 130 DMG & sebarkan bara panas',
  },
  'amber+azure': {
    id: 'superconduct',
    name: 'Superconduct (Induksi Es)',
    label: 'SUPERCONDUCT!',
    color: '#38bdf8',
    secondaryColor: '#eab308',
    damage: 120,
    heal: 0,
    rageDelta: 22,
    effect: 'superconduct',
    description: 'Ledakan es konduktif kurangi kelincahan lawan & 120 DMG',
  },
  'azure+crimson': {
    id: 'thermal_shock',
    name: 'Thermal Shock (Kejut Termal)',
    label: 'THERMAL SHOCK!',
    color: '#f43f5e',
    secondaryColor: '#38bdf8',
    damage: 135,
    heal: 0,
    rageDelta: 25,
    effect: 'melt',
    description: 'Benturan magma dan es picu kejut termal destruktif 135 DMG',
  },
  'amber+violet': {
    id: 'void_storm',
    name: 'Badai Void (Overload)',
    label: 'VOID STORM!',
    color: '#c084fc',
    secondaryColor: '#eab308',
    damage: 140,
    heal: 0,
    rageDelta: 28,
    effect: 'overload',
    description: 'Petir ungu kejut gravitasi dengan critical true damage 140 DMG',
  },
  'crimson+emerald': {
    id: 'fire_tornado',
    name: 'Tornado Magma',
    label: 'FIRE TORNADO!',
    color: '#facc15',
    secondaryColor: '#ef4444',
    damage: 130,
    heal: 25,
    rageDelta: 22,
    effect: 'swirl',
    description: 'Pusaran magma leleh hisap lawan & pulihkan 25 HP petarung',
  },
  'amber+emerald': {
    id: 'thunderstorm',
    name: 'Badai Petir',
    label: 'THUNDERSTORM!',
    color: '#eab308',
    secondaryColor: '#10b981',
    damage: 135,
    heal: 0,
    rageDelta: 25,
    effect: 'stun',
    description: 'Sengatan badai petir lumpuhkan lawan sesaat & 135 DMG',
  },
  'amber+solar': {
    id: 'plasma_overload',
    name: 'Ledakan Plasma',
    label: 'PLASMA OVERLOAD!',
    color: '#fbbf24',
    secondaryColor: '#f97316',
    damage: 140,
    heal: 0,
    rageDelta: 28,
    effect: 'overload',
    description: 'Reaksi api surya & petir picu gelombang kejut plasma 140 DMG',
  },
  'azure+emerald': {
    id: 'blizzard_gale',
    name: 'Badai Salju',
    label: 'BLIZZARD GALE!',
    color: '#67e8f9',
    secondaryColor: '#10b981',
    damage: 125,
    heal: 0,
    rageDelta: 20,
    effect: 'freeze',
    description: 'Hembusan angin kutub bekukan lawan sesaat & 125 DMG',
  },
  'azure+violet': {
    id: 'abyssal_chill',
    name: 'Beku Abisal',
    label: 'ABYSSAL CHILL!',
    color: '#a78bfa',
    secondaryColor: '#38bdf8',
    damage: 130,
    heal: 45,
    rageDelta: 24,
    effect: 'siphon',
    description: 'Es hampa serap 45 HP lawan untuk caster & 130 DMG',
  },
  'crimson+violet': {
    id: 'void_fissure',
    name: 'Retakan Magma Void',
    label: 'VOID FISSURE!',
    color: '#e11d48',
    secondaryColor: '#a855f7',
    damage: 145,
    heal: 0,
    rageDelta: 30,
    effect: 'vortex',
    description: 'Pusaran gravitasi magma hisap musuh ke titik retakan 145 DMG',
  },
  'emerald+violet': {
    id: 'void_cyclone',
    name: 'Vortex Kehampaan',
    label: 'VOID CYCLONE!',
    color: '#c084fc',
    secondaryColor: '#10b981',
    damage: 135,
    heal: 0,
    rageDelta: 22,
    effect: 'vortex',
    description: 'Topan hampa angkat musuh ke udara & hisap +22 Rage',
  },
  'amber+crimson': {
    id: 'magma_surge',
    name: 'Semburan Magma Petir',
    label: 'MAGMA SURGE!',
    color: '#f97316',
    secondaryColor: '#ef4444',
    damage: 135,
    heal: 0,
    rageDelta: 26,
    effect: 'overload',
    description: 'Semburan petir vulkanik hantam lawan dengan daya kejut 135 DMG',
  },
  'solar+violet': {
    id: 'eclipse_singularity',
    name: 'Singularitas Surya',
    label: 'ECLIPSE SINGULARITY!',
    color: '#f59e0b',
    secondaryColor: '#a855f7',
    damage: 150,
    heal: 0,
    rageDelta: 32,
    effect: 'vortex',
    description: 'Singularitas gerhana hisap arena dengan daya hancur dahsyat 150 DMG',
  },
};

export function detectElementalReaction(
  prevStyle: FighterStyleKey | null | undefined,
  nextStyle: FighterStyleKey,
): ElementalReaction | null {
  if (!prevStyle || prevStyle === nextStyle) return null;
  const pair = [prevStyle, nextStyle].sort().join('+');
  return ELEMENTAL_REACTIONS[pair] || null;
}

export interface TeamChatBurstState {
  p1: number[];
  p2: number[];
  lastTriggeredAt: Record<FighterSide, number>;
}

export function createTeamChatBurstState(): TeamChatBurstState {
  return { p1: [], p2: [], lastTriggeredAt: { p1: 0, p2: 0 } };
}

export function recordTeamChatBurst(
  state: TeamChatBurstState,
  side: FighterSide,
  now: number,
  windowMs = 6000,
  threshold = 5,
  cooldownMs = 5000,
): { next: TeamChatBurstState; triggered: boolean; count: number } {
  const cutoff = now - windowMs;
  const p1 = state.p1.filter((t) => t >= cutoff);
  const p2 = state.p2.filter((t) => t >= cutoff);
  const target = side === 'p1' ? [...p1, now] : [...p2, now];

  const lastAt = state.lastTriggeredAt[side] || 0;
  const canTrigger = target.length >= threshold && now - lastAt >= cooldownMs;
  const nextTimestamps = canTrigger ? [] : target;

  return {
    next: {
      p1: side === 'p1' ? nextTimestamps : p1,
      p2: side === 'p2' ? nextTimestamps : p2,
      lastTriggeredAt: canTrigger
        ? { ...state.lastTriggeredAt, [side]: now }
        : { ...state.lastTriggeredAt },
    },
    triggered: canTrigger,
    count: target.length,
  };
}

export function pickWinningArenaVote(
  votes: Partial<Record<ArenaThemeKey, number>>,
  fallback: ArenaThemeKey,
): ArenaThemeKey {
  let bestTheme: ArenaThemeKey | null = null;
  let bestCount = 0;
  for (const theme of ALL_ARENA_THEMES) {
    const count = Math.max(0, Math.round(votes[theme] || 0));
    if (count > bestCount) {
      bestCount = count;
      bestTheme = theme;
    }
  }
  return bestTheme || fallback;
}

export interface ViewerActionCounts {
  heal: number;
  kiblast: number;
  assist: number;
  boss: number;
}

export function computeViewerTitle(
  counts: Partial<ViewerActionCounts> | undefined,
): { label: string; color: string } | null {
  if (!counts) return null;
  const candidates: Array<{ key: keyof ViewerActionCounts; count: number; label: string; color: string }> = [
    { key: 'heal', count: counts.heal || 0, label: 'HEALER', color: '#34d399' },
    { key: 'kiblast', count: counts.kiblast || 0, label: 'SNIPER KI', color: '#38bdf8' },
    { key: 'assist', count: counts.assist || 0, label: 'RAJA ASSIST', color: '#22d3ee' },
    { key: 'boss', count: counts.boss || 0, label: 'PEMBURU BOSS', color: '#fb7185' },
  ];
  candidates.sort((a, b) => b.count - a.count);
  const top = candidates[0];
  if (!top || top.count < 2) return null;
  return { label: top.label, color: top.color };
}

export function isSpamBlocked(lastAt: number | undefined, now: number, cooldownMs = 1200): boolean {
  if (!lastAt || lastAt <= 0) return false;
  return now - lastAt < cooldownMs;
}

export function resolveChatSpamCooldownMs(
  prevKind: string | undefined,
  nextKind: string,
): number {
  if (!prevKind || nextKind === 'none') return 0;
  // Same repeated command gets stricter throttle; switching actions (e.g. "1" -> "gas") stays snappy
  if (prevKind === nextKind) return 1100;
  return 550;
}

const BLOCKED_CHAT_PATTERNS: RegExp[] = [
  /\b(?:jancok|anjing|bangsat|kontol|memek|ngentot|goblok|tolol|babi|tai)\b/i,
  /(?:https?:\/\/|www\.|bit\.ly|t\.me\/|discord\.gg)/i,
  /\b(?:slot\s*gacor|judol|maxwin|zeus\s*slot|deposit\s*pulsa)\b/i,
];

export function isChatMessageClean(text: string): boolean {
  const clean = String(text || '').trim();
  if (!clean) return false;
  return !BLOCKED_CHAT_PATTERNS.some((re) => re.test(clean));
}

export function getTopSupporters(
  counts: Record<string, { name: string; count: number }>,
  limit = 3,
): SupporterEntry[] {
  return Object.values(counts)
    .filter((entry) => entry && entry.name && entry.count > 0)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, Math.max(1, limit))
    .map((entry) => ({ name: entry.name, count: entry.count }));
}

export function registerReturningViewer(
  registry: Record<string, ReturningViewerProfile>,
  rawName: string,
  now: number,
  returnGapMs = 15 * 60 * 1000,
): {
  next: Record<string, ReturningViewerProfile>;
  isReturning: boolean;
  profile: ReturningViewerProfile;
} {
  const cleanName = sanitizeViewerName(rawName, 12) || 'Penonton';
  const key = cleanName.toLowerCase();
  const prev = registry[key];
  const isReturning = Boolean(prev && prev.lastSeenAt > 0 && now - prev.lastSeenAt >= returnGapMs);
  const profile: ReturningViewerProfile = prev
    ? {
        name: cleanName,
        visits: isReturning ? prev.visits + 1 : prev.visits,
        lastSeenAt: now,
        totalChats: prev.totalChats + 1,
      }
    : {
        name: cleanName,
        visits: 1,
        lastSeenAt: now,
        totalChats: 1,
      };
  return {
    next: { ...registry, [key]: profile },
    isReturning,
    profile,
  };
}

export function createTournamentBracket(
  entrants: string[],
  size: TournamentSize,
): TournamentState {
  const pool: string[] = [];
  const seen = new Set<string>();
  for (const raw of entrants) {
    const clean = sanitizeViewerName(raw, 12);
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    pool.push(clean);
    if (pool.length >= size) break;
  }
  const fillers = ['Kairo', 'Freya', 'Sora', 'Ruby', 'Zane', 'Nia', 'Leo', 'Hana'];
  for (const f of fillers) {
    if (pool.length >= size) break;
    if (!seen.has(f.toLowerCase())) {
      seen.add(f.toLowerCase());
      pool.push(f);
    }
  }
  const matches: TournamentMatch[] = [];
  for (let i = 0; i < size; i += 2) {
    matches.push({ p1: pool[i] || `P${i + 1}`, p2: pool[i + 1] || `P${i + 2}` });
  }
  return {
    active: true,
    size,
    round: 1,
    maxRounds: size === 8 ? 3 : 2,
    matchIndex: 0,
    matches,
    winners: [],
    champion: null,
  };
}

export function getCurrentTournamentMatch(state: TournamentState | null): TournamentMatch | null {
  if (!state || !state.active) return null;
  return state.matches[state.matchIndex] || null;
}

export function advanceTournamentWinner(
  state: TournamentState,
  winnerName: string,
): { next: TournamentState; champion: string | null } {
  const cleanWinner = sanitizeViewerName(winnerName, 12) || state.matches[state.matchIndex]?.p1 || 'Juara';
  const matches = state.matches.map((m, idx) =>
    idx === state.matchIndex ? { ...m, winner: cleanWinner } : m,
  );
  const winners = [...state.winners, cleanWinner];
  const nextIndex = state.matchIndex + 1;

  if (nextIndex < matches.length) {
    return {
      next: { ...state, matches, winners, matchIndex: nextIndex },
      champion: null,
    };
  }

  if (winners.length <= 1) {
    return {
      next: { ...state, active: false, matches, winners, champion: cleanWinner },
      champion: cleanWinner,
    };
  }

  const nextMatches: TournamentMatch[] = [];
  for (let i = 0; i < winners.length; i += 2) {
    nextMatches.push({
      p1: winners[i],
      p2: winners[i + 1] || winners[0],
    });
  }
  return {
    next: {
      ...state,
      round: state.round + 1,
      matchIndex: 0,
      matches: nextMatches,
      winners: [],
      champion: null,
    },
    champion: null,
  };
}

export function formatTournamentRoundLabel(round: number, maxRounds: number): string {
  const remainingRounds = maxRounds - round;
  if (remainingRounds <= 0) return 'FINAL';
  if (remainingRounds === 1) return 'SEMIFINAL';
  return 'BABAK 8 BESAR';
}

export function computeViewerLevel(totalXp: number): {
  level: number;
  currentXp: number;
  nextLevelXp: number;
} {
  let xp = Number.isFinite(totalXp) ? Math.max(0, Math.floor(totalXp)) : 0;
  let level = 1;
  while (level < 99) {
    const req = 40 + (level - 1) * 25;
    if (xp < req) {
      return { level, currentXp: xp, nextLevelXp: req };
    }
    xp -= req;
    level += 1;
  }
  return { level: 99, currentXp: xp, nextLevelXp: 40 + 98 * 25 };
}

export function resolveAuraTier(level: number, winStreak: number): AuraTier {
  const safeLv = Number.isFinite(level) ? Math.max(1, Math.floor(level)) : 1;
  const safeStreak = Number.isFinite(winStreak) ? Math.max(0, Math.floor(winStreak)) : 0;
  if (safeStreak >= 5 || safeLv >= 8) return 'mythic';
  if (safeStreak >= 3 || safeLv >= 5) return 'flame';
  if (safeStreak >= 1 || safeLv >= 2) return 'spark';
  return 'none';
}

export function getViewerProgressOrDefault(
  registry: Record<string, ViewerProgressProfile>,
  rawName: string,
): ViewerProgressProfile {
  const cleanName = sanitizeViewerName(rawName, 12) || 'Penonton';
  const key = cleanName.toLowerCase();
  const existing = registry[key];
  if (existing) return existing;
  return {
    name: cleanName,
    xp: 0,
    level: 1,
    winStreak: 0,
    bestStreak: 0,
    totalWins: 0,
    totalMatches: 0,
  };
}

export function recordViewerProgress(
  registry: Record<string, ViewerProgressProfile>,
  rawName: string,
  event: 'chat' | 'assist' | 'win' | 'loss',
): {
  next: Record<string, ViewerProgressProfile>;
  profile: ViewerProgressProfile;
  leveledUp: boolean;
} {
  const cleanName = sanitizeViewerName(rawName, 12) || 'Penonton';
  const key = cleanName.toLowerCase();
  const prev = getViewerProgressOrDefault(registry, cleanName);

  const xpDelta =
    event === 'win' ? 55 : event === 'assist' ? 15 : event === 'loss' ? 12 : 8;
  const nextXp = prev.xp + xpDelta;
  const nextLevel = computeViewerLevel(nextXp).level;
  const nextStreak =
    event === 'win' ? prev.winStreak + 1 : event === 'loss' ? 0 : prev.winStreak;
  const nextBest = Math.max(prev.bestStreak, nextStreak);
  const nextWins = prev.totalWins + (event === 'win' ? 1 : 0);
  const nextMatches =
    prev.totalMatches + (event === 'win' || event === 'loss' ? 1 : 0);

  const profile: ViewerProgressProfile = {
    name: cleanName,
    xp: nextXp,
    level: nextLevel,
    winStreak: nextStreak,
    bestStreak: nextBest,
    totalWins: nextWins,
    totalMatches: nextMatches,
  };

  return {
    next: { ...registry, [key]: profile },
    profile,
    leveledUp: nextLevel > prev.level,
  };
}

export function computeSurvivalRecovery(currentHp: number, maxHp: number): number {
  const safeMax = Math.max(100, Math.round(Number.isFinite(maxHp) ? maxHp : 1000));
  const safeCur = Math.max(1, Math.round(Number.isFinite(currentHp) ? currentHp : safeMax * 0.5));
  const heal = Math.round(safeMax * 0.22);
  return Math.min(safeMax, safeCur + heal);
}

export function computeSurvivalChallengerHp(baseMaxHp: number, wave: number): number {
  const safeBase = sanitizeFighterMaxHp(baseMaxHp);
  const safeWave = Math.max(1, Math.floor(Number.isFinite(wave) ? wave : 1));
  const scale = 1 + Math.min(0.45, Math.max(0, safeWave - 1) * 0.06);
  return Math.round(safeBase * scale);
}

export function shouldTriggerAutoPilotTournament(input: {
  autoPilot: boolean;
  targetSize: TournamentSize;
  queueLength: number;
  realJoinedCount: number;
  tournamentActive: boolean;
  bossActive: boolean;
  matchMode: '1v1' | 'survival' | 'tag2v2';
}): boolean {
  if (!input.autoPilot) return false;
  if (input.tournamentActive || input.bossActive) return false;
  if (input.matchMode !== '1v1') return false;
  const neededInQueue = Math.max(2, input.targetSize - 2);
  return input.realJoinedCount >= 2 && input.queueLength >= neededInQueue;
}

export type KiAuraTransitionPhase =
  | 'idle'
  | 'gather'
  | 'erupt'
  | 'settle'
  | 'sustain'
  | 'fade';

export interface KiAuraTransitionState {
  active: boolean;
  phase: KiAuraTransitionPhase;
  gatherIntensity: number;
  gatherProgress: number;
  pillarIntensity: number;
  auraOpacity: number;
  scaleBoost: number;
  vignetteAlpha: number;
}

export const KI_TRANSFORM_DURATION_SEC = 0.96;
export const KI_GATHER_DURATION_SEC = 0.24;
export const KI_FADE_TAIL_SEC = 1.2;

export function computeKiAuraTransition(input: {
  enraged: boolean;
  powerTimer: number;
  transformFlash: number;
  transformDuration?: number;
}): KiAuraTransitionState {
  const { enraged, powerTimer, transformFlash } = input;
  if (!enraged && transformFlash <= 0) {
    return {
      active: false,
      phase: 'idle',
      gatherIntensity: 0,
      gatherProgress: 0,
      pillarIntensity: 0,
      auraOpacity: 0,
      scaleBoost: 1,
      vignetteAlpha: 0,
    };
  }

  const totalDur = Math.max(0.4, input.transformDuration || KI_TRANSFORM_DURATION_SEC);
  const eruptStartFlash = Math.max(0.25, totalDur - KI_GATHER_DURATION_SEC);

  if (transformFlash > eruptStartFlash) {
    const gatherProgress = Math.max(
      0,
      Math.min(1, (totalDur - transformFlash) / Math.max(0.05, totalDur - eruptStartFlash)),
    );
    const gatherIntensity = Math.sin(Math.min(1, gatherProgress * 0.92 + 0.08) * Math.PI * 0.78);
    return {
      active: true,
      phase: 'gather',
      gatherIntensity,
      gatherProgress,
      pillarIntensity: 0,
      auraOpacity: 0.22 + 0.56 * gatherProgress,
      scaleBoost: 0.7 + 0.24 * gatherProgress,
      vignetteAlpha: 0.34 * gatherProgress,
    };
  }

  if (transformFlash > 0) {
    const eruptT = Math.max(0, Math.min(1, 1 - transformFlash / eruptStartFlash));
    const phase: KiAuraTransitionPhase = eruptT < 0.52 ? 'erupt' : 'settle';
    const rampUp = Math.min(1, eruptT / 0.12);
    const decay = Math.pow(Math.max(0, 1 - eruptT), 1.45);
    const pillarIntensity = rampUp * decay;
    const auraOpacity = Math.min(1, 0.78 + eruptT * 1.4);
    const scaleBoost = 1 + 0.48 * Math.pow(1 - eruptT, 2.1);
    const vignetteAlpha = 0.38 * Math.pow(1 - eruptT, 1.55);
    return {
      active: true,
      phase,
      gatherIntensity: 0,
      gatherProgress: 1,
      pillarIntensity,
      auraOpacity,
      scaleBoost,
      vignetteAlpha,
    };
  }

  if (powerTimer > 0 && powerTimer < KI_FADE_TAIL_SEC) {
    const t = Math.max(0, Math.min(1, powerTimer / KI_FADE_TAIL_SEC));
    const smooth = t * t * (3 - 2 * t);
    return {
      active: true,
      phase: 'fade',
      gatherIntensity: 0,
      gatherProgress: 1,
      pillarIntensity: 0,
      auraOpacity: smooth,
      scaleBoost: 0.78 + 0.22 * smooth,
      vignetteAlpha: 0,
    };
  }

  return {
    active: true,
    phase: 'sustain',
    gatherIntensity: 0,
    gatherProgress: 1,
    pillarIntensity: 0,
    auraOpacity: 1,
    scaleBoost: 1,
    vignetteAlpha: 0,
  };
}





