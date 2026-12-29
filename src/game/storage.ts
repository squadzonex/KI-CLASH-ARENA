import {
  DEFAULT_STUDIO_SETTINGS,
  sanitizeBossInterval,
  sanitizeFighterMaxHp,
  sanitizeGiftGoalTarget,
} from './rules';
import {
  GifterEntry,
  LeaderboardEntry,
  ReturningViewerProfile,
  StudioSettings,
  ViewerProgressProfile,
} from './types';

const KEYS = {
  leaderboard: 'ki_clash_leaderboard_v2',
  gifters: 'ki_clash_gifters_v2',
  settings: 'ki_clash_settings_v2',
  viewerPoints: 'ki_clash_viewer_points_v1',
  returningViewers: 'ki_clash_returning_viewers_v1',
  viewerProgress: 'ki_clash_viewer_progress_v1',
  survivalBest: 'ki_clash_survival_best_v1',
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
      giftGoalTarget:
        typeof parsed.giftGoalTarget === 'number'
          ? sanitizeGiftGoalTarget(parsed.giftGoalTarget)
          : DEFAULT_STUDIO_SETTINGS.giftGoalTarget,
      showChatFeed:
        typeof parsed.showChatFeed === 'boolean'
          ? parsed.showChatFeed
          : DEFAULT_STUDIO_SETTINGS.showChatFeed,
      showNewViewerGuide:
        typeof parsed.showNewViewerGuide === 'boolean'
          ? parsed.showNewViewerGuide
          : (DEFAULT_STUDIO_SETTINGS.showNewViewerGuide ?? true),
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
      bossAutoInterval:
        typeof parsed.bossAutoInterval === 'number'
          ? sanitizeBossInterval(parsed.bossAutoInterval)
          : DEFAULT_STUDIO_SETTINGS.bossAutoInterval,
      fighterMaxHp:
        typeof parsed.fighterMaxHp === 'number'
          ? sanitizeFighterMaxHp(parsed.fighterMaxHp)
          : DEFAULT_STUDIO_SETTINGS.fighterMaxHp,
      adaptiveQuality:
        typeof parsed.adaptiveQuality === 'boolean'
          ? parsed.adaptiveQuality
          : DEFAULT_STUDIO_SETTINGS.adaptiveQuality,
      autoCrowdEnabled:
        typeof parsed.autoCrowdEnabled === 'boolean'
          ? parsed.autoCrowdEnabled
          : DEFAULT_STUDIO_SETTINGS.autoCrowdEnabled,
      autoPilotTournament:
        typeof parsed.autoPilotTournament === 'boolean'
          ? parsed.autoPilotTournament
          : DEFAULT_STUDIO_SETTINGS.autoPilotTournament,
      autoPilotTournamentSize: parsed.autoPilotTournamentSize === 8 ? 8 : 4,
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

export function loadViewerPoints(): Record<string, number> {
  try {
    const raw = window.localStorage.getItem(KEYS.viewerPoints);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
        out[k.toLowerCase().slice(0, 12)] = Math.round(v);
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function saveViewerPoints(pointsMap: Record<string, number>): void {
  try {
    const entries = Object.entries(pointsMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 80);
    window.localStorage.setItem(KEYS.viewerPoints, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // Ignore storage restrictions
  }
}

export function loadReturningViewers(): Record<string, ReturningViewerProfile> {
  try {
    const raw = window.localStorage.getItem(KEYS.returningViewers);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const out: Record<string, ReturningViewerProfile> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (!v || typeof v !== 'object') continue;
      const rec = v as Partial<ReturningViewerProfile>;
      if (typeof rec.name !== 'string' || !rec.name.trim()) continue;
      const key = k.toLowerCase().slice(0, 12);
      out[key] = {
        name: rec.name.trim().slice(0, 12),
        visits: Math.max(1, Math.round(Number(rec.visits) || 1)),
        lastSeenAt: Math.max(0, Math.round(Number(rec.lastSeenAt) || 0)),
        totalChats: Math.max(1, Math.round(Number(rec.totalChats) || 1)),
      };
    }
    return out;
  } catch {
    return {};
  }
}

export function saveReturningViewers(map: Record<string, ReturningViewerProfile>): void {
  try {
    const entries = Object.entries(map)
      .sort((a, b) => b[1].lastSeenAt - a[1].lastSeenAt)
      .slice(0, 150);
    window.localStorage.setItem(KEYS.returningViewers, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // Ignore storage restrictions
  }
}

export function loadViewerProgress(): Record<string, ViewerProgressProfile> {
  try {
    const raw = window.localStorage.getItem(KEYS.viewerProgress);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const out: Record<string, ViewerProgressProfile> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (!v || typeof v !== 'object') continue;
      const rec = v as Partial<ViewerProgressProfile>;
      if (typeof rec.name !== 'string' || !rec.name.trim()) continue;
      const key = k.toLowerCase().slice(0, 12);
      out[key] = {
        name: rec.name.trim().slice(0, 12),
        xp: Math.max(0, Math.round(Number(rec.xp) || 0)),
        level: Math.max(1, Math.round(Number(rec.level) || 1)),
        winStreak: Math.max(0, Math.round(Number(rec.winStreak) || 0)),
        bestStreak: Math.max(0, Math.round(Number(rec.bestStreak) || 0)),
        totalWins: Math.max(0, Math.round(Number(rec.totalWins) || 0)),
        totalMatches: Math.max(0, Math.round(Number(rec.totalMatches) || 0)),
      };
    }
    return out;
  } catch {
    return {};
  }
}

export function saveViewerProgress(map: Record<string, ViewerProgressProfile>): void {
  try {
    const entries = Object.entries(map)
      .sort((a, b) => b[1].xp - a[1].xp)
      .slice(0, 150);
    window.localStorage.setItem(KEYS.viewerProgress, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // Ignore storage restrictions
  }
}

export function loadSurvivalBestWave(): number {
  try {
    const raw = window.localStorage.getItem(KEYS.survivalBest);
    const n = Math.round(Number(raw) || 0);
    return Number.isFinite(n) && n > 0 ? n : 1;
  } catch {
    return 1;
  }
}

export function saveSurvivalBestWave(wave: number): void {
  try {
    window.localStorage.setItem(KEYS.survivalBest, String(Math.max(1, Math.round(wave))));
  } catch {
    // Ignore storage restrictions
  }
}

export function clearAllStudioStorage(): void {
  try {
    window.localStorage.removeItem(KEYS.leaderboard);
    window.localStorage.removeItem(KEYS.gifters);
    window.localStorage.removeItem(KEYS.settings);
    window.localStorage.removeItem(KEYS.viewerPoints);
    window.localStorage.removeItem(KEYS.returningViewers);
    window.localStorage.removeItem(KEYS.viewerProgress);
    window.localStorage.removeItem(KEYS.survivalBest);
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
