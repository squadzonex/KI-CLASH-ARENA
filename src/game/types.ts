export type FighterSide = 'p1' | 'p2';

export type FighterStyleKey =
  | 'solar'
  | 'azure'
  | 'violet'
  | 'emerald'
  | 'crimson'
  | 'amber';

export type SpritePoseKey =
  | 'idle'
  | 'walk'
  | 'jump'
  | 'attack'
  | 'punch_l'
  | 'uppercut'
  | 'kick'
  | 'kick_l'
  | 'beam'
  | 'hurt';

export type BackgroundMode = 'normal' | 'chroma' | 'transparent';

export type ArenaThemeKey = 'canyon' | 'temple' | 'cyber' | 'volcano';

export type ArenaSelectionMode = 'auto' | ArenaThemeKey;

export type FpsTarget = 30 | 60;

export type GiftActionKey =
  | 'heal'
  | 'powerup'
  | 'rush'
  | 'vanish'
  | 'barrage'
  | 'flurry'
  | 'ultimate'
  | 'clash'
  | 'assist';

export interface GiftMappingRule {
  id: string;
  giftName: string;
  label: string;
  coins: number;
  action: GiftActionKey;
  target: 'auto' | FighterSide;
}

export interface GifterEntry {
  name: string;
  coins: number;
  gifts: number;
}

export interface TeamVotes {
  p1: number;
  p2: number;
}

export interface LikeGoalState {
  current: number;
  target: number;
  combosTriggered: number;
}

export interface GiftGoalState {
  current: number;
  target: number;
  milestonesTriggered: number;
}

export type RoundModifierKey =
  | 'normal'
  | 'double_rage'
  | 'sudden_death'
  | 'element_overload';

export type ArenaEventType = 'orb_rain' | 'meteor_storm' | 'ki_surge';

export interface MeteorHazard {
  id: number;
  x: number;
  y: number;
  startY: number;
  targetY: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  impacted: boolean;
}

export interface ArenaEventState {
  type: ArenaEventType;
  label: string;
  accentColor: string;
  timer: number;
  maxTimer: number;
  spawnCd: number;
}

export interface RoundModifierMeta {
  key: RoundModifierKey;
  label: string;
  shortTag: string;
  description: string;
  badgeBg: string;
  badgeText: string;
  rageGainMult: number;
  damageMult: number;
  hpStartRatio: number;
}

export type MatchMode = '1v1' | 'survival' | 'tag2v2';

export type AuraTier = 'none' | 'spark' | 'flame' | 'mythic';

export interface ViewerProgressProfile {
  name: string;
  xp: number;
  level: number;
  winStreak: number;
  bestStreak: number;
  totalWins: number;
  totalMatches: number;
}

export interface SurvivalState {
  active: boolean;
  championName: string;
  wave: number;
  bestWave: number;
  defeatedCount: number;
}

export interface TagTeamSlot {
  name: string;
  styleKey: FighterStyleKey;
  hueShift: number;
  hp: number;
  maxHp: number;
  ko: boolean;
  level: number;
  winStreak: number;
}

export interface TagTeamState {
  active: boolean;
  p1Partner: TagTeamSlot;
  p2Partner: TagTeamSlot;
  p1Swaps: number;
  p2Swaps: number;
}

export interface DuelIntroState {
  active: boolean;
  p1Name: string;
  p2Name: string;
  p1Style: FighterStyleKey;
  p2Style: FighterStyleKey;
  p1Level: number;
  p2Level: number;
  p1Streak: number;
  p2Streak: number;
  modeLabel: string;
  subLabel: string;
  timer: number;
  maxTimer: number;
}

export interface StudioSettings {
  backgroundMode: BackgroundMode;
  arenaMode: ArenaSelectionMode;
  fpsTarget: FpsTarget;
  likeGoalTarget: number;
  giftGoalTarget: number;
  showChatFeed: boolean;
  showNewViewerGuide?: boolean;
  bgmEnabled: boolean;
  announcerEnabled: boolean;
  autoBossRaid: boolean;
  bossAutoInterval: number;
  fighterMaxHp: number;
  adaptiveQuality: boolean;
  autoCrowdEnabled: boolean;
  autoPilotTournament: boolean;
  autoPilotTournamentSize: TournamentSize;
  defaultP1Name: string;
  defaultP2Name: string;
  giftMappings: GiftMappingRule[];
  activePresetId: string;
}

export interface StudioPreset {
  id: string;
  name: string;
  description: string;
  likeGoalTarget: number;
  fpsTarget: FpsTarget;
  defaultP1Name: string;
  defaultP2Name: string;
  giftMappings: GiftMappingRule[];
}

export interface UltimateMoveMeta {
  styleKey: FighterStyleKey;
  name: string;
  shortLabel: string;
  color: string;
  accent: string;
  damage: number;
}

export interface ElementPerkMeta {
  styleKey: FighterStyleKey;
  shortBadge: string;
  perkName: string;
  perkSummary: string;
  damageMult: number;
  critBonus: number;
  tempoMult: number;
  lifestealRatio: number;
  burnDps: number;
  burnDuration: number;
  chillDuration: number;
  rageSiphon: number;
  badgeColor: string;
}

export interface ViewerRankMeta {
  tier: number;
  label: string;
  minPoints: number;
  color: string;
  textColor: string;
}

export interface FighterStyle {
  key: FighterStyleKey;
  gi: string;
  giLight: string;
  giDark: string;
  undershirt: string;
  sash: string;
  scarf: string;
  wristband: string;
  boot: string;
  bootSole: string;
  skin: string;
  skinShade: string;
  skinLight: string;
  hair: string;
  hairPowered: string;
  hairHi: string;
  hairHiPowered: string;
  auraOuter: string;
  auraMid: string;
  auraCore: string;
  beamOuter: string;
  beamMid: string;
  spark: string;
  iris: string;
  irisPowered: string;
}

export interface JointPose {
  lShoulder: number;
  lElbow: number;
  rShoulder: number;
  rElbow: number;
  lHip: number;
  lKnee: number;
  rHip: number;
  rKnee: number;
}

export type ActionType =
  | 'jab'
  | 'cross'
  | 'uppercut'
  | 'meteorHook'
  | 'roundhouse'
  | 'axeKick'
  | 'risingKnee'
  | 'dropkick'
  | 'sweepKick'
  | 'rush'
  | 'barrage'
  | 'flurry'
  | 'beam';

export type ActionPhase =
  | 'anticipation'
  | 'windup'
  | 'impact'
  | 'follow'
  | 'recovery';

export interface FighterAction {
  type: ActionType;
  phase: ActionPhase;
  timer: number;
  step: number;
  maxSteps: number;
  hitDone: boolean;
}

export type FighterState =
  | 'idle'
  | 'hover'
  | 'dash'
  | 'vanish'
  | 'hurt'
  | 'deflect'
  | 'transform'
  | 'beamCharge'
  | 'beam'
  | 'ultimateCharge'
  | 'ultimateFire'
  | 'flurry'
  | 'win'
  | 'ko';

export interface RibbonNode {
  x: number;
  y: number;
}

export interface Fighter {
  side: FighterSide;
  name: string;
  wins: number;
  style: FighterStyle;
  x: number;
  y: number;
  targetY: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  displayHp: number;
  rage: number;
  powerTimer: number;
  transformFlash: number;
  transformDuration?: number;
  powerBurstPending?: boolean;
  elementalAffliction?: {
    style: FighterStyleKey;
    timer: number;
    maxTimer: number;
    sourceUser?: string;
  } | null;
  comboCount: number;
  comboTimer: number;
  auraScale: number;
  auraPhase: number;
  ringCd: number;
  hitFlash: number;
  vanishFlash: number;
  squashX: number;
  squashY: number;
  torsoTilt: number;
  headTilt: number;
  bounce: number;
  isAirborne: boolean;
  joints: JointPose;
  beltTail: RibbonNode[];
  scarf: RibbonNode[];
  action: FighterAction | null;
  lastActionType?: ActionType;
  hueShift?: number;
  burnTimer: number;
  burnTickCd: number;
  burnAttackerSide: FighterSide | null;
  chillTimer: number;
  shockTimer: number;
  level?: number;
  winStreak?: number;
  auraTier?: AuraTier;
  state: FighterState;
  stateTimer: number;
  aiCd: number;
}

export interface Afterimage {
  x: number;
  y: number;
  facing: 1 | -1;
  torsoTilt: number;
  headTilt: number;
  joints: JointPose;
  style: FighterStyle;
  pose?: 'idle' | 'walk' | 'jump' | 'attack' | 'punch_l' | 'uppercut' | 'kick' | 'kick_l' | 'beam' | 'hurt';
  hueShift?: number;
  powered: boolean;
  life: number;
  maxLife: number;
  alpha: number;
}

export interface SmearArc {
  x: number;
  y: number;
  angle: number;
  facing: 1 | -1;
  radius: number;
  sweep: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface ImpactStar {
  x: number;
  y: number;
  outerR: number;
  points: number;
  rot: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface KiOrb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ownerSide: FighterSide;
  color: string;
  dmg: number;
  crit: boolean;
  r: number;
  deflected: boolean;
  trail: RibbonNode[];
  element?: FighterStyleKey;
  spellName?: string;
  casterUser?: string;
}

export interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  life: number;
  maxLife: number;
  streak: boolean;
  kind?: 'spark' | 'ember' | 'inward' | 'shard';
  gravity?: number;
  swirlFreq?: number;
  swirlAmp?: number;
  swirlPhase?: number;
  drag?: number;
  targetX?: number;
  targetY?: number;
  rot?: number;
  vRot?: number;
}

export interface DustCloud {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface ShockRing {
  x: number;
  y: number;
  color: string;
  innerColor?: string;
  rx: number;
  ry: number;
  maxRx: number;
  maxRy: number;
  life: number;
  maxLife: number;
  lineWidth: number;
}

export interface LightningArc {
  pts: RibbonNode[];
  color: string;
  life: number;
  maxLife: number;
}

export interface FloatingRock {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  color: string;
  shade: string;
  life: number;
  maxLife: number;
  floating: boolean;
}

export interface Crater {
  x: number;
  width: number;
  alpha: number;
  seed: number;
}

export interface FloatText {
  x: number;
  y: number;
  text: string;
  color: string;
  size: number;
  scale: number;
  vy: number;
  life: number;
  maxLife: number;
}

export interface BeamClashState {
  phase: 'charge' | 'firing';
  chargeTimer: number;
  timer: number;
  ratio: number;
  ringCd: number;
  debrisCd: number;
}

export interface UltimateSequenceState {
  side: FighterSide;
  styleKey: FighterStyleKey;
  moveName: string;
  phase: 'charge' | 'fire';
  timer: number;
  maxTimer: number;
  hitDone: boolean;
  ringCd: number;
  sphereX: number;
  sphereY: number;
}

export interface FlurryClashState {
  x: number;
  y: number;
  timer: number;
  hitCd: number;
  hits: number;
}

export interface KOBannerState {
  text: string;
  slide: number;
  timer: number;
  winnerSide: FighterSide;
}

export interface CameraState {
  x: number;
  y: number;
  zoom: number;
  targetX: number;
  targetY: number;
  targetZoom: number;
  trauma: number;
  shakeX: number;
  shakeY: number;
}

export interface LeaderboardEntry {
  name: string;
  wins: number;
  rankLabel?: string;
  rankColor?: string;
  level?: number;
  winStreak?: number;
}

export interface ChatLogItem {
  id: number;
  user: string;
  text: string;
  badge?: string;
  color: string;
  team?: FighterSide;
  streak?: number;
  level?: number;
  rankLabel?: string;
  roleBadge?: string;
  roleColor?: string;
}

export interface ChatHypeState {
  current: number;
  target: number;
  burstsTriggered: number;
}

export interface CommanderWelcome {
  id: number;
  user: string;
  side: FighterSide;
  fighterName: string;
  styleKey: FighterStyleKey;
  commandCount: number;
  rankLabel?: string;
  rankColor?: string;
}

export interface TransformCutinState {
  side: FighterSide;
  styleKey: FighterStyleKey;
  fighterName: string;
  formName: string;
  color: string;
  timer: number;
  maxTimer: number;
}

export interface OrbPickup {
  id: number;
  x: number;
  y: number;
  vy: number;
  kind: 'senzu' | 'rage' | 'ki';
  life: number;
  maxLife: number;
  bobPhase: number;
}

export interface NotifItem {
  id: number;
  text: string;
  bg: string;
}

export interface SpotlightState {
  id: number;
  name: string;
  coins: number;
  label: string;
}

export interface SupporterEntry {
  name: string;
  count: number;
  roleLabel?: string;
  roleColor?: string;
}

export type TournamentSize = 4 | 8;

export interface TournamentMatch {
  p1: string;
  p2: string;
  winner?: string;
}

export interface TournamentState {
  active: boolean;
  size: TournamentSize;
  round: number;
  maxRounds: number;
  matchIndex: number;
  matches: TournamentMatch[];
  winners: string[];
  champion: string | null;
}

export interface ReturningViewerProfile {
  name: string;
  visits: number;
  lastSeenAt: number;
  totalChats: number;
}

export interface ReturningBannerState {
  id: number;
  name: string;
  visits: number;
  totalChats: number;
  rankLabel?: string;
  rankColor?: string;
}

export interface BossRaiderEntry {
  name: string;
  damage: number;
  hits: number;
}

export type BossPoseKey =
  | 'idle'
  | 'walk'
  | 'punch_r'
  | 'punch_l'
  | 'kick_r'
  | 'kick_l'
  | 'jump'
  | 'laser'
  | 'hurt';

export type BossRaidAttackType =
  | 'punch'
  | 'kick'
  | 'slash'
  | 'stomp'
  | 'meteor'
  | 'laser';

export type BossRaidAttackPhase = 'telegraph' | 'strike' | 'recovery';

export interface BossRaidAttack {
  type: BossRaidAttackType;
  phase: BossRaidAttackPhase;
  timer: number;
  maxTimer: number;
  active: boolean;
  hitDone: boolean;
  targetSide: FighterSide | 'both';
}

export interface BossRaidState {
  active: boolean;
  name: string;
  title: string;
  hp: number;
  maxHp: number;
  phase: 1 | 2 | 3;
  timer: number;
  maxTimer: number;
  x: number;
  y: number;
  homeX: number;
  targetX: number;
  stepPhase: number;
  pose: BossPoseKey;
  scale: number;
  lungeX: number;
  lungeY: number;
  tilt: number;
  squashX: number;
  squashY: number;
  hitFlash: number;
  attackCd: number;
  lastAttackType: BossRaidAttackType | null;
  attack: BossRaidAttack | null;
  raiders: Record<string, BossRaiderEntry>;
  topRaiders: BossRaiderEntry[];
  cutinTimer: number;
  phaseTransitionTimer: number;
  victoryTimer: number;
  defeatTimer: number;
  mvpName: string | null;
  mvpDamage: number;
}

export interface BossRaidHudInfo {
  active: boolean;
  name: string;
  title: string;
  hp: number;
  maxHp: number;
  phase: 1 | 2 | 3;
  timer: number;
  topRaiders: BossRaiderEntry[];
  mvpName: string | null;
  mvpDamage: number;
  victory: boolean;
  defeated: boolean;
  activeSkillLabel: string | null;
  phaseTransitionTimer?: number;
}

export interface NameplateRect {
  x: number;
  y: number;
  w: number;
  h: number;
  badgeX: number;
  badgeY: number;
  showBadge: boolean;
}

export interface AssistStriker {
  id: number;
  x: number;
  y: number;
  targetX: number;
  side: FighterSide;
  supporter: string;
  style: FighterStyle;
  hueShift?: number;
  facing: 1 | -1;
  timer: number;
  maxTimer: number;
  slashDone: boolean;
}

export interface RoundDamageEntry {
  name: string;
  damage: number;
  actions: number;
  side: FighterSide;
}

export interface RoundRecapInfo {
  winnerName: string;
  winnerSide: FighterSide;
  winnerWins: number;
  winnerLevel?: number;
  winnerStreak?: number;
  winnerStyle?: FighterStyleKey;
  modeBadge?: string;
  mvpName: string;
  mvpDetail: string;
  topDamagerName: string;
  topDamagerValue: number;
  topGifterName: string | null;
  topGifterCoins: number;
  topSupporterName?: string | null;
  topSupporterCount?: number;
}

export interface HudSnapshot {
  queue: string[];
  leaderboard: LeaderboardEntry[];
  topGifters: GifterEntry[];
  topSupporters: SupporterEntry[];
  notifs: NotifItem[];
  chatLogs: ChatLogItem[];
  spotlight: SpotlightState | null;
  commanderWelcome: CommanderWelcome | null;
  returningBanner: ReturningBannerState | null;
  tournament: TournamentState | null;
  matchMode: MatchMode;
  survival: SurvivalState | null;
  tagTeam: TagTeamState | null;
  duelIntro: DuelIntroState | null;
  autoPilotActive: boolean;
  transformCutin: TransformCutinState | null;
  votes: TeamVotes;
  likeGoal: LikeGoalState;
  giftGoal: GiftGoalState;
  chatHype: ChatHypeState;
  beamActive: boolean;
  beamPhase: 'charge' | 'firing' | 'none';
  beamRatio: number;
  flurryActive: boolean;
  ultimateActive: boolean;
  ultimateLabel: string | null;
  p1Name: string;
  p2Name: string;
  p1Style: FighterStyleKey;
  p2Style: FighterStyleKey;
  p1Level: number;
  p2Level: number;
  p1Streak: number;
  p2Streak: number;
  p1Hp: number;
  p2Hp: number;
  p1MaxHp: number;
  p2MaxHp: number;
  p1Rage: number;
  p2Rage: number;
  p1Super: boolean;
  p2Super: boolean;
  p1Combo: number;
  p2Combo: number;
  p1Wins: number;
  p2Wins: number;
  arenaTheme: ArenaThemeKey;
  arenaVotes?: Partial<Record<ArenaThemeKey, number>>;
  floorDamage: number;
  roundsToNextBoss: number | null;
  roundModifier: RoundModifierKey;
  championBounty: {
    side: FighterSide;
    name: string;
    wins: number;
    bountyPoints: number;
    tierLabel: string;
  } | null;
  arenaEvent: {
    type: ArenaEventType;
    label: string;
    accentColor: string;
    remaining: number;
  } | null;
  koFinisherActive: boolean;
  autoCrowdIdleActive: boolean;
  roundRecap: RoundRecapInfo | null;
  bossRaid: BossRaidHudInfo | null;
  winnerText: string | null;
  queueStyles?: Record<string, FighterStyleKey>;
  recentChallenge?: {
    challenger: string;
    target: string;
    element?: FighterStyleKey;
    time: number;
  } | null;
  elementalReactionBanner?: {
    id: number;
    name: string;
    label: string;
    color: string;
    desc: string;
    user?: string;
  } | null;
}

export type IncomingEvent =
  | { type: 'join'; user: string }
  | { type: 'chat'; user: string; text: string }
  | { type: 'like'; user: string; count: number }
  | {
      type: 'gift';
      user: string;
      gift: string;
      coins: number;
      target?: FighterSide;
    };

export interface ArenaWorld {
  w: number;
  h: number;
  floorY: number;
  backgroundMode: BackgroundMode;
  arenaTheme: ArenaThemeKey;
  floorDamage: number;
  koSlowMoTimer: number;
  koZoomFocusX: number;
  koZoomFocusY: number;
  mangaSlashFlash: number;
  mangaSlashAngle: number;
  time: number;
  hitstop: number;
  impactFlash: number;
  impactFlashInvert: boolean;
  speedLineAlpha: number;
  camera: CameraState;
  p1: Fighter;
  p2: Fighter;
  afterimages: Afterimage[];
  smearArcs: SmearArc[];
  impactStars: ImpactStar[];
  kiOrbs: KiOrb[];
  orbPickups: OrbPickup[];
  sparks: Spark[];
  dustClouds: DustCloud[];
  shockRings: ShockRing[];
  lightningArcs: LightningArc[];
  rocks: FloatingRock[];
  craters: Crater[];
  floatTexts: FloatText[];
  meteors: MeteorHazard[];
  roundModifier: RoundModifierKey;
  arenaEvent: ArenaEventState | null;
  assistStrikers: AssistStriker[];
  transformSeq: TransformCutinState | null;
  beamClash: BeamClashState | null;
  ultimateSeq: UltimateSequenceState | null;
  flurryClash: FlurryClashState | null;
  bossRaid: BossRaidState | null;
  koBanner: KOBannerState | null;
  duelIntro: DuelIntroState | null;
}
