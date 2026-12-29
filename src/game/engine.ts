import { AudioFX } from './audio';
import { renderArena } from './renderer';
import { clearSpriteCaches as clearOffscreenSpriteCaches, prefetchSuperSprites } from './sprites';
import {
  ALL_STYLE_KEYS,
  ARENA_EVENT_META,
  ARENA_META,
  BOSS_ATTACK_META,
  BOSS_PHASE_META,
  BOSS_RAID_CONFIG,
  DEFAULT_NAMES,
  DEFAULT_STUDIO_SETTINGS,
  ELEMENT_PERKS,
  ELEMENTAL_SPELLS,
  FIGHTER_STYLES,
  KI_GATHER_DURATION_SEC,
  KI_TRANSFORM_DURATION_SEC,
  ROUND_MODIFIER_META,
  STUDIO_PRESETS,
  STYLE_DISPLAY_NAMES,
  SUPER_FORMS,
  ULTIMATE_MOVES,
  addChallengerToQueue,
  advanceChatHype,
  advanceFloorDamage,
  advanceGiftGoal,
  advanceLikeGoal,
  advanceTournamentWinner,
  awardViewerPoints,
  buildRoundRecap,
  clampDt,
  clampParticleCount,
  clampRage,
  computeBossPhase,
  computeChampionBounty,
  computeDamage,
  computeHudSignature,
  computeKiAuraTransition,
  computeOptimalDpr,
  computeRoundsUntilBoss,
  computeSurvivalChallengerHp,
  computeSurvivalRecovery,
  computeTimeScale,
  computeViewerLevel,
  computeViewerTitle,
  createTeamChatBurstState,
  createTournamentBracket,
  detectElementalReaction,
  ensureQueueSize,
  evaluateAssistNeed,
  formatTournamentRoundLabel,
  getCurrentTournamentMatch,
  getTopGifters,
  getTopLeaderboard,
  getTopSupporters,
  getUltimatePhaseTimings,
  getViewerProgressOrDefault,
  getViewerRank,
  initBossRaidState,
  isChatMessageClean,
  isFighterEnraged,
  isSpamBlocked,
  isTopGifter,
  parseChatCommand,
  parseIncomingEvent,
  pickAutoCrowdMessage,
  pickHueShiftForViewer,
  pickNextArenaTheme,
  pickNextBossAttack,
  pickNextMeleeAction,
  pickNextRoundModifier,
  pickRandomArenaEvent,
  pickStyleForViewer,
  pickWinningArenaVote,
  pushBeamRatio,
  recordBossRaidDamage,
  recordGifterContribution,
  recordLeaderboardWin,
  recordRoundDamage,
  recordTeamChatBurst,
  recordViewerProgress,
  registerReturningViewer,
  resolveAuraTier,
  resolveBeamWinner,
  resolveChatRaidDamage,
  resolveChatSpamCooldownMs,
  resolveGiftAction,
  resolveGiftRaidDamage,
  sanitizeBossInterval,
  sanitizeFighterMaxHp,
  sanitizeGiftGoalTarget,
  sanitizeViewerName,
  shouldTriggerAutoPilotTournament,
  type TeamChatBurstState,
  type ViewerActionCounts,
} from './rules';
import { resolveSpritePose } from './sprites';
import {
  clearAllStudioStorage,
  loadGifters,
  loadLeaderboard,
  loadReturningViewers,
  loadStudioSettings,
  loadSurvivalBestWave,
  loadViewerPoints,
  loadViewerProgress,
  saveGifters,
  saveLeaderboard,
  saveReturningViewers,
  saveStudioSettings,
  saveSurvivalBestWave,
  saveViewerPoints,
  saveViewerProgress,
} from './storage';
import {
  ArenaEventType,
  ArenaThemeKey,
  ArenaWorld,
  AssistStriker,
  BackgroundMode,
  BossPoseKey,
  ChatHypeState,
  ChatLogItem,
  CommanderWelcome,
  DuelIntroState,
  Fighter,
  FighterSide,
  FighterStyleKey,
  FpsTarget,
  GiftActionKey,
  GiftGoalState,
  GifterEntry,
  HudSnapshot,
  JointPose,
  LeaderboardEntry,
  LikeGoalState,
  MatchMode,
  NotifItem,
  OrbPickup,
  ReturningBannerState,
  ReturningViewerProfile,
  RoundDamageEntry,
  RoundRecapInfo,
  SpotlightState,
  StudioSettings,
  SurvivalState,
  TagTeamSlot,
  TagTeamState,
  TeamVotes,
  TournamentMatch,
  TournamentSize,
  TournamentState,
  ViewerProgressProfile,
} from './types';

function makeDefaultPose(): JointPose {
  return {
    lShoulder: 0.52,
    lElbow: 1.0,
    rShoulder: -0.4,
    rElbow: 0.85,
    lHip: 0.34,
    lKnee: -0.46,
    rHip: -0.42,
    rKnee: -0.42,
  };
}

function makeFighter(
  side: FighterSide,
  name: string,
  wins: number,
  styleKey: FighterStyleKey,
  w: number,
  floorY: number,
  maxHp = 1000,
): Fighter {
  const safeMaxHp = sanitizeFighterMaxHp(maxHp);
  const isLeft = side === 'p1';
  const x = isLeft ? w * 0.26 : w * 0.74;
  return {
    side,
    name,
    wins,
    style: FIGHTER_STYLES[styleKey],
    x,
    y: floorY,
    targetY: floorY,
    vx: 0,
    vy: 0,
    facing: isLeft ? 1 : -1,
    hp: safeMaxHp,
    maxHp: safeMaxHp,
    displayHp: safeMaxHp,
    rage: 0,
    powerTimer: 0,
    transformFlash: 0,
    transformDuration: KI_TRANSFORM_DURATION_SEC,
    powerBurstPending: false,
    elementalAffliction: null,
    comboCount: 0,
    comboTimer: 0,
    auraScale: 0.65,
    auraPhase: Math.random() * Math.PI * 2,
    ringCd: 0.45,
    hitFlash: 0,
    vanishFlash: 0,
    squashX: 1,
    squashY: 1,
    torsoTilt: 0.08,
    headTilt: 0,
    bounce: Math.random() * Math.PI * 2,
    isAirborne: false,
    joints: makeDefaultPose(),
    beltTail: Array.from({ length: 6 }, () => ({ x, y: floorY - 34 })),
    scarf: Array.from({ length: 8 }, () => ({ x, y: floorY - 88 })),
    action: null,
    burnTimer: 0,
    burnTickCd: 0,
    burnAttackerSide: null,
    chillTimer: 0,
    shockTimer: 0,
    state: 'idle',
    stateTimer: 0,
    aiCd: 0.32 + Math.random() * 0.25,
  };
}

export class KiClashEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private dpr = 1;
  private onHudUpdate: (snap: HudSnapshot) => void;
  private onSettingsUpdate: (settings: StudioSettings) => void;
  private world: ArenaWorld;
  private rafId: number | null = null;
  private backgroundPaused = false;
  private lastTs = 0;
  private frameAccum = 0;
  private hudTimer = 0;
  private orbDropTimer = 11;
  private arenaEventTimer = 15;
  private lastArenaEvent: ArenaEventType | null = null;
  private meteorIdCounter = 1;
  private orbIdCounter = 1;
  private notifIdCounter = 1;
  private chatIdCounter = 1;
  private spotlightIdCounter = 1;
  private welcomeIdCounter = 1;
  private returningIdCounter = 1;
  private lastChatActionAt: Record<string, number> = {};
  private viewerTeams = new Map<string, FighterSide>();
  private viewerStyles = new Map<string, FighterStyleKey>();
  private viewerHueShifts = new Map<string, number>();
  private claimedSides = new Set<FighterSide>();
  private viewerCommandCounts = new Map<string, number>();
  private roundsPlayed = 0;
  private raidAutoAttackCd = 0.85;
  private raidNextActor: FighterSide = 'p1';
  private bossWalkTimer = 0.8;
  private bossStepDustCd = 0;
  private strikeAlt: Record<FighterSide, number> = { p1: 0, p2: 0 };

  private settings: StudioSettings;
  private queue: string[] = ['Sora', 'Ruby', 'Zane', 'Nia', 'Leo', 'Hana'];
  private leaderboard: LeaderboardEntry[];
  private gifters: GifterEntry[];
  private viewerPoints: Record<string, number> = {};
  private returningViewers: Record<string, ReturningViewerProfile> = {};
  private viewerProgress: Record<string, ViewerProgressProfile> = {};
  private lastProgressSaveAt = 0;
  private matchMode: MatchMode = '1v1';
  private survival: SurvivalState | null = null;
  private survivalBestWave = 1;
  private tagTeam: TagTeamState | null = null;
  private realJoinedCount = 0;
  private seenThisSession: Set<string> = new Set();
  private sessionChatCounts: Record<string, { name: string; count: number }> = {};
  private tournament: TournamentState | null = null;
  private votes: TeamVotes = { p1: 0, p2: 0 };
  private likeGoal: LikeGoalState;
  private giftGoal: GiftGoalState;
  private chatHype: ChatHypeState = { current: 0, target: 8, burstsTriggered: 0 };
  private spotlight: SpotlightState | null = null;
  private commanderWelcome: CommanderWelcome | null = null;
  private returningBanner: ReturningBannerState | null = null;
  private recentChallenge: { challenger: string; target: string; element?: FighterStyleKey; time: number } | null = null;
  private challengeExpireTimer = 0;
  private elementalReactionBanner: { id: number; name: string; label: string; color: string; desc: string; user?: string; timer: number } | null = null;
  private notifs: NotifItem[] = [];
  private chatLogs: ChatLogItem[] = [];
  private timers: number[] = [];
  private lastHudSignature = '';
  private avgFrameMs = 16.6;
  private pendingLikeCount = 0;
  private pendingLikeUser = '';
  private likeFlushTimer: number | null = null;
  private roundFighterDamage: { p1: number; p2: number } = { p1: 0, p2: 0 };
  private roundViewerDamage: Record<string, RoundDamageEntry> = {};
  private roundGifters: GifterEntry[] = [];
  private roundRecap: RoundRecapInfo | null = null;
  private desperatePromptSent = false;
  private lastRealInteractionAt: number = Date.now();
  private autoCrowdTimer = 3.5;
  private autoCrowdIdleActive = false;
  private arenaVotes: Partial<Record<ArenaThemeKey, number>> = {};
  private teamBurstState: TeamChatBurstState = createTeamChatBurstState();
  private viewerActionCounts: Map<string, ViewerActionCounts> = new Map();
  private viewerLastChatAt: Map<string, number> = new Map();
  private viewerLastCmdKind: Map<string, string> = new Map();
  private roundChatCounts: Record<string, { name: string; count: number }> = {};
  private lastElementBySide: Partial<Record<FighterSide, FighterStyleKey>> = {};

  constructor(
    canvas: HTMLCanvasElement,
    onHudUpdate: (snap: HudSnapshot) => void,
    onSettingsUpdate: (settings: StudioSettings) => void,
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Canvas 2D context unavailable');
    }
    this.ctx = context;
    this.onHudUpdate = onHudUpdate;
    this.onSettingsUpdate = onSettingsUpdate;

    this.settings = loadStudioSettings();
    AudioFX.setBgmEnabled(this.settings.bgmEnabled);
    AudioFX.setAnnouncerEnabled(this.settings.announcerEnabled);
    this.leaderboard = loadLeaderboard();
    this.gifters = loadGifters();
    this.viewerPoints = loadViewerPoints();
    this.returningViewers = loadReturningViewers();
    this.viewerProgress = loadViewerProgress();
    this.survivalBestWave = loadSurvivalBestWave();
    this.likeGoal = { current: 0, target: this.settings.likeGoalTarget, combosTriggered: 0 };
    this.giftGoal = {
      current: 0,
      target: sanitizeGiftGoalTarget(this.settings.giftGoalTarget || 200),
      milestonesTriggered: 0,
    };

    const w = 360;
    const h = 640;
    const floorY = h * 0.855;
    const initialArena = this.settings.arenaMode === 'auto' ? 'canyon' : this.settings.arenaMode;

    this.world = {
      w,
      h,
      floorY,
      backgroundMode: this.settings.backgroundMode,
      arenaTheme: initialArena,
      floorDamage: 0,
      koSlowMoTimer: 0,
      koZoomFocusX: w * 0.5,
      koZoomFocusY: floorY - 64,
      mangaSlashFlash: 0,
      mangaSlashAngle: -0.45,
      time: 0,
      hitstop: 0,
      impactFlash: 0,
      impactFlashInvert: false,
      speedLineAlpha: 0,
      camera: {
        x: w * 0.5,
        y: h * 0.5,
        zoom: 1,
        targetX: w * 0.5,
        targetY: h * 0.5,
        targetZoom: 1,
        trauma: 0,
        shakeX: 0,
        shakeY: 0,
      },
      p1: makeFighter('p1', this.settings.defaultP1Name || 'Kairo', 0, 'solar', w, floorY, this.settings.fighterMaxHp),
      p2: makeFighter('p2', this.settings.defaultP2Name || 'Freya', 3, 'emerald', w, floorY, this.settings.fighterMaxHp),
      afterimages: [],
      smearArcs: [],
      impactStars: [],
      kiOrbs: [],
      orbPickups: [],
      sparks: [],
      dustClouds: [],
      shockRings: [],
      lightningArcs: [],
      rocks: [],
      craters: [],
      floatTexts: [],
      meteors: [],
      roundModifier: 'normal',
      arenaEvent: null,
      assistStrikers: [],
      transformSeq: null,
      beamClash: null,
      ultimateSeq: null,
      flurryClash: null,
      bossRaid: null,
      koBanner: null,
      duelIntro: null,
    };

    this.syncFighterProgress(this.world.p1);
    this.syncFighterProgress(this.world.p2);
    this.resize(360, 640);
    this.onSettingsUpdate(this.cloneSettings());
    this.pushNotif(`${this.world.p1.name} vs ${this.world.p2.name}!`, '#334155');
    this.triggerDuelIntro('1v1 DUEL', `${this.world.p1.name} VS ${this.world.p2.name}`);
  }

  private cloneSettings(): StudioSettings {
    return {
      ...this.settings,
      giftMappings: this.settings.giftMappings.map((m) => ({ ...m })),
    };
  }

  public getSettings(): StudioSettings {
    return this.cloneSettings();
  }

  public start(): void {
    if (this.rafId !== null || this.backgroundPaused) return;
    this.lastTs = 0;
    this.frameAccum = 0;
    const tick = (ts: number) => {
      if (this.backgroundPaused) {
        this.rafId = null;
        return;
      }
      if (!this.lastTs) this.lastTs = ts;
      const rawDt = (ts - this.lastTs) / 1000;
      this.lastTs = ts;

      // Real FPS limiter (30fps or 60fps for TikTok Live Studio CPU stability)
      const minStep = this.settings.fpsTarget === 30 ? 1 / 30 : 0;
      this.frameAccum += rawDt;
      if (minStep > 0 && this.frameAccum < minStep * 0.92) {
        this.rafId = requestAnimationFrame(tick);
        return;
      }
      const dt = clampDt(this.frameAccum);
      const stepMs = this.frameAccum * 1000;
      this.avgFrameMs = this.avgFrameMs * 0.9 + Math.min(80, Math.max(4, stepMs)) * 0.1;
      this.frameAccum = 0;

      try {
        this.update(dt);
        this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        renderArena(this.ctx, this.world);
      } catch (err) {
        console.error('Arena frame error:', err);
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public setBackgroundPaused(paused: boolean): void {
    if (this.backgroundPaused === paused) return;
    this.backgroundPaused = paused;
    if (paused) {
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      AudioFX.suspendForBackground();
    } else {
      AudioFX.resumeFromBackground();
      this.lastTs = 0;
      this.frameAccum = 0;
      this.start();
    }
  }

  private isMobileViewport(): boolean {
    if (typeof window === 'undefined') return false;
    return (
      window.innerWidth <= 540 ||
      this.world.w <= 480 ||
      (typeof window.matchMedia === 'function' &&
        window.matchMedia('(pointer: coarse)').matches)
    );
  }

  private getParticleScale(): number {
    const mobile = this.isMobileViewport();
    const stressed = this.settings.adaptiveQuality && this.avgFrameMs > 20;
    if (mobile) return stressed ? 0.45 : 0.78;
    return stressed ? 0.55 : 1;
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.likeFlushTimer !== null) {
      window.clearTimeout(this.likeFlushTimer);
      this.likeFlushTimer = null;
    }
    this.pendingLikeCount = 0;
    for (const id of this.timers) {
      window.clearTimeout(id);
    }
    this.timers = [];
  }

  public resize(width: number, height: number): void {
    const isMobile =
      width <= 480 ||
      (typeof window !== 'undefined' &&
        (window.innerWidth <= 540 ||
          (typeof window.matchMedia === 'function' &&
            window.matchMedia('(pointer: coarse)').matches)));
    const dpr = computeOptimalDpr(
      typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
      isMobile,
      this.settings.adaptiveQuality,
      this.avgFrameMs,
    );
    this.dpr = dpr;
    const w = Math.max(240, width);
    const h = Math.max(360, height);
    const prevFloorY = this.world.floorY;
    const newFloorY = h * 0.855;

    this.world.w = w;
    this.world.h = h;
    this.world.floorY = newFloorY;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const dy = newFloorY - prevFloorY;
    for (const f of [this.world.p1, this.world.p2]) {
      f.y = Math.min(newFloorY, f.y + dy);
      f.targetY = Math.min(newFloorY, f.targetY + dy);
      f.x = Math.max(46, Math.min(w - 46, f.x));
    }
    if (this.world.bossRaid) {
      this.world.bossRaid.x = w * 0.72;
      this.world.bossRaid.y = newFloorY;
    }
    this.world.camera.x = w * 0.5;
    this.world.camera.y = h * 0.5;
    this.world.camera.targetX = w * 0.5;
    this.world.camera.targetY = h * 0.5;
  }

  public updateSettings(patch: Partial<StudioSettings>, persist = true): void {
    const nextPatch: Partial<StudioSettings> = { ...patch };
    if (nextPatch.bossAutoInterval !== undefined) {
      nextPatch.bossAutoInterval = sanitizeBossInterval(nextPatch.bossAutoInterval);
    }
    if (nextPatch.fighterMaxHp !== undefined) {
      nextPatch.fighterMaxHp = sanitizeFighterMaxHp(nextPatch.fighterMaxHp);
    }
    if (nextPatch.giftGoalTarget !== undefined) {
      nextPatch.giftGoalTarget = sanitizeGiftGoalTarget(nextPatch.giftGoalTarget);
    }
    this.settings = {
      ...this.settings,
      ...nextPatch,
      giftMappings: nextPatch.giftMappings
        ? nextPatch.giftMappings.map((m) => ({ ...m }))
        : this.settings.giftMappings.map((m) => ({ ...m })),
    };
    this.world.backgroundMode = this.settings.backgroundMode;
    AudioFX.setBgmEnabled(this.settings.bgmEnabled);
    AudioFX.setAnnouncerEnabled(this.settings.announcerEnabled);
    if (nextPatch.fighterMaxHp !== undefined) {
      const targetMax = sanitizeFighterMaxHp(this.settings.fighterMaxHp);
      for (const f of [this.world.p1, this.world.p2]) {
        const ratio = f.maxHp > 0 ? f.hp / f.maxHp : 1;
        f.maxHp = targetMax;
        if (f.state !== 'ko') {
          f.hp = Math.max(1, Math.min(targetMax, Math.round(targetMax * ratio)));
          f.displayHp = f.hp;
        }
      }
      this.pushNotif(`HP Petarung: ${targetMax.toLocaleString()} HP`, '#0284c7');
    }
    if (nextPatch.bossAutoInterval !== undefined) {
      this.pushNotif(`Interval Boss: Tiap ${this.settings.bossAutoInterval} Ronde`, '#e11d48');
    }
    if (patch.arenaMode && patch.arenaMode !== 'auto' && patch.arenaMode !== this.world.arenaTheme) {
      this.world.arenaTheme = patch.arenaMode;
      this.world.craters = [];
      this.world.floorDamage = 0;
      this.pushNotif(`ARENA: ${ARENA_META[patch.arenaMode].name.toUpperCase()}!`, '#0284c7');
    }
    this.likeGoal = {
      ...this.likeGoal,
      target: Math.max(10, Math.round(this.settings.likeGoalTarget || 100)),
    };
    this.giftGoal = {
      ...this.giftGoal,
      target: sanitizeGiftGoalTarget(this.settings.giftGoalTarget || 200),
    };
    if (persist) {
      saveStudioSettings(this.settings);
    }
    this.onSettingsUpdate(this.cloneSettings());
    this.emitHud();
  }

  public setBackgroundMode(mode: BackgroundMode, persist = true): void {
    this.updateSettings({ backgroundMode: mode }, persist);
  }

  public setFpsTarget(fps: FpsTarget, persist = true): void {
    this.updateSettings({ fpsTarget: fps }, persist);
  }

  public applyPreset(presetId: string): void {
    const preset = STUDIO_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    this.updateSettings({
      activePresetId: preset.id,
      likeGoalTarget: preset.likeGoalTarget,
      fpsTarget: preset.fpsTarget,
      defaultP1Name: preset.defaultP1Name,
      defaultP2Name: preset.defaultP2Name,
      giftMappings: preset.giftMappings.map((m) => ({ ...m })),
    });
    this.world.p1.name = preset.defaultP1Name;
    this.world.p2.name = preset.defaultP2Name;
    this.likeGoal = { current: 0, target: preset.likeGoalTarget, combosTriggered: this.likeGoal.combosTriggered };
    this.pushNotif(`Preset: ${preset.name}`, '#0284c7');
    this.emitHud();
  }

  public clearSavedData(): void {
    clearAllStudioStorage();
    this.settings = {
      ...DEFAULT_STUDIO_SETTINGS,
      giftMappings: DEFAULT_STUDIO_SETTINGS.giftMappings.map((m) => ({ ...m })),
    };
    AudioFX.setBgmEnabled(this.settings.bgmEnabled);
    this.leaderboard = loadLeaderboard();
    this.gifters = [];
    this.viewerPoints = {};
    this.returningViewers = {};
    this.viewerProgress = {};
    this.survivalBestWave = 1;
    this.matchMode = '1v1';
    this.survival = null;
    this.tagTeam = null;
    this.realJoinedCount = 0;
    this.seenThisSession.clear();
    this.sessionChatCounts = {};
    this.returningBanner = null;
    this.tournament = null;
    this.votes = { p1: 0, p2: 0 };
    this.likeGoal = { current: 0, target: this.settings.likeGoalTarget, combosTriggered: 0 };
    this.world.backgroundMode = this.settings.backgroundMode;
    this.world.arenaTheme = this.settings.arenaMode === 'auto' ? 'canyon' : this.settings.arenaMode;
    this.world.floorDamage = 0;
    this.world.koSlowMoTimer = 0;
    this.world.mangaSlashFlash = 0;
    this.world.craters = [];
    this.world.duelIntro = null;
    this.syncFighterProgress(this.world.p1);
    this.syncFighterProgress(this.world.p2);
    this.onSettingsUpdate(this.cloneSettings());
    this.pushNotif('Data & setting direset', '#475569');
    this.emitHud();
  }

  private syncFighterProgress(f: Fighter): void {
    const prof = getViewerProgressOrDefault(this.viewerProgress, f.name);
    f.level = prof.level;
    f.winStreak = prof.winStreak;
    f.auraTier = resolveAuraTier(prof.level, prof.winStreak);
  }

  private awardViewerProgressEvent(
    rawName: string,
    event: 'chat' | 'assist' | 'win' | 'loss',
    saveImmediate = false,
  ): void {
    const res = recordViewerProgress(this.viewerProgress, rawName, event);
    this.viewerProgress = res.next;
    const now = Date.now();
    if (saveImmediate || now - this.lastProgressSaveAt > 2500) {
      saveViewerProgress(this.viewerProgress);
      this.lastProgressSaveAt = now;
    }
    if (res.leveledUp && res.profile.level >= 2) {
      const tier = resolveAuraTier(res.profile.level, res.profile.winStreak);
      const auraTag = tier !== 'none' ? ` · Aura ${tier.toUpperCase()}` : '';
      this.pushNotif(`${res.profile.name} naik ke LV.${res.profile.level}!${auraTag}`, '#6366f1');
    }
    const targetKey = res.profile.name.toLowerCase();
    for (const f of [this.world.p1, this.world.p2]) {
      if (f.name.toLowerCase() === targetKey) {
        this.syncFighterProgress(f);
      }
    }
  }

  private triggerDuelIntro(modeLabel: string, subLabel: string): void {
    const { p1, p2 } = this.world;
    this.syncFighterProgress(p1);
    this.syncFighterProgress(p2);
    this.world.duelIntro = {
      active: true,
      p1Name: p1.name,
      p2Name: p2.name,
      p1Style: p1.style.key,
      p2Style: p2.style.key,
      p1Level: p1.level || 1,
      p2Level: p2.level || 1,
      p1Streak: p1.winStreak || 0,
      p2Streak: p2.winStreak || 0,
      modeLabel,
      subLabel,
      timer: 1.35,
      maxTimer: 1.35,
    };
    AudioFX.announcerGong();
    this.emitHud();
  }

  private addViewerScore(rawName: string, pts: number): void {
    const next = awardViewerPoints(this.viewerPoints, rawName, pts);
    if (next !== this.viewerPoints) {
      this.viewerPoints = next;
      saveViewerPoints(this.viewerPoints);
    }
  }

  private getRankForName(rawName: string) {
    const key = sanitizeViewerName(rawName, 12).toLowerCase();
    const pts = key ? this.viewerPoints[key] || 0 : 0;
    return getViewerRank(pts);
  }

  public unlockAudio(): void {
    AudioFX.unlock();
  }

  public handleCanvasTap(_relX: number): void {
    // TikTok LIVE games only support viewer chat/gift/like commands — tapping only unlocks host audio.
    AudioFX.unlock();
  }

  public toggleMute(): boolean {
    AudioFX.unlock();
    AudioFX.setMuted(!AudioFX.muted);
    return AudioFX.muted;
  }

  public isMuted(): boolean {
    return AudioFX.muted;
  }

  private getActiveUsedStyles(): FighterStyleKey[] {
    return [
      this.world.p1.style.key,
      this.world.p2.style.key,
      ...Array.from(this.viewerStyles.values()),
    ];
  }

  public joinViewer(rawName?: string, preferredSide?: FighterSide | 'auto', preferredElement?: FighterStyleKey): void {
    AudioFX.unlock();
    this.lastRealInteractionAt = Date.now();
    this.autoCrowdIdleActive = false;
    const fallback = DEFAULT_NAMES[Math.floor(Math.random() * DEFAULT_NAMES.length)];
    const candidate = rawName && rawName.trim() ? rawName : fallback;
    const result = addChallengerToQueue(this.queue, candidate);
    if (!result.added) return;

    const userKey = result.added.toLowerCase();
    if (preferredElement) {
      this.viewerStyles.set(userKey, preferredElement);
    }
    const assignedSide: FighterSide =
      preferredSide === 'p1' || preferredSide === 'p2'
        ? preferredSide
        : this.viewerTeams.get(userKey) ||
          (!this.claimedSides.has('p1')
            ? 'p1'
            : !this.claimedSides.has('p2')
              ? 'p2'
              : this.votes.p1 <= this.votes.p2
                ? 'p1'
                : 'p2');
    this.viewerTeams.set(userKey, assignedSide);

    const fighter = assignedSide === 'p1' ? this.world.p1 : this.world.p2;
    const otherFighter = assignedSide === 'p1' ? this.world.p2 : this.world.p1;

    const prevAssigned = this.viewerStyles.get(userKey);
    const assignedStyle: FighterStyleKey =
      preferredElement ||
      (prevAssigned && prevAssigned !== otherFighter.style.key
        ? prevAssigned
        : pickStyleForViewer(result.added, otherFighter.style.key, this.getActiveUsedStyles()));
    this.viewerStyles.set(userKey, assignedStyle);

    const hueShift =
      this.viewerHueShifts.get(userKey) ??
      pickHueShiftForViewer(result.added, this.viewerStyles.size);
    this.viewerHueShifts.set(userKey, hueShift);

    const tookRingSlot = !this.claimedSides.has(assignedSide) || fighter.name.toLowerCase() === userKey;
    if (tookRingSlot) {
      this.claimedSides.add(assignedSide);
      fighter.name = result.added;
      fighter.style = FIGHTER_STYLES[assignedStyle];
      fighter.transformFlash = 0.32;
      fighter.hueShift = hueShift;
      this.syncFighterProgress(fighter);
      // Only keep in queue if not immediately stepping into the ring
      this.queue = ensureQueueSize(result.queue.slice(1), 6);
    } else {
      this.queue = result.queue;
    }

    this.realJoinedCount += 1;

    this.spawnSparks(fighter.x, fighter.y - 68, fighter.style.spark, 14, 175, true);
    this.spawnShockRing(fighter.x, this.world.floorY, fighter.style.spark, 58, 16, 2.8);
    this.addFloatText(
      fighter.x,
      fighter.y - 238,
      `${STYLE_DISPLAY_NAMES[assignedStyle].toUpperCase()} · ${result.added.toUpperCase()}!`,
      fighter.style.spark,
      15,
    );
    this.gainRage(fighter, 14, result.added);

    const prevCmds = this.viewerCommandCounts.get(userKey) || 0;
    this.showCommanderWelcome(result.added, assignedSide, fighter.name, assignedStyle, prevCmds);

    // Automatic Spotlight if top gifter rejoins!
    const top = getTopGifters(this.gifters, 1)[0];
    if (top && top.name.toLowerCase() === userKey && top.coins >= 30) {
      this.showSpotlight(top.name, top.coins, 'TOP GIFTER MASUK!');
    }

    this.pushNotif(
      `${result.added} (${STYLE_DISPLAY_NAMES[assignedStyle]}) gabung!`,
      assignedSide === 'p1' ? '#ea580c' : '#0284c7',
    );

    if (
      shouldTriggerAutoPilotTournament({
        autoPilot: this.settings.autoPilotTournament,
        targetSize: this.settings.autoPilotTournamentSize,
        queueLength: this.queue.length,
        realJoinedCount: this.realJoinedCount,
        tournamentActive: Boolean(this.tournament?.active),
        bossActive: Boolean(this.world.bossRaid?.active),
        matchMode: this.matchMode,
      })
    ) {
      this.pushNotif(
        `AUTO-PILOT: Antrean penuh! Turnamen ${this.settings.autoPilotTournamentSize}P dimulai!`,
        '#f59e0b',
      );
      this.startTournament(this.settings.autoPilotTournamentSize);
      return;
    }
    this.emitHud();
  }

  public castVote(side: FighterSide, user?: string): void {
    this.votes = {
      ...this.votes,
      [side]: this.votes[side] + 1,
    };
    const fighter = side === 'p1' ? this.world.p1 : this.world.p2;
    this.spawnSparks(fighter.x, fighter.y - 68, fighter.style.spark, 4, 95, true);
    this.gainRage(fighter, 5, user || 'VOTE');
    if (this.world.beamClash && this.world.beamClash.phase === 'firing') {
      this.world.beamClash.ratio = pushBeamRatio(this.world.beamClash.ratio, side, 0.055);
      this.spawnSparks(fighter.x + fighter.facing * 44, this.world.floorY - 72, fighter.style.spark, 8, 190, true);
      this.addFloatText(fighter.x, fighter.y - 224, '+DORONG!', fighter.style.spark, 15);
    }
    if (user) {
      this.pushNotif(`${user} vote ${fighter.name}!`, side === 'p1' ? '#c2410c' : '#0369a1');
    }
    this.emitHud();
  }

  public resetVotes(): void {
    this.votes = { p1: 0, p2: 0 };
    this.emitHud();
  }

  public addLikes(count: number, user?: string): void {
    AudioFX.unlock();
    const res = advanceLikeGoal(this.likeGoal, count);
    this.likeGoal = res.next;
    if (res.triggered) {
      if (this.world.bossRaid && this.world.bossRaid.active && this.world.bossRaid.hp > 0) {
        this.pushNotif(`LIKE GOAL ${res.next.target}! SERANGAN CO-OP!`, '#e11d48');
        this.attackBossRaid(user || 'LIKE SQUAD', 360, 'ultimate');
      } else {
        const side: FighterSide =
          this.votes.p1 > this.votes.p2
            ? 'p1'
            : this.votes.p2 > this.votes.p1
              ? 'p2'
              : Math.random() < 0.5
                ? 'p1'
                : 'p2';
        this.pushNotif(`LIKE GOAL ${res.next.target}! BONUS COMBO!`, '#e11d48');
        this.triggerPowerUp(side, 'LIKE BONUS');
        if (!this.world.beamClash && !this.world.ultimateSeq) {
          this.triggerMidAirFlurry('LIKE COMBO');
        }
      }
    } else if (user) {
      this.pushNotif(`${user} +${count} Likes`, '#be123c');
    }
    this.emitHud();
  }

  public handleGiftByName(rawGift: string, user?: string, customCoins?: number, forcedTarget?: FighterSide): void {
    AudioFX.unlock();
    this.lastRealInteractionAt = Date.now();
    this.autoCrowdIdleActive = false;
    const cleanUser = (user || 'Penonton').trim().slice(0, 12) || 'Penonton';
    const resolved = resolveGiftAction(this.settings.giftMappings, rawGift);
    if (!resolved) {
      this.pushNotif(`${cleanUser}: gift "${rawGift}"`, '#334155');
      return;
    }

    const coins = typeof customCoins === 'number' && customCoins > 0 ? customCoins : resolved.coins;
    this.gifters = recordGifterContribution(this.gifters, cleanUser, coins);
    this.roundGifters = recordGifterContribution(this.roundGifters, cleanUser, coins);
    saveGifters(this.gifters);
    this.addViewerScore(cleanUser, coins >= 100 ? 6 : 3);

    const adv = advanceGiftGoal(this.giftGoal, coins);
    this.giftGoal = adv.next;
    if (adv.triggered) {
      this.triggerGiftGoalMilestone();
    }

    if (this.world.bossRaid && this.world.bossRaid.active && this.world.bossRaid.hp > 0) {
      const raidDmg = resolveGiftRaidDamage(coins);
      this.attackBossRaid(cleanUser, raidDmg, 'ultimate');
      this.pushNotif(`${cleanUser}: Gift -${raidDmg} DMG ke Boss!`, '#f59e0b');
      this.emitHud();
      return;
    }

    if (isTopGifter(this.gifters, cleanUser, coins)) {
      this.showSpotlight(cleanUser, coins, `${resolved.label.toUpperCase()}!`);
    }

    const side: FighterSide =
      forcedTarget ||
      (resolved.target === 'auto'
        ? this.world.p2.name.toLowerCase() === cleanUser.toLowerCase()
          ? 'p2'
          : Math.random() < 0.5
            ? 'p1'
            : 'p2'
        : resolved.target);

    this.dispatchGiftAction(resolved.action, side, cleanUser);
    this.emitHud();
  }

  public triggerGiftGoalMilestone(): void {
    AudioFX.unlock();
    AudioFX.winFanfare();
    this.addTrauma(0.65);
    if (this.world.bossRaid && this.world.bossRaid.active && this.world.bossRaid.hp > 0) {
      this.attackBossRaid('Target Gift', 500, 'ultimate');
      this.pushNotif('TARGET GIFT TERCAPAI! +500 DMG KE BOSS!', '#facc15');
    } else {
      const roll = Math.random() < 0.5 ? 'orb_rain' : 'ki_surge';
      this.triggerArenaEvent(roll);
      this.gainRage(this.world.p1, 35, 'Gift Goal');
      this.gainRage(this.world.p2, 35, 'Gift Goal');
      this.pushNotif('TARGET GIFT TERCAPAI! BADAI ARENA & +35 RAGE!', '#facc15');
    }
    this.spawnShockRing(this.world.w * 0.5, this.world.floorY - 90, '#facc15', 130, 130, 5);
    this.addFloatText(this.world.w * 0.5, this.world.floorY - 210, 'GIFT GOAL REACHED!', '#facc15', 20);
    this.emitHud();
  }

  public triggerAssistStrike(side: FighterSide, supporter = 'Penonton'): void {
    if (this.world.koBanner) return;
    AudioFX.unlock();
    const cleanUser = sanitizeViewerName(supporter, 12) || 'Penonton';
    const target = side === 'p1' ? this.world.p1 : this.world.p2;
    const opp = side === 'p1' ? this.world.p2 : this.world.p1;
    if (target.state === 'ko') return;

    const need = evaluateAssistNeed(target.hp, target.maxHp, opp.hp, opp.maxHp);
    target.hp = Math.min(target.maxHp, target.hp + need.healAmount);
    target.displayHp = target.hp;
    this.gainRage(target, need.rageBonus, cleanUser);

    const supporterStyleKey =
      this.viewerStyles.get(cleanUser.toLowerCase()) ||
      (side === 'p1' ? 'solar' : 'emerald');
    const supporterStyle = FIGHTER_STYLES[supporterStyleKey];
    const facing: 1 | -1 = target.facing;
    const startX = facing === 1 ? Math.max(-40, target.x - 140) : Math.min(this.world.w + 40, target.x + 140);

    const striker: AssistStriker = {
      id: Date.now() + Math.random(),
      x: startX,
      y: this.world.floorY,
      targetX: target.x + facing * 36,
      side,
      supporter: cleanUser,
      style: supporterStyle,
      facing,
      timer: 0.9,
      maxTimer: 0.9,
      slashDone: false,
    };
    this.world.assistStrikers.push(striker);

    this.spawnShockRing(target.x, target.y - 42, supporterStyle.spark, 70, 70, 3.2);
    this.spawnSparks(target.x, target.y - 42, supporterStyle.spark, 14, 210, true);
    this.addFloatText(target.x, target.y - 120, `ASSIST ${cleanUser}! +${need.healAmount} HP`, '#38bdf8', 15);
    this.pushNotif(`BANTUAN ASSIST! ${cleanUser} bela ${target.name}!`, '#0284c7');
    this.addViewerScore(cleanUser, need.urgent ? 8 : 4);
    this.roundViewerDamage = recordRoundDamage(this.roundViewerDamage, cleanUser, need.damageAmount, side);
    AudioFX.vanish();
    AudioFX.finisherSlash();
    this.emitHud();
  }

  private dispatchGiftAction(action: GiftActionKey, side: FighterSide, sender: string): void {
    switch (action) {
      case 'heal':
        this.triggerHeal(side, sender);
        break;
      case 'assist':
        this.triggerAssistStrike(side, sender);
        break;
      case 'powerup':
        this.triggerPowerUp(side, sender);
        break;
      case 'rush':
        this.triggerRushCombo(side, sender);
        break;
      case 'vanish':
        this.triggerInstantVanish(side, sender);
        break;
      case 'barrage':
        this.triggerKiBarrage(side, sender);
        break;
      case 'flurry':
        this.triggerMidAirFlurry(sender);
        break;
      case 'ultimate':
        this.triggerUltimate(side, sender);
        break;
      case 'clash':
        this.startBeamClash(sender);
        break;
    }
  }

  public simulateTopGifter(name: string, coins: number): void {
    AudioFX.unlock();
    this.gifters = recordGifterContribution(this.gifters, name, coins);
    saveGifters(this.gifters);
    this.showSpotlight(name, coins, 'TOP GIFTER MASUK!');
    this.triggerPowerUp('p1', name);
    this.emitHud();
  }

  public simulateChat(user: string, text: string): void {
    AudioFX.unlock();
    this.handleChatMessage(user, text);
  }

  public spawnArenaOrb(forcedKind?: 'senzu' | 'rage' | 'ki', maxAllowed = 2): void {
    if (this.world.koBanner) return;
    if (this.world.orbPickups.length >= maxAllowed) return;
    const roll = Math.random();
    const kind: OrbPickup['kind'] =
      forcedKind ?? (roll < 0.42 ? 'senzu' : roll < 0.78 ? 'rage' : 'ki');
    const x = this.world.w * (0.2 + Math.random() * 0.6);
    const y = this.world.floorY - 38;
    this.world.orbPickups.push({
      id: this.orbIdCounter++,
      x,
      y,
      vy: 0,
      kind,
      life: 9.5,
      maxLife: 9.5,
      bobPhase: Math.random() * Math.PI * 2,
    });
    this.spawnShockRing(x, y, kind === 'senzu' ? '#34d399' : kind === 'rage' ? '#fb7185' : '#facc15', 34, 16, 2.4);
  }

  public triggerArenaEvent(forcedType?: ArenaEventType): void {
    AudioFX.unlock();
    if (this.world.koBanner) return;
    const type = forcedType ?? pickRandomArenaEvent(this.lastArenaEvent);
    this.lastArenaEvent = type;
    const meta = ARENA_EVENT_META[type];
    this.world.arenaEvent = {
      type,
      label: meta.label,
      accentColor: meta.accentColor,
      timer: meta.duration,
      maxTimer: meta.duration,
      spawnCd: 0.2,
    };
    this.arenaEventTimer = 18 + Math.random() * 6;
    AudioFX.arenaEventAlert();
    this.pushNotif(`EVENT ARENA: ${meta.label}`, meta.accentColor);
    this.emitHud();
  }

  private resolveChatSide(userKey: string, requested: FighterSide | 'auto'): FighterSide {
    if (requested === 'p1' || requested === 'p2') {
      this.viewerTeams.set(userKey, requested);
      return requested;
    }
    const remembered = this.viewerTeams.get(userKey);
    if (remembered) return remembered;
    if (this.votes.p1 > this.votes.p2) return 'p1';
    if (this.votes.p2 > this.votes.p1) return 'p2';
    return Math.random() < 0.5 ? 'p1' : 'p2';
  }

  private applyFighterElement(side: FighterSide, styleKey: FighterStyleKey, user: string): Fighter {
    const fighter = side === 'p1' ? this.world.p1 : this.world.p2;
    const prevStyle = this.lastElementBySide[side] || fighter.style.key;
    fighter.style = FIGHTER_STYLES[styleKey];
    fighter.transformFlash = 0.28;
    this.lastElementBySide[side] = styleKey;
    this.viewerStyles.set(user.toLowerCase(), styleKey);
    AudioFX.playElementStinger(styleKey);
    this.spawnSparks(fighter.x, fighter.y - 68, fighter.style.spark, 14, 210, true);
    this.spawnShockRing(fighter.x, this.world.floorY, fighter.style.spark, 64, 18, 3);
    this.addFloatText(
      fighter.x,
      fighter.y - 236,
      `ELEMEN: ${STYLE_DISPLAY_NAMES[styleKey].toUpperCase()}!`,
      fighter.style.spark,
      15,
    );
    this.pushNotif(
      `${user} ubah ${fighter.name} → ${STYLE_DISPLAY_NAMES[styleKey]}!`,
      fighter.style.gi,
    );

    const reaction = detectElementalReaction(prevStyle, styleKey);
    if (reaction && !this.world.koBanner) {
      AudioFX.reactionBurst();
      this.spawnSparks(fighter.x, fighter.y - 72, reaction.color, 20, 260, true);
      this.spawnShockRing(fighter.x, this.world.floorY - 12, reaction.color, 96, 26, 4);
      this.addFloatText(fighter.x, fighter.y - 262, reaction.label, reaction.color, 18);
      this.world.camera.trauma = Math.min(1, this.world.camera.trauma + 0.35);
      if (this.world.bossRaid && this.world.bossRaid.active && this.world.bossRaid.hp > 0) {
        this.attackBossRaid(user, reaction.damage, 'ki');
      } else {
        const opp = side === 'p1' ? this.world.p2 : this.world.p1;
        if (opp.state !== 'ko') {
          opp.hp = Math.max(0, opp.hp - reaction.damage);
          opp.hitFlash = 0.22;
          this.roundFighterDamage[side] += reaction.damage;
          this.roundViewerDamage = recordRoundDamage(
            this.roundViewerDamage,
            user,
            reaction.damage,
            side,
          );
          if (opp.hp <= 0) {
            this.handleKO(fighter);
          }
        }
      }
      if (reaction.heal > 0) {
        fighter.hp = Math.min(fighter.maxHp, fighter.hp + reaction.heal);
      }
      if (reaction.rageDelta > 0) {
        this.gainRage(fighter, reaction.rageDelta, reaction.label);
      }
      this.pushNotif(`REAKSI ELEMEN: ${reaction.label} (${user})`, reaction.color);
      this.elementalReactionBanner = {
        id: Date.now(),
        name: reaction.name,
        label: reaction.label,
        color: reaction.color,
        desc: reaction.description,
        user,
        timer: 2.8,
      };
    }

    return fighter;
  }

  public challengeViewer(challenger: string, rawTarget: string, element?: FighterStyleKey): void {
    AudioFX.unlock();
    const cleanChallenger = sanitizeViewerName(challenger, 12);
    const cleanTarget = sanitizeViewerName(rawTarget, 12);
    if (!cleanChallenger || !cleanTarget || cleanChallenger.toLowerCase() === cleanTarget.toLowerCase()) return;

    if (element) {
      this.viewerStyles.set(cleanChallenger.toLowerCase(), element);
    }
    const elemStyle = element || this.viewerStyles.get(cleanChallenger.toLowerCase());

    const isTargetP1 = this.world.p1.name.toLowerCase() === cleanTarget.toLowerCase();
    const isTargetP2 = this.world.p2.name.toLowerCase() === cleanTarget.toLowerCase();

    // Prioritize challenger at the head of the queue so they face the target next!
    const filteredQueue = this.queue.filter((q) => q.toLowerCase() !== cleanChallenger.toLowerCase());
    this.queue = [cleanChallenger, ...filteredQueue];

    this.recentChallenge = {
      challenger: cleanChallenger,
      target: cleanTarget,
      element: elemStyle,
      time: Date.now(),
    };
    this.challengeExpireTimer = 16;

    AudioFX.arenaEventAlert();
    this.addTrauma(0.35);
    const notifColor = elemStyle ? FIGHTER_STYLES[elemStyle].spark : '#f59e0b';
    this.pushNotif(`TANTANGAN! ${cleanChallenger} menantang ${cleanTarget}!`, notifColor);
    this.pushChatLog(
      cleanChallenger,
      `Tantang ${cleanTarget}!`,
      'TANTANGAN',
      '#f59e0b',
      isTargetP1 ? 'p2' : isTargetP2 ? 'p1' : undefined,
    );
    this.emitHud();
  }

  public triggerElementalSpell(side: FighterSide, styleKey: FighterStyleKey, user: string): void {
    AudioFX.unlock();
    if (this.world.koBanner) return;
    const caster = side === 'p1' ? this.world.p1 : this.world.p2;
    const target = side === 'p1' ? this.world.p2 : this.world.p1;
    const spell = ELEMENTAL_SPELLS[styleKey];
    if (!spell) return;

    this.gainRage(caster, spell.rageGain, user);
    AudioFX.playElementStinger(styleKey);

    const startX = caster.x + caster.facing * 34;
    const startY = caster.y - 58;
    const targetY = target.y - 58;
    const dx = target.x - startX;
    const dy = targetY - startY;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const speed = 460;
    const vx = (dx / dist) * speed;
    const vy = (dy / dist) * speed;

    this.world.kiOrbs.push({
      x: startX,
      y: startY,
      vx,
      vy,
      ownerSide: side,
      color: spell.color,
      dmg: spell.damage,
      crit: Math.random() < 0.28,
      r: 14,
      deflected: false,
      trail: [{ x: startX, y: startY }],
      element: styleKey,
      spellName: spell.name,
      casterUser: user,
    });

    this.spawnShockRing(startX, startY, spell.color, 48, 48, 2.8, '#ffffff');
    this.spawnSparks(startX, startY, spell.color, 14, 200, true);
    this.addFloatText(caster.x, caster.y - 238, `${spell.name.toUpperCase()}!`, spell.color, 16);
    this.pushNotif(`${user}: ${spell.name}!`, spell.color);
    this.emitHud();
  }

  private handleElementalSpellHit(
    target: Fighter,
    caster: Fighter,
    element: FighterStyleKey,
    _spellName?: string,
    casterUser?: string,
  ): void {
    const oppSide = target.side;
    const casterSide = caster.side;

    // Check if target already has an existing different elemental affliction -> COMBO REACTION!
    if (
      target.elementalAffliction &&
      target.elementalAffliction.timer > 0 &&
      target.elementalAffliction.style !== element
    ) {
      const reaction = detectElementalReaction(target.elementalAffliction.style, element);
      if (reaction) {
        target.elementalAffliction = null;
        target.hp = Math.max(0, target.hp - reaction.damage);
        target.hitFlash = 0.32;
        this.roundFighterDamage[casterSide] += reaction.damage;
        if (casterUser) {
          this.roundViewerDamage = recordRoundDamage(
            this.roundViewerDamage,
            casterUser,
            reaction.damage,
            casterSide,
          );
        }

        AudioFX.reactionBurst();
        this.addTrauma(0.5);
        this.spawnShockRing(target.x, target.y - 54, reaction.color, 110, 36, 4.5, '#ffffff');
        this.spawnSparks(target.x, target.y - 58, reaction.color, 24, 280, true);
        if (reaction.secondaryColor) {
          this.spawnSparks(target.x, target.y - 58, reaction.secondaryColor, 18, 240, true);
        }
        this.addFloatText(
          target.x,
          target.y - 256,
          `REAKSI: ${reaction.label} +${reaction.damage}`,
          reaction.color,
          20,
        );

        if (reaction.heal > 0) {
          caster.hp = Math.min(caster.maxHp, caster.hp + reaction.heal);
          this.addFloatText(caster.x, caster.y - 236, `+${reaction.heal} HP`, '#34d399', 15);
        }
        if (reaction.rageDelta > 0) {
          this.gainRage(caster, reaction.rageDelta, reaction.label);
        }

        // Apply distinct reaction status effect
        if (reaction.effect === 'freeze') {
          target.vx = 0;
          target.state = 'hurt';
          target.stateTimer = 0.55;
        } else if (reaction.effect === 'stun') {
          target.state = 'hurt';
          target.stateTimer = 0.42;
          this.spawnLightning(target.x, target.y - 58, reaction.color, 75);
        } else if (reaction.effect === 'vortex') {
          target.vy = -340;
          target.vx = -caster.facing * 160;
        } else if (reaction.effect === 'overload') {
          target.vx = caster.facing * 320;
          target.vy = -240;
          this.addCrater(target.x, 65);
        }

        this.elementalReactionBanner = {
          id: Date.now(),
          name: reaction.name,
          label: reaction.label,
          color: reaction.color,
          desc: reaction.description,
          user: casterUser || caster.name,
          timer: 2.8,
        };

        this.pushNotif(`KOMBO REAKSI: ${reaction.label}! (${casterUser || caster.name})`, reaction.color);
        if (target.hp <= 0) {
          this.handleKO(caster);
        }
        this.emitHud();
        return;
      }
    }

    // Otherwise apply new elemental affliction infusion
    target.elementalAffliction = {
      style: element,
      timer: 5.2,
      maxTimer: 5.2,
      sourceUser: casterUser,
    };
    this.spawnSparks(target.x, target.y - 56, FIGHTER_STYLES[element].spark, 10, 160, true);
    this.addFloatText(
      target.x,
      target.y - 232,
      `INFUSI ${STYLE_DISPLAY_NAMES[element].toUpperCase()}!`,
      FIGHTER_STYLES[element].spark,
      14,
    );
  }

  public clearSpriteCaches(): void {
    const cleared = clearOffscreenSpriteCaches();
    this.pushNotif(
      `Cache dibersihkan (${cleared.tinted + cleared.filtered} sprite)`,
      '#0ea5e9',
    );
    this.emitHud();
  }

  private bumpViewerAction(userKey: string, field: keyof ViewerActionCounts): void {
    const prev = this.viewerActionCounts.get(userKey) || {
      heal: 0,
      kiblast: 0,
      assist: 0,
      boss: 0,
    };
    prev[field] += 1;
    this.viewerActionCounts.set(userKey, prev);
  }

  private bumpTeamChatBurst(side: FighterSide, user: string): void {
    if (this.world.koBanner || this.world.bossRaid?.active) return;
    const res = recordTeamChatBurst(this.teamBurstState, side, Date.now(), 6000, 5, 5000);
    this.teamBurstState = res.next;
    if (res.triggered) {
      const fighter = side === 'p1' ? this.world.p1 : this.world.p2;
      const opp = side === 'p1' ? this.world.p2 : this.world.p1;
      AudioFX.teamRushSfx();
      this.gainRage(fighter, 30, 'TEAM RUSH');
      if (opp.state !== 'ko') {
        const bonusDmg = 85;
        opp.hp = Math.max(1, opp.hp - bonusDmg);
        opp.hitFlash = 0.2;
        this.roundFighterDamage[side] += bonusDmg;
        this.spawnSparks(opp.x, opp.y - 60, fighter.style.spark, 16, 240, true);
      }
      this.spawnShockRing(fighter.x, this.world.floorY, fighter.style.spark, 88, 22, 3.6);
      this.addFloatText(fighter.x, fighter.y - 258, 'TEAM RUSH x5!', fighter.style.spark, 18);
      this.pushNotif(`TEAM RUSH TIM ${side === 'p1' ? '1' : '2'}! (${user})`, fighter.style.gi);
    }
  }

  private canRunChatAction(key: string, cooldownMs: number): boolean {
    const now = performance.now();
    const prev = this.lastChatActionAt[key] || 0;
    if (now - prev < cooldownMs) return false;
    this.lastChatActionAt[key] = now;
    return true;
  }

  private bumpChatHype(sender: string): void {
    const res = advanceChatHype(this.chatHype, 1);
    this.chatHype = res.next;
    const evRes = advanceGiftGoal(this.giftGoal, 10);
    this.giftGoal = evRes.next;
    if (evRes.triggered && !this.world.koBanner) {
      this.triggerGiftGoalMilestone();
    }
    if (res.triggered && !this.world.koBanner) {
      if (this.world.bossRaid && this.world.bossRaid.active && this.world.bossRaid.hp > 0) {
        this.pushNotif(`CHAT HYPE PENUH! COMBO RAID!`, '#d97706');
        this.attackBossRaid(sender || 'CHAT HYPE', 260, 'ultimate');
      } else {
        this.pushNotif(`CHAT HYPE PENUH! DUEL BONUS!`, '#d97706');
        this.spawnArenaOrb(Math.random() < 0.5 ? 'rage' : 'ki');
        if (!this.world.beamClash && !this.world.ultimateSeq && !this.world.flurryClash) {
          this.triggerMidAirFlurry(sender || 'CHAT HYPE');
        }
      }
    }
  }

  private pushChatLog(
    user: string,
    text: string,
    badge?: string,
    color = '#94a3b8',
    team?: FighterSide,
    streak?: number,
  ): void {
    const id = this.chatIdCounter++;
    const rank = this.getRankForName(user);
    const rankLabel = rank.tier >= 2 ? rank.label : undefined;
    const role = computeViewerTitle(this.viewerActionCounts.get(user.toLowerCase()));
    const level = this.viewerProgress[user.toLowerCase()]?.level;
    this.chatLogs = [
      ...this.chatLogs.slice(-3),
      {
        id,
        user,
        text,
        badge,
        color,
        team,
        streak,
        level: level && level >= 2 ? level : undefined,
        rankLabel,
        roleBadge: role?.label,
        roleColor: role?.color,
      },
    ];
    const tId = window.setTimeout(() => {
      this.chatLogs = this.chatLogs.filter((item) => item.id !== id);
      this.timers = this.timers.filter((timerId) => timerId !== tId);
      this.emitHud();
    }, 14000);
    this.timers.push(tId);
  }

  private handleChatMessage(rawUser: string, rawText: string, isAutoCrowd = false): void {
    if (!isAutoCrowd) {
      this.lastRealInteractionAt = Date.now();
      this.autoCrowdIdleActive = false;
    }
    const user = sanitizeViewerName(rawUser, 12) || 'Penonton';
    const fullText = String(rawText || '')
      .replace(/[\u200B-\u200D\uFEFF\u2060\r\n\t]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 80);
    if (!fullText) return;
    const cleanText = fullText.slice(0, 40);

    const userKey = user.toLowerCase();
    const nowMs = Date.now();
    if (!isAutoCrowd && !isChatMessageClean(fullText)) {
      return;
    }

    const cmd = parseChatCommand(fullText);

    if (!isAutoCrowd && userKey !== 'host') {
      const prevKind = this.viewerLastCmdKind.get(userKey);
      const cooldownMs = resolveChatSpamCooldownMs(prevKind, cmd.kind);
      if (cooldownMs > 0 && isSpamBlocked(this.viewerLastChatAt.get(userKey), nowMs, cooldownMs)) {
        return;
      }
    }
    this.viewerLastChatAt.set(userKey, nowMs);
    this.viewerLastCmdKind.set(userKey, cmd.kind);

    if (!isAutoCrowd) {
      if (!this.seenThisSession.has(userKey)) {
        this.seenThisSession.add(userKey);
        const reg = registerReturningViewer(this.returningViewers, user, nowMs);
        this.returningViewers = reg.next;
        saveReturningViewers(this.returningViewers);
        if (reg.isReturning && reg.profile.visits >= 2) {
          this.showReturningBanner(reg.profile);
        }
      } else {
        const prevProfile = this.returningViewers[userKey];
        if (prevProfile) {
          this.returningViewers = {
            ...this.returningViewers,
            [userKey]: {
              ...prevProfile,
              lastSeenAt: nowMs,
              totalChats: prevProfile.totalChats + 1,
            },
          };
          if (prevProfile.totalChats % 5 === 0) {
            saveReturningViewers(this.returningViewers);
          }
        }
      }
    }

    if (cmd.kind === 'none') {
      this.pushChatLog(user, cleanText, undefined, '#94a3b8', this.viewerTeams.get(userKey));
      this.emitHud();
      return;
    }

    this.addViewerScore(user, 1);
    if (!isAutoCrowd) {
      this.awardViewerProgressEvent(user, cmd.kind === 'assist' ? 'assist' : 'chat');
    }
    const streak = (this.viewerCommandCounts.get(userKey) || 0) + 1;
    this.viewerCommandCounts.set(userKey, streak);
    const prevRoundCount = this.roundChatCounts[userKey]?.count || 0;
    this.roundChatCounts[userKey] = { name: user, count: prevRoundCount + 1 };
    const prevSessionCount = this.sessionChatCounts[userKey]?.count || 0;
    this.sessionChatCounts[userKey] = { name: user, count: prevSessionCount + 1 };

    if (cmd.kind === 'mode_survival') {
      this.pushChatLog(user, cleanText, 'SURVIVAL', '#f97316', undefined, streak);
      if (this.matchMode !== 'survival' && this.canRunChatAction('mode_survival', 4000)) {
        this.setMatchMode('survival');
      } else if (this.survival?.active) {
        this.pushNotif(`${user}: Survival Wave ${this.survival.wave}!`, '#f97316');
      }
      this.bumpChatHype(user);
      this.emitHud();
      return;
    }

    if (cmd.kind === 'tag_swap') {
      const tagSide = this.resolveChatSide(userKey, cmd.side);
      if (this.matchMode === 'tag2v2' && this.tagTeam?.active) {
        this.pushChatLog(user, cleanText, 'TAG SWAP', '#06b6d4', tagSide, streak);
        if (this.canRunChatAction(`tag:${tagSide}`, 1400)) {
          this.triggerTagSwap(tagSide, user, false);
        }
      } else {
        this.bumpViewerAction(userKey, 'assist');
        this.pushChatLog(user, cleanText, 'ASSIST!', '#38bdf8', tagSide, streak);
        if (this.canRunChatAction(`assist:${tagSide}`, 950)) {
          this.triggerAssistStrike(tagSide, user);
        }
      }
      this.bumpTeamChatBurst(tagSide, user);
      this.bumpChatHype(user);
      this.emitHud();
      return;
    }

    if (cmd.kind === 'arena_vote') {
      this.arenaVotes[cmd.theme] = (this.arenaVotes[cmd.theme] || 0) + 1;
      const meta = ARENA_META[cmd.theme];
      this.pushChatLog(
        user,
        cleanText,
        `ARENA ${meta.name.split(' ')[0].toUpperCase()}`,
        '#38bdf8',
        this.viewerTeams.get(userKey),
        streak,
      );
      this.pushNotif(`${user} pilih arena ${meta.name} (${this.arenaVotes[cmd.theme]} suara)`, '#0284c7');
      this.bumpChatHype(user);
      this.emitHud();
      return;
    }

    if (cmd.kind === 'assist') {
      const assistSide = this.resolveChatSide(userKey, cmd.side);
      this.bumpViewerAction(userKey, 'assist');
      this.pushChatLog(user, cleanText, 'ASSIST!', '#38bdf8', assistSide, streak);
      if (this.canRunChatAction(`assist:${assistSide}`, 950)) {
        this.triggerAssistStrike(assistSide, user);
      }
      this.bumpTeamChatBurst(assistSide, user);
      this.bumpChatHype(user);
      this.emitHud();
      return;
    }

    if (this.world.bossRaid && this.world.bossRaid.active && this.world.bossRaid.hp > 0 && this.world.bossRaid.defeatTimer <= 0) {
      if (cmd.kind === 'element') {
        const elSide = this.resolveChatSide(userKey, cmd.side);
        this.applyFighterElement(elSide, cmd.style, user);
        this.pushChatLog(
          user,
          cleanText,
          STYLE_DISPLAY_NAMES[cmd.style].toUpperCase(),
          FIGHTER_STYLES[cmd.style].spark,
          elSide,
          streak,
        );
        this.bumpChatHype(user);
        this.emitHud();
        return;
      }

      if (cmd.kind === 'heal') {
        let revivedAny = false;
        for (const f of [this.world.p1, this.world.p2]) {
          if (f.state === 'ko') {
            f.state = 'idle';
            f.hp = Math.min(f.maxHp, 380);
            f.stateTimer = 0.25;
            revivedAny = true;
            this.spawnSparks(f.x, f.y - 54, '#34d399', 16, 220, true);
            this.spawnShockRing(f.x, f.y - 42, '#34d399', 48, 48, 3);
            this.addFloatText(f.x, f.y - 108, 'REVIVE +380!', '#6ee7b7', 16);
          } else {
            const healAmt = 200;
            f.hp = Math.min(f.maxHp, f.hp + healAmt);
            this.spawnSparks(f.x, f.y - 54, '#34d399', 10, 170, true);
            this.addFloatText(f.x, f.y - 100, `+${healAmt} HP`, '#6ee7b7', 14);
          }
        }
        AudioFX.heal();
        this.pushChatLog(
          user,
          cleanText,
          revivedAny ? 'REVIVE!' : 'HEAL TIM',
          '#34d399',
          undefined,
          streak,
        );
        if (revivedAny) {
          this.pushNotif(`${user} membangkitkan vanguard!`, '#10b981');
        }
        this.bumpChatHype(user);
        this.emitHud();
        return;
      }

      const raidDmg = resolveChatRaidDamage(cmd.kind);
      this.bumpViewerAction(userKey, 'boss');
      this.attackBossRaid(user, raidDmg, cmd.kind === 'ultimate' ? 'ultimate' : 'ki');
      this.pushChatLog(user, cleanText, `RAID -${raidDmg}`, '#f43f5e', undefined, streak);
      this.bumpChatHype(user);
      this.emitHud();
      return;
    }

    if (cmd.kind === 'challenge') {
      this.pushChatLog(user, cleanText, 'TANTANGAN', '#f59e0b', undefined, streak);
      this.challengeViewer(user, cmd.targetUser, cmd.element);
      this.bumpChatHype(user);
      this.emitHud();
      return;
    }

    if (cmd.kind === 'element_spell') {
      const spellSide = this.resolveChatSide(userKey, cmd.side);
      const spell = ELEMENTAL_SPELLS[cmd.style];
      this.pushChatLog(
        user,
        cleanText,
        spell ? spell.name.toUpperCase() : STYLE_DISPLAY_NAMES[cmd.style].toUpperCase(),
        FIGHTER_STYLES[cmd.style].spark,
        spellSide,
        streak,
      );
      if (this.canRunChatAction(`spell:${spellSide}:${cmd.style}`, 650)) {
        this.triggerElementalSpell(spellSide, cmd.style, user);
      }
      this.bumpTeamChatBurst(spellSide, user);
      this.bumpChatHype(user);
      this.emitHud();
      return;
    }

    if (cmd.kind === 'vote') {
      this.viewerTeams.set(userKey, cmd.side);
      const fighter = cmd.side === 'p1' ? this.world.p1 : this.world.p2;
      this.pushChatLog(user, cleanText, `TIM ${cmd.side === 'p1' ? '1' : '2'}`, fighter.style.spark, cmd.side, streak);
      this.castVote(cmd.side, user);
      this.bumpChatHype(user);
      this.emitHud();
      return;
    }

    if (cmd.kind === 'element') {
      const elSide = this.resolveChatSide(userKey, cmd.side);
      this.applyFighterElement(elSide, cmd.style, user);
      this.pushChatLog(
        user,
        cleanText,
        STYLE_DISPLAY_NAMES[cmd.style].toUpperCase(),
        FIGHTER_STYLES[cmd.style].spark,
        elSide,
        streak,
      );
      this.bumpChatHype(user);
      this.emitHud();
      return;
    }

    if (cmd.kind === 'push') {
      const pushSide = this.resolveChatSide(userKey, cmd.side);
      const fighter = pushSide === 'p1' ? this.world.p1 : this.world.p2;
      if (this.world.beamClash && this.world.beamClash.phase === 'firing') {
        this.world.beamClash.ratio = pushBeamRatio(this.world.beamClash.ratio, pushSide, 0.065);
        this.spawnSparks(fighter.x + fighter.facing * 46, this.world.floorY - 72, fighter.style.spark, 11, 220, true);
        this.addFloatText(fighter.x, fighter.y - 224, 'DORONG +!', fighter.style.spark, 16);
        this.pushChatLog(user, cleanText, `DORONG ${pushSide === 'p1' ? '1' : '2'}`, '#facc15', pushSide, streak);
      } else {
        this.gainRage(fighter, 12, user);
        this.spawnSparks(fighter.x, fighter.y - 68, fighter.style.spark, 7, 155, true);
        this.addFloatText(fighter.x, fighter.y - 224, `MAJU! - ${user}`, fighter.style.spark, 14);
        this.pushChatLog(user, cleanText, 'DORONG', fighter.style.spark, pushSide, streak);
      }
      this.bumpChatHype(user);
      this.emitHud();
      return;
    }

    if (cmd.kind === 'join') {
      const assigned = cmd.side === 'p1' || cmd.side === 'p2' ? cmd.side : this.viewerTeams.get(userKey);
      this.pushChatLog(
        user,
        cleanText,
        cmd.element ? `GABUNG (${STYLE_DISPLAY_NAMES[cmd.element].toUpperCase()})` : 'GABUNG',
        cmd.element ? FIGHTER_STYLES[cmd.element].spark : '#38bdf8',
        assigned,
        streak,
      );
      this.joinViewer(user, cmd.side, cmd.element);
      this.bumpChatHype(user);
      this.emitHud();
      return;
    }

    if (cmd.kind === 'flurry') {
      this.pushChatLog(user, cleanText, 'CLASH!', '#c084fc', this.viewerTeams.get(userKey), streak);
      if (this.canRunChatAction('flurry', 3600)) {
        this.triggerMidAirFlurry(user);
      }
      this.bumpChatHype(user);
      this.emitHud();
      return;
    }

    if (cmd.kind === 'like') {
      this.pushChatLog(user, cleanText, 'TAP!', '#fb7185', this.viewerTeams.get(userKey), streak);
      this.addLikes(5, user);
      this.bumpChatHype(user);
      this.emitHud();
      return;
    }

    if (cmd.kind === 'event') {
      this.pushChatLog(user, cleanText, 'EVENT!', '#f59e0b', this.viewerTeams.get(userKey), streak);
      if (this.canRunChatAction('event', 8000) && !this.world.arenaEvent && !this.world.bossRaid?.active) {
        this.triggerArenaEvent();
      }
      this.bumpChatHype(user);
      this.emitHud();
      return;
    }

    if (cmd.kind === 'boss') {
      this.pushChatLog(user, cleanText, 'BOSS!', '#f43f5e', this.viewerTeams.get(userKey), streak);
      if (this.canRunChatAction('boss', 12000) && !this.world.bossRaid?.active) {
        this.startBossRaid();
      }
      this.bumpChatHype(user);
      this.emitHud();
      return;
    }

    const side = this.resolveChatSide(userKey, cmd.side);
    const fighter = side === 'p1' ? this.world.p1 : this.world.p2;

    if (cmd.kind === 'rage') {
      this.pushChatLog(user, cleanText, 'MARAH!', '#fb7185', side, streak);
      if (this.canRunChatAction(`rage:${side}`, 600)) {
        this.gainRage(fighter, 28, user);
        this.spawnSparks(fighter.x, fighter.y - 68, '#fb7185', 10, 175, true);
        this.addFloatText(fighter.x, fighter.y - 236, `AMUK! - ${user}`, '#fda4af', 15);
        this.pushNotif(`${user} bikin ${fighter.name} marah!`, '#e11d48');
      }
      this.bumpTeamChatBurst(side, user);
      this.bumpChatHype(user);
      this.emitHud();
      return;
    }

    if (cmd.kind === 'attack') {
      this.pushChatLog(user, cleanText, 'SERANG', '#fb923c', side, streak);
      if (this.canRunChatAction(`attack:${side}`, 550)) {
        this.triggerRushCombo(side, user);
        this.gainRage(fighter, 8, user);
        this.addFloatText(fighter.x, fighter.y - 236, `GAS! - ${user}`, '#fdba74', 15);
      }
      this.bumpTeamChatBurst(side, user);
      this.bumpChatHype(user);
      this.emitHud();
      return;
    }

    if (cmd.kind === 'kiblast') {
      this.bumpViewerAction(userKey, 'kiblast');
      this.pushChatLog(user, cleanText, 'TEMBAK', '#38bdf8', side, streak);
      if (this.canRunChatAction(`kiblast:${side}`, 550)) {
        if (!this.world.koBanner && !this.world.beamClash && !this.world.ultimateSeq && !this.world.flurryClash) {
          this.triggerKiBarrage(side, user);
        } else {
          this.spawnKiOrb(fighter, fighter.x + fighter.facing * 32, fighter.y - 62, fighter.facing * 420, 0, 22, false);
        }
        this.addFloatText(fighter.x, fighter.y - 236, `TEMBAK! - ${user}`, '#7dd3fc', 15);
      }
      this.bumpTeamChatBurst(side, user);
      this.bumpChatHype(user);
      this.emitHud();
      return;
    }

    if (cmd.kind === 'heal') {
      this.bumpViewerAction(userKey, 'heal');
      this.pushChatLog(user, cleanText, '+90 HP', '#34d399', side, streak);
      if (this.canRunChatAction(`heal:${side}`, 950) && !this.world.koBanner) {
        fighter.hp = Math.min(fighter.maxHp, fighter.hp + 90);
        this.spawnShockRing(fighter.x, this.world.floorY, '#34d399', 64, 18, 2.8);
        this.spawnSparks(fighter.x, fighter.y - 62, '#6ee7b7', 12, 145, true);
        this.addFloatText(fighter.x, fighter.y - 236, `+90 HP · ${user}`, '#6ee7b7', 16);
        AudioFX.heal();
        this.pushNotif(`${user} sembuhkan ${fighter.name}!`, '#059669');
      }
      this.bumpTeamChatBurst(side, user);
      this.bumpChatHype(user);
      this.emitHud();
      return;
    }

    if (cmd.kind === 'ultimate') {
      this.pushChatLog(user, cleanText, 'ULT!', '#facc15', side, streak);
      if (this.canRunChatAction('ultimate', 5500) && !this.world.koBanner && !this.world.beamClash) {
        this.triggerUltimate(side, user);
      } else {
        this.gainRage(fighter, 22, user);
        this.addFloatText(fighter.x, fighter.y - 236, `CHARGING! - ${user}`, '#fde047', 15);
      }
      this.bumpTeamChatBurst(side, user);
      this.bumpChatHype(user);
      this.emitHud();
      return;
    }
  }

  private gainRage(f: Fighter, amount: number, reason?: string): void {
    if (this.world.koBanner || f.state === 'ko') return;
    if (isFighterEnraged(f)) return;
    const modMeta = ROUND_MODIFIER_META[this.world.roundModifier];
    f.rage = clampRage(f.rage + amount * modMeta.rageGainMult);
    if (f.rage >= 60) {
      prefetchSuperSprites(f.style.key);
    }
    if (f.rage >= 100) {
      this.triggerPowerUp(f.side, reason || 'AMUKAN');
    }
  }

  private queueIncomingLike(count: number, user: string): void {
    this.lastRealInteractionAt = Date.now();
    this.autoCrowdIdleActive = false;
    this.pendingLikeCount += Math.max(1, Math.round(count));
    if (user) this.pendingLikeUser = user;
    if (this.likeFlushTimer !== null) return;
    this.likeFlushTimer = window.setTimeout(() => {
      this.likeFlushTimer = null;
      const total = this.pendingLikeCount;
      const sender = this.pendingLikeUser;
      this.pendingLikeCount = 0;
      this.pendingLikeUser = '';
      if (total > 0) {
        this.addLikes(total, sender || undefined);
      }
    }, 80);
  }

  public handleIncomingPayload(raw: unknown): void {
    const evt = parseIncomingEvent(raw);
    if (!evt) return;
    // Chat-only mode: TikTok Live Studio only responds reliably to viewer chat comments
    if (evt.type === 'chat') {
      this.handleChatMessage(evt.user, evt.text);
    }
  }

  public resetArena(): void {
    AudioFX.unlock();
    this.queue = ensureQueueSize(this.queue, 6);
    this.claimedSides.clear();
    const nextTheme = pickNextArenaTheme(this.world.arenaTheme, this.settings.arenaMode);
    const name1 = this.settings.defaultP1Name || this.queue.shift() || 'Kairo';
    const name2 = this.settings.defaultP2Name || this.queue.shift() || 'Freya';
    const style1 = ALL_STYLE_KEYS[Math.floor(Math.random() * ALL_STYLE_KEYS.length)];
    const style2 = pickStyleForViewer(name2, style1, [style1]);
    const { w, floorY } = this.world;
    this.world.arenaTheme = nextTheme;
    this.world.floorDamage = 0;
    this.world.koSlowMoTimer = 0;
    this.world.mangaSlashFlash = 0;
    this.world.roundModifier = 'normal';
    this.world.arenaEvent = null;
    this.world.meteors = [];
    this.arenaEventTimer = 15;
    this.world.p1 = makeFighter('p1', name1, 0, style1, w, floorY, this.settings.fighterMaxHp);
    this.world.p2 = makeFighter('p2', name2, 0, style2, w, floorY, this.settings.fighterMaxHp);
    this.syncFighterProgress(this.world.p1);
    this.syncFighterProgress(this.world.p2);
    this.world.assistStrikers = [];
    this.roundFighterDamage = { p1: 0, p2: 0 };
    this.roundViewerDamage = {};
    this.roundChatCounts = {};
    this.arenaVotes = {};
    this.teamBurstState = createTeamChatBurstState();
    this.lastElementBySide = {};
    this.roundGifters = [];
    this.roundRecap = null;
    this.desperatePromptSent = false;
    this.world.koBanner = null;
    this.world.duelIntro = null;
    this.world.transformSeq = null;
    this.world.beamClash = null;
    this.world.ultimateSeq = null;
    this.world.flurryClash = null;
    this.world.kiOrbs = [];
    this.world.orbPickups = [];
    this.world.smearArcs = [];
    this.world.impactStars = [];
    this.world.sparks = [];
    this.world.dustClouds = [];
    this.world.shockRings = [];
    this.world.lightningArcs = [];
    this.world.afterimages = [];
    this.world.rocks = [];
    this.world.craters = [];
    this.world.floatTexts = [];
    this.world.hitstop = 0;
    this.world.impactFlash = 0;
    this.world.speedLineAlpha = 0;
    this.world.camera.trauma = 0;
    this.votes = { p1: 0, p2: 0 };
    this.pushNotif(`${name1} vs ${name2} · ${ARENA_META[nextTheme].name}!`, '#334155');
    this.emitHud();
  }

  public cycleFighterStyle(side: FighterSide): void {
    const f = side === 'p1' ? this.world.p1 : this.world.p2;
    const nextIdx = (ALL_STYLE_KEYS.indexOf(f.style.key) + 1) % ALL_STYLE_KEYS.length;
    const nextKey = ALL_STYLE_KEYS[nextIdx];
    f.style = FIGHTER_STYLES[nextKey];
    this.viewerStyles.set(f.name.toLowerCase(), nextKey);
    this.pushNotif(`${f.name}: ${STYLE_DISPLAY_NAMES[nextKey]} (${ULTIMATE_MOVES[nextKey].shortLabel})`, '#334155');
    this.emitHud();
  }

  public triggerHeal(side: FighterSide, sender?: string): void {
    AudioFX.unlock();
    if (this.world.koBanner) return;
    const f = side === 'p1' ? this.world.p1 : this.world.p2;
    f.hp = Math.min(f.maxHp, f.hp + 250);
    f.squashX = 0.85;
    f.squashY = 1.18;
    this.spawnShockRing(f.x, this.world.floorY, '#34d399', 86, 22, 3.6);
    this.spawnSparks(f.x, f.y - 62, '#6ee7b7', 20, 175, true);
    this.addFloatText(f.x, f.y - 236, '+250 HP', '#6ee7b7', 20);
    AudioFX.heal();
    this.pushNotif(`${sender || f.name} +250 HP`, '#059669');
    this.emitHud();
  }

  public triggerPowerUp(side: FighterSide, sender?: string): void {
    AudioFX.unlock();
    if (this.world.koBanner) return;
    const f = side === 'p1' ? this.world.p1 : this.world.p2;
    const form = SUPER_FORMS[f.style.key];

    f.rage = 0;
    f.powerTimer = 10.5;
    prefetchSuperSprites(f.style.key);
    f.transformDuration = KI_TRANSFORM_DURATION_SEC;
    f.transformFlash = KI_TRANSFORM_DURATION_SEC;
    f.powerBurstPending = true;
    f.auraScale = 0.72;
    // Brief coil/compression squash before explosive Ki release
    f.squashX = 0.84;
    f.squashY = 1.18;
    if (!this.world.beamClash && !this.world.ultimateSeq && !this.world.flurryClash && f.state !== 'ko') {
      f.action = null;
      f.state = 'transform';
      f.stateTimer = KI_TRANSFORM_DURATION_SEC;
      f.vx *= 0.2;
      f.aiCd = Math.max(f.aiCd, KI_TRANSFORM_DURATION_SEC * 0.82);
    }

    this.world.transformSeq = {
      side,
      styleKey: f.style.key,
      fighterName: f.name,
      formName: form.formName,
      color: form.color,
      timer: 1.55,
      maxTimer: 1.55,
    };

    this.spawnKiPowerParticles(f, 'gather', form.color);
    this.spawnShockRing(f.x, f.y - 64, form.color, 52, 52, 2.6, '#ffffff');
    this.addFloatText(f.x, f.y - 246, `${form.formName}!`, form.color, 22);
    this.addTrauma(0.28);
    AudioFX.transform();
    AudioFX.announce('super', form.formName);
    this.pushNotif(`${sender ? sender + ': ' : ''}${f.name} -> ${form.formName}!`, '#d97706');

    if (this.world.beamClash && this.world.beamClash.phase === 'firing') {
      this.world.beamClash.ratio = pushBeamRatio(this.world.beamClash.ratio, side, 0.14);
    }
    this.emitHud();
  }

  private executePowerUpEruption(f: Fighter): void {
    f.powerBurstPending = false;
    const form = SUPER_FORMS[f.style.key];
    f.auraScale = 2.08;
    f.squashX = 1.32;
    f.squashY = 0.76;

    this.world.impactFlash = Math.max(this.world.impactFlash, 0.11);
    this.world.impactFlashInvert = false;
    this.world.speedLineAlpha = Math.max(this.world.speedLineAlpha, 0.78);
    // Triple layered shockwaves: ground elemental + ground white inner + torso vertical blast
    this.spawnShockRing(f.x, this.world.floorY, form.color, 172, 42, 5.2, '#ffffff');
    this.spawnShockRing(f.x, this.world.floorY - 6, '#ffffff', 120, 28, 3.2);
    this.spawnShockRing(f.x, f.y - 68, form.color, 108, 108, 3.8, '#ffffff');
    this.spawnLightning(f.x, f.y - 68, form.color, 98);
    this.spawnLightning(f.x, f.y - 76, '#ffffff', 82);
    this.spawnLightning(f.x - 16, f.y - 60, form.color, 74);
    this.spawnLightning(f.x + 16, f.y - 64, '#ffffff', 70);
    this.spawnKiPowerParticles(f, 'erupt', form.color);
    this.spawnDust(f.x - 14, this.world.floorY, -1, 4);
    this.spawnDust(f.x + 14, this.world.floorY, 1, 4);
    this.spawnLevitatingRocks(f.x, 12);
    this.addCrater(f.x, 78);
    this.addTrauma(0.76);
  }

  public triggerUltimate(side: FighterSide, sender?: string): void {
    AudioFX.unlock();
    if (this.world.koBanner || this.world.beamClash) return;
    const { w, floorY, p1, p2 } = this.world;
    const caster = side === 'p1' ? p1 : p2;
    const target = side === 'p1' ? p2 : p1;
    const meta = ULTIMATE_MOVES[caster.style.key];
    const timings = getUltimatePhaseTimings(caster.style.key);

    this.world.flurryClash = null;
    this.world.kiOrbs = [];

    caster.x = side === 'p1' ? w * 0.18 : w * 0.82;
    caster.y = floorY;
    caster.vx = 0;
    caster.vy = 0;
    caster.facing = side === 'p1' ? 1 : -1;
    caster.action = null;
    caster.state = 'ultimateCharge';
    caster.powerTimer = Math.max(caster.powerTimer, 4.0);
    prefetchSuperSprites(caster.style.key);

    target.x = side === 'p1' ? w * 0.78 : w * 0.22;
    target.y = floorY;
    target.vx = 0;
    target.vy = 0;
    target.facing = side === 'p1' ? -1 : 1;
    target.action = null;
    target.state = 'idle';

    this.world.ultimateSeq = {
      side,
      styleKey: caster.style.key,
      moveName: meta.name,
      phase: 'charge',
      timer: timings.chargeSec,
      maxTimer: timings.chargeSec,
      hitDone: false,
      ringCd: 0,
      sphereX: caster.x + caster.facing * 20,
      sphereY: caster.y - 148,
    };

    this.spawnLevitatingRocks(caster.x, 7);
    AudioFX.ultimateCharge(caster.style.key);
    AudioFX.announce('ultimate', meta.name);
    this.pushNotif(`${sender || caster.name}: ${meta.name}!`, meta.color);
    this.emitHud();
  }

  public triggerInstantVanish(side: FighterSide, sender?: string): void {
    AudioFX.unlock();
    if (this.world.koBanner || this.world.beamClash || this.world.ultimateSeq || this.world.flurryClash) return;
    const f = side === 'p1' ? this.world.p1 : this.world.p2;
    const opp = side === 'p1' ? this.world.p2 : this.world.p1;
    this.spawnAfterimage(f, 0.72);
    this.spawnShockRing(f.x, f.y - 52, f.style.spark, 44, 44, 3);
    f.vanishFlash = 0.14;

    const destX = Math.max(52, Math.min(this.world.w - 52, opp.x - opp.facing * 68));
    const destY = Math.max(this.world.h * 0.42, opp.y - (opp.y < this.world.floorY - 25 ? 10 : 54));
    f.x = destX;
    f.y = destY;
    f.targetY = destY;
    f.isAirborne = destY < this.world.floorY - 8;
    f.vy = -45;
    f.facing = opp.x >= f.x ? 1 : -1;
    f.vanishFlash = 0.14;
    this.spawnAfterimage(f, 0.55);
    this.spawnShockRing(f.x, f.y - 52, f.style.spark, 48, 48, 3);
    AudioFX.vanish();

    const vanishMoves = ['axeKick', 'uppercut', 'meteorHook', 'dropkick'] as const;
    const move = vanishMoves[Math.floor(Math.random() * vanishMoves.length)];
    f.action = { type: move, phase: 'anticipation', timer: 0.055, step: 0, maxSteps: 1, hitDone: false };
    f.lastActionType = move;
    this.pushNotif(`${sender || f.name} Z-VANISH!`, '#0284c7');
  }

  public triggerRushCombo(side: FighterSide, sender?: string): void {
    AudioFX.unlock();
    if (this.world.koBanner || this.world.beamClash || this.world.ultimateSeq || this.world.flurryClash) return;
    const f = side === 'p1' ? this.world.p1 : this.world.p2;
    const opp = side === 'p1' ? this.world.p2 : this.world.p1;
    this.spawnAfterimage(f, 0.62);
    f.x = Math.max(54, Math.min(this.world.w - 54, opp.x - opp.facing * 66));
    f.facing = opp.x >= f.x ? 1 : -1;
    f.action = { type: 'rush', phase: 'anticipation', timer: 0.045, step: 0, maxSteps: 4, hitDone: false };
    f.lastActionType = 'rush';
    AudioFX.whoosh();
    this.pushNotif(`${sender || f.name} RUSH COMBO!`, '#ea580c');
  }

  public triggerKiBarrage(side: FighterSide, sender?: string): void {
    AudioFX.unlock();
    if (this.world.koBanner || this.world.beamClash || this.world.ultimateSeq || this.world.flurryClash) return;
    const f = side === 'p1' ? this.world.p1 : this.world.p2;
    f.action = { type: 'barrage', phase: 'anticipation', timer: 0.05, step: 0, maxSteps: 4, hitDone: false };
    f.vx = -f.facing * 120;
    f.vy = -165;
    f.isAirborne = true;
    this.pushNotif(`${sender || f.name} KI BARRAGE!`, '#0369a1');
  }

  public triggerMidAirFlurry(sender?: string): void {
    AudioFX.unlock();
    if (this.world.koBanner || this.world.beamClash || this.world.ultimateSeq || this.world.flurryClash) return;
    const { w, floorY, p1, p2 } = this.world;
    const cx = w * 0.5;
    const cy = floorY - 125;
    this.spawnAfterimage(p1, 0.65);
    this.spawnAfterimage(p2, 0.65);
    p1.x = cx - 24;
    p2.x = cx + 24;
    p1.y = cy;
    p2.y = cy;
    p1.vx = 0;
    p1.vy = 0;
    p2.vx = 0;
    p2.vy = 0;
    p1.facing = 1;
    p2.facing = -1;
    p1.action = null;
    p2.action = null;
    p1.state = 'flurry';
    p2.state = 'flurry';
    this.world.flurryClash = { x: cx, y: cy, timer: 1.35, hitCd: 0.05, hits: 0 };
    AudioFX.vanish();
    this.pushNotif(`${sender ? sender + ': ' : ''}CLASH FLURRY!`, '#7c3aed');
    this.emitHud();
  }

  public startBeamClash(sender?: string): void {
    AudioFX.unlock();
    if (this.world.koBanner) return;
    const { w, floorY, p1, p2 } = this.world;
    this.world.flurryClash = null;
    this.world.ultimateSeq = null;
    this.world.kiOrbs = [];

    p1.x = w * 0.17;
    p1.y = floorY;
    p1.vx = 0;
    p1.vy = 0;
    p1.facing = 1;
    p1.action = null;
    p1.state = 'beamCharge';
    p1.powerTimer = Math.max(p1.powerTimer, 5.4);
    prefetchSuperSprites(p1.style.key);

    p2.x = w * 0.83;
    p2.y = floorY;
    p2.vx = 0;
    p2.vy = 0;
    p2.facing = -1;
    p2.action = null;
    p2.state = 'beamCharge';
    p2.powerTimer = Math.max(p2.powerTimer, 5.4);
    prefetchSuperSprites(p2.style.key);

    this.world.beamClash = {
      phase: 'charge',
      chargeTimer: 0.58,
      timer: 4.6,
      ratio: 0.5,
      ringCd: 0,
      debrisCd: 0,
    };
    this.spawnLevitatingRocks(p1.x, 5);
    this.spawnLevitatingRocks(p2.x, 5);
    AudioFX.chargeBeam();
    AudioFX.announce('beam_clash');
    this.pushNotif(`${sender ? sender + ': ' : ''}BEAM CLASH!`, '#d97706');
    this.emitHud();
  }

  private showSpotlight(name: string, coins: number, label: string): void {
    const id = this.spotlightIdCounter++;
    this.spotlight = { id, name, coins, label };
    const tId = window.setTimeout(() => {
      if (this.spotlight && this.spotlight.id === id) {
        this.spotlight = null;
        this.emitHud();
      }
    }, 3400);
    this.timers.push(tId);
  }

  private showCommanderWelcome(
    user: string,
    side: FighterSide,
    fighterName: string,
    styleKey: FighterStyleKey,
    commandCount: number,
  ): void {
    const id = this.welcomeIdCounter++;
    const rank = this.getRankForName(user);
    this.commanderWelcome = {
      id,
      user,
      side,
      fighterName,
      styleKey,
      commandCount,
      rankLabel: rank.label,
      rankColor: rank.color,
    };
    const tId = window.setTimeout(() => {
      if (this.commanderWelcome && this.commanderWelcome.id === id) {
        this.commanderWelcome = null;
        this.emitHud();
      }
    }, 3400);
    this.timers.push(tId);
  }

  private showReturningBanner(profile: ReturningViewerProfile): void {
    const id = this.returningIdCounter++;
    const rank = this.getRankForName(profile.name);
    this.returningBanner = {
      id,
      name: profile.name,
      visits: profile.visits,
      totalChats: profile.totalChats,
      rankLabel: rank.tier >= 2 ? rank.label : undefined,
      rankColor: rank.color,
    };
    const tId = window.setTimeout(() => {
      if (this.returningBanner && this.returningBanner.id === id) {
        this.returningBanner = null;
        this.emitHud();
      }
    }, 3800);
    this.timers.push(tId);
  }

  public simulateReturningViewer(rawName = 'Bima'): void {
    AudioFX.unlock();
    const user = sanitizeViewerName(rawName, 12) || 'Bima';
    const key = user.toLowerCase();
    const existing = this.returningViewers[key];
    const seedProfile: ReturningViewerProfile = {
      name: user,
      visits: (existing?.visits || 2) + 1,
      lastSeenAt: Date.now() - 45 * 60 * 1000,
      totalChats: (existing?.totalChats || 18) + 1,
    };
    this.returningViewers = { ...this.returningViewers, [key]: { ...seedProfile, lastSeenAt: Date.now() } };
    saveReturningViewers(this.returningViewers);
    this.showReturningBanner(seedProfile);
    this.pushNotif(`Selamat datang kembali, ${user}! (Kunjungan #${seedProfile.visits})`, '#0ea5e9');
    this.emitHud();
  }

  public setMatchMode(mode: MatchMode): void {
    AudioFX.unlock();
    if (this.world.bossRaid?.active) {
      this.endBossRaid(false);
    }
    if (mode !== '1v1' && this.tournament) {
      this.tournament = null;
    }
    this.matchMode = mode;
    if (mode === '1v1') {
      this.survival = null;
      this.tagTeam = null;
      this.resetArena();
      this.triggerDuelIntro('1v1 DUEL', `${this.world.p1.name} VS ${this.world.p2.name}`);
      return;
    }
    if (mode === 'survival') {
      this.startSurvivalMode();
      return;
    }
    this.startTag2v2Mode();
  }

  public startSurvivalMode(): void {
    AudioFX.unlock();
    if (this.world.bossRaid?.active) {
      this.endBossRaid(false);
    }
    this.tournament = null;
    this.matchMode = 'survival';
    this.tagTeam = null;
    this.resetArena();
    const targetMaxHp = sanitizeFighterMaxHp(this.settings.fighterMaxHp);
    const waveHp = computeSurvivalChallengerHp(targetMaxHp, 1);
    this.world.p1.maxHp = targetMaxHp;
    this.world.p1.hp = targetMaxHp;
    this.world.p1.displayHp = targetMaxHp;
    this.world.p2.maxHp = waveHp;
    this.world.p2.hp = waveHp;
    this.world.p2.displayHp = waveHp;
    this.survival = {
      active: true,
      championName: this.world.p1.name,
      wave: 1,
      bestWave: this.survivalBestWave,
      defeatedCount: 0,
    };
    this.pushNotif(`MODE SURVIVAL DIMULAI! ${this.world.p1.name} Bertahan!`, '#f97316');
    this.triggerDuelIntro('SURVIVAL WAVE 1', `${this.world.p1.name} VS ${this.world.p2.name}`);
  }

  private buildTagSlot(name: string, excludeStyles: FighterStyleKey[], maxHp: number): TagTeamSlot {
    const clean = sanitizeViewerName(name, 12) || 'Partner';
    const key = clean.toLowerCase();
    const existing = this.viewerStyles.get(key);
    const styleKey =
      existing && !excludeStyles.includes(existing)
        ? existing
        : pickStyleForViewer(clean, excludeStyles[0], excludeStyles);
    this.viewerStyles.set(key, styleKey);
    const prof = getViewerProgressOrDefault(this.viewerProgress, clean);
    return {
      name: clean,
      styleKey,
      hueShift: this.viewerHueShifts.get(key) ?? 0,
      hp: maxHp,
      maxHp,
      ko: false,
      level: prof.level,
      winStreak: prof.winStreak,
    };
  }

  private createTagTeamPartners(): TagTeamState {
    const targetMaxHp = sanitizeFighterMaxHp(this.settings.fighterMaxHp);
    const activeNames = new Set([this.world.p1.name.toLowerCase(), this.world.p2.name.toLowerCase()]);
    this.queue = ensureQueueSize(this.queue, 6);
    const pickPartnerName = (): string => {
      const idx = this.queue.findIndex((n) => !activeNames.has(n.toLowerCase()));
      if (idx >= 0) {
        const [picked] = this.queue.splice(idx, 1);
        activeNames.add(picked.toLowerCase());
        return picked;
      }
      const fallback = DEFAULT_NAMES.find((n) => !activeNames.has(n.toLowerCase())) || 'Zane';
      activeNames.add(fallback.toLowerCase());
      return fallback;
    };
    const p1PartnerName = pickPartnerName();
    const p2PartnerName = pickPartnerName();
    this.queue = ensureQueueSize(this.queue, 6);
    const p1Partner = this.buildTagSlot(p1PartnerName, [this.world.p1.style.key], targetMaxHp);
    const p2Partner = this.buildTagSlot(p2PartnerName, [this.world.p2.style.key, p1Partner.styleKey], targetMaxHp);
    return {
      active: true,
      p1Partner,
      p2Partner,
      p1Swaps: 0,
      p2Swaps: 0,
    };
  }

  public startTag2v2Mode(): void {
    AudioFX.unlock();
    if (this.world.bossRaid?.active) {
      this.endBossRaid(false);
    }
    this.tournament = null;
    this.matchMode = 'tag2v2';
    this.survival = null;
    this.resetArena();
    this.tagTeam = this.createTagTeamPartners();
    this.pushNotif('MODE 2v2 TAG CLASH! Ketik TAG / TUKAR di chat!', '#06b6d4');
    this.triggerDuelIntro(
      '2v2 TAG CLASH',
      `${this.world.p1.name} & ${this.tagTeam.p1Partner.name} VS ${this.world.p2.name} & ${this.tagTeam.p2Partner.name}`,
    );
  }

  public triggerTagSwap(side: FighterSide, sender = 'Penonton', isRescue = false): boolean {
    if (this.matchMode !== 'tag2v2' || !this.tagTeam?.active) return false;
    if (!isRescue && (this.world.koBanner || this.world.beamClash || this.world.ultimateSeq || this.world.flurryClash)) {
      return false;
    }
    const partner = side === 'p1' ? this.tagTeam.p1Partner : this.tagTeam.p2Partner;
    if (partner.ko || partner.hp <= 0) return false;

    const active = side === 'p1' ? this.world.p1 : this.world.p2;
    const activeProf = getViewerProgressOrDefault(this.viewerProgress, active.name);

    const outgoing: TagTeamSlot = {
      name: active.name,
      styleKey: active.style.key,
      hueShift: active.hueShift ?? 0,
      hp: Math.max(0, Math.round(active.hp)),
      maxHp: active.maxHp,
      ko: isRescue || active.hp <= 0,
      level: activeProf.level,
      winStreak: activeProf.winStreak,
    };

    if (side === 'p1') {
      this.tagTeam.p1Partner = outgoing;
      this.tagTeam.p1Swaps += 1;
    } else {
      this.tagTeam.p2Partner = outgoing;
      this.tagTeam.p2Swaps += 1;
    }

    active.name = partner.name;
    active.style = FIGHTER_STYLES[partner.styleKey];
    active.hueShift = partner.hueShift;
    active.maxHp = partner.maxHp;
    active.hp = Math.max(1, partner.hp);
    active.displayHp = active.hp;
    active.state = 'idle';
    active.action = null;
    active.burnTimer = 0;
    active.chillTimer = 0;
    active.shockTimer = 0;
    active.vanishFlash = 0.22;
    active.transformFlash = 0.3;
    active.vx = active.facing * 125;
    active.vy = -135;
    active.isAirborne = true;
    this.syncFighterProgress(active);

    AudioFX.vanish();
    AudioFX.playElementStinger(partner.styleKey);
    this.spawnShockRing(active.x, this.world.floorY, active.style.spark, 88, 22, 3.6);
    this.spawnSparks(active.x, active.y - 62, active.style.spark, 18, 230, true);
    this.addFloatText(
      active.x,
      active.y - 246,
      isRescue ? `TAG RESCUE! ${active.name.toUpperCase()}` : `TAG MASUK! ${active.name.toUpperCase()}`,
      active.style.spark,
      16,
    );
    this.pushNotif(
      isRescue
        ? `TAG RESCUE! ${active.name} ganti ${outgoing.name} yang KO!`
        : `${sender}: ${active.name} tukar masuk ganti ${outgoing.name}!`,
      '#06b6d4',
    );
    this.emitHud();
    return true;
  }

  public startTournament(size: TournamentSize = 4): void {
    AudioFX.unlock();
    if (this.world.bossRaid?.active) {
      this.endBossRaid(false);
    }
    this.matchMode = '1v1';
    this.survival = null;
    this.tagTeam = null;
    const entrants = [this.world.p1.name, this.world.p2.name, ...this.queue];
    this.tournament = createTournamentBracket(entrants, size);
    const firstMatch = getCurrentTournamentMatch(this.tournament);
    if (firstMatch) {
      this.applyTournamentMatch(firstMatch);
    }
    const label = formatTournamentRoundLabel(this.tournament.round, this.tournament.maxRounds);
    this.pushNotif(`TURNAMEN ${size} PEMAIN DIMULAI! · ${label}`, '#f59e0b');
    if (firstMatch) {
      this.triggerDuelIntro(`TURNAMEN ${size}P · ${label}`, `${firstMatch.p1} VS ${firstMatch.p2}`);
    } else {
      AudioFX.announcerGong();
      this.emitHud();
    }
  }

  public stopTournament(): void {
    if (!this.tournament) return;
    this.tournament = null;
    this.pushNotif('Mode turnamen dihentikan', '#475569');
    this.emitHud();
  }

  private applyTournamentMatch(match: TournamentMatch): void {
    const { w, floorY } = this.world;
    const targetMaxHp = sanitizeFighterMaxHp(this.settings.fighterMaxHp);
    const p1Key = match.p1.toLowerCase();
    const p2Key = match.p2.toLowerCase();
    const p1Style = this.viewerStyles.get(p1Key) || pickStyleForViewer(match.p1);
    const p2Style =
      this.viewerStyles.get(p2Key) && this.viewerStyles.get(p2Key) !== p1Style
        ? (this.viewerStyles.get(p2Key) as FighterStyleKey)
        : pickStyleForViewer(match.p2, p1Style, [p1Style]);
    this.viewerStyles.set(p1Key, p1Style);
    this.viewerStyles.set(p2Key, p2Style);

    const f1 = makeFighter('p1', match.p1, 0, p1Style, w, floorY, targetMaxHp);
    const f2 = makeFighter('p2', match.p2, 0, p2Style, w, floorY, targetMaxHp);
    f1.hueShift = this.viewerHueShifts.get(p1Key) ?? 0;
    f2.hueShift = this.viewerHueShifts.get(p2Key) ?? 0;
    this.syncFighterProgress(f1);
    this.syncFighterProgress(f2);
    this.world.p1 = f1;
    this.world.p2 = f2;
    this.world.koBanner = null;
    this.world.beamClash = null;
    this.world.flurryClash = null;
    this.world.ultimateSeq = null;
    this.world.transformSeq = null;
    this.world.kiOrbs = [];
    this.world.orbPickups = [];
    this.world.assistStrikers = [];
    this.world.smearArcs = [];
    this.world.afterimages = [];
    this.roundRecap = null;
    this.roundFighterDamage = { p1: 0, p2: 0 };
    this.roundViewerDamage = {};
    this.roundChatCounts = {};
    this.votes = { p1: 0, p2: 0 };
    this.claimedSides.clear();
  }

  private pushNotif(text: string, bg: string): void {
    const id = this.notifIdCounter++;
    this.notifs = [...this.notifs.slice(-2), { id, text, bg }];
    const tId = window.setTimeout(() => {
      this.notifs = this.notifs.filter((n) => n.id !== id);
      this.emitHud();
    }, 2600);
    this.timers.push(tId);
  }

  private emitHud(): void {
    const { beamClash, ultimateSeq, transformSeq, p1, p2, koBanner, duelIntro } = this.world;
    const leaderboardWithRank = getTopLeaderboard(this.leaderboard, 4).map((row) => {
      const rank = this.getRankForName(row.name);
      const prof = this.viewerProgress[row.name.toLowerCase()];
      return {
        ...row,
        rankLabel: rank.tier >= 2 ? rank.label : undefined,
        rankColor: rank.color,
        level: prof?.level || 1,
        winStreak: prof?.winStreak || 0,
      };
    });
    const topSupporters = getTopSupporters(this.sessionChatCounts, 3).map((row) => {
      const key = row.name.toLowerCase();
      const title = computeViewerTitle(this.viewerActionCounts.get(key));
      return title ? { ...row, roleLabel: title.label, roleColor: title.color } : row;
    });
    const snapshot: HudSnapshot = {
      queue: this.queue.slice(),
      leaderboard: leaderboardWithRank,
      topGifters: getTopGifters(this.gifters, 3),
      topSupporters,
      notifs: this.notifs.slice(),
      chatLogs: this.chatLogs.slice(),
      spotlight: this.spotlight,
      commanderWelcome: this.commanderWelcome,
      returningBanner: this.returningBanner,
      tournament: this.tournament ? { ...this.tournament, matches: this.tournament.matches.map((m) => ({ ...m })), winners: this.tournament.winners.slice() } : null,
      matchMode: this.matchMode,
      survival: this.survival ? { ...this.survival } : null,
      tagTeam: this.tagTeam
        ? {
            ...this.tagTeam,
            p1Partner: { ...this.tagTeam.p1Partner },
            p2Partner: { ...this.tagTeam.p2Partner },
          }
        : null,
      duelIntro: duelIntro ? { ...duelIntro } : null,
      autoPilotActive: this.settings.autoPilotTournament,
      transformCutin: transformSeq ? { ...transformSeq } : null,
      votes: { ...this.votes },
      likeGoal: { ...this.likeGoal },
      giftGoal: { ...this.giftGoal },
      chatHype: { ...this.chatHype },
      beamActive: Boolean(beamClash),
      beamPhase: beamClash ? beamClash.phase : 'none',
      beamRatio: beamClash ? beamClash.ratio : 0.5,
      flurryActive: Boolean(this.world.flurryClash),
      ultimateActive: Boolean(ultimateSeq),
      ultimateLabel: ultimateSeq ? ultimateSeq.moveName : null,
      p1Name: p1.name,
      p2Name: p2.name,
      p1Style: p1.style.key,
      p2Style: p2.style.key,
      p1Level: p1.level || 1,
      p2Level: p2.level || 1,
      p1Streak: p1.winStreak || 0,
      p2Streak: p2.winStreak || 0,
      p1Hp: Math.ceil(p1.hp),
      p2Hp: Math.ceil(p2.hp),
      p1MaxHp: p1.maxHp,
      p2MaxHp: p2.maxHp,
      p1Rage: Math.round(p1.rage),
      p2Rage: Math.round(p2.rage),
      p1Super: isFighterEnraged(p1),
      p2Super: isFighterEnraged(p2),
      p1Combo: p1.comboCount,
      p2Combo: p2.comboCount,
      p1Wins: p1.wins,
      p2Wins: p2.wins,
      arenaTheme: this.world.arenaTheme,
      arenaVotes: { ...this.arenaVotes },
      floorDamage: Math.round(this.world.floorDamage),
      roundsToNextBoss: this.world.bossRaid?.active
        ? null
        : computeRoundsUntilBoss(
            this.roundsPlayed,
            this.settings.autoBossRaid,
            this.settings.bossAutoInterval,
          ),
      roundModifier: this.world.roundModifier,
      championBounty: (() => {
        if (this.world.bossRaid?.active) return null;
        const champ = p1.wins >= p2.wins ? p1 : p2;
        const b = computeChampionBounty(champ.wins);
        if (!b.active) return null;
        return {
          side: champ.side,
          name: champ.name,
          wins: champ.wins,
          bountyPoints: b.bountyPoints,
          tierLabel: b.tierLabel,
        };
      })(),
      arenaEvent: this.world.arenaEvent
        ? {
            type: this.world.arenaEvent.type,
            label: this.world.arenaEvent.label,
            accentColor: this.world.arenaEvent.accentColor,
            remaining: Math.ceil(this.world.arenaEvent.timer),
          }
        : null,
      koFinisherActive: this.world.koSlowMoTimer > 0,
      autoCrowdIdleActive: this.autoCrowdIdleActive,
      roundRecap: this.roundRecap,
      bossRaid: this.world.bossRaid
        ? {
            active: this.world.bossRaid.active,
            name: this.world.bossRaid.name,
            title: this.world.bossRaid.title,
            hp: Math.ceil(this.world.bossRaid.hp),
            maxHp: this.world.bossRaid.maxHp,
            phase: this.world.bossRaid.phase,
            timer: Math.ceil(this.world.bossRaid.timer),
            topRaiders: this.world.bossRaid.topRaiders.slice(),
            mvpName: this.world.bossRaid.mvpName,
            mvpDamage: this.world.bossRaid.mvpDamage,
            victory: this.world.bossRaid.victoryTimer > 0,
            defeated: this.world.bossRaid.defeatTimer > 0,
            activeSkillLabel:
              this.world.bossRaid.attack && this.world.bossRaid.attack.active
                ? BOSS_ATTACK_META[this.world.bossRaid.attack.type].label
                : null,
            phaseTransitionTimer: this.world.bossRaid.phaseTransitionTimer,
          }
        : null,
      winnerText: koBanner ? koBanner.text : null,
      queueStyles: Object.fromEntries(this.viewerStyles.entries()),
      recentChallenge: this.recentChallenge ? { ...this.recentChallenge } : null,
      elementalReactionBanner: this.elementalReactionBanner
        ? {
            id: this.elementalReactionBanner.id,
            name: this.elementalReactionBanner.name,
            label: this.elementalReactionBanner.label,
            color: this.elementalReactionBanner.color,
            desc: this.elementalReactionBanner.desc,
            user: this.elementalReactionBanner.user,
          }
        : null,
    };
    const nextSig = computeHudSignature(snapshot);
    if (nextSig === this.lastHudSignature) return;
    this.lastHudSignature = nextSig;
    this.onHudUpdate(snapshot);
  }

  private addTrauma(amount: number): void {
    this.world.camera.trauma = Math.min(1, this.world.camera.trauma + amount);
  }

  private addCrater(x: number, width: number, damageAmount = 14): void {
    this.world.craters.push({ x, width, alpha: 0.9, seed: Math.random() * Math.PI });
    if (this.world.craters.length > 6) this.world.craters.shift();
    this.world.floorDamage = advanceFloorDamage(this.world.floorDamage, damageAmount);
  }

  private spawnShockRing(
    x: number,
    y: number,
    color: string,
    maxRx: number,
    maxRy: number,
    lineWidth = 3.2,
    innerColor?: string,
  ): void {
    this.world.shockRings.push({
      x,
      y,
      color,
      innerColor,
      rx: 8,
      ry: 4,
      maxRx,
      maxRy,
      life: 0.44,
      maxLife: 0.44,
      lineWidth,
    });
    if (this.world.shockRings.length > 22) this.world.shockRings.shift();
  }

  private spawnImpactStar(x: number, y: number, color: string, outerR: number, points = 9): void {
    this.world.impactStars.push({
      x,
      y,
      outerR,
      points,
      rot: Math.random() * Math.PI,
      color,
      life: 0.16,
      maxLife: 0.16,
    });
    if (this.world.impactStars.length > 10) this.world.impactStars.shift();
  }

  private spawnSmear(
    x: number,
    y: number,
    facing: 1 | -1,
    color: string,
    angle = 0,
    radius = 54,
    sweep = Math.PI * 0.85,
  ): void {
    this.world.smearArcs.push({
      x,
      y,
      angle,
      facing,
      radius,
      sweep,
      color,
      life: 0.2,
      maxLife: 0.2,
    });
    if (this.world.smearArcs.length > 14) this.world.smearArcs.shift();
  }

  private spawnSparks(x: number, y: number, color: string, count: number, speed: number, streak = false): void {
    const budgetCount = clampParticleCount(count, this.getParticleScale(), this.world.sparks.length, 155);
    for (let i = 0; i < budgetCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = (0.35 + Math.random() * 0.85) * speed;
      this.world.sparks.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 40,
        r: streak ? 2 + Math.random() * 2.2 : 1.8 + Math.random() * 2.8,
        color,
        life: 0.28 + Math.random() * 0.26,
        maxLife: 0.54,
        streak,
      });
    }
    if (this.world.sparks.length > 155) {
      this.world.sparks.splice(0, this.world.sparks.length - 155);
    }
  }

  private spawnKiPowerParticles(
    f: Fighter,
    stage: 'gather' | 'erupt',
    color: string,
  ): void {
    const scale = this.getParticleScale();
    const coreX = f.x;
    const coreY = f.y - 68;
    if (stage === 'gather') {
      const count = clampParticleCount(18, scale, this.world.sparks.length, 165);
      for (let i = 0; i < count; i++) {
        const ang = (i / Math.max(1, count)) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
        const dist = 78 + Math.random() * 58;
        const sx = coreX + Math.cos(ang) * dist;
        const sy = coreY + Math.sin(ang) * dist * 0.85;
        const speed = dist / 0.19;
        this.world.sparks.push({
          x: sx,
          y: sy,
          vx: -Math.cos(ang) * speed,
          vy: -Math.sin(ang) * speed * 0.85,
          r: 2.2 + Math.random() * 1.8,
          color: i % 3 === 0 ? '#ffffff' : color,
          life: 0.18 + Math.random() * 0.05,
          maxLife: 0.23,
          streak: true,
          kind: 'inward',
          gravity: 0,
          targetX: coreX,
          targetY: coreY,
        });
      }
      return;
    }

    // Eruption: upward radiant Ki shards + rising swirling embers + high-speed streaks
    const shardCount = clampParticleCount(16, scale, this.world.sparks.length, 165);
    for (let i = 0; i < shardCount; i++) {
      const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * Math.PI * 1.45;
      const spd = 210 + Math.random() * 230;
      this.world.sparks.push({
        x: coreX + (Math.random() - 0.5) * 28,
        y: coreY + (Math.random() - 0.5) * 32,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        r: 4.4 + Math.random() * 3.8,
        color: i % 3 === 0 ? '#ffffff' : color,
        life: 0.42 + Math.random() * 0.28,
        maxLife: 0.7,
        streak: false,
        kind: 'shard',
        gravity: -40,
        drag: 0.16,
        rot: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 14,
      });
    }

    const emberCount = clampParticleCount(20, scale, this.world.sparks.length, 165);
    for (let i = 0; i < emberCount; i++) {
      const life = 0.58 + Math.random() * 0.42;
      this.world.sparks.push({
        x: f.x + (Math.random() - 0.5) * 76,
        y: f.y - 8 - Math.random() * 82,
        vx: (Math.random() - 0.5) * 44,
        vy: -135 - Math.random() * 145,
        r: 2.8 + Math.random() * 3.0,
        color: i % 4 === 0 ? '#ffffff' : color,
        life,
        maxLife: life,
        streak: false,
        kind: 'ember',
        gravity: -95,
        swirlFreq: 6 + Math.random() * 5,
        swirlAmp: 38 + Math.random() * 44,
        swirlPhase: Math.random() * Math.PI * 2,
      });
    }
  }

  private spawnDust(x: number, y: number, dir: number, count: number): void {
    const theme = ARENA_META[this.world.arenaTheme];
    const budgetCount = clampParticleCount(count, this.getParticleScale(), this.world.dustClouds.length, 38);
    for (let i = 0; i < budgetCount; i++) {
      this.world.dustClouds.push({
        x: x + (Math.random() - 0.5) * 22,
        y: y - 4,
        vx: dir * (55 + Math.random() * 95),
        vy: -14 - Math.random() * 30,
        r: 7 + Math.random() * 9,
        life: 0.4 + Math.random() * 0.24,
        maxLife: 0.64,
        color: i % 2 === 0 ? theme.dustColor : theme.rockColor,
      });
    }
    if (this.world.dustClouds.length > 38) {
      this.world.dustClouds.splice(0, this.world.dustClouds.length - 38);
    }
  }

  private spawnLevitatingRocks(centerX: number, count: number): void {
    const theme = ARENA_META[this.world.arenaTheme];
    for (let i = 0; i < count; i++) {
      this.world.rocks.push({
        x: centerX + (Math.random() - 0.5) * 110,
        y: this.world.floorY + 2,
        vx: (Math.random() - 0.5) * 24,
        vy: -52 - Math.random() * 68,
        size: 3.5 + Math.random() * 5.2,
        rot: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 4.5,
        color: theme.rockColor,
        shade: theme.rockShade,
        life: 0.85 + Math.random() * 0.55,
        maxLife: 1.4,
        floating: true,
      });
    }
    if (this.world.rocks.length > 30) {
      this.world.rocks.splice(0, this.world.rocks.length - 30);
    }
  }

  private spawnExplosionRocks(x: number, y: number, count: number): void {
    const theme = ARENA_META[this.world.arenaTheme];
    for (let i = 0; i < count; i++) {
      const a = -Math.PI * (0.15 + Math.random() * 0.7);
      const s = 130 + Math.random() * 190;
      this.world.rocks.push({
        x: x + (Math.random() - 0.5) * 24,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        size: 3.5 + Math.random() * 4.5,
        rot: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 12,
        color: theme.rockColor,
        shade: theme.rockShade,
        life: 0.75 + Math.random() * 0.35,
        maxLife: 1.1,
        floating: false,
      });
    }
    if (this.world.rocks.length > 30) {
      this.world.rocks.splice(0, this.world.rocks.length - 30);
    }
  }

  private spawnLightning(x: number, y: number, color: string, radius: number): void {
    const pts = [];
    let cx = x + (Math.random() - 0.5) * radius * 0.85;
    let cy = y - radius * 0.85;
    pts.push({ x: cx, y: cy });
    for (let i = 1; i <= 5; i++) {
      cx += (Math.random() - 0.5) * 34;
      cy += (radius * 1.38) / 5;
      pts.push({ x: cx, y: cy });
    }
    this.world.lightningArcs.push({ pts, color, life: 0.14, maxLife: 0.14 });
    if (this.world.lightningArcs.length > 10) this.world.lightningArcs.shift();
  }

  private spawnAfterimage(f: Fighter, alpha: number): void {
    const scale = this.getParticleScale();
    const cap = scale < 0.8 ? 8 : 16;
    if (scale < 0.8 && this.world.afterimages.length >= cap) return;
    this.world.afterimages.push({
      x: f.x,
      y: f.y,
      facing: f.facing,
      torsoTilt: f.torsoTilt,
      headTilt: f.headTilt,
      joints: { ...f.joints },
      style: f.style,
      pose: resolveSpritePose(f),
      hueShift: f.hueShift,
      powered: f.powerTimer > 0,
      life: 0.24,
      maxLife: 0.24,
      alpha,
    });
    if (this.world.afterimages.length > cap) this.world.afterimages.shift();
  }

  private addFloatText(x: number, y: number, text: string, color: string, size = 18): void {
    const safeX = Math.max(54, Math.min(this.world.w - 54, x));
    const safeY = Math.max(140, y);
    this.world.floatTexts.push({
      x: safeX,
      y: safeY,
      text,
      color,
      size,
      scale: 1.48,
      vy: -68,
      life: 0.86,
      maxLife: 0.86,
    });
    if (this.world.floatTexts.length > 14) this.world.floatTexts.shift();
  }

  private applyHit(
    target: Fighter,
    baseAmount: number,
    attacker: Fighter,
    isCrit: boolean,
    cx?: number,
    cy?: number,
    knockVx?: number,
    knockVy?: number,
  ): void {
    if (this.world.koBanner || target.state === 'ko') return;
    const perk = ELEMENT_PERKS[attacker.style.key];
    const modMeta = ROUND_MODIFIER_META[this.world.roundModifier];
    const overloadCrit = this.world.roundModifier === 'element_overload' ? 0.14 : 0;
    const effectiveCrit = isCrit || ((perk.critBonus + overloadCrit) > 0 && Math.random() < perk.critBonus + overloadCrit);
    const dmg = computeDamage(
      baseAmount,
      attacker.powerTimer > 0,
      effectiveCrit,
      perk.damageMult * modMeta.damageMult,
    );
    target.hp = Math.max(0, target.hp - dmg);
    this.roundFighterDamage[attacker.side] = (this.roundFighterDamage[attacker.side] || 0) + dmg;

    if (!this.desperatePromptSent && !this.world.koBanner && !this.world.bossRaid?.active) {
      if (this.world.p1.hp <= this.world.p1.maxHp * 0.45 && this.world.p1.hp < this.world.p2.hp - 80) {
        this.desperatePromptSent = true;
        this.pushNotif(`${this.world.p1.name} TERDESAK! KETIK BANTU 1!`, '#ef4444');
      } else if (this.world.p2.hp <= this.world.p2.maxHp * 0.45 && this.world.p2.hp < this.world.p1.hp - 80) {
        this.desperatePromptSent = true;
        this.pushNotif(`${this.world.p2.name} TERDESAK! KETIK BANTU 2!`, '#ef4444');
      }
    }

    target.hitFlash = effectiveCrit ? 0.17 : 0.14;
    target.action = null;
    target.state = 'hurt';
    target.stateTimer = effectiveCrit ? 0.36 : 0.22;

    const dir = target.x >= attacker.x ? 1 : -1;
    target.vx = dir * (knockVx ?? (effectiveCrit ? 295 : 145));
    target.vy = knockVy ?? (effectiveCrit ? -190 : -55);
    target.isAirborne = target.vy < -90 || target.y < this.world.floorY - 8;
    target.squashX = 0.76;
    target.squashY = 1.26;

    const hx = typeof cx === 'number' ? cx : (attacker.x + target.x) * 0.5;
    const hy = typeof cy === 'number' ? cy : target.y - 58;
    this.spawnSparks(
      hx,
      hy,
      effectiveCrit ? '#fde047' : attacker.style.spark,
      effectiveCrit ? 22 : 11,
      effectiveCrit ? 285 : 175,
      true,
    );
    this.spawnShockRing(
      hx,
      hy,
      effectiveCrit ? '#ffffff' : attacker.style.spark,
      effectiveCrit ? 68 : 34,
      effectiveCrit ? 68 : 34,
      effectiveCrit ? 4.0 : 3.4,
    );
    this.spawnImpactStar(hx, hy, effectiveCrit ? '#fde047' : attacker.style.spark, effectiveCrit ? 52 : 26, effectiveCrit ? 12 : 7);
    this.spawnDust(target.x, this.world.floorY, -dir, effectiveCrit ? 5 : 2);
    this.addFloatText(
      target.x + (Math.random() - 0.5) * 18,
      target.y - 242,
      effectiveCrit ? `CRIT -${dmg}` : `-${dmg}`,
      effectiveCrit ? '#fde047' : '#ffffff',
      effectiveCrit ? 23 : 18,
    );

    if (effectiveCrit) {
      this.world.hitstop = 0.068;
      this.world.impactFlash = 0.085;
      this.world.impactFlashInvert = true;
      this.world.speedLineAlpha = Math.max(this.world.speedLineAlpha, 0.42);
      this.world.floorDamage = advanceFloorDamage(this.world.floorDamage, 5);
      this.addTrauma(0.72);
      this.spawnExplosionRocks(hx, Math.min(this.world.floorY, hy + 20), 4);
      target.comboCount = 0;
      target.comboTimer = 0;
    } else {
      this.addTrauma(0.24);
    }

    // Apply real Elemental Combat Passives
    if (perk.burnDuration > 0 && target.hp > 0) {
      target.burnTimer = perk.burnDuration;
      target.burnTickCd = Math.min(target.burnTickCd > 0 ? target.burnTickCd : 0.72, 0.72);
      target.burnAttackerSide = attacker.side;
    }
    if (perk.chillDuration > 0 && target.hp > 0) {
      target.chillTimer = perk.chillDuration;
      this.spawnSparks(target.x, target.y - 54, '#7dd3fc', 5, 110, false);
    }
    if (attacker.style.key === 'amber' && effectiveCrit && target.hp > 0) {
      target.shockTimer = 0.45;
      this.spawnLightning(target.x, target.y - 54, '#fde047', 68);
    }
    if (perk.lifestealRatio > 0 && attacker.hp < attacker.maxHp) {
      const healAmt = Math.max(2, Math.round(dmg * perk.lifestealRatio));
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + healAmt);
      if (effectiveCrit || healAmt >= 7) {
        this.addFloatText(attacker.x, attacker.y - 210, `+${healAmt}`, '#34d399', 13);
      }
    }
    if (perk.rageSiphon > 0) {
      target.rage = clampRage(target.rage - perk.rageSiphon * 0.5);
      this.gainRage(attacker, perk.rageSiphon, 'VOID SIPHON');
    }

    attacker.comboCount += 1;
    attacker.comboTimer = 2.6;
    AudioFX.hit(effectiveCrit, attacker.comboCount, attacker.style.key);

    if (target.hp <= 0) {
      this.handleKO(attacker);
    } else {
      this.gainRage(attacker, effectiveCrit ? 11 : 7, attacker.name);
      const targetRageGain = target.chillTimer > 0 ? (effectiveCrit ? 13 : 9) : effectiveCrit ? 18 : 12;
      this.gainRage(target, targetRageGain, target.name);
    }
    this.emitHud();
  }

  private handleKO(winner: Fighter): void {
    if (this.world.koBanner) return;
    const loser = winner.side === 'p1' ? this.world.p2 : this.world.p1;

    if (this.matchMode === 'tag2v2' && this.tagTeam?.active) {
      const partner = loser.side === 'p1' ? this.tagTeam.p1Partner : this.tagTeam.p2Partner;
      if (!partner.ko && partner.hp > 0) {
        if (this.triggerTagSwap(loser.side, partner.name, true)) {
          return;
        }
      }
    }

    loser.action = null;
    loser.state = 'ko';
    loser.burnTimer = 0;
    loser.chillTimer = 0;
    loser.shockTimer = 0;
    loser.vx = -loser.facing * 320;
    loser.vy = -275;

    winner.action = null;
    winner.state = 'win';
    winner.wins += 1;
    this.leaderboard = recordLeaderboardWin(this.leaderboard, winner.name);
    saveLeaderboard(this.leaderboard);
    this.addViewerScore(winner.name, 10);
    this.awardViewerProgressEvent(winner.name, 'win', true);
    this.awardViewerProgressEvent(loser.name, 'loss', true);
    this.syncFighterProgress(winner);
    this.syncFighterProgress(loser);

    if (this.matchMode === 'survival' && this.survival?.active) {
      if (winner.name.toLowerCase() === this.survival.championName.toLowerCase()) {
        this.survival.defeatedCount += 1;
        if (this.survival.wave > this.survivalBestWave) {
          this.survivalBestWave = this.survival.wave;
          saveSurvivalBestWave(this.survivalBestWave);
        }
        this.survival.bestWave = Math.max(this.survival.bestWave, this.survivalBestWave);
      } else {
        this.pushNotif(
          `SURVIVAL BERAKHIR di Wave ${this.survival.wave}! ${winner.name} jadi Champion baru!`,
          '#ef4444',
        );
        this.survival.championName = winner.name;
        this.survival.wave = 1;
        this.survival.defeatedCount = 1;
      }
    }

    this.world.beamClash = null;
    this.world.ultimateSeq = null;
    this.world.flurryClash = null;

    this.spawnShockRing(loser.x, loser.y - 54, winner.style.spark, 145, 145, 5.5);
    this.spawnShockRing(loser.x, loser.y - 54, '#ffffff', 96, 96, 3.2);
    this.spawnImpactStar(loser.x, loser.y - 54, '#ffffff', 78, 12);
    this.spawnSparks(loser.x, loser.y - 54, winner.style.spark, 38, 340, true);
    this.spawnExplosionRocks(loser.x, this.world.floorY, 8);
    this.addCrater(loser.x, 96, 28);

    this.world.koSlowMoTimer = 1.25;
    this.world.koZoomFocusX = Math.max(80, Math.min(this.world.w - 80, (winner.x + loser.x) * 0.5));
    this.world.koZoomFocusY = Math.min(this.world.floorY - 40, Math.max(180, (winner.y + loser.y) * 0.5 - 32));
    this.world.mangaSlashFlash = 0.28;
    this.world.mangaSlashAngle = -0.34 - Math.random() * 0.24;
    this.world.hitstop = 0.11;
    this.world.impactFlash = 0.16;
    this.world.impactFlashInvert = true;
    this.world.speedLineAlpha = 0.92;
    this.addTrauma(1.0);
    AudioFX.finisherSlash();
    AudioFX.koSlowMoBoom();
    AudioFX.impactBoom();
    AudioFX.announce('ko', winner.name);

    const bounty = computeChampionBounty(loser.wins);
    if (bounty.active) {
      this.addViewerScore(winner.name, bounty.bountyPoints);
      winner.hp = Math.min(winner.maxHp, winner.hp + 200);
      AudioFX.kingSlayerSfx();
      this.addFloatText(
        winner.x,
        winner.y - 256,
        `PENUMBANG RAJA! +${bounty.bountyPoints} POIN`,
        '#fde047',
        16,
      );
      this.pushNotif(
        `BOUNTY CAIR! ${winner.name} tumbangkan ${loser.name} (${loser.wins}x) +${bounty.bountyPoints} Poin!`,
        '#eab308',
      );
    }

    const baseRecap = buildRoundRecap({
      winnerName: winner.name,
      winnerSide: winner.side,
      winnerWins: winner.wins,
      fighterDamage: this.roundFighterDamage,
      p1Name: this.world.p1.name,
      p2Name: this.world.p2.name,
      viewerDamage: this.roundViewerDamage,
      roundGifters: this.roundGifters,
      overallGifters: this.gifters,
      chatCounts: this.roundChatCounts,
    });
    this.roundRecap = {
      ...baseRecap,
      winnerLevel: winner.level || 1,
      winnerStreak: winner.winStreak || 1,
      winnerStyle: winner.style.key,
      modeBadge: this.tournament?.active
        ? `TURNAMEN ${this.tournament.size}P`
        : this.matchMode === 'survival' && this.survival?.active
          ? `SURVIVAL WAVE ${this.survival.wave}`
          : this.matchMode === 'tag2v2'
            ? '2v2 TAG TEAM'
            : '1v1 DUEL',
    };

    this.world.koBanner = {
      text: `${winner.name} WINS!`,
      slide: 0,
      timer: 3.6,
      winnerSide: winner.side,
    };

    if (this.tournament?.active) {
      const { next, champion } = advanceTournamentWinner(this.tournament, winner.name);
      this.tournament = next;
      if (champion) {
        this.addViewerScore(champion, 50);
        AudioFX.winFanfare();
        this.pushNotif(`JUARA TURNAMEN: ${champion.toUpperCase()}! (+50 Poin)`, '#eab308');
        this.world.koBanner = {
          text: `JUARA: ${champion.toUpperCase()}!`,
          slide: 0,
          timer: 4.4,
          winnerSide: winner.side,
        };
      } else {
        const roundLabel = formatTournamentRoundLabel(next.round, next.maxRounds);
        const upcoming = getCurrentTournamentMatch(next);
        this.pushNotif(
          `TURNAMEN · ${roundLabel}: ${upcoming ? `${upcoming.p1} vs ${upcoming.p2}` : 'Lanjut!'}`,
          '#f59e0b',
        );
      }
    } else {
      this.pushNotif(`${winner.name} FINISHER KO! (${winner.wins} streak)`, '#d97706');
    }
    this.emitHud();
  }

  private nextMatch(): void {
    this.world.assistStrikers = [];
    this.roundFighterDamage = { p1: 0, p2: 0 };
    this.roundViewerDamage = {};
    this.roundChatCounts = {};
    this.teamBurstState = createTeamChatBurstState();
    this.lastElementBySide = {};
    this.roundGifters = [];
    this.roundRecap = null;
    this.desperatePromptSent = false;

    if (this.tournament?.active) {
      const nextMatch = getCurrentTournamentMatch(this.tournament);
      if (nextMatch) {
        this.roundsPlayed += 1;
        this.applyTournamentMatch(nextMatch);
        const prevTheme = this.world.arenaTheme;
        const autoNext = pickNextArenaTheme(prevTheme, this.settings.arenaMode);
        const hasArenaVotes = Object.values(this.arenaVotes).some((c) => (c || 0) > 0);
        this.world.arenaTheme = hasArenaVotes
          ? pickWinningArenaVote(this.arenaVotes, autoNext)
          : autoNext;
        this.arenaVotes = {};
        this.world.floorDamage = 0;
        this.world.koSlowMoTimer = 0;
        this.world.mangaSlashFlash = 0;
        this.world.arenaEvent = null;
        this.world.meteors = [];
        this.world.craters = [];
        const label = formatTournamentRoundLabel(this.tournament.round, this.tournament.maxRounds);
        this.pushNotif(`${label}: ${nextMatch.p1} VS ${nextMatch.p2}!`, '#f59e0b');
        this.triggerDuelIntro(`TURNAMEN · ${label}`, `${nextMatch.p1} VS ${nextMatch.p2}`);
        return;
      }
    } else if (this.tournament && this.tournament.champion) {
      this.tournament = null;
    }

    if (
      this.matchMode === '1v1' &&
      shouldTriggerAutoPilotTournament({
        autoPilot: this.settings.autoPilotTournament,
        targetSize: this.settings.autoPilotTournamentSize,
        queueLength: this.queue.length,
        realJoinedCount: this.realJoinedCount,
        tournamentActive: Boolean(this.tournament?.active),
        bossActive: Boolean(this.world.bossRaid?.active),
        matchMode: this.matchMode,
      })
    ) {
      this.startTournament(this.settings.autoPilotTournamentSize);
      return;
    }

    this.queue = ensureQueueSize(this.queue, 6);
    const nextName = this.queue.shift() || 'Raka';
    const nextKey = nextName.toLowerCase();
    const { w, floorY, koBanner } = this.world;
    const loserSide: FighterSide = koBanner && koBanner.winnerSide === 'p1' ? 'p2' : 'p1';
    const survivor = loserSide === 'p2' ? this.world.p1 : this.world.p2;
    const targetMaxHp = sanitizeFighterMaxHp(this.settings.fighterMaxHp);

    let survivalWave = 1;
    if (this.matchMode === 'survival' && this.survival?.active) {
      this.survival.wave += 1;
      survivalWave = this.survival.wave;
      if (survivalWave > this.survivalBestWave) {
        this.survivalBestWave = survivalWave;
        saveSurvivalBestWave(this.survivalBestWave);
      }
      this.survival.bestWave = Math.max(this.survival.bestWave, this.survivalBestWave);
    }

    const challengerMaxHp =
      this.matchMode === 'survival' && this.survival?.active
        ? computeSurvivalChallengerHp(targetMaxHp, survivalWave)
        : targetMaxHp;

    const existingStyle = this.viewerStyles.get(nextKey);
    const nextStyle: FighterStyleKey =
      existingStyle && existingStyle !== survivor.style.key
        ? existingStyle
        : pickStyleForViewer(nextName, survivor.style.key, [survivor.style.key]);
    this.viewerStyles.set(nextKey, nextStyle);
    const nextHueShift = this.viewerHueShifts.get(nextKey) ?? 0;

    if (this.viewerTeams.has(nextKey)) {
      this.claimedSides.add(loserSide);
    } else {
      this.claimedSides.delete(loserSide);
    }

    this.roundsPlayed += 1;
    const nextMod = pickNextRoundModifier(this.roundsPlayed, this.world.roundModifier);
    this.world.roundModifier = nextMod;
    const modMeta = ROUND_MODIFIER_META[nextMod];

    const challenger = makeFighter(
      loserSide,
      nextName,
      0,
      nextStyle,
      w,
      floorY,
      challengerMaxHp,
    );
    challenger.hueShift = nextHueShift;
    if (modMeta.hpStartRatio < 1 && this.matchMode !== 'survival') {
      challenger.hp = Math.max(120, Math.round(challenger.maxHp * modMeta.hpStartRatio));
      challenger.displayHp = challenger.hp;
    }

    const applySurvivorHeal = (f: Fighter, posX: number) => {
      f.maxHp = targetMaxHp;
      const healed =
        this.matchMode === 'survival' && this.survival?.active
          ? computeSurvivalRecovery(f.hp, targetMaxHp)
          : Math.min(targetMaxHp, f.hp + Math.round(targetMaxHp * 0.3));
      f.hp =
        modMeta.hpStartRatio < 1 && this.matchMode !== 'survival'
          ? Math.min(healed, Math.max(120, Math.round(targetMaxHp * modMeta.hpStartRatio)))
          : healed;
      f.displayHp = f.hp;
      f.state = 'idle';
      f.action = null;
      f.comboCount = 0;
      f.comboTimer = 0;
      f.x = posX;
      f.y = floorY;
      f.vx = 0;
      f.vy = 0;
    };

    if (loserSide === 'p2') {
      applySurvivorHeal(this.world.p1, w * 0.26);
      this.world.p2 = challenger;
    } else {
      applySurvivorHeal(this.world.p2, w * 0.74);
      this.world.p1 = challenger;
    }

    this.syncFighterProgress(this.world.p1);
    this.syncFighterProgress(this.world.p2);

    if (this.matchMode === 'tag2v2') {
      this.tagTeam = this.createTagTeamPartners();
    }

    const prevTheme = this.world.arenaTheme;
    const autoNext = pickNextArenaTheme(prevTheme, this.settings.arenaMode);
    const hasArenaVotes = Object.values(this.arenaVotes).some((c) => (c || 0) > 0);
    const nextTheme = hasArenaVotes
      ? pickWinningArenaVote(this.arenaVotes, autoNext)
      : autoNext;
    this.arenaVotes = {};
    this.world.arenaTheme = nextTheme;
    this.world.floorDamage = 0;
    this.world.koSlowMoTimer = 0;
    this.world.mangaSlashFlash = 0;
    this.world.arenaEvent = null;
    this.world.meteors = [];
    this.world.craters = [];
    this.world.koBanner = null;
    this.world.transformSeq = null;
    this.world.kiOrbs = [];
    this.world.orbPickups = [];
    this.world.smearArcs = [];
    this.world.afterimages = [];
    this.world.flurryClash = null;
    this.world.ultimateSeq = null;
    this.votes = { p1: 0, p2: 0 };
    this.pushNotif(`${nextName} (${STYLE_DISPLAY_NAMES[nextStyle]}) masuk!`, '#2563eb');
    if (nextMod !== 'normal') {
      this.pushNotif(`${modMeta.label}: ${modMeta.description}`, modMeta.badgeBg);
    }
    const champBounty = computeChampionBounty(survivor.wins);
    if (champBounty.active) {
      this.pushNotif(
        `${champBounty.tierLabel}: ${survivor.name} (${survivor.wins}x) · Bounty +${champBounty.bountyPoints} Poin!`,
        '#d97706',
      );
    }
    if (nextTheme !== prevTheme) {
      this.pushNotif(`ARENA: ${ARENA_META[nextTheme].name.toUpperCase()}!`, '#0284c7');
    }
    const bossInterval = sanitizeBossInterval(this.settings.bossAutoInterval);
    const bossIncoming =
      this.matchMode === '1v1' &&
      this.settings.autoBossRaid &&
      !this.world.bossRaid &&
      this.roundsPlayed % bossInterval === 0;
    if (bossIncoming) {
      const tId = window.setTimeout(() => {
        this.startBossRaid();
      }, 1600);
      this.timers.push(tId);
      this.emitHud();
    } else {
      const introMode =
        this.matchMode === 'survival' && this.survival?.active
          ? `SURVIVAL WAVE ${this.survival.wave}`
          : this.matchMode === 'tag2v2'
            ? '2v2 TAG CLASH'
            : nextMod !== 'normal'
              ? modMeta.shortTag
              : '1v1 DUEL';
      this.triggerDuelIntro(introMode, `${this.world.p1.name} VS ${this.world.p2.name}`);
    }
  }

  public startBossRaid(customHp?: number): void {
    AudioFX.unlock();
    const hp = typeof customHp === 'number' && customHp > 0 ? customHp : BOSS_RAID_CONFIG.defaultHp;
    const boss = initBossRaidState(hp);
    boss.x = this.world.w * 0.72;
    boss.y = this.world.floorY;
    boss.homeX = this.world.w * 0.72;
    boss.targetX = this.world.w * 0.66;
    boss.pose = 'idle';
    boss.stepPhase = 0;
    this.world.bossRaid = boss;
    this.world.beamClash = null;
    this.world.ultimateSeq = null;
    this.world.flurryClash = null;
    this.world.koBanner = null;
    this.world.duelIntro = null;
    this.world.kiOrbs = [];
    this.world.orbPickups = [];
    this.world.floatTexts = [];
    this.world.koSlowMoTimer = 0;
    this.raidAutoAttackCd = 0.7;
    this.raidNextActor = 'p1';
    this.bossWalkTimer = 0.8;
    this.bossStepDustCd = 0;

    // Both fighters face right together as a grounded raid vanguard
    this.world.p1.x = this.world.w * 0.17;
    this.world.p1.y = this.world.floorY;
    this.world.p1.vx = 0;
    this.world.p1.vy = 0;
    this.world.p1.facing = 1;
    this.world.p1.state = 'idle';
    this.world.p1.action = null;
    this.world.p1.comboCount = 0;
    this.world.p1.hp = Math.max(this.world.p1.hp, Math.round(this.world.p1.maxHp * 0.7));

    this.world.p2.x = this.world.w * 0.34;
    this.world.p2.y = this.world.floorY;
    this.world.p2.vx = 0;
    this.world.p2.vy = 0;
    this.world.p2.facing = 1;
    this.world.p2.state = 'idle';
    this.world.p2.action = null;
    this.world.p2.comboCount = 0;
    this.world.p2.hp = Math.max(this.world.p2.hp, Math.round(this.world.p2.maxHp * 0.7));

    AudioFX.announce('boss_incoming');
    this.pushNotif('PERINGATAN! BOSS RAID VOIDRAX MUNCUL!', '#dc2626');
    this.emitHud();
  }

  public endBossRaid(defeated = false): void {
    if (!this.world.bossRaid) return;
    const boss = this.world.bossRaid;

    if (defeated) {
      boss.victoryTimer = 3.5;
      boss.attack = null;
      boss.hp = 0;
      const topRaider = boss.topRaiders[0];
      boss.mvpName = topRaider ? topRaider.name : 'Penonton';
      boss.mvpDamage = topRaider ? topRaider.damage : 0;

      this.world.impactFlash = 0.22;
      this.world.impactFlashInvert = true;
      this.world.koSlowMoTimer = 1.1;
      this.world.koZoomFocusX = boss.x;
      this.world.koZoomFocusY = boss.y;
      this.addTrauma(1.0);
      AudioFX.koSlowMoBoom();
      AudioFX.announce('boss_defeated', boss.mvpName);

      if (topRaider) {
        this.gifters = recordGifterContribution(this.gifters, topRaider.name, 500);
        saveGifters(this.gifters);
        this.showSpotlight(topRaider.name, 500, 'MVP BOSS RAID!');
      }
      this.pushNotif(`BOSS VOIDRAX KALAH! MVP: ${boss.mvpName}!`, '#facc15');
    } else {
      this.world.bossRaid = null;
      this.pushNotif('Boss Raid dihentikan', '#64748b');
    }
    this.emitHud();
  }

  public attackBossRaid(
    sender: string,
    damage: number,
    type: 'ki' | 'melee' | 'ultimate' = 'ki',
  ): void {
    const boss = this.world.bossRaid;
    if (!boss || !boss.active || boss.hp <= 0 || boss.defeatTimer > 0) return;

    const prevPhase = boss.phase;
    boss.hp = Math.max(0, boss.hp - damage);
    boss.hitFlash = 0.22;
    if (boss.attack?.phase !== 'strike') {
      boss.pose = 'hurt';
    }
    const nextPhase = computeBossPhase(boss.hp, boss.maxHp);
    boss.phase = nextPhase;
    if (nextPhase > prevPhase && boss.hp > 0) {
      const pMeta = BOSS_PHASE_META[nextPhase];
      boss.title = pMeta.title;
      boss.phaseTransitionTimer = 2.0;
      boss.attackCd = Math.min(boss.attackCd, 0.9);
      this.world.impactFlash = 0.18;
      this.world.impactFlashInvert = true;
      this.addTrauma(0.85);
      this.spawnShockRing(boss.x, boss.y - 108, pMeta.accentHex, 150, 150, 5.5);
      this.spawnShockRing(boss.x, this.world.floorY, '#ffffff', 165, 36, 4.2);
      this.spawnSparks(boss.x, boss.y - 110, pMeta.accentHex, 28, 300, true);
      this.spawnLevitatingRocks(boss.x, 7);
      AudioFX.impactBoom();
      this.pushNotif(
        `VOIDRAX MEMASUKI ${pMeta.badgeLabel}: ${pMeta.title}!`,
        nextPhase === 3 ? '#d97706' : '#e11d48',
      );
    }

    const res = recordBossRaidDamage(boss.raiders, sender, damage);
    boss.raiders = res.raiders;
    boss.topRaiders = res.topRaiders;

    const hitX = boss.x + boss.lungeX + (Math.random() - 0.5) * 64;
    const hitY = boss.y - 135 + (Math.random() - 0.5) * 56;

    const isHeavy = damage > 180;
    // Natural physical hit recoil on Voidrax
    boss.lungeX = Math.min(28, boss.lungeX + (isHeavy ? 14 : 6));
    boss.squashX = isHeavy ? 0.91 : 0.96;
    boss.squashY = isHeavy ? 1.09 : 1.04;
    boss.tilt = Math.min(0.16, boss.tilt + (isHeavy ? 0.09 : 0.04));

    this.spawnSparks(hitX, hitY, isHeavy ? '#facc15' : '#c084fc', isHeavy ? 16 : 8, isHeavy ? 260 : 170, true);
    this.spawnShockRing(hitX, hitY, isHeavy ? '#ffffff' : '#a855f7', isHeavy ? 68 : 34, isHeavy ? 68 : 34, 3.5);
    this.addFloatText(hitX, hitY - 14, `${sender} -${damage}!`, isHeavy ? '#fde047' : '#e0e7ff', isHeavy ? 20 : 15);
    this.world.floorDamage = advanceFloorDamage(this.world.floorDamage, isHeavy ? 4 : 1.5);
    this.addTrauma(isHeavy ? 0.42 : 0.16);
    this.addViewerScore(sender, isHeavy ? 3 : 1);

    AudioFX.hit(isHeavy, 2);

    // Vanguard fighter animation reaction (skip KO'd fighters)
    const alive = [this.world.p1, this.world.p2].filter((f) => f.state !== 'ko');
    if (alive.length > 0) {
      const actor = alive[Math.floor(Math.random() * alive.length)];
      actor.facing = 1;
      const move =
        type === 'ultimate'
          ? 'rush'
          : type === 'ki'
            ? 'barrage'
            : pickNextMeleeAction(140, actor.lastActionType);
      actor.lastActionType = move;
      actor.action = {
        type: move,
        phase: 'impact',
        timer: 0.18,
        step: 0,
        maxSteps: 1,
        hitDone: true,
      };
      actor.state = type === 'ultimate' ? 'ultimateFire' : 'idle';
      actor.stateTimer = 0.24;
      if (type !== 'ki') {
        this.spawnAfterimage(actor, 0.45);
        actor.vx = 180;
      }
    }

    if (boss.hp <= 0) {
      this.endBossRaid(true);
    } else {
      this.emitHud();
    }
  }

  private setJointTargets(f: Fighter, target: Partial<JointPose>, dt: number): void {
    const k = Math.min(1, dt * 22);
    for (const key of Object.keys(target) as Array<keyof JointPose>) {
      const val = target[key];
      if (typeof val === 'number') {
        f.joints[key] += (val - f.joints[key]) * k;
      }
    }
  }

  private updateRibbons(f: Fighter, dt: number): void {
    const powered =
      f.powerTimer > 0 ||
      f.state === 'beam' ||
      f.state === 'beamCharge' ||
      f.state === 'ultimateCharge' ||
      f.state === 'ultimateFire';
    const wind = -f.facing * (powered ? 24 : 11) - f.vx * 0.04;

    f.scarf[0].x = f.x - f.facing * 7;
    f.scarf[0].y = f.y - 74;
    for (let i = 1; i < f.scarf.length; i++) {
      const prev = f.scarf[i - 1];
      const cur = f.scarf[i];
      const flutter = Math.sin(this.world.time * 16 - i * 1.15 + f.bounce) * (3 + i * 0.9);
      cur.x += (prev.x + wind * 0.42 - cur.x) * Math.min(1, dt * 20);
      cur.y += (prev.y + 1.8 + flutter * 0.48 - cur.y) * Math.min(1, dt * 20);
    }

    f.beltTail[0].x = f.x - f.facing * 4;
    f.beltTail[0].y = f.y - 36;
    for (let i = 1; i < f.beltTail.length; i++) {
      const prev = f.beltTail[i - 1];
      const cur = f.beltTail[i];
      const flutter = Math.cos(this.world.time * 14 - i * 1.1 + f.bounce) * (2.6 + i * 0.75);
      cur.x += (prev.x + wind * 0.34 - cur.x) * Math.min(1, dt * 18);
      cur.y += (prev.y + 4.4 + flutter * 0.38 - cur.y) * Math.min(1, dt * 18);
    }
  }

  private updateFighter(f: Fighter, opp: Fighter, dt: number): void {
    const { floorY, w } = this.world;
    const enraged = isFighterEnraged(f);
    f.bounce += dt * (enraged ? 9.8 : 5.4);
    f.auraPhase += dt * (enraged ? 4.8 : 2.1);
    f.displayHp += (f.hp - f.displayHp) * Math.min(1, dt * 4.2);

    if (f.hitFlash > 0) f.hitFlash -= dt;
    if (f.vanishFlash > 0) f.vanishFlash -= dt;
    if (f.transformFlash > 0) f.transformFlash = Math.max(0, f.transformFlash - dt);
    if (f.powerTimer > 0) f.powerTimer = Math.max(0, f.powerTimer - dt);

    const eruptThreshold = (f.transformDuration || KI_TRANSFORM_DURATION_SEC) - KI_GATHER_DURATION_SEC;
    if (f.powerBurstPending) {
      if (f.transformFlash <= eruptThreshold) {
        this.executePowerUpEruption(f);
      } else if (Math.random() < 0.72 && this.world.sparks.length < 160) {
        const ang = Math.random() * Math.PI * 2;
        const dist = 68 + Math.random() * 44;
        const coreY = f.y - 68;
        this.world.sparks.push({
          x: f.x + Math.cos(ang) * dist,
          y: coreY + Math.sin(ang) * dist * 0.8,
          vx: -Math.cos(ang) * 420,
          vy: -Math.sin(ang) * 340,
          r: 2 + Math.random() * 1.4,
          color: Math.random() < 0.35 ? '#ffffff' : f.style.spark,
          life: 0.14,
          maxLife: 0.14,
          streak: true,
          kind: 'inward',
          gravity: 0,
          targetX: f.x,
          targetY: coreY,
        });
      }
    }
    if (f.shockTimer > 0) {
      f.shockTimer = Math.max(0, f.shockTimer - dt);
      if (Math.random() < 0.28) {
        this.spawnLightning(f.x, f.y - 54, '#fde047', 42);
      }
    }
    if (f.chillTimer > 0) {
      f.chillTimer = Math.max(0, f.chillTimer - dt);
      if (Math.random() < 0.22) {
        this.spawnSparks(f.x + (Math.random() - 0.5) * 26, f.y - 46 - Math.random() * 24, '#7dd3fc', 1, 45, false);
      }
    }
    if (f.elementalAffliction && f.elementalAffliction.timer > 0) {
      f.elementalAffliction.timer = Math.max(0, f.elementalAffliction.timer - dt);
      if (Math.random() < 0.22) {
        this.spawnSparks(
          f.x + (Math.random() - 0.5) * 26,
          f.y - 48 - Math.random() * 26,
          FIGHTER_STYLES[f.elementalAffliction.style].spark,
          1,
          55,
          false,
        );
      }
      if (f.elementalAffliction.timer <= 0) {
        f.elementalAffliction = null;
      }
    }
    if (f.burnTimer > 0 && f.state !== 'ko' && !this.world.koBanner) {
      f.burnTimer = Math.max(0, f.burnTimer - dt);
      f.burnTickCd -= dt;
      if (Math.random() < 0.28) {
        this.spawnSparks(f.x + (Math.random() - 0.5) * 28, f.y - 48 - Math.random() * 26, '#fb923c', 1, 65, true);
      }
      if (f.burnTickCd <= 0) {
        f.burnTickCd = 0.85;
        const burnOwner = f.burnAttackerSide === 'p1' ? this.world.p1 : f.burnAttackerSide === 'p2' ? this.world.p2 : opp;
        const burnPerk = ELEMENT_PERKS[burnOwner.style.key];
        const burnDmg = Math.max(8, burnPerk.burnDps || 14);
        f.hp = Math.max(0, f.hp - burnDmg);
        this.spawnSparks(f.x, f.y - 54, '#fb923c', 7, 130, true);
        this.addFloatText(f.x + (Math.random() - 0.5) * 14, f.y - 208, `BURN -${burnDmg}`, '#fb923c', 14);
        if (f.hp <= 0) {
          this.handleKO(burnOwner);
        }
      }
    }
    if (f.comboTimer > 0) {
      f.comboTimer -= dt;
      if (f.comboTimer <= 0 && f.comboCount > 0) {
        f.comboCount = 0;
      }
    }
    if (f.stateTimer > 0) {
      f.stateTimer -= dt;
      if (
        f.stateTimer <= 0 &&
        !this.world.beamClash &&
        !this.world.ultimateSeq &&
        !this.world.flurryClash &&
        !this.world.koBanner &&
        f.state !== 'ko'
      ) {
        f.state = 'idle';
      }
    }

    const powered = enraged;
    const auraTrans = computeKiAuraTransition({
      enraged,
      powerTimer: f.powerTimer,
      transformFlash: f.transformFlash,
      transformDuration: f.transformDuration,
    });
    const minS = powered ? 1.08 * auraTrans.scaleBoost : 0.42;
    const maxS = powered ? 1.66 * auraTrans.scaleBoost : 0.85;
    const wave = 0.5 + 0.5 * Math.sin(f.auraPhase);
    f.auraScale += (minS + (maxS - minS) * Math.pow(wave, 1.1) - f.auraScale) * Math.min(1, dt * 6.5);

    f.ringCd -= dt;
    if (f.state !== 'ko' && f.ringCd <= 0 && powered && !f.powerBurstPending && auraTrans.auraOpacity > 0.35) {
      f.ringCd = 0.34;
      this.spawnShockRing(
        f.x,
        floorY,
        f.style.spark,
        56 * f.auraScale,
        14 * f.auraScale,
        2.6,
        '#ffffff',
      );
    }

    f.squashX += (1 - f.squashX) * Math.min(1, dt * 13);
    f.squashY += (1 - f.squashY) * Math.min(1, dt * 13);

    f.x += f.vx * dt;
    f.y += f.vy * dt;
    f.vx *= Math.pow(0.055, dt);

    const airborneAction =
      f.action?.type === 'axeKick' ||
      f.action?.type === 'meteorHook' ||
      f.action?.type === 'dropkick' ||
      f.action?.type === 'risingKnee';
    const gravity = f.state === 'hover' || f.state === 'flurry' || airborneAction ? 260 : 940;
    if (f.y < floorY) {
      f.vy += gravity * dt;
      f.isAirborne = true;
    } else {
      if (f.vy > 210) {
        f.squashX = 1.24;
        f.squashY = 0.78;
        this.spawnDust(f.x, floorY, -f.facing, 4);
        if (f.vy > 360) {
          this.addCrater(f.x, 54);
          this.addTrauma(0.32);
        }
      }
      f.y = floorY;
      f.vy = 0;
      f.isAirborne = false;
    }

    f.x = Math.max(46, Math.min(w - 46, f.x));
    if (f.state !== 'ko' && !this.world.beamClash && !this.world.ultimateSeq) {
      f.facing = opp.x >= f.x ? 1 : -1;
    }

    let targetTilt = f.state === 'hurt' ? -0.36 : f.state === 'dash' ? 0.34 : 0.12;
    let targetHead = f.state === 'hurt' ? -0.2 : -0.05;
    let pose: JointPose = {
      lShoulder: -0.78 + Math.sin(f.bounce) * 0.14,
      lElbow: -1.12,
      rShoulder: -0.28 - Math.cos(f.bounce) * 0.12,
      rElbow: -1.18,
      lHip: 0.42 + Math.sin(f.bounce * 0.5) * 0.08,
      lKnee: -0.38,
      rHip: -0.48 - Math.sin(f.bounce * 0.5) * 0.08,
      rKnee: -0.28,
    };

    if (f.state === 'beamCharge' || f.state === 'ultimateCharge') {
      targetTilt = -0.14;
      pose =
        f.style.key === 'violet' && f.state === 'ultimateCharge'
          ? { lShoulder: -2.6, lElbow: -0.15, rShoulder: -2.65, rElbow: -0.12, lHip: 0.42, lKnee: 0.06, rHip: -0.46, rKnee: 0.16 }
          : { lShoulder: 0.72, lElbow: -0.92, rShoulder: 0.88, rElbow: -0.84, lHip: 0.42, lKnee: 0.06, rHip: -0.46, rKnee: 0.16 };
    } else if (f.state === 'beam' || f.state === 'ultimateFire') {
      targetTilt = 0.16;
      pose = { lShoulder: -1.68, lElbow: -0.06, rShoulder: -1.72, rElbow: -0.04, lHip: 0.46, lKnee: 0.04, rHip: -0.5, rKnee: 0.2 };
    } else if (f.state === 'hurt') {
      pose = { lShoulder: 0.95, lElbow: -1.15, rShoulder: 0.72, rElbow: -1.05, lHip: 0.48, lKnee: -0.65, rHip: -0.45, rKnee: -0.35 };
    } else if (f.state === 'dash') {
      pose = { lShoulder: 0.88, lElbow: -0.5, rShoulder: 0.72, rElbow: -0.62, lHip: 0.75, lKnee: -0.75, rHip: -0.18, rKnee: -0.85 };
    } else if (f.state === 'deflect') {
      targetTilt = 0.14;
      pose = { lShoulder: -1.32, lElbow: -0.35, rShoulder: -1.1, rElbow: -0.6, lHip: 0.48, lKnee: -0.42, rHip: -0.52, rKnee: -0.25 };
    } else if (f.state === 'win') {
      targetTilt = 0;
      pose = { lShoulder: 0.4, lElbow: -0.95, rShoulder: -2.5, rElbow: -0.15, lHip: 0.25, lKnee: -0.1, rHip: -0.28, rKnee: -0.12 };
    } else if (f.action) {
      const act = f.action;
      act.timer -= dt;

      if (act.phase === 'anticipation') {
        targetTilt = -0.2;
        pose = { lShoulder: 0.95, lElbow: -1.25, rShoulder: 0.8, rElbow: -1.25, lHip: 0.48, lKnee: -0.55, rHip: -0.55, rKnee: -0.45 };
        if (act.timer <= 0) {
          act.phase = 'windup';
          act.timer = act.type === 'rush' ? 0.04 : act.type === 'axeKick' || act.type === 'meteorHook' ? 0.075 : 0.055;
        }
      } else if (act.phase === 'windup') {
        targetTilt = -0.08;
        if (act.type === 'roundhouse' || act.type === 'sweepKick') {
          pose.rHip = -1.25;
          pose.rKnee = -1.2;
        } else if (act.type === 'axeKick' || act.type === 'dropkick') {
          targetTilt = -0.25;
          pose.rHip = -2.25;
          pose.rKnee = -0.15;
        } else {
          pose.rShoulder = 1.08;
          pose.rElbow = -1.2;
        }
        if (act.timer <= 0) {
          act.phase = 'impact';
          act.timer = act.type === 'rush' ? 0.08 : act.type === 'dropkick' || act.type === 'sweepKick' ? 0.12 : 0.105;
          const lungeVx =
            act.type === 'dropkick'
              ? 280
              : act.type === 'rush'
                ? 235
                : act.type === 'cross' || act.type === 'sweepKick'
                  ? 215
                  : act.type === 'axeKick' || act.type === 'risingKnee'
                    ? 190
                    : 155;
          f.vx = f.facing * lungeVx;
          f.squashX = 1.18;
          f.squashY = 0.86;

          if (!act.hitDone) {
            act.hitDone = true;
            const dist = Math.abs(opp.x - f.x);
            if (act.type === 'jab') {
              AudioFX.whoosh();
              this.spawnSmear(f.x + f.facing * 26, f.y - 62, f.facing, f.style.spark, -0.08, 44, Math.PI * 0.72);
              if (dist < 126) {
                this.applyHit(opp, 22, f, false, opp.x, opp.y - 60, 110, -30);
              }
            } else if (act.type === 'cross') {
              AudioFX.slash();
              this.spawnAfterimage(f, 0.42);
              this.spawnSmear(f.x + f.facing * 28, f.y - 58, f.facing, f.style.spark, 0.14, 56, Math.PI * 0.88);
              if (dist < 132) {
                this.applyHit(opp, 34, f, Math.random() < 0.35, opp.x, opp.y - 58, 240, -80);
              }
            } else if (act.type === 'uppercut') {
              AudioFX.slash();
              f.vy = -205;
              f.isAirborne = true;
              this.spawnAfterimage(f, 0.48);
              this.spawnSmear(f.x + f.facing * 24, f.y - 78, f.facing, f.style.spark, -0.68, 60, Math.PI * 0.92);
              if (dist < 132) {
                this.applyHit(opp, 46, f, true, opp.x, opp.y - 68, 175, -385);
              }
            } else if (act.type === 'meteorHook') {
              AudioFX.slash();
              f.vy = -125;
              f.isAirborne = true;
              this.spawnAfterimage(f, 0.5);
              this.spawnSmear(f.x + f.facing * 24, f.y - 52, f.facing, f.style.spark, 0.62, 62, Math.PI * 0.95);
              if (dist < 134) {
                this.applyHit(opp, 48, f, true, opp.x, opp.y - 52, 220, 290);
                this.addCrater(opp.x, 60);
              }
            } else if (act.type === 'roundhouse') {
              AudioFX.slash();
              this.spawnAfterimage(f, 0.42);
              this.spawnSmear(f.x + f.facing * 26, f.y - 54, f.facing, f.style.spark, 0.08, 60, Math.PI * 0.9);
              if (dist < 136) {
                this.applyHit(opp, 40, f, true, opp.x, opp.y - 54, 295, -165);
              }
            } else if (act.type === 'axeKick') {
              AudioFX.slash();
              this.spawnAfterimage(f, 0.48);
              this.spawnSmear(f.x + f.facing * 22, f.y - 52, f.facing, f.style.spark, 0.78, 64, Math.PI * 0.96);
              if (dist < 136) {
                this.applyHit(opp, 52, f, true, opp.x, opp.y - 56, 230, 320);
                this.addCrater(opp.x, 64);
              }
            } else if (act.type === 'risingKnee') {
              AudioFX.slash();
              f.vy = -225;
              f.isAirborne = true;
              this.spawnSmear(f.x + f.facing * 22, f.y - 68, f.facing, f.style.spark, -0.52, 54, Math.PI * 0.84);
              if (dist < 134) {
                this.applyHit(opp, 36, f, false, opp.x, opp.y - 64, 150, -280);
              }
            } else if (act.type === 'dropkick') {
              AudioFX.slash();
              f.vy = -95;
              f.isAirborne = true;
              this.spawnAfterimage(f, 0.56);
              this.spawnSmear(f.x + f.facing * 28, f.y - 52, f.facing, f.style.spark, 0.04, 62, Math.PI * 0.88);
              if (dist < 152) {
                this.applyHit(opp, 42, f, true, opp.x, opp.y - 54, 330, -180);
              }
            } else if (act.type === 'sweepKick') {
              AudioFX.whoosh();
              this.spawnDust(f.x + f.facing * 18, floorY, f.facing, 4);
              this.spawnSmear(f.x + f.facing * 26, f.y - 18, f.facing, f.style.spark, 0.28, 56, Math.PI * 0.82);
              if (dist < 134 && opp.y > floorY - 36) {
                this.applyHit(opp, 28, f, false, opp.x, opp.y - 24, 115, -235);
              }
            } else if (act.type === 'rush') {
              AudioFX.slash();
              this.spawnAfterimage(f, 0.52);
              const stepMod = act.step % 4;
              const smearAng = stepMod === 1 ? -0.62 : stepMod === 2 ? 0.06 : stepMod === 3 ? 0.65 : -0.14;
              this.spawnSmear(
                f.x + f.facing * 28,
                f.y - (stepMod === 1 ? 74 : 56),
                f.facing,
                f.style.spark,
                smearAng,
                stepMod === 2 || stepMod === 3 ? 60 : 50,
                Math.PI * 0.88,
              );
              const isFinisher = act.step >= act.maxSteps - 1;
              if (dist < 136) {
                const dmg = isFinisher ? 44 : stepMod === 2 ? 28 : 23;
                const kVx = isFinisher ? 310 : stepMod === 2 ? 210 : 90;
                const kVy = isFinisher ? 260 : stepMod === 1 ? -210 : -40;
                this.applyHit(opp, dmg, f, isFinisher, opp.x, opp.y - 56, kVx, kVy);
                if (isFinisher) {
                  this.addCrater(opp.x, 62);
                }
              }
            } else if (act.type === 'barrage') {
              AudioFX.kiBlast();
              const spread = (act.step - 1.5) * 42;
              this.spawnKiOrb(f, f.x + f.facing * 32, f.y - 62, f.facing * 420, spread, 20, act.step === 3);
            } else {
              AudioFX.kiBlast();
              this.spawnKiOrb(f, f.x + f.facing * 34, f.y - 58, f.facing * 405, 0, 26, Math.random() < 0.3);
            }
          }
        }
      } else if (act.phase === 'impact') {
        targetTilt = 0.36;
        if (act.type === 'roundhouse' || act.type === 'dropkick' || act.type === 'sweepKick') {
          pose.rHip = -1.62;
          pose.rKnee = -0.08;
        } else if (act.type === 'axeKick') {
          targetTilt = 0.42;
          pose.rHip = -0.82;
          pose.rKnee = -0.04;
        } else if (act.type === 'uppercut' || act.type === 'risingKnee') {
          pose.rShoulder = -2.35;
          pose.rElbow = -0.18;
          pose.lHip = 0.62;
          pose.lKnee = -0.25;
        } else {
          const alt = act.step % 2 === 1;
          pose.rShoulder = alt ? 0.6 : -1.52;
          pose.rElbow = alt ? -1.1 : -0.06;
          pose.lShoulder = alt ? -1.52 : 0.65;
          pose.lElbow = alt ? -0.06 : -1.12;
        }
        if (act.timer <= 0) {
          act.phase = 'follow';
          act.timer = act.type === 'barrage' ? 0.06 : 0.075;
        }
      } else if (act.phase === 'follow') {
        targetTilt = 0.2;
        if (act.timer <= 0) {
          if ((act.type === 'rush' || act.type === 'barrage') && act.step + 1 < act.maxSteps) {
            act.step += 1;
            act.phase = 'anticipation';
            act.timer = act.type === 'barrage' ? 0.035 : 0.03;
            act.hitDone = false;
            if (act.type === 'rush') {
              // Step 2 Z-Vanishes behind the opponent for a dynamic spinning kick angle!
              if (act.step === 2) {
                this.spawnAfterimage(f, 0.56);
                f.x = Math.max(52, Math.min(w - 52, opp.x - opp.facing * 62));
                f.facing = opp.x >= f.x ? 1 : -1;
              } else {
                f.x = Math.max(52, Math.min(w - 52, opp.x - opp.facing * 58));
              }
            }
          } else {
            act.phase = 'recovery';
            act.timer = 0.085;
          }
        }
      } else {
        targetTilt = 0.08;
        if (act.timer <= 0) {
          f.action = null;
        }
      }
    }

    f.torsoTilt += (targetTilt - f.torsoTilt) * Math.min(1, dt * 16);
    f.headTilt += (targetHead - f.headTilt) * Math.min(1, dt * 14);
    this.setJointTargets(f, pose, dt);
    this.updateRibbons(f, dt);

    if (f.state !== 'ko' && powered && !f.powerBurstPending && auraTrans.auraOpacity > 0.15) {
      const pScale = this.getParticleScale();
      const emitChance = Math.min(0.86, 0.72 * auraTrans.auraOpacity * (pScale < 0.8 ? 0.65 : 1));
      if (Math.random() < emitChance && this.world.sparks.length < 162) {
        const isEmber = Math.random() < 0.64;
        if (isEmber) {
          const life = 0.46 + Math.random() * 0.34;
          this.world.sparks.push({
            x: f.x + (Math.random() - 0.5) * 58 * f.auraScale,
            y: f.y - 6 - Math.random() * 64,
            vx: (Math.random() - 0.5) * 26,
            vy: -110 - Math.random() * 125,
            r: 2.2 + Math.random() * 2.4,
            color: Math.random() < 0.28 ? '#ffffff' : f.style.spark,
            life,
            maxLife: life,
            streak: false,
            kind: 'ember',
            gravity: -85,
            swirlFreq: 7 + Math.random() * 4,
            swirlAmp: 32 + Math.random() * 34,
            swirlPhase: Math.random() * Math.PI * 2,
          });
        } else {
          this.world.sparks.push({
            x: f.x + (Math.random() - 0.5) * 52 * f.auraScale,
            y: f.y - 6 - Math.random() * 58,
            vx: (Math.random() - 0.5) * 32,
            vy: -125 - Math.random() * 135,
            r: 1.7 + Math.random() * 2.2,
            color: f.style.spark,
            life: 0.32,
            maxLife: 0.32,
            streak: true,
            gravity: -60,
          });
        }
      }
      if (Math.random() < 0.14 * auraTrans.auraOpacity && this.world.sparks.length < 162) {
        this.world.sparks.push({
          x: f.x + (Math.random() - 0.5) * 44 * f.auraScale,
          y: f.y - 20 - Math.random() * 68,
          vx: (Math.random() - 0.5) * 85,
          vy: -140 - Math.random() * 110,
          r: 3.4 + Math.random() * 2.2,
          color: Math.random() < 0.4 ? '#ffffff' : f.style.spark,
          life: 0.34,
          maxLife: 0.34,
          streak: false,
          kind: 'shard',
          gravity: -40,
          drag: 0.22,
          rot: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 10,
        });
      }
      if (Math.random() < 0.18 * auraTrans.auraOpacity) {
        this.spawnLightning(f.x, f.y - 58, f.style.spark, 58 * f.auraScale);
      }
    }

    if (
      this.world.koBanner ||
      this.world.beamClash ||
      this.world.ultimateSeq ||
      this.world.flurryClash ||
      f.state === 'transform' ||
      f.state === 'ko' ||
      f.action
    ) {
      if (f.state === 'transform') {
        f.vx *= Math.pow(0.02, dt);
        f.facing = opp.x >= f.x ? 1 : -1;
      }
      return;
    }

    const selfPerk = ELEMENT_PERKS[f.style.key];
    const tempoScale = selfPerk.tempoMult * (f.chillTimer > 0 ? 0.72 : 1.0);
    f.aiCd -= dt * tempoScale;
    const dist = Math.abs(opp.x - f.x);
    if (f.aiCd <= 0) {
      const roll = Math.random();
      if (dist < 126) {
        if (roll < 0.12) {
          this.triggerMidAirFlurry();
        } else if (roll < 0.24) {
          this.triggerInstantVanish(f.side);
        } else {
          const nextMove = pickNextMeleeAction(dist, f.lastActionType);
          const steps = nextMove === 'rush' ? 4 : 1;
          const altStep =
            nextMove === 'jab' || nextMove === 'risingKnee' ? this.strikeAlt[f.side]++ & 1 : 0;
          f.action = { type: nextMove, phase: 'anticipation', timer: 0.05, step: altStep, maxSteps: steps, hitDone: false };
          f.lastActionType = nextMove;
        }
        f.aiCd = 0.42 + Math.random() * 0.26;
      } else if (dist < 195 && roll < 0.42) {
        const midMove = pickNextMeleeAction(dist, f.lastActionType);
        const altStep =
          midMove === 'jab' || midMove === 'risingKnee' ? this.strikeAlt[f.side]++ & 1 : 0;
        f.action = { type: midMove, phase: 'anticipation', timer: 0.05, step: altStep, maxSteps: 1, hitDone: false };
        f.lastActionType = midMove;
        f.aiCd = 0.48 + Math.random() * 0.24;
      } else if (roll < 0.2 && (f.powerTimer > 0 || Math.random() < 0.45)) {
        this.triggerInstantVanish(f.side);
        f.aiCd = 0.72;
      } else if (roll < 0.36) {
        f.action = { type: 'barrage', phase: 'anticipation', timer: 0.05, step: 0, maxSteps: 4, hitDone: false };
        f.lastActionType = 'barrage';
        f.aiCd = 0.75 + Math.random() * 0.25;
      } else if (roll < 0.52) {
        f.action = { type: 'beam', phase: 'anticipation', timer: 0.05, step: 0, maxSteps: 1, hitDone: false };
        f.lastActionType = 'beam';
        f.aiCd = 0.56 + Math.random() * 0.26;
      } else {
        f.state = 'dash';
        f.stateTimer = 0.24;
        this.spawnAfterimage(f, 0.5);
        f.vx = f.facing * (340 + Math.random() * 85);
        if (f.y >= floorY - 2 && Math.random() < 0.52) {
          f.vy = -290;
          f.isAirborne = true;
        }
        this.spawnDust(f.x, floorY, -f.facing, 3);
        AudioFX.whoosh();
        f.aiCd = 0.34 + Math.random() * 0.26;
      }
    } else if (dist > 138) {
      f.vx += f.facing * 260 * dt;
    }
  }

  private spawnKiOrb(owner: Fighter, x: number, y: number, vx: number, vy: number, dmg: number, crit: boolean): void {
    this.world.kiOrbs.push({
      x,
      y,
      vx,
      vy,
      ownerSide: owner.side,
      color: owner.style.spark,
      dmg,
      crit,
      r: owner.powerTimer > 0 ? 11.5 : 8.5,
      deflected: false,
      trail: [{ x, y }],
    });
  }

  private update(rawDt: number): void {
    if (this.world.koSlowMoTimer > 0) {
      this.world.koSlowMoTimer = Math.max(0, this.world.koSlowMoTimer - rawDt);
    }
    const timeScale = computeTimeScale(this.world.koSlowMoTimer);
    const dt = rawDt * timeScale;
    this.world.time += dt;

    const anySuper = isFighterEnraged(this.world.p1) || isFighterEnraged(this.world.p2);
    const highCombo = this.world.p1.comboCount >= 3 || this.world.p2.comboCount >= 3;
    const isRaid = Boolean(this.world.bossRaid && this.world.bossRaid.active);
    AudioFX.setBgmMode(isRaid ? 'boss' : 'duel');
    const bgmLevel = isRaid
      ? this.world.bossRaid!.phase === 3
        ? 2
        : this.world.bossRaid!.phase === 2
          ? 1
          : 0
      : this.world.beamClash || this.world.ultimateSeq || this.world.flurryClash
        ? 2
        : anySuper || highCombo
          ? 1
          : 0;
    AudioFX.setBgmIntensity(bgmLevel);

    if (this.world.impactFlash > 0) {
      this.world.impactFlash = Math.max(0, this.world.impactFlash - rawDt);
    }
    if (this.world.mangaSlashFlash > 0) {
      this.world.mangaSlashFlash = Math.max(0, this.world.mangaSlashFlash - rawDt);
    }
    this.world.speedLineAlpha = Math.max(0, this.world.speedLineAlpha - rawDt * 1.4);

    const cam = this.world.camera;
    if (cam.trauma > 0) {
      cam.trauma = Math.max(0, cam.trauma - rawDt * 2.2);
      const shake = cam.trauma * cam.trauma * 14;
      cam.shakeX = (Math.random() - 0.5) * 2 * shake;
      cam.shakeY = (Math.random() - 0.5) * 2 * shake;
    } else {
      cam.shakeX = 0;
      cam.shakeY = 0;
    }

    if (this.elementalReactionBanner) {
      this.elementalReactionBanner.timer -= dt;
      if (this.elementalReactionBanner.timer <= 0) {
        this.elementalReactionBanner = null;
        this.emitHud();
      }
    }
    if (this.recentChallenge) {
      this.challengeExpireTimer -= dt;
      if (this.challengeExpireTimer <= 0) {
        this.recentChallenge = null;
        this.emitHud();
      }
    }

    if (this.world.hitstop > 0) {
      this.world.hitstop = Math.max(0, this.world.hitstop - rawDt);
      return;
    }

    const { p1, p2, w, h, floorY } = this.world;

    if (this.world.ultimateSeq) {
      const ult = this.world.ultimateSeq;
      const caster = ult.side === 'p1' ? p1 : p2;
      const target = ult.side === 'p1' ? p2 : p1;
      const meta = ULTIMATE_MOVES[ult.styleKey];
      const timings = getUltimatePhaseTimings(ult.styleKey);
      ult.timer -= dt;
      this.updateRibbons(p1, dt);
      this.updateRibbons(p2, dt);

      if (ult.phase === 'charge') {
        const chargePose: JointPose =
          ult.styleKey === 'violet'
            ? { lShoulder: -2.6, lElbow: -0.15, rShoulder: -2.65, rElbow: -0.12, lHip: 0.42, lKnee: 0.06, rHip: -0.46, rKnee: 0.16 }
            : { lShoulder: 0.72, lElbow: -0.92, rShoulder: 0.88, rElbow: -0.84, lHip: 0.42, lKnee: 0.06, rHip: -0.46, rKnee: 0.16 };
        this.setJointTargets(caster, chargePose, dt);
        this.addTrauma(0.08);
        if (ult.timer <= 0) {
          ult.phase = 'fire';
          ult.timer = timings.fireSec;
          ult.maxTimer = timings.fireSec;
          caster.state = 'ultimateFire';
          ult.sphereX = caster.x + caster.facing * 24;
          ult.sphereY = floorY - 78;
          this.world.impactFlash = 0.09;
          this.world.impactFlashInvert = false;
          this.addTrauma(0.75);
          AudioFX.ultimateFire(ult.styleKey);
          this.emitHud();
        }
      } else {
        this.setJointTargets(
          caster,
          { lShoulder: -1.68, lElbow: -0.06, rShoulder: -1.72, rElbow: -0.04, lHip: 0.46, lKnee: 0.04, rHip: -0.5, rKnee: 0.2 },
          dt,
        );
        const progress = 1 - Math.max(0, ult.timer / ult.maxTimer);
        if (ult.styleKey === 'violet') {
          ult.sphereX = caster.x + (target.x - caster.x) * Math.min(1, progress * 1.45);
          ult.sphereY = floorY - 148 + (floorY - 72 - (floorY - 148)) * Math.min(1, progress * 1.45);
        }
        ult.ringCd -= dt;
        if (ult.ringCd <= 0) {
          ult.ringCd = 0.16;
          this.spawnSparks(target.x, floorY - 68, caster.style.spark, 8, 250, true);
          this.spawnDust(caster.x, floorY, -caster.facing, 2);
        }
        if (!ult.hitDone && progress > timings.impactProgress) {
          ult.hitDone = true;
          AudioFX.ultimateImpact(ult.styleKey);
          this.applyHit(target, meta.damage, caster, true, target.x, target.y - 68, 340, -210);
          this.addCrater(target.x, 86);
        }
        if (ult.timer <= 0) {
          this.world.ultimateSeq = null;
          if (caster.state !== 'win') caster.state = 'idle';
          if (target.state !== 'ko') target.state = 'idle';
          this.emitHud();
        }
      }
    } else if (this.world.flurryClash) {
      const fc = this.world.flurryClash;
      fc.timer -= dt;
      fc.hitCd -= dt;
      this.world.speedLineAlpha = 0.36;

      p1.x = fc.x - 24 + Math.sin(this.world.time * 48) * 14;
      p2.x = fc.x + 24 - Math.sin(this.world.time * 48) * 14;
      p1.y = fc.y + Math.cos(this.world.time * 38) * 14;
      p2.y = fc.y - Math.cos(this.world.time * 38) * 14;

      if (fc.hitCd <= 0) {
        fc.hitCd = 0.085;
        fc.hits += 1;
        this.spawnAfterimage(p1, 0.38);
        this.spawnAfterimage(p2, 0.38);
        this.spawnSmear(fc.x, fc.y - 52, fc.hits % 2 === 0 ? 1 : -1, fc.hits % 2 === 0 ? p1.style.spark : p2.style.spark, (Math.random() - 0.5) * 1.6, 56, Math.PI * 0.92);
        this.spawnImpactStar(fc.x + (Math.random() - 0.5) * 28, fc.y - 52 + (Math.random() - 0.5) * 28, '#ffffff', 28, 8);
        this.spawnSparks(fc.x, fc.y - 52, fc.hits % 2 === 0 ? p1.style.spark : p2.style.spark, 5, 220, true);
        this.addTrauma(0.2);
        AudioFX.flurryHit();
      }

      this.updateRibbons(p1, dt);
      this.updateRibbons(p2, dt);
      this.setJointTargets(p1, { rShoulder: -1.45, lShoulder: -0.9, rElbow: -0.1, lElbow: -1.0 }, dt);
      this.setJointTargets(p2, { rShoulder: -1.45, lShoulder: -0.9, rElbow: -0.1, lElbow: -1.0 }, dt);

      if (fc.timer <= 0) {
        this.world.flurryClash = null;
        this.spawnShockRing(fc.x, fc.y - 52, '#ffffff', 120, 120, 4.5);
        this.spawnImpactStar(fc.x, fc.y - 52, '#fde047', 68, 12);
        this.world.impactFlash = 0.065;
        this.world.impactFlashInvert = false;
        this.addTrauma(0.62);
        AudioFX.impactBoom();
        p1.state = 'idle';
        p2.state = 'idle';
        p1.vx = -290;
        p2.vx = 290;
        p1.vy = -120;
        p2.vy = -120;
        p1.hp = Math.max(10, p1.hp - 36);
        p2.hp = Math.max(10, p2.hp - 36);
        this.emitHud();
      }
    } else if (this.world.beamClash) {
      const bc = this.world.beamClash;
      this.updateRibbons(p1, dt);
      this.updateRibbons(p2, dt);
      p1.displayHp += (p1.hp - p1.displayHp) * Math.min(1, dt * 6);
      p2.displayHp += (p2.hp - p2.displayHp) * Math.min(1, dt * 6);

      if (bc.phase === 'charge') {
        bc.chargeTimer -= dt;
        this.addTrauma(0.08);
        this.setJointTargets(p1, { lShoulder: 0.72, lElbow: -0.92, rShoulder: 0.88, rElbow: -0.84, lHip: 0.42, lKnee: 0.06, rHip: -0.46, rKnee: 0.16 }, dt);
        this.setJointTargets(p2, { lShoulder: 0.72, lElbow: -0.92, rShoulder: 0.88, rElbow: -0.84, lHip: 0.42, lKnee: 0.06, rHip: -0.46, rKnee: 0.16 }, dt);
        if (bc.chargeTimer <= 0) {
          bc.phase = 'firing';
          p1.state = 'beam';
          p2.state = 'beam';
          this.world.impactFlash = 0.08;
          this.world.impactFlashInvert = false;
          this.addTrauma(0.55);
          AudioFX.beamRoar();
          this.emitHud();
        }
      } else {
        bc.timer -= dt;
        bc.ratio += (Math.random() - 0.5) * dt * 0.48;
        bc.ratio += (p1.powerTimer > p2.powerTimer ? 0.08 : p2.powerTimer > p1.powerTimer ? -0.08 : 0) * dt;
        bc.ratio = Math.max(0.06, Math.min(0.94, bc.ratio));
        this.addTrauma(0.18);

        this.setJointTargets(p1, { lShoulder: -1.68, lElbow: -0.06, rShoulder: -1.72, rElbow: -0.04, lHip: 0.46, lKnee: 0.04, rHip: -0.5, rKnee: 0.2 }, dt);
        this.setJointTargets(p2, { lShoulder: -1.68, lElbow: -0.06, rShoulder: -1.72, rElbow: -0.04, lHip: 0.46, lKnee: 0.04, rHip: -0.5, rKnee: 0.2 }, dt);

        const sx = p1.x + 42;
        const ex = p2.x - 42;
        const cx = sx + (ex - sx) * bc.ratio;
        const by = floorY - 72;
        bc.ringCd -= dt;
        bc.debrisCd -= dt;
        if (bc.ringCd <= 0) {
          bc.ringCd = 0.16;
          this.spawnShockRing(sx + 8, by, p1.style.spark, 16, 40, 3);
          this.spawnShockRing(ex - 8, by, p2.style.spark, 16, 40, 3);
          this.spawnSparks(cx, by, Math.random() < 0.5 ? p1.style.spark : p2.style.spark, 6, 260, true);
          if (Math.random() < 0.55) this.spawnLightning(cx, by, '#ffffff', 62);
        }
        if (bc.debrisCd <= 0) {
          bc.debrisCd = 0.28;
          this.spawnDust(p1.x, floorY, -1, 2);
          this.spawnDust(p2.x, floorY, 1, 2);
          this.spawnExplosionRocks(cx, floorY, 1);
        }

        if (bc.timer <= 0) {
          const winnerSide = resolveBeamWinner(bc.ratio);
          const winner = winnerSide === 'p1' ? p1 : p2;
          const loser = winnerSide === 'p1' ? p2 : p1;
          this.world.beamClash = null;
          p1.state = 'idle';
          p2.state = 'idle';
          AudioFX.impactBoom();
          this.applyHit(loser, 240, winner, true, loser.x, loser.y - 68, 320, -195);
          this.addCrater(loser.x, 78);
          this.emitHud();
        }
      }
    } else if (this.world.bossRaid && this.world.bossRaid.active) {
      const boss = this.world.bossRaid;
      boss.y = floorY;
      boss.homeX = w * 0.72;
      if (boss.cutinTimer > 0) {
        boss.cutinTimer = Math.max(0, boss.cutinTimer - rawDt);
      }
      if (boss.phaseTransitionTimer > 0) {
        boss.phaseTransitionTimer = Math.max(0, boss.phaseTransitionTimer - rawDt);
      }
      if (boss.hitFlash > 0) {
        boss.hitFlash = Math.max(0, boss.hitFlash - dt);
      }

      // Compute smooth target kinematics and expressive anime poses for Voidrax
      let targetLungeX = 0;
      let targetLungeY = 0;
      let targetTilt = 0;
      let targetSqX = 1;
      let targetSqY = 1;
      let nextPose: BossPoseKey = 'idle';

      if (boss.attack && boss.attack.active) {
        const atk = boss.attack;
        if (atk.phase === 'telegraph') {
          if (atk.type === 'stomp') {
            nextPose = 'jump';
            targetLungeY = -68;
            targetTilt = -0.06;
            targetSqX = 0.92;
            targetSqY = 1.09;
          } else if (atk.type === 'meteor') {
            nextPose = 'jump';
            targetLungeX = 10;
            targetLungeY = -42;
            targetTilt = 0.06;
            targetSqX = 1.04;
            targetSqY = 0.97;
          } else if (atk.type === 'laser') {
            nextPose = 'walk';
            targetLungeX = 14;
            targetLungeY = -12;
            targetTilt = 0.06;
            targetSqX = 1.04;
            targetSqY = 0.96;
          } else {
            // Pull back menacingly before punch/kick/slash
            nextPose = 'walk';
            targetLungeX = 26;
            targetTilt = 0.12;
            targetSqX = 0.94;
            targetSqY = 1.05;
          }
        } else if (atk.phase === 'strike') {
          if (atk.type === 'punch') {
            nextPose = 'punch_r';
            targetLungeX = -88;
            targetTilt = -0.14;
            targetSqX = 1.1;
            targetSqY = 0.94;
          } else if (atk.type === 'kick') {
            nextPose = 'kick_r';
            targetLungeX = -98;
            targetLungeY = -18;
            targetTilt = 0.08;
            targetSqX = 1.08;
            targetSqY = 0.96;
          } else if (atk.type === 'slash') {
            nextPose = 'punch_l';
            targetLungeX = -72;
            targetTilt = -0.12;
            targetSqX = 1.12;
            targetSqY = 0.92;
          } else if (atk.type === 'stomp') {
            nextPose = 'kick_l';
            targetLungeX = -32;
            targetLungeY = 4;
            targetSqX = 1.16;
            targetSqY = 0.86;
          } else if (atk.type === 'laser') {
            nextPose = 'laser';
            targetLungeX = 12;
            targetLungeY = -10;
            targetTilt = -0.05;
            targetSqX = 0.98;
            targetSqY = 1.03;
          } else {
            nextPose = 'jump';
            targetLungeY = -36;
            targetTilt = -0.05;
          }
        } else {
          nextPose = atk.type === 'stomp' || atk.type === 'meteor' ? 'walk' : 'idle';
        }
      } else if (boss.victoryTimer <= 0 && boss.defeatTimer <= 0) {
        // Menacing patrol walk AI between w * 0.56 and w * 0.78 when between attacks
        this.bossWalkTimer -= dt;
        const dx = boss.targetX - boss.x;
        if (this.bossWalkTimer <= 0 || Math.abs(dx) < 8) {
          this.bossWalkTimer = 1.4 + Math.random() * 0.9;
          boss.targetX = w * (0.56 + Math.random() * 0.22);
        }
        const walkDx = boss.targetX - boss.x;
        if (Math.abs(walkDx) > 10) {
          const walkSpeed = BOSS_PHASE_META[boss.phase].walkSpeed;
          boss.x += Math.sign(walkDx) * Math.min(Math.abs(walkDx), walkSpeed * dt);
          boss.stepPhase += dt * (boss.phase === 3 ? 9.4 : boss.phase === 2 ? 8.4 : 7.4);
          nextPose = 'walk';
          this.bossStepDustCd -= dt;
          if (this.bossStepDustCd <= 0) {
            this.bossStepDustCd = 0.42;
            this.spawnDust(boss.x, floorY, walkDx > 0 ? -1 : 1, 2);
          }
        } else {
          nextPose = 'idle';
        }
      }

      boss.x = Math.max(w * 0.54, Math.min(w * 0.80, boss.x));
      if (boss.hitFlash > 0.02 && boss.attack?.phase !== 'strike') {
        boss.pose = 'hurt';
      } else {
        boss.pose = nextPose;
      }

      const kinLerp = Math.min(1, dt * 11);
      boss.lungeX += (targetLungeX - boss.lungeX) * kinLerp;
      boss.lungeY += (targetLungeY - boss.lungeY) * kinLerp;
      boss.tilt += (targetTilt - boss.tilt) * kinLerp;
      boss.squashX += (targetSqX - boss.squashX) * kinLerp;
      boss.squashY += (targetSqY - boss.squashY) * kinLerp;

      if (boss.victoryTimer > 0) {
        boss.victoryTimer -= rawDt;
        if (boss.victoryTimer <= 0) {
          this.world.bossRaid = null;
          this.nextMatch();
        }
      } else if (boss.defeatTimer > 0) {
        boss.defeatTimer -= rawDt;
        if (boss.defeatTimer <= 0) {
          this.world.bossRaid = null;
          this.nextMatch();
        }
      } else {
        const prevSec = Math.ceil(boss.timer);
        boss.timer = Math.max(0, boss.timer - dt);
        if (Math.ceil(boss.timer) !== prevSec) {
          this.emitHud();
        }

        // Vanguard fighters coordinate varied attacks against Voidrax (skip KO'd fighters!)
        const aliveVanguard = [p1, p2].filter((f) => f.state !== 'ko');
        this.raidAutoAttackCd -= dt;
        if (this.raidAutoAttackCd <= 0 && boss.hp > 0 && aliveVanguard.length > 0) {
          this.raidAutoAttackCd = 0.78 + Math.random() * 0.42;
          const preferred = this.raidNextActor === 'p1' ? p1 : p2;
          const actor = preferred.state !== 'ko' ? preferred : aliveVanguard[0];
          this.raidNextActor = actor.side === 'p1' ? 'p2' : 'p1';
          actor.facing = 1;
          actor.state = 'idle';
          if (Math.random() < 0.42) {
            AudioFX.kiBlast();
            actor.action = { type: 'beam', phase: 'impact', timer: 0.18, step: 0, maxSteps: 1, hitDone: true };
            this.spawnKiOrb(
              actor,
              actor.x + 30,
              actor.y - 68,
              460,
              -125 + Math.random() * 35,
              48 + Math.floor(Math.random() * 30),
              Math.random() < 0.25,
            );
          } else {
            const nextMove = pickNextMeleeAction(130, actor.lastActionType);
            actor.lastActionType = nextMove;
            const isAerial = nextMove === 'dropkick' || nextMove === 'axeKick' || nextMove === 'uppercut';
            const altStep =
              nextMove === 'jab' || nextMove === 'risingKnee' ? this.strikeAlt[actor.side]++ & 1 : 0;
            actor.vx = nextMove === 'rush' ? 320 : 250;
            if (isAerial) {
              actor.vy = -215;
              actor.isAirborne = true;
            }
            this.spawnDust(actor.x, floorY, -1, 3);
            actor.action = { type: nextMove, phase: 'impact', timer: 0.24, step: altStep, maxSteps: 1, hitDone: true };
            this.spawnAfterimage(actor, 0.45);
            this.spawnSmear(
              boss.x - 52,
              boss.y - (isAerial ? 124 : 92),
              1,
              actor.style.spark,
              0.14,
              70,
              Math.PI * (0.7 + Math.random() * 0.5),
            );
            this.attackBossRaid(actor.name, 55 + Math.floor(Math.random() * 45), 'melee');
          }
        }

        // Boss 3-phase attack state machine (telegraph -> strike -> recovery)
        if (!boss.attack || !boss.attack.active) {
          boss.attackCd -= dt;
          if (boss.attackCd <= 0 && boss.hp > 0 && aliveVanguard.length > 0) {
            const nextType = pickNextBossAttack(boss.phase, boss.lastAttackType);
            const meta = BOSS_ATTACK_META[nextType];
            const phaseMeta = BOSS_PHASE_META[boss.phase];
            const telegraphDur = meta.telegraph * phaseMeta.telegraphMult;
            boss.lastAttackType = nextType;
            boss.attack = {
              type: nextType,
              phase: 'telegraph',
              timer: telegraphDur,
              maxTimer: telegraphDur,
              active: true,
              hitDone: false,
              targetSide: meta.target,
            };
            this.emitHud();
          }
        } else {
          const atk = boss.attack;
          const meta = BOSS_ATTACK_META[atk.type];
          atk.timer -= dt;

          if (atk.phase === 'telegraph' && atk.timer <= 0) {
            atk.phase = 'strike';
            atk.timer = meta.strike;
            atk.maxTimer = meta.strike;

            // Play distinct Boss skill SFX
            if (atk.type === 'stomp') {
              AudioFX.bossStomp();
              this.spawnDust(boss.x, floorY, -1, 6);
              this.world.floorDamage = advanceFloorDamage(this.world.floorDamage, 7);
              this.addTrauma(0.5);
            } else if (atk.type === 'punch' || atk.type === 'kick') {
              AudioFX.bossPunch();
              this.addTrauma(0.45);
            } else if (atk.type === 'slash') {
              AudioFX.bossSlash();
              this.addTrauma(0.48);
            } else if (atk.type === 'laser') {
              AudioFX.bossLaser();
              this.addTrauma(0.75);
              this.world.floorDamage = advanceFloorDamage(this.world.floorDamage, 9);
            } else {
              AudioFX.impactBoom();
              this.addTrauma(0.56);
              this.world.floorDamage = advanceFloorDamage(this.world.floorDamage, 8);
            }

            // Deal real damage to targeted alive vanguard fighter(s)
            if (!atk.hitDone) {
              atk.hitDone = true;
              const candidates: Fighter[] =
                atk.targetSide === 'both'
                  ? [p1, p2]
                  : [atk.targetSide === 'p1' ? p1 : p2];
              const livingTargets = candidates.filter((f) => f.state !== 'ko');
              const finalTargets =
                livingTargets.length > 0 ? livingTargets : aliveVanguard.slice(0, 1);

              for (const target of finalTargets) {
                const dmgScale = BOSS_PHASE_META[boss.phase].damageMult;
                const dmg = Math.round(meta.damage * dmgScale * (0.9 + Math.random() * 0.2));
                target.hp = Math.max(0, target.hp - dmg);
                target.hitFlash = 0.2;
                target.vx = meta.knockVx;
                target.vy = meta.knockVy;
                this.spawnSparks(target.x, target.y - 58, '#f43f5e', 14, 230, true);
                this.addFloatText(target.x, target.y - 106, `-${dmg}`, '#fb7185', 18);

                if (target.hp <= 0) {
                  target.state = 'ko';
                  target.action = null;
                  target.stateTimer = 0;
                  this.world.koSlowMoTimer = 0.55;
                  this.world.koZoomFocusX = target.x;
                  this.world.koZoomFocusY = target.y - 40;
                  AudioFX.koSlowMoBoom();
                  this.pushNotif(`${target.name} KO! Ketik heal untuk bangkit!`, '#dc2626');
                } else {
                  target.state = 'hurt';
                  target.stateTimer = 0.34;
                }
              }

              // Check Team Wipe Defeat
              if (p1.state === 'ko' && p2.state === 'ko') {
                boss.defeatTimer = 3.5;
                boss.attack = null;
                AudioFX.announce('raid_failed');
                this.pushNotif('RAID GAGAL! VOIDRAX MENANG!', '#ef4444');
              }
              this.emitHud();
            }
          } else if (atk.phase === 'strike' && atk.timer <= 0) {
            atk.phase = 'recovery';
            atk.timer = meta.recovery;
            atk.maxTimer = meta.recovery;
          } else if (atk.phase === 'recovery' && atk.timer <= 0) {
            const pMeta = BOSS_PHASE_META[boss.phase];
            const isMelee = atk.type === 'punch' || atk.type === 'kick' || atk.type === 'slash';
            const followUp = isMelee && Math.random() < pMeta.comboChance;
            atk.active = false;
            boss.attack = null;
            boss.attackCd = followUp ? pMeta.comboCd : pMeta.attackCd;
            this.emitHud();
          }
        }

        if (boss.timer <= 0 && boss.defeatTimer <= 0 && boss.victoryTimer <= 0) {
          boss.defeatTimer = 3.5;
          boss.attack = null;
          AudioFX.announce('raid_failed');
          this.pushNotif('WAKTU HABIS! VOIDRAX MENANG!', '#ef4444');
          this.emitHud();
        }
      }

      // Vanguard idle physics & posture facing Voidrax (NO PvP; respect KO state!)
      const vanguardSpots: Array<[Fighter, number]> = [
        [p1, w * 0.17],
        [p2, w * 0.34],
      ];
      for (const [f, homeX] of vanguardSpots) {
        if (f.state !== 'ko') {
          f.bounce += dt * (isFighterEnraged(f) ? 9.5 : 5.2);
          f.auraPhase += dt * 2.5;
        }
        f.displayHp += (f.hp - f.displayHp) * Math.min(1, dt * 4);
        if (f.hitFlash > 0) f.hitFlash = Math.max(0, f.hitFlash - dt);
        if (f.transformFlash > 0) f.transformFlash = Math.max(0, f.transformFlash - dt);
        if (f.powerTimer > 0) f.powerTimer = Math.max(0, f.powerTimer - dt);
        if (f.state !== 'ko' && f.stateTimer > 0) {
          f.stateTimer -= dt;
          if (f.stateTimer <= 0) f.state = 'idle';
        }
        if (f.action) {
          f.action.timer -= dt;
          if (f.action.timer <= 0) f.action = null;
        }
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.vx *= Math.pow(0.05, dt);
        if (f.state !== 'ko') {
          f.x += (homeX - f.x) * Math.min(1, dt * 3.8);
        }
        if (f.y < floorY) {
          f.vy += 880 * dt;
          f.isAirborne = true;
        } else {
          if (f.isAirborne && f.vy > 140) {
            f.squashX = 1.16;
            f.squashY = 0.86;
            this.spawnDust(f.x, floorY, -1, 3);
          }
          f.y = floorY;
          f.vy = 0;
          f.isAirborne = false;
        }
        f.x = Math.max(42, Math.min(w * 0.48, f.x));
        f.facing = 1;
        f.squashX += (1 - f.squashX) * Math.min(1, dt * 12);
        f.squashY += (1 - f.squashY) * Math.min(1, dt * 12);
        f.torsoTilt += (0.12 - f.torsoTilt) * Math.min(1, dt * 14);
        this.updateRibbons(f, dt);
      }
    } else if (this.world.duelIntro && this.world.duelIntro.active) {
      const intro = this.world.duelIntro;
      intro.timer -= rawDt;
      p1.bounce += dt * 5.4;
      p2.bounce += dt * 5.4;
      p1.auraPhase += dt * 3.0;
      p2.auraPhase += dt * 3.0;
      this.updateRibbons(p1, dt);
      this.updateRibbons(p2, dt);
      if (intro.timer <= 0) {
        this.world.duelIntro = null;
        this.emitHud();
      }
    } else {
      this.updateFighter(p1, p2, dt);
      this.updateFighter(p2, p1, dt);
    }

    const midX = (p1.x + p2.x) * 0.5;
    const midY = (p1.y + p2.y) * 0.5 - 38;
    const dist = Math.abs(p1.x - p2.x);
    if (this.world.koSlowMoTimer > 0) {
      cam.targetX = this.world.koZoomFocusX;
      cam.targetY = this.world.koZoomFocusY;
      cam.targetZoom = 1.34;
    } else if (this.world.bossRaid && this.world.bossRaid.active) {
      cam.targetX = w * 0.5;
      cam.targetY = h * 0.5;
      cam.targetZoom = 1.0;
    } else if (this.world.beamClash || this.world.ultimateSeq) {
      cam.targetX = w * 0.5;
      cam.targetY = h * 0.5 + 14;
      cam.targetZoom = 1.07;
    } else if (this.world.flurryClash) {
      cam.targetX = this.world.flurryClash.x;
      cam.targetY = this.world.flurryClash.y + 42;
      cam.targetZoom = 1.2;
    } else {
      cam.targetX = w * 0.5 + (midX - w * 0.5) * 0.25;
      cam.targetY = h * 0.5 + (midY - (h * 0.5 + 32)) * 0.2;
      cam.targetZoom = Math.max(1.0, Math.min(1.12, 1.14 - dist / (w * 1.45)));
    }
    const camK = Math.min(1, (this.world.koSlowMoTimer > 0 ? rawDt : dt) * 6.8);
    cam.x += (cam.targetX - cam.x) * camK;
    cam.y += (cam.targetY - cam.y) * camK;
    cam.zoom += (cam.targetZoom - cam.zoom) * camK;

    for (let i = this.world.kiOrbs.length - 1; i >= 0; i--) {
      const o = this.world.kiOrbs[i];
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      o.trail.push({ x: o.x, y: o.y });
      if (o.trail.length > 6) o.trail.shift();

      const owner = o.ownerSide === 'p1' ? p1 : p2;
      const opp = o.ownerSide === 'p1' ? p2 : p1;
      if (this.world.bossRaid && this.world.bossRaid.active && this.world.bossRaid.hp > 0) {
        const boss = this.world.bossRaid;
        if (Math.abs(o.x - boss.x) < 76 && o.y > boss.y - 245 && o.y < boss.y + 12) {
          this.attackBossRaid(owner.name, o.dmg, 'ki');
          if (o.element) {
            this.spawnSparks(boss.x, boss.y - 120, o.color, 18, 240, true);
            this.spawnShockRing(boss.x, boss.y - 120, o.color, 80, 24, 3.5);
            this.addFloatText(
              boss.x,
              boss.y - 260,
              `+${Math.round(o.dmg * 1.5)} ${STYLE_DISPLAY_NAMES[o.element].toUpperCase()}!`,
              o.color,
              16,
            );
          }
          this.world.kiOrbs.splice(i, 1);
          continue;
        }
      } else if (!o.deflected && opp.state !== 'ko' && Math.abs(o.x - opp.x) < 28 && Math.abs(o.y - (opp.y - 56)) < 46) {
        if (!o.crit && opp.state !== 'hurt' && Math.random() < 0.38) {
          o.deflected = true;
          o.vx = -o.vx * 0.65;
          o.vy = -340 - Math.random() * 140;
          opp.state = 'deflect';
          opp.stateTimer = 0.16;
          this.gainRage(opp, 9, opp.name);
          this.spawnSparks(o.x, o.y, '#ffffff', 8, 190, true);
          this.spawnShockRing(o.x, o.y, opp.style.spark, 26, 26, 2.5);
          this.addFloatText(opp.x, opp.y - 236, 'DEFLECT!', '#e0f2fe', 15);
          AudioFX.deflect();
        } else {
          this.applyHit(opp, o.dmg, owner, o.crit, o.x, o.y);
          if (o.element) {
            this.handleElementalSpellHit(opp, owner, o.element, o.spellName, o.casterUser);
          }
          this.world.kiOrbs.splice(i, 1);
        }
      }
      if (o.x < -80 || o.x > w + 80 || o.y < -80 || o.y > h + 80) {
        this.world.kiOrbs.splice(i, 1);
      }
    }

    // Floating Arena Orb Pickups (Senzu / Rage / Instant Awakening)
    if (!this.world.koBanner && !this.world.duelIntro && !this.world.beamClash && !this.world.ultimateSeq && !this.world.flurryClash) {
      this.orbDropTimer -= dt;
      if (this.orbDropTimer <= 0) {
        this.orbDropTimer = 11 + Math.random() * 5;
        this.spawnArenaOrb();
      }
    }
    for (let i = this.world.orbPickups.length - 1; i >= 0; i--) {
      const orb = this.world.orbPickups[i];
      orb.life -= dt;
      orb.bobPhase += dt * 4.5;
      const orbY = orb.y + Math.sin(orb.bobPhase) * 6;
      let pickedBy: Fighter | null = null;
      for (const candidate of [p1, p2]) {
        if (candidate.state !== 'ko' && Math.abs(candidate.x - orb.x) < 34 && Math.abs((candidate.y - 52) - orbY) < 60) {
          pickedBy = candidate;
          break;
        }
      }
      if (pickedBy) {
        AudioFX.orbPickup();
        if (orb.kind === 'senzu') {
          pickedBy.hp = Math.min(pickedBy.maxHp, pickedBy.hp + 200);
          this.spawnSparks(orb.x, orbY, '#34d399', 16, 175, true);
          this.addFloatText(pickedBy.x, pickedBy.y - 236, 'SENZU +200!', '#6ee7b7', 18);
          this.pushNotif(`${pickedBy.name} ambil Senzu (+200 HP)`, '#059669');
        } else if (orb.kind === 'rage') {
          this.spawnSparks(orb.x, orbY, '#fb7185', 16, 175, true);
          this.addFloatText(pickedBy.x, pickedBy.y - 236, 'RAGE +45!', '#fda4af', 18);
          this.gainRage(pickedBy, 45, 'ORB RAGE');
        } else {
          this.spawnSparks(orb.x, orbY, '#facc15', 22, 220, true);
          this.triggerPowerUp(pickedBy.side, 'ORB KI');
        }
        this.world.orbPickups.splice(i, 1);
        this.emitHud();
      } else if (orb.life <= 0) {
        this.world.orbPickups.splice(i, 1);
      }
    }

    // Random Arena Events (Hujan Orb / Badai Meteor / Badai Ki)
    if (!this.world.koBanner && !this.world.duelIntro && !this.world.beamClash && !this.world.ultimateSeq) {
      if (this.world.arenaEvent) {
        const ev = this.world.arenaEvent;
        ev.timer -= dt;
        ev.spawnCd -= dt;
        if (ev.spawnCd <= 0) {
          if (ev.type === 'orb_rain') {
            ev.spawnCd = 0.9;
            this.spawnArenaOrb(undefined, 4);
          } else if (ev.type === 'meteor_storm') {
            ev.spawnCd = 0.62;
            const targetX = w * (0.16 + Math.random() * 0.68);
            const driftX = (Math.random() - 0.5) * 90;
            this.world.meteors.push({
              id: this.meteorIdCounter++,
              x: targetX - driftX * 0.55,
              y: -30,
              startY: -30,
              targetY: floorY,
              vx: driftX * 1.1,
              vy: 640 + Math.random() * 140,
              radius: 13 + Math.random() * 4,
              life: 1.5,
              maxLife: 1.5,
              impacted: false,
            });
          } else {
            ev.spawnCd = 0.58;
            for (const f of [p1, p2]) {
              if (f.state !== 'ko') {
                this.gainRage(f, 9, 'BADAI KI');
                this.spawnLightning(f.x, f.y - 62, '#facc15', 56);
                this.spawnSparks(f.x, f.y - 54, '#fde047', 6, 150, true);
              }
            }
          }
        }
        if (ev.timer <= 0) {
          this.world.arenaEvent = null;
          this.emitHud();
        }
      } else {
        this.arenaEventTimer -= dt;
        if (this.arenaEventTimer <= 0) {
          this.triggerArenaEvent();
        }
      }
    }

    for (let i = this.world.meteors.length - 1; i >= 0; i--) {
      const m = this.world.meteors[i];
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.life -= dt;
      if (!m.impacted && m.y >= m.targetY) {
        m.impacted = true;
        AudioFX.meteorImpact();
        this.spawnShockRing(m.x, floorY, '#fb923c', 74, 20, 3.2);
        this.spawnSparks(m.x, floorY - 12, '#fde047', 16, 230, true);
        this.spawnExplosionRocks(m.x, floorY, 4);
        this.addCrater(m.x, 48, 8);
        this.addTrauma(0.32);
        if (this.world.bossRaid && this.world.bossRaid.active && this.world.bossRaid.hp > 0) {
          if (Math.abs(m.x - this.world.bossRaid.x) < 95) {
            this.attackBossRaid('METEOR', 180, 'ultimate');
          }
        } else {
          for (const target of [p1, p2]) {
            if (target.state !== 'ko' && Math.abs(target.x - m.x) < 52 && target.y > floorY - 95) {
              const dmg = Math.min(target.hp - 1, 55);
              if (dmg > 0) {
                target.hp = Math.max(1, target.hp - dmg);
                target.hitFlash = 0.14;
                target.vy = -170;
                target.vx = (target.x >= m.x ? 1 : -1) * 145;
                this.addFloatText(target.x, target.y - 118, `METEOR -${dmg}`, '#fb923c', 16);
              }
            }
          }
        }
        this.world.meteors.splice(i, 1);
      } else if (m.life <= 0) {
        this.world.meteors.splice(i, 1);
      }
    }

    // Assist Striker animation & combat slash impact
    for (let i = this.world.assistStrikers.length - 1; i >= 0; i--) {
      const st = this.world.assistStrikers[i];
      st.timer -= dt;
      const progress = 1 - Math.max(0, st.timer / st.maxTimer);
      st.x += (st.targetX - st.x) * Math.min(1, dt * 14);
      if (progress >= 0.42 && !st.slashDone) {
        st.slashDone = true;
        const opp = st.side === 'p1' ? p2 : p1;
        this.spawnShockRing(st.x, floorY - 50, '#38bdf8', 56, 56, 3);
        this.spawnSparks(st.x, floorY - 50, '#38bdf8', 12, 190, true);
        this.addTrauma(0.24);
        if (opp.state !== 'ko') {
          opp.hp = Math.max(0, opp.hp - 45);
          opp.hitFlash = 0.16;
          this.addFloatText(opp.x, opp.y - 82, 'ASSIST SLASH -45', '#38bdf8', 14);
          if (opp.hp <= 0) {
            const ally = st.side === 'p1' ? p1 : p2;
            this.handleKO(ally);
          }
        }
      }
      if (st.timer <= 0) {
        this.world.assistStrikers.splice(i, 1);
      }
    }

    // Contextual Idle Auto-Crowd simulation (when chat is inactive for 8s)
    if (this.settings.autoCrowdEnabled && !this.world.koBanner) {
      const idleSec = (Date.now() - this.lastRealInteractionAt) / 1000;
      if (idleSec >= 8) {
        this.autoCrowdIdleActive = true;
        this.autoCrowdTimer -= dt;
        if (this.autoCrowdTimer <= 0) {
          this.autoCrowdTimer = 3.2 + Math.random() * 2.8;
          const p1Ratio = p1.maxHp > 0 ? p1.hp / p1.maxHp : 1;
          const p2Ratio = p2.maxHp > 0 ? p2.hp / p2.maxHp : 1;
          const msg = pickAutoCrowdMessage({
            p1HpRatio: p1Ratio,
            p2HpRatio: p2Ratio,
            beamActive: Boolean(this.world.beamClash),
            bossActive: Boolean(this.world.bossRaid?.active),
          });
          this.handleChatMessage(msg.user, msg.text, true);
        }
      } else {
        this.autoCrowdIdleActive = false;
      }
    } else {
      this.autoCrowdIdleActive = false;
    }

    if (this.world.transformSeq) {
      this.world.transformSeq.timer -= dt;
      if (this.world.transformSeq.timer <= 0) {
        this.world.transformSeq = null;
        this.emitHud();
      }
    }

    for (let i = this.world.afterimages.length - 1; i >= 0; i--) {
      this.world.afterimages[i].life -= dt;
      if (this.world.afterimages[i].life <= 0) this.world.afterimages.splice(i, 1);
    }
    for (let i = this.world.smearArcs.length - 1; i >= 0; i--) {
      this.world.smearArcs[i].life -= dt;
      if (this.world.smearArcs[i].life <= 0) this.world.smearArcs.splice(i, 1);
    }
    for (let i = this.world.impactStars.length - 1; i >= 0; i--) {
      this.world.impactStars[i].life -= dt;
      if (this.world.impactStars[i].life <= 0) this.world.impactStars.splice(i, 1);
    }
    for (let i = this.world.sparks.length - 1; i >= 0; i--) {
      const pt = this.world.sparks[i];
      if (pt.kind === 'inward' && pt.targetX !== undefined && pt.targetY !== undefined) {
        const dx = pt.targetX - pt.x;
        const dy = pt.targetY - pt.y;
        pt.vx += dx * 24 * dt;
        pt.vy += dy * 24 * dt;
      } else {
        if (pt.drag && pt.drag > 0) {
          const factor = Math.pow(pt.drag, dt);
          pt.vx *= factor;
          pt.vy *= factor;
        }
        pt.vy += (pt.gravity !== undefined ? pt.gravity : 120) * dt;
      }
      if (pt.swirlFreq && pt.swirlAmp) {
        pt.x += Math.sin(this.world.time * pt.swirlFreq + (pt.swirlPhase || 0)) * pt.swirlAmp * dt;
      }
      if (pt.vRot) {
        pt.rot = (pt.rot || 0) + pt.vRot * dt;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) this.world.sparks.splice(i, 1);
    }
    for (let i = this.world.dustClouds.length - 1; i >= 0; i--) {
      const d = this.world.dustClouds[i];
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.r += dt * 19;
      d.life -= dt;
      if (d.life <= 0) this.world.dustClouds.splice(i, 1);
    }
    for (let i = this.world.shockRings.length - 1; i >= 0; i--) {
      const sr = this.world.shockRings[i];
      sr.life -= dt;
      const t = 1 - Math.max(0, sr.life / sr.maxLife);
      sr.rx = sr.maxRx * (0.2 + t * 0.9);
      sr.ry = sr.maxRy * (0.2 + t * 0.9);
      if (sr.life <= 0) this.world.shockRings.splice(i, 1);
    }
    for (let i = this.world.lightningArcs.length - 1; i >= 0; i--) {
      this.world.lightningArcs[i].life -= dt;
      if (this.world.lightningArcs[i].life <= 0) this.world.lightningArcs.splice(i, 1);
    }
    for (let i = this.world.rocks.length - 1; i >= 0; i--) {
      const r = this.world.rocks[i];
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.rot += r.vRot * dt;
      if (!r.floating) r.vy += 680 * dt;
      r.life -= dt;
      if (r.life <= 0) this.world.rocks.splice(i, 1);
    }
    for (let i = this.world.floatTexts.length - 1; i >= 0; i--) {
      const ft = this.world.floatTexts[i];
      ft.y += ft.vy * dt;
      ft.vy *= Math.pow(0.18, dt);
      ft.scale += (1 - ft.scale) * Math.min(1, dt * 14);
      ft.life -= dt;
      if (ft.life <= 0) this.world.floatTexts.splice(i, 1);
    }

    if (this.world.koBanner) {
      this.world.koBanner.slide += (1 - this.world.koBanner.slide) * Math.min(1, rawDt * 10);
      this.world.koBanner.timer -= rawDt;
      if (this.world.koBanner.timer <= 0) {
        this.nextMatch();
      }
    }

    this.hudTimer -= dt;
    if (this.hudTimer <= 0) {
      this.hudTimer = 0.25;
      if (
        this.world.beamClash ||
        this.world.transformSeq ||
        this.world.arenaEvent ||
        p1.comboCount > 0 ||
        p2.comboCount > 0
      ) {
        this.emitHud();
      }
    }
  }
}
