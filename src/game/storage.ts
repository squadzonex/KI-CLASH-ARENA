import { DEFAULT_STUDIO_SETTINGS } from './rules';
import { GifterEntry, LeaderboardEntry, StudioSettings } from './types';

const KEYS = {
  leaderboard: 'ki_clash_leaderboard_v2',
  gifters: 'ki_clash_gifters_v2',
  settings: 'ki_clash_settings_v2',
};

const DEFAULT_LEADERBOARD: LeaderboardEntry[] = [
  { name: 'Kairo', wins: 4 },
  { name: 'Freya', wins: 3 },
  { name: 'Sora', wins: 2 },
  { name: 'Nia', wins: 1 },
];

export function loadLeaderboard(): LeaderboardEntry[] {
  try {
    const raw = window.localStorage.getItem(KEYS.leaderboard);
    if (!raw) return DEFAULT_LEADERBOARD.map((r) => ({ ...r }));
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return DEFAULT_LEADERBOARD.map((r) => ({ ...r }));
    }
    return parsed
      .filter((r) => r && typeof r.name === 'string' && typeof r.wins === 'number')
      .map((r) => ({ name: r.name.slice(0, 12), wins: Math.max(0, Math.round(r.wins)) }));
  } catch {
    return DEFAULT_LEADERBOARD.map((r) => ({ ...r }));
  }
}

export function saveLeaderboard(entries: LeaderboardEntry[]): void {
  try {
    window.localStorage.setItem(KEYS.leaderboard, JSON.stringify(entries.slice(0, 24)));
  } catch {
    // Storage unavailable in restricted browser context
  }
}

export function loadGifters(): GifterEntry[] {
  try {
    const raw = window.localStorage.getItem(KEYS.gifters);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((g) => g && typeof g.name === 'string' && typeof g.coins === 'number')
      .map((g) => ({
        name: g.name.slice(0, 12),
        coins: Math.max(0, Math.round(g.coins)),
        gifts: Math.max(0, Math.round(g.gifts || 1)),
      }));
  } catch {
    return [];
  }
}

export function saveGifters(gifters: GifterEntry[]): void {
  try {
    window.localStorage.setItem(KEYS.gifters, JSON.stringify(gifters.slice(0, 20)));
  } catch {
    // Ignore storage restrictions
  }
}

export function loadStudioSettings(): StudioSettings {
  try {
    const raw = window.localStorage.getItem(KEYS.settings);
    if (!raw) return cloneSettings(DEFAULT_STUDIO_SETTINGS);
    const parsed = JSON.parse(raw) as Partial<StudioSettings>;
    return {
      backgroundMode:
        parsed.backgroundMode === 'chroma' || parsed.backgroundMode === 'transparent'
          ? parsed.backgroundMode
          : 'normal',
      arenaMode:
        parsed.arenaMode === 'canyon' ||
        parsed.arenaMode === 'temple' ||
        parsed.arenaMode === 'cyber' ||
        parsed.arenaMode === 'volcano'
          ? parsed.arenaMode
          : 'auto',
      fpsTarget: parsed.fpsTarget === 30 ? 30 : 60,
      likeGoalTarget:
        typeof parsed.likeGoalTarget === 'number' && parsed.likeGoalTarget >= 10
          ? Math.round(parsed.likeGoalTarget)
          : DEFAULT_STUDIO_SETTINGS.likeGoalTarget,
      showChatFeed:
        typeof parsed.showChatFeed === 'boolean'
          ? parsed.showChatFeed
          : DEFAULT_STUDIO_SETTINGS.showChatFeed,
      bgmEnabled:
        typeof parsed.bgmEnabled === 'boolean'
          ? parsed.bgmEnabled
          : DEFAULT_STUDIO_SETTINGS.bgmEnabled,
      announcerEnabled:
        typeof parsed.announcerEnabled === 'boolean'
          ? parsed.announcerEnabled
          : DEFAULT_STUDIO_SETTINGS.announcerEnabled,
      autoBossRaid:
        typeof parsed.autoBossRaid === 'boolean'
          ? parsed.autoBossRaid
          : DEFAULT_STUDIO_SETTINGS.autoBossRaid,
      defaultP1Name:
        typeof parsed.defaultP1Name === 'string' && parsed.defaultP1Name.trim()
          ? parsed.defaultP1Name.trim().slice(0, 12)
          : DEFAULT_STUDIO_SETTINGS.defaultP1Name,
      defaultP2Name:
        typeof parsed.defaultP2Name === 'string' && parsed.defaultP2Name.trim()
          ? parsed.defaultP2Name.trim().slice(0, 12)
          : DEFAULT_STUDIO_SETTINGS.defaultP2Name,
      giftMappings:
        Array.isArray(parsed.giftMappings) && parsed.giftMappings.length > 0
          ? parsed.giftMappings.map((m) => ({ ...m }))
          : DEFAULT_STUDIO_SETTINGS.giftMappings.map((m) => ({ ...m })),
      activePresetId:
        typeof parsed.activePresetId === 'string'
          ? parsed.activePresetId
          : DEFAULT_STUDIO_SETTINGS.activePresetId,
    };
  } catch {
    return cloneSettings(DEFAULT_STUDIO_SETTINGS);
  }
}

export function saveStudioSettings(settings: StudioSettings): void {
  try {
    window.localStorage.setItem(KEYS.settings, JSON.stringify(settings));
  } catch {
    // Ignore storage restrictions
  }
}

export function clearAllStudioStorage(): void {
  try {
    window.localStorage.removeItem(KEYS.leaderboard);
    window.localStorage.removeItem(KEYS.gifters);
    window.localStorage.removeItem(KEYS.settings);
  } catch {
    // Ignore storage restrictions
  }
}

function cloneSettings(s: StudioSettings): StudioSettings {
  return {
    ...s,
    giftMappings: s.giftMappings.map((m) => ({ ...m })),
  };
}
