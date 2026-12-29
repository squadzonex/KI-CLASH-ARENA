import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_ARENA_THEMES,
  ALL_STYLE_KEYS,
  ARENA_EVENT_META,
  ARENA_META,
  BOSS_ATTACK_META,
  BOSS_INTERVAL_OPTIONS,
  BOSS_PHASE_META,
  DEFAULT_GIFT_MAPPINGS,
  DEFAULT_STUDIO_SETTINGS,
  ELEMENT_PERKS,
  FIGHTER_HP_OPTIONS,
  ROUND_MODIFIER_META,
  STYLE_DISPLAY_NAMES,
  SUPER_FORMS,
  ULTIMATE_MOVES,
  VIEWER_RANKS,
  addChallengerToQueue,
  advanceChatHype,
  advanceFloorDamage,
  advanceGiftGoal,
  advanceLikeGoal,
  advanceTournamentWinner,
  awardViewerPoints,
  buildRoundRecap,
  clampBeamRatio,
  clampDt,
  clampParticleCount,
  clampRage,
  colorForName,
  computeBossPhase,
  computeChampionBounty,
  computeDamage,
  computeHudSignature,
  computeKiAuraTransition,
  KI_FADE_TAIL_SEC,
  KI_GATHER_DURATION_SEC,
  KI_TRANSFORM_DURATION_SEC,
  computeOptimalDpr,
  computeRoundsUntilBoss,
  computeSpeechDelayMs,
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
  formatAnnouncerLine,
  formatTournamentRoundLabel,
  getAnnouncerPriority,
  getCurrentTournamentMatch,
  getTopGifters,
  getTopLeaderboard,
  getTopRaidersList,
  getTopSupporters,
  getUltimatePhaseTimings,
  getViewerRank,
  initBossRaidState,
  isChatMessageClean,
  isFighterEnraged,
  isSpamBlocked,
  isTopGifter,
  isValidWsUrl,
  layoutNameplates,
  parseChatCommand,
  parseElementFromChat,
  parseIncomingEvent,
  parseLiveStudioParams,
  registerReturningViewer,
  parseTeamVoteFromChat,
  pickAutoCrowdMessage,
  pickHueShiftForViewer,
  pickNextArenaTheme,
  pickNextBossAttack,
  pickNextMeleeAction,
  pickNextRoundModifier,
  pickRandomArenaEvent,
  pickStyleForViewer,
  pickWinningArenaVote,
  recordTeamChatBurst,
  pushBeamRatio,
  recordBossRaidDamage,
  recordGifterContribution,
  recordLeaderboardWin,
  recordRoundDamage,
  recordViewerProgress,
  normalizeChatCommandText,
  resolveAuraTier,
  resolveBeamWinner,
  resolveChatSpamCooldownMs,
  resolveAnnouncerDuckDurationMs,
  resolveChatRaidDamage,
  resolveGiftAction,
  resolveGiftRaidDamage,
  resolveSuperSpritePose,
  sanitizeBossInterval,
  sanitizeFighterMaxHp,
  sanitizeGiftGoalTarget,
  sanitizeViewerName,
  shouldResumeAudioContext,
  shouldThrottleSfx,
  shouldTriggerAutoPilotTournament,
} from './rules';

test('sanitizeViewerName trims whitespace, strips newlines, and caps length', () => {
  assert.equal(sanitizeViewerName('  Kairo\nSuper  ', 12), 'Kairo Super');
  assert.equal(sanitizeViewerName('   '), '');
  assert.equal(sanitizeViewerName('ABCDEFGHIJKLMNOP', 12), 'ABCDEFGHIJKL');
  assert.equal(sanitizeViewerName(null), '');
});

test('queue operations maintain minimum size and prepend new challengers', () => {
  const added = addChallengerToQueue(['Sora', 'Ruby'], '  Bima  ');
  assert.equal(added.added, 'Bima');
  assert.deepEqual(added.queue, ['Bima', 'Sora', 'Ruby']);

  const emptyAdd = addChallengerToQueue(['Sora'], '   ');
  assert.equal(emptyAdd.added, null);
  assert.deepEqual(emptyAdd.queue, ['Sora']);

  const filled = ensureQueueSize(['Sora'], 6);
  assert.equal(filled.length, 6);
  assert.equal(filled[0], 'Sora');
});

test('leaderboard increments case-insensitively and sorts descending', () => {
  const base = [
    { name: 'Kairo', wins: 2 },
    { name: 'Freya', wins: 3 },
  ];
  const after1 = recordLeaderboardWin(base, 'kairo');
  const after2 = recordLeaderboardWin(after1, 'kairo');
  const after3 = recordLeaderboardWin(after2, 'Sora');
  const top = getTopLeaderboard(after3, 3);
  assert.deepEqual(top, [
    { name: 'Kairo', wins: 4 },
    { name: 'Freya', wins: 3 },
    { name: 'Sora', wins: 1 },
  ]);
});

test('gifter tracking aggregates coins and detects top gifter spotlights', () => {
  const g1 = recordGifterContribution([], 'SultanA', 50);
  const g2 = recordGifterContribution(g1, 'sultana', 70);
  const g3 = recordGifterContribution(g2, 'Budi', 20);
  const top = getTopGifters(g3, 2);
  assert.deepEqual(top, [
    { name: 'SultanA', coins: 120, gifts: 2 },
    { name: 'Budi', coins: 20, gifts: 1 },
  ]);
  assert.equal(isTopGifter(g3, 'SultanA', 1), true);
  assert.equal(isTopGifter(g3, 'Budi', 1), false);
  assert.equal(isTopGifter(g3, 'NewVIP', 100), true);
});

test('resolveGiftAction supports custom gift mappings and fallback aliases', () => {
  const mapped = resolveGiftAction(DEFAULT_GIFT_MAPPINGS, 'galaxy');
  assert.equal(mapped?.action, 'ultimate');
  assert.equal(mapped?.coins, 1000);

  const indonesianLabel = resolveGiftAction(DEFAULT_GIFT_MAPPINGS, 'Mawar');
  assert.equal(indonesianLabel?.action, 'heal');

  const fallback = resolveGiftAction(DEFAULT_GIFT_MAPPINGS, 'flurry');
  assert.equal(fallback?.action, 'flurry');

  assert.equal(resolveGiftAction(DEFAULT_GIFT_MAPPINGS, 'bukan_gift'), null);
});

test('parseTeamVoteFromChat parses Indonesian and English team votes', () => {
  assert.equal(parseTeamVoteFromChat('1'), 'p1');
  assert.equal(parseTeamVoteFromChat('p1 menang'), 'p1');
  assert.equal(parseTeamVoteFromChat('KIRI gas!'), 'p1');
  assert.equal(parseTeamVoteFromChat('2'), 'p2');
  assert.equal(parseTeamVoteFromChat('kanan dong'), 'p2');
  assert.equal(parseTeamVoteFromChat('Halo bang'), null);
});

test('advanceLikeGoal rolls over cleanly and triggers bonus combos', () => {
  const s0 = { current: 80, target: 100, combosTriggered: 0 };
  const r1 = advanceLikeGoal(s0, 15);
  assert.equal(r1.triggered, false);
  assert.equal(r1.next.current, 95);

  const r2 = advanceLikeGoal(r1.next, 120);
  assert.equal(r2.triggered, true);
  assert.equal(r2.next.current, 15);
  assert.equal(r2.next.combosTriggered, 2);
});

test('beam clash ratio clamps safely and resolves winner cleanly', () => {
  assert.equal(clampBeamRatio(1.4), 0.94);
  assert.equal(clampBeamRatio(-0.5), 0.06);
  assert.equal(clampBeamRatio(Number.NaN), 0.5);

  assert.equal(pushBeamRatio(0.5, 'p1', 0.1), 0.6);
  assert.equal(pushBeamRatio(0.5, 'p2', 0.1), 0.4);
  assert.equal(pushBeamRatio(0.92, 'p1', 0.1), 0.94);

  assert.equal(resolveBeamWinner(0.5), 'p1');
  assert.equal(resolveBeamWinner(0.49), 'p2');
});

test('computeDamage and clampDt apply safe multipliers and bounds', () => {
  assert.equal(computeDamage(25, false, false), 25);
  assert.equal(computeDamage(25, true, false), 35);
  assert.equal(computeDamage(25, true, true), 42);
  assert.equal(clampDt(0.12), 0.05);
  assert.equal(clampDt(-1), 0);
  assert.equal(clampDt(0.016), 0.016);
});

test('parseIncomingEvent validates join, chat, like, and custom gift events', () => {
  assert.deepEqual(parseIncomingEvent({ type: 'join', user: 'Zane' }), {
    type: 'join',
    user: 'Zane',
  });
  assert.deepEqual(parseIncomingEvent({ type: 'like', user: 'Nia', count: 25 }), {
    type: 'like',
    user: 'Nia',
    count: 25,
  });
  assert.deepEqual(
    parseIncomingEvent({ type: 'gift', user: 'Raka', gift: 'galaxy', coins: 1000, target: 'p2' }),
    {
      type: 'gift',
      user: 'Raka',
      gift: 'galaxy',
      coins: 1000,
      target: 'p2',
    },
  );
  assert.equal(ULTIMATE_MOVES.solar.name, 'SOLAR FLARE BEAM');
  assert.equal(ULTIMATE_MOVES.azure.name, 'AZURE NOVA CANNON');
  assert.equal(ULTIMATE_MOVES.violet.name, 'VOID ECLIPSE ORB');
  assert.equal(parseIncomingEvent(null), null);
});

test('parseLiveStudioParams supports live, ws, chroma/transparent bg, fps cap, chat toggle, and tiktok handle', () => {
  assert.deepEqual(
    parseLiveStudioParams('?live=1&ws=ws://localhost:8081&bg=chroma&fps=30&chat=0&tiktok=streamer_id'),
    {
      liveMode: true,
      wsUrl: 'ws://localhost:8081',
      backgroundMode: 'chroma',
      fpsTarget: 30,
      showChatFeed: false,
      tiktokHandle: '@streamer_id',
    },
  );
  assert.deepEqual(parseLiveStudioParams('?bg=transparent&fps=60'), {
    liveMode: false,
    wsUrl: null,
    backgroundMode: 'transparent',
    fpsTarget: 60,
    showChatFeed: null,
    tiktokHandle: null,
  });
  assert.equal(isValidWsUrl('wss://bridge.example.com/live'), true);
  assert.equal(isValidWsUrl('http://localhost:8081'), false);
  assert.equal(colorForName('Kairo'), colorForName('Kairo'));
});

test('parseChatCommand parses simple plain words and optional sides without needing symbols', () => {
  assert.deepEqual(parseChatCommand('ikut'), { kind: 'join', side: 'auto' });
  assert.deepEqual(parseChatCommand('join 2'), { kind: 'join', side: 'p2' });
  assert.deepEqual(parseChatCommand('ikut antri dong'), { kind: 'join', side: 'auto' });
  assert.deepEqual(parseChatCommand('marah 1'), { kind: 'rage', side: 'p1' });
  assert.deepEqual(parseChatCommand('amuk p2!'), { kind: 'rage', side: 'p2' });
  assert.deepEqual(parseChatCommand('gas'), { kind: 'attack', side: 'auto' });
  assert.deepEqual(parseChatCommand('hajar kiri'), { kind: 'attack', side: 'p1' });
  assert.deepEqual(parseChatCommand('tembak 2'), { kind: 'kiblast', side: 'p2' });
  assert.deepEqual(parseChatCommand('obat 1'), { kind: 'heal', side: 'p1' });
  assert.deepEqual(parseChatCommand('ult'), { kind: 'ultimate', side: 'auto' });
  assert.deepEqual(parseChatCommand('adu'), { kind: 'flurry' });
  assert.deepEqual(parseChatCommand('mantap bang!'), { kind: 'none' });
});

test('advanceChatHype rolls over smoothly and triggers hype bursts', () => {
  const s0 = { current: 6, target: 8, burstsTriggered: 0 };
  const r1 = advanceChatHype(s0, 1);
  assert.equal(r1.triggered, false);
  assert.equal(r1.next.current, 7);

  const r2 = advanceChatHype(r1.next, 2);
  assert.equal(r2.triggered, true);
  assert.equal(r2.next.current, 1);
  assert.equal(r2.next.burstsTriggered, 1);
});

test('rage clamping, enraged status, and super forms are well-defined', () => {
  assert.equal(clampRage(-15), 0);
  assert.equal(clampRage(145), 100);
  assert.equal(clampRage(Number.NaN), 0);

  assert.equal(isFighterEnraged({ powerTimer: 0, state: 'idle' }), false);
  assert.equal(isFighterEnraged({ powerTimer: 2.5, state: 'idle' }), true);
  assert.equal(isFighterEnraged({ powerTimer: 0, state: 'transform' }), true);

  assert.equal(SUPER_FORMS.solar.formName, 'SUPER SOLAR');
  assert.equal(SUPER_FORMS.azure.formName, 'SUPER AZURE BLUE');
  assert.equal(SUPER_FORMS.violet.formName, 'SUPER VIOLET ROSE');
  assert.equal(SUPER_FORMS.emerald.formName, 'SUPER EMERALD');
  assert.equal(SUPER_FORMS.crimson.formName, 'SUPER CRIMSON');
  assert.equal(SUPER_FORMS.amber.formName, 'SUPER THUNDER');
  assert.equal(ALL_STYLE_KEYS.length, 6);
  assert.equal(STYLE_DISPLAY_NAMES.emerald, 'Emerald');
  assert.equal(STYLE_DISPLAY_NAMES.amber, 'Thunder');
});

test('pickStyleForViewer assigns distinct characters to each viewer and avoids opponent duplicates', () => {
  const used: typeof ALL_STYLE_KEYS = ['solar', 'emerald'];
  const assigned: string[] = [];
  for (const viewer of ['Bima', 'Sari', 'Riko', 'Dina']) {
    const s = pickStyleForViewer(viewer, 'solar', used);
    assert.notEqual(s, 'solar');
    assert.equal(used.includes(s), false);
    used.push(s);
    assigned.push(s);
  }
  assert.equal(new Set(assigned).size, 4);
  assert.equal(pickHueShiftForViewer('Bima', 4), 0);
  assert.equal(typeof pickHueShiftForViewer('Tono', 8), 'number');
});

test('pickNextMeleeAction varies punches and kicks and never repeats the previous move', () => {
  const seen = new Set<string>();
  let prev = pickNextMeleeAction(95, undefined, 0);
  seen.add(prev);
  for (let i = 0; i < 20; i++) {
    const r = (i % 9) / 9;
    const next = pickNextMeleeAction(95, prev, r);
    assert.notEqual(next, prev);
    seen.add(next);
    prev = next;
  }
  assert.ok(seen.size >= 6);
  const midDrop = pickNextMeleeAction(165, 'cross', 0);
  assert.equal(midDrop, 'dropkick');
});

test('pickNextArenaTheme cycles all 4 arenas in auto mode and respects locked mode', () => {
  assert.equal(ALL_ARENA_THEMES.length, 4);
  for (const key of ALL_ARENA_THEMES) {
    assert.ok(ARENA_META[key].name.length > 0);
    assert.ok(ARENA_META[key].fissureGlow.startsWith('#'));
  }
  const t1 = pickNextArenaTheme('canyon', 'auto');
  const t2 = pickNextArenaTheme(t1, 'auto');
  const t3 = pickNextArenaTheme(t2, 'auto');
  const t4 = pickNextArenaTheme(t3, 'auto');
  assert.deepEqual([t1, t2, t3, t4], ['temple', 'cyber', 'volcano', 'canyon']);
  assert.equal(pickNextArenaTheme('canyon', 'cyber'), 'cyber');
});

test('advanceFloorDamage clamps 0..100 and computeTimeScale produces smooth KO slow motion', () => {
  assert.equal(advanceFloorDamage(0, 14), 14);
  assert.equal(advanceFloorDamage(92, 25), 100);
  assert.equal(advanceFloorDamage(20, -10), 20);

  assert.equal(computeTimeScale(0), 1);
  assert.equal(computeTimeScale(1.1), 0.18);
  assert.equal(computeTimeScale(0.45), 0.18);
  const midRamp = computeTimeScale(0.175);
  assert.ok(midRamp > 0.18 && midRamp < 1);
});

test('Boss Raid state initialization and phase computation', () => {
  const raid = initBossRaidState(5000);
  assert.equal(raid.active, true);
  assert.equal(raid.hp, 5000);
  assert.equal(raid.maxHp, 5000);
  assert.equal(raid.phase, 1);
  assert.equal(raid.name, 'VOIDRAX');
  assert.equal(raid.title, 'THE ECLIPSE KING');
  assert.equal(raid.victoryTimer, 0);
  assert.equal(raid.mvpName, null);

  assert.equal(computeBossPhase(4000, 5000), 1);
  assert.equal(computeBossPhase(3500, 5000), 1);
  assert.equal(computeBossPhase(3000, 5000), 2);
  assert.equal(computeBossPhase(2500, 5000), 2);
  assert.equal(computeBossPhase(1500, 5000), 2);
  assert.equal(computeBossPhase(1250, 5000), 3);
  assert.equal(computeBossPhase(100, 5000), 3);
  assert.equal(computeBossPhase(0, 5000), 3);
});

test('Boss Raid damage recording tracks top raiders and aggregates correctly', () => {
  const r1 = recordBossRaidDamage({}, 'Bima', 200);
  assert.equal(r1.topRaiders[0].name, 'Bima');
  assert.equal(r1.topRaiders[0].damage, 200);
  assert.equal(r1.topRaiders[0].hits, 1);

  const r2 = recordBossRaidDamage(r1.raiders, 'Sari', 500);
  assert.equal(r2.topRaiders[0].name, 'Sari');
  assert.equal(r2.topRaiders[0].damage, 500);
  assert.equal(r2.topRaiders[1].name, 'Bima');

  const r3 = recordBossRaidDamage(r2.raiders, 'bima', 400);
  assert.equal(r3.topRaiders[0].name, 'Bima');
  assert.equal(r3.topRaiders[0].damage, 600);
  assert.equal(r3.topRaiders[0].hits, 2);
  assert.equal(r3.topRaiders[1].name, 'Sari');

  const top = getTopRaidersList(r3.raiders, 2);
  assert.equal(top[0].name, 'Bima');
  assert.equal(top[1].name, 'Sari');
});

test('resolveChatRaidDamage and resolveGiftRaidDamage produce energetic co-op damage', () => {
  assert.equal(resolveChatRaidDamage('ultimate'), 320);
  assert.equal(resolveChatRaidDamage('flurry'), 140);
  assert.equal(resolveChatRaidDamage('rage'), 95);
  assert.equal(resolveChatRaidDamage('kiblast'), 75);
  assert.equal(resolveChatRaidDamage('attack'), 55);
  assert.equal(resolveChatRaidDamage('none'), 40);

  assert.equal(resolveGiftRaidDamage(1000), 3500);
  assert.equal(resolveGiftRaidDamage(100), 950);
  assert.equal(resolveGiftRaidDamage(50), 420);
  assert.equal(resolveGiftRaidDamage(10), 210);
  assert.equal(resolveGiftRaidDamage(5), 120);
});

test('Boss Raid attacks cover 6 varied skills and never repeat consecutively', () => {
  const raid = initBossRaidState(4000);
  assert.equal(raid.lungeX, 0);
  assert.equal(raid.lungeY, 0);
  assert.equal(raid.tilt, 0);
  assert.equal(raid.squashX, 1);
  assert.equal(raid.squashY, 1);
  assert.equal(raid.pose, 'idle');
  assert.equal(raid.stepPhase, 0);
  assert.ok(typeof raid.homeX === 'number' && typeof raid.targetX === 'number');
  assert.equal(raid.lastAttackType, null);
  assert.equal(raid.defeatTimer, 0);

  for (const key of ['punch', 'kick', 'slash', 'stomp', 'meteor', 'laser'] as const) {
    const meta = BOSS_ATTACK_META[key];
    assert.ok(meta.label.length > 0);
    assert.ok(meta.telegraph > 0 && meta.strike > 0 && meta.recovery > 0);
    assert.ok(meta.damage >= 100);
  }

  const p1Seen = new Set<string>();
  let prev: 'punch' | 'kick' | 'slash' | 'stomp' | 'meteor' | 'laser' | null = null;
  for (let i = 0; i < 40; i++) {
    const move = pickNextBossAttack(1, prev, () => (i * 0.27) % 1);
    assert.notEqual(move, prev);
    assert.notEqual(move, 'laser');
    p1Seen.add(move);
    prev = move;
  }
  assert.ok(p1Seen.has('punch') && p1Seen.has('kick') && p1Seen.has('slash') && p1Seen.has('stomp'));

  const p3Seen = new Set<string>();
  prev = null;
  for (let i = 0; i < 60; i++) {
    const move = pickNextBossAttack(3, prev, () => (i * 0.19) % 1);
    assert.notEqual(move, prev);
    p3Seen.add(move);
    prev = move;
  }
  assert.equal(p3Seen.size, 6);
});

test('parseChatCommand supports Beam Clash push and viewer element selection', () => {
  assert.deepEqual(parseChatCommand('dorong 1'), { kind: 'push', side: 'p1' });
  assert.deepEqual(parseChatCommand('push kanan'), { kind: 'push', side: 'p2' });
  assert.deepEqual(parseChatCommand('tekan'), { kind: 'push', side: 'auto' });

  assert.deepEqual(parseChatCommand('api'), { kind: 'element', style: 'solar', side: 'auto' });
  assert.deepEqual(parseChatCommand('petir 1'), { kind: 'element', style: 'amber', side: 'p1' });
  assert.deepEqual(parseChatCommand('elemen es 2'), { kind: 'element', style: 'azure', side: 'p2' });
  assert.deepEqual(parseChatCommand('pilih void'), { kind: 'element', style: 'violet', side: 'auto' });
  assert.deepEqual(parseChatCommand('magma'), { kind: 'element', style: 'crimson', side: 'auto' });
  assert.deepEqual(parseChatCommand('angin kanan'), { kind: 'element', style: 'emerald', side: 'p2' });

  // Existing vote & heal commands stay intact
  assert.deepEqual(parseChatCommand('pilih 1'), { kind: 'vote', side: 'p1' });
  assert.deepEqual(parseChatCommand('darah'), { kind: 'heal', side: 'auto' });
  assert.equal(parseElementFromChat('mantap bang'), null);
});

test('BOSS_PHASE_META escalates tempo and damage across Phases 1, 2, and 3', () => {
  const raid = initBossRaidState(5000);
  assert.equal(raid.phaseTransitionTimer, 0);
  assert.equal(raid.title, BOSS_PHASE_META[1].title);

  assert.ok(BOSS_PHASE_META[1].attackCd > BOSS_PHASE_META[2].attackCd);
  assert.ok(BOSS_PHASE_META[2].attackCd > BOSS_PHASE_META[3].attackCd);
  assert.ok(BOSS_PHASE_META[1].damageMult < BOSS_PHASE_META[2].damageMult);
  assert.ok(BOSS_PHASE_META[2].damageMult < BOSS_PHASE_META[3].damageMult);
  assert.ok(BOSS_PHASE_META[1].walkSpeed < BOSS_PHASE_META[2].walkSpeed);
  assert.ok(BOSS_PHASE_META[2].walkSpeed < BOSS_PHASE_META[3].walkSpeed);
  assert.notEqual(BOSS_PHASE_META[1].title, BOSS_PHASE_META[2].title);
  assert.notEqual(BOSS_PHASE_META[2].title, BOSS_PHASE_META[3].title);
});

test('layoutNameplates prevents overlap between fighters, UP NEXT, and TOP WINNERS', () => {
  const res = layoutNameplates({
    stageW: 360,
    stageH: 640,
    camX: 180,
    camY: 320,
    camZoom: 1,
    p1X: 170,
    p1Y: 547,
    p1Wins: 2,
    p2X: 185,
    p2Y: 547,
    p2Wins: 1,
    hideWinBadge: false,
    topSafePx: 142,
    leftObstacle: { right: 126, top: 192, bottom: 345 },
  });

  const horizSeparated = res.p2.x >= res.p1.x + res.p1.w + 8 || res.p1.x >= res.p2.x + res.p2.w + 8;
  const vertSeparated = Math.abs(res.p1.y - res.p2.y) >= res.p1.h + 4;
  assert.ok(horizSeparated || vertSeparated, 'P1 and P2 nameplates must not overlap');
  assert.ok(res.p1.y >= 142 && res.p2.y >= 142, 'nameplates stay below UP NEXT');
  assert.ok(res.p1.x >= 134, 'left nameplate clears TOP WINNERS panel when bands overlap');
});

test('ELEMENT_PERKS defines real combat passives for all 6 styles and scales computeDamage', () => {
  for (const key of ALL_STYLE_KEYS) {
    const p = ELEMENT_PERKS[key];
    assert.ok(p.shortBadge.length >= 2);
    assert.ok(p.perkName.length > 0);
    assert.ok(p.damageMult >= 1.0);
  }
  assert.ok(ELEMENT_PERKS.solar.burnDps > 0 && ELEMENT_PERKS.crimson.burnDps > ELEMENT_PERKS.solar.burnDps);
  assert.ok(ELEMENT_PERKS.azure.chillDuration > 0);
  assert.ok(ELEMENT_PERKS.amber.critBonus > 0);
  assert.ok(ELEMENT_PERKS.emerald.lifestealRatio > 0 && ELEMENT_PERKS.emerald.tempoMult > 1);
  assert.ok(ELEMENT_PERKS.violet.rageSiphon > 0 && ELEMENT_PERKS.violet.damageMult > 1.05);

  assert.equal(computeDamage(100, false, false, ELEMENT_PERKS.violet.damageMult), 112);
});

test('viewer ranks and auto Boss Raid countdown track progression cleanly', () => {
  assert.equal(VIEWER_RANKS.length, 5);
  assert.equal(getViewerRank(0).label, 'PEMULA');
  assert.equal(getViewerRank(3).label, 'PETARUNG');
  assert.equal(getViewerRank(8).label, 'KSATRIA');
  assert.equal(getViewerRank(16).label, 'MASTER');
  assert.equal(getViewerRank(35).label, 'LEGEND');

  let pts = awardViewerPoints({}, 'Bima', 3);
  pts = awardViewerPoints(pts, 'bima', 5);
  assert.equal(pts.bima, 8);
  assert.equal(getViewerRank(pts.bima).label, 'KSATRIA');

  assert.equal(computeRoundsUntilBoss(0, true), 3);
  assert.equal(computeRoundsUntilBoss(1, true), 2);
  assert.equal(computeRoundsUntilBoss(2, true), 1);
  assert.equal(computeRoundsUntilBoss(3, true), 3);
  assert.equal(computeRoundsUntilBoss(2, false), null);
});

test('champion bounty, round modifiers, arena events, and host interval/HP sanitization work accurately', () => {
  assert.deepEqual(computeChampionBounty(1), { active: false, bountyPoints: 0, tierLabel: '' });
  assert.deepEqual(computeChampionBounty(2), { active: true, bountyPoints: 10, tierLabel: 'JUARA BERTAHAN' });
  assert.deepEqual(computeChampionBounty(3), { active: true, bountyPoints: 15, tierLabel: 'RAJA ARENA' });
  assert.deepEqual(computeChampionBounty(5), { active: true, bountyPoints: 25, tierLabel: 'RAJA TAK TERKALAHKAN' });
  assert.equal(computeChampionBounty(20).bountyPoints, 40);

  assert.equal(pickNextRoundModifier(0, 'double_rage', () => 0.9), 'normal');
  assert.equal(pickNextRoundModifier(2, 'normal', () => 0.1), 'normal');
  const mod1 = pickNextRoundModifier(2, 'double_rage', () => 0.75);
  assert.notEqual(mod1, 'double_rage');
  assert.notEqual(mod1, 'normal');
  assert.equal(ROUND_MODIFIER_META.double_rage.rageGainMult, 2);
  assert.equal(ROUND_MODIFIER_META.sudden_death.hpStartRatio, 0.6);
  assert.ok(ROUND_MODIFIER_META.element_overload.damageMult > 1.15);

  const ev1 = pickRandomArenaEvent('orb_rain', () => 0.1);
  const ev2 = pickRandomArenaEvent('meteor_storm', () => 0.8);
  assert.notEqual(ev1, 'orb_rain');
  assert.notEqual(ev2, 'meteor_storm');
  assert.ok(ARENA_EVENT_META.meteor_storm.duration > 0);
  assert.ok(ARENA_EVENT_META.orb_rain.label.length > 0);
  assert.ok(ARENA_EVENT_META.ki_surge.label.length > 0);

  assert.deepEqual([...BOSS_INTERVAL_OPTIONS], [2, 3, 5, 8]);
  assert.deepEqual([...FIGHTER_HP_OPTIONS], [600, 1000, 1500, 2000]);
  assert.equal(sanitizeBossInterval(5), 5);
  assert.equal(sanitizeBossInterval(-1), 3);
  assert.equal(sanitizeFighterMaxHp(1500), 1500);
  assert.equal(sanitizeFighterMaxHp(100), 1000);
  assert.equal(computeRoundsUntilBoss(1, true, 5), 4);
  assert.equal(computeRoundsUntilBoss(4, true, 5), 1);
  assert.equal(computeRoundsUntilBoss(0, true, 2), 2);
});

test('resolveSuperSpritePose keeps enraged fighters on super-hair sprites for every pose', () => {
  for (const style of ALL_STYLE_KEYS) {
    assert.equal(resolveSuperSpritePose(style, 'walk'), 'idle');
    assert.equal(resolveSuperSpritePose(style, 'jump'), 'idle');
    assert.equal(resolveSuperSpritePose(style, 'punch_l'), 'attack');
    assert.equal(resolveSuperSpritePose(style, 'kick_l'), 'kick');
    assert.equal(resolveSuperSpritePose(style, 'beam'), 'beam');
    assert.equal(resolveSuperSpritePose(style, 'hurt'), 'hurt');
  }
  assert.equal(resolveSuperSpritePose('emerald', 'uppercut'), 'uppercut');
  assert.equal(resolveSuperSpritePose('crimson', 'uppercut'), 'uppercut');
  assert.equal(resolveSuperSpritePose('amber', 'uppercut'), 'uppercut');
  assert.equal(resolveSuperSpritePose('solar', 'uppercut'), 'attack');
  assert.equal(resolveSuperSpritePose('azure', 'uppercut'), 'attack');
  assert.equal(resolveSuperSpritePose('violet', 'uppercut'), 'attack');
});

test('performance helpers: adaptive quality default, particle budgets, SFX throttle, and HUD diff signature', () => {
  assert.equal(DEFAULT_STUDIO_SETTINGS.adaptiveQuality, true);

  // Particle clamping scales cleanly and enforces ceiling
  assert.equal(clampParticleCount(10, 1, 0, 130), 10);
  assert.equal(clampParticleCount(10, 0.5, 0, 130), 5);
  assert.equal(clampParticleCount(10, 1, 127, 130), 3);
  assert.equal(clampParticleCount(10, 1, 130, 130), 0);

  // SFX cooldown throttling
  assert.equal(shouldThrottleSfx(0, 1000, 50), false);
  assert.equal(shouldThrottleSfx(1000, 1030, 50), true);
  assert.equal(shouldThrottleSfx(1000, 1060, 50), false);

  const baseHud = {
    queue: ['Sora', 'Ruby'],
    leaderboard: [{ name: 'Kairo', wins: 3 }],
    topGifters: [{ name: 'Sultan', coins: 100, gifts: 1 }],
    topSupporters: [{ name: 'Dina', count: 5 }],
    notifs: [{ id: 1, text: 'Duel!', bg: '#334155' }],
    chatLogs: [{ id: 1, user: 'Rizky', text: 'gas', color: '#fb923c' }],
    spotlight: null,
    commanderWelcome: null,
    returningBanner: null,
    tournament: null,
    matchMode: '1v1' as const,
    survival: null,
    tagTeam: null,
    duelIntro: null,
    autoPilotActive: true,
    transformCutin: null,
    votes: { p1: 1, p2: 2 },
    likeGoal: { current: 20, target: 100, combosTriggered: 0 },
    chatHype: { current: 3, target: 8, burstsTriggered: 0 },
    beamActive: false,
    beamPhase: 'none' as const,
    beamRatio: 0.5,
    flurryActive: false,
    ultimateActive: false,
    ultimateLabel: null,
    p1Name: 'Kairo',
    p2Name: 'Freya',
    p1Style: 'solar' as const,
    p2Style: 'emerald' as const,
    p1Level: 1,
    p2Level: 1,
    p1Streak: 0,
    p2Streak: 0,
    p1Hp: 900,
    p2Hp: 850,
    p1MaxHp: 1000,
    p2MaxHp: 1000,
    p1Rage: 30,
    p2Rage: 45,
    p1Super: false,
    p2Super: false,
    p1Combo: 2,
    p2Combo: 0,
    p1Wins: 1,
    p2Wins: 2,
    arenaTheme: 'canyon' as const,
    floorDamage: 12,
    roundsToNextBoss: 2,
    roundModifier: 'normal' as const,
    championBounty: null,
    arenaEvent: null,
    koFinisherActive: false,
    bossRaid: null,
    winnerText: null,
    giftGoal: { current: 20, target: 200, milestonesTriggered: 0 },
    autoCrowdIdleActive: false,
    roundRecap: null,
  };

  const sig1 = computeHudSignature(baseHud);
  const sig2 = computeHudSignature({ ...baseHud, queue: [...baseHud.queue] });
  assert.equal(sig1, sig2);

  const sigHpChanged = computeHudSignature({ ...baseHud, p1Hp: 899 });
  assert.notEqual(sig1, sigHpChanged);

  const sigBeamMoved = computeHudSignature({ ...baseHud, beamActive: true, beamPhase: 'firing', beamRatio: 0.58 });
  assert.notEqual(sig1, sigBeamMoved);

  const sigGiftGoalMoved = computeHudSignature({
    ...baseHud,
    giftGoal: { current: 35, target: 200, milestonesTriggered: 0 },
  });
  assert.notEqual(sig1, sigGiftGoalMoved);

  const sigArenaVoted = computeHudSignature({
    ...baseHud,
    arenaVotes: { temple: 2 },
  });
  assert.notEqual(sig1, sigArenaVoted);

  const sigSupporterMoved = computeHudSignature({
    ...baseHud,
    topSupporters: [{ name: 'Dina', count: 6 }],
  });
  assert.notEqual(sig1, sigSupporterMoved);

  const sigTourneyChanged = computeHudSignature({
    ...baseHud,
    tournament: createTournamentBracket(['A', 'B', 'C', 'D'], 4),
  });
  assert.notEqual(sig1, sigTourneyChanged);

  const sigReturningShown = computeHudSignature({
    ...baseHud,
    returningBanner: { id: 7, name: 'Bima', visits: 3, totalChats: 22 },
  });
  assert.notEqual(sig1, sigReturningShown);
});

test('sanitizeGiftGoalTarget enforces numeric limits and falls back to default 200', () => {
  assert.equal(sanitizeGiftGoalTarget(200), 200);
  assert.equal(sanitizeGiftGoalTarget(50), 50);
  assert.equal(sanitizeGiftGoalTarget('350'), 350);
  assert.equal(sanitizeGiftGoalTarget(5), 200); // below min 20 falls back to default 200
  assert.equal(sanitizeGiftGoalTarget(999999), 50000); // max clamped
  assert.equal(sanitizeGiftGoalTarget(NaN), 200);
  assert.equal(sanitizeGiftGoalTarget('invalid'), 200);
});

test('advanceGiftGoal increments coins and triggers milestones when reaching target', () => {
  const initial = { current: 150, target: 200, milestonesTriggered: 0 };
  const step1 = advanceGiftGoal(initial, 30);
  assert.equal(step1.next.current, 180);
  assert.equal(step1.next.target, 200);
  assert.equal(step1.triggered, false);

  // Crosses threshold with leftover
  const step2 = advanceGiftGoal(step1.next, 50);
  assert.equal(step2.next.current, 30);
  assert.equal(step2.next.target, 200);
  assert.equal(step2.next.milestonesTriggered, 1);
  assert.equal(step2.triggered, true);

  // Large gift crossing multiple milestones at once
  const step3 = advanceGiftGoal({ current: 0, target: 100, milestonesTriggered: 0 }, 250);
  assert.equal(step3.next.current, 50);
  assert.equal(step3.next.milestonesTriggered, 2);
  assert.equal(step3.triggered, true);
});

test('evaluateAssistNeed detects urgent team conditions based on low HP or significant deficit', () => {
  // Both full HP -> not urgent
  const normal = evaluateAssistNeed(1000, 1000, 1000, 1000);
  assert.equal(normal.urgent, false);
  assert.equal(normal.healAmount, 35);

  // Self drops below 55%
  const lowHp = evaluateAssistNeed(500, 1000, 900, 1000);
  assert.equal(lowHp.urgent, true);
  assert.equal(lowHp.healAmount, 115);
  assert.equal(lowHp.damageAmount, 95);
  assert.equal(lowHp.rageBonus, 20);

  // Deficit >= 15% even if above 55%
  const deficit = evaluateAssistNeed(600, 1000, 800, 1000);
  assert.equal(deficit.urgent, true);
});

test('recordRoundDamage aggregates viewer contributions cleanly', () => {
  let entries: Record<string, any> = {};

  entries = recordRoundDamage(entries, 'Rizky', 120, 'p1');
  entries = recordRoundDamage(entries, 'Rizky', 80, 'p1');
  entries = recordRoundDamage(entries, 'Budi', 200, 'p2');

  assert.equal(entries['rizky'].damage, 200);
  assert.equal(entries['rizky'].actions, 2);
  assert.equal(entries['rizky'].side, 'p1');
  assert.equal(entries['budi'].damage, 200);
  assert.equal(entries['budi'].actions, 1);
  assert.equal(entries['budi'].side, 'p2');
});

test('buildRoundRecap calculates MVP, top damage dealer, and top gifter', () => {
  const recap = buildRoundRecap({
    winnerName: 'Kairo',
    winnerSide: 'p1',
    winnerWins: 3,
    fighterDamage: { p1: 850, p2: 600 },
    p1Name: 'Kairo',
    p2Name: 'Ruby',
    viewerDamage: {
      budi: { name: 'Budi', damage: 300, actions: 3, side: 'p1' },
      siti: { name: 'Siti', damage: 150, actions: 2, side: 'p1' },
      rian: { name: 'Rian', damage: 400, actions: 4, side: 'p2' },
    },
    roundGifters: [
      { name: 'Sultan', coins: 150, gifts: 1 },
      { name: 'Budi', coins: 50, gifts: 1 },
    ],
    overallGifters: [
      { name: 'Sultan', coins: 500, gifts: 5 },
    ],
  });

  assert.equal(recap.winnerSide, 'p1');
  assert.equal(recap.winnerName, 'Kairo');
  assert.equal(recap.winnerWins, 3);
  // Budi is MVP because Budi dealt highest viewer damage for winning team P1
  assert.equal(recap.mvpName, 'Budi');
  assert.equal(recap.topDamagerName, 'Rian');
  assert.equal(recap.topDamagerValue, 400);
  // Top gifter was Sultan with 150 coins
  assert.equal(recap.topGifterName, 'Sultan');
  assert.equal(recap.topGifterCoins, 150);
});

test('pickAutoCrowdMessage selects contextual commands for boss raid, beam clash, desperate team, and general play', () => {
  // Desperate P1
  const desperateP1 = pickAutoCrowdMessage({
    p1HpRatio: 0.3,
    p2HpRatio: 0.8,
    beamActive: false,
    bossActive: false,
    rng: () => 0.1,
  });
  assert.ok(desperateP1.user.length > 0);
  assert.match(desperateP1.text, /bantu 1|heal 1/);

  // Boss active
  const boss = pickAutoCrowdMessage({
    p1HpRatio: 0.9,
    p2HpRatio: 0.9,
    beamActive: false,
    bossActive: true,
    rng: () => 0.2,
  });
  assert.ok(boss.user.length > 0);
  assert.match(boss.text, /gas|tembak|bantu|ult|heal|api/);

  // Beam clash
  const beam = pickAutoCrowdMessage({
    p1HpRatio: 0.5,
    p2HpRatio: 0.5,
    beamActive: true,
    bossActive: false,
    rng: () => 0.4,
  });
  assert.ok(beam.user.length > 0);
  assert.match(beam.text, /dorong 1|dorong 2|1|2/);
});

test('parseChatCommand recognizes assist variants and side targeting', () => {
  assert.deepEqual(parseChatCommand('bantu 1'), { kind: 'assist', side: 'p1' });
  assert.deepEqual(parseChatCommand('assist 2'), { kind: 'assist', side: 'p2' });
  assert.deepEqual(parseChatCommand('bantuan p1'), { kind: 'assist', side: 'p1' });
  assert.deepEqual(parseChatCommand('cover'), { kind: 'assist', side: 'auto' });
  assert.deepEqual(parseChatCommand('support 2'), { kind: 'assist', side: 'p2' });
});

test('resolveGiftAction supports assist mapping and aliases', () => {
  const result1 = resolveGiftAction(DEFAULT_GIFT_MAPPINGS, 'bantu');
  assert.equal(result1?.action, 'assist');
  const result2 = resolveGiftAction(DEFAULT_GIFT_MAPPINGS, 'assist');
  assert.equal(result2?.action, 'assist');
  const result3 = resolveGiftAction(DEFAULT_GIFT_MAPPINGS, 'bantuan');
  assert.equal(result3?.action, 'assist');
});

test('computeOptimalDpr caps DPR safely for mobile GPUs and steps down under frame pressure', () => {
  // Desktop caps at 2
  assert.equal(computeOptimalDpr(3, false, true, 16), 2);
  assert.equal(computeOptimalDpr(1.5, false, true, 16), 1.5);
  // Mobile caps at 1.5 to cut fill-rate on 3x DPR phones
  assert.equal(computeOptimalDpr(3, true, true, 16), 1.5);
  assert.equal(computeOptimalDpr(2, true, true, 16), 1.5);
  // Under heavy frame pressure with adaptiveQuality enabled, steps down further
  assert.equal(computeOptimalDpr(3, true, true, 35), 1.15);
  assert.equal(computeOptimalDpr(3, false, true, 35), 1.5);
  // Never drops below 1
  assert.equal(computeOptimalDpr(0.5, true, true, 40), 1);
  assert.equal(computeOptimalDpr(NaN, true, true, 16), 1);
});

test('shouldResumeAudioContext handles suspended and iOS Safari interrupted states', () => {
  assert.equal(shouldResumeAudioContext('suspended'), true);
  assert.equal(shouldResumeAudioContext('interrupted'), true);
  assert.equal(shouldResumeAudioContext('running'), false);
  assert.equal(shouldResumeAudioContext('closed'), false);
  assert.equal(shouldResumeAudioContext(null), false);
});

test('formatAnnouncerLine announces the winner cleanly on KO and never sounds like winner was KOed', () => {
  assert.equal(formatAnnouncerLine('ko', 'Nia'), 'K.O.! Nia wins!');
  assert.equal(formatAnnouncerLine('ko', ''), 'K.O.!');
  assert.equal(formatAnnouncerLine('boss_defeated', 'Rizky'), 'Raid cleared! Victory to Rizky!');
  assert.equal(formatAnnouncerLine('raid_failed'), 'Raid failed! Voidrax wins!');
  assert.equal(formatAnnouncerLine('beam_clash'), 'Beam Clash! Push!');
  assert.equal(formatAnnouncerLine('ultimate', 'Solar Beam'), 'Solar Beam!');
  assert.equal(formatAnnouncerLine('super', 'Super Solar'), 'Super Solar Awakening!');
});

test('getAnnouncerPriority protects KO and Raid outcome speech from lower-tier move cues', () => {
  assert.ok(getAnnouncerPriority('ko') > getAnnouncerPriority('boss_incoming'));
  assert.ok(getAnnouncerPriority('boss_defeated') > getAnnouncerPriority('ultimate'));
  assert.ok(getAnnouncerPriority('raid_failed') > getAnnouncerPriority('super'));
  assert.ok(getAnnouncerPriority('boss_incoming') > getAnnouncerPriority('beam_clash'));
});

test('parseChatCommand supports chat-only like, event, and boss commands', () => {
  assert.deepEqual(parseChatCommand('like'), { kind: 'like' });
  assert.deepEqual(parseChatCommand('tap'), { kind: 'like' });
  assert.deepEqual(parseChatCommand('meteor'), { kind: 'event' });
  assert.deepEqual(parseChatCommand('badai'), { kind: 'event' });
  assert.deepEqual(parseChatCommand('boss'), { kind: 'boss' });
  assert.deepEqual(parseChatCommand('raid'), { kind: 'boss' });
});

test('parseChatCommand parses arena vote commands', () => {
  assert.deepEqual(parseChatCommand('kuil'), { kind: 'arena_vote', theme: 'temple' });
  assert.deepEqual(parseChatCommand('arena kota'), { kind: 'arena_vote', theme: 'cyber' });
  assert.deepEqual(parseChatCommand('kawah'), { kind: 'arena_vote', theme: 'volcano' });
  assert.deepEqual(parseChatCommand('ngarai'), { kind: 'arena_vote', theme: 'canyon' });
});

test('detectElementalReaction triggers combo labels for matching element pairs', () => {
  assert.equal(detectElementalReaction('solar', 'azure')?.label, 'STEAM BURST!');
  assert.equal(detectElementalReaction('emerald', 'solar')?.label, 'INFERNO!');
  assert.equal(detectElementalReaction('azure', 'amber')?.label, 'SUPERCONDUCT!');
  assert.equal(detectElementalReaction('crimson', 'azure')?.label, 'THERMAL SHOCK!');
  assert.equal(detectElementalReaction('violet', 'amber')?.label, 'VOID STORM!');
  assert.equal(detectElementalReaction('crimson', 'emerald')?.label, 'FIRE TORNADO!');
  assert.equal(detectElementalReaction('solar', 'solar'), null);
  assert.equal(detectElementalReaction(null, 'solar'), null);
});

test('recordTeamChatBurst triggers Team Rush on 5th chat within 6s and enforces cooldown', () => {
  let state = createTeamChatBurstState();
  for (let i = 0; i < 4; i++) {
    const r = recordTeamChatBurst(state, 'p1', 10_000 + i * 500);
    state = r.next;
    assert.equal(r.triggered, false);
  }
  const hit = recordTeamChatBurst(state, 'p1', 12_000);
  assert.equal(hit.triggered, true);
  assert.equal(hit.count, 5);
  state = hit.next;

  // Immediate burst inside cooldown must not trigger
  for (let i = 0; i < 5; i++) {
    const r = recordTeamChatBurst(state, 'p1', 13_000 + i * 100);
    state = r.next;
    assert.equal(r.triggered, false);
  }
});

test('pickWinningArenaVote picks highest vote or falls back cleanly', () => {
  assert.equal(pickWinningArenaVote({}, 'canyon'), 'canyon');
  assert.equal(pickWinningArenaVote({ temple: 3, cyber: 1 }, 'canyon'), 'temple');
  assert.equal(pickWinningArenaVote({ volcano: 2, cyber: 5 }, 'canyon'), 'cyber');
});

test('computeViewerTitle awards role badges after 2+ actions', () => {
  assert.equal(computeViewerTitle({ heal: 1 }), null);
  assert.equal(computeViewerTitle({ heal: 2 })?.label, 'HEALER');
  assert.equal(computeViewerTitle({ kiblast: 4, heal: 2 })?.label, 'SNIPER KI');
  assert.equal(computeViewerTitle({ assist: 3 })?.label, 'RAJA ASSIST');
  assert.equal(computeViewerTitle({ boss: 5 })?.label, 'PEMBURU BOSS');
});

test('isSpamBlocked and isChatMessageClean filter rapid spam, links, and profanity', () => {
  assert.equal(isSpamBlocked(undefined, 5000, 1200), false);
  assert.equal(isSpamBlocked(4200, 5000, 1200), true);
  assert.equal(isSpamBlocked(3000, 5000, 1200), false);
  assert.equal(isChatMessageClean('gas tim 1!'), true);
  assert.equal(isChatMessageClean('cek https://spam.example'), false);
  assert.equal(isChatMessageClean('promo slot gacor'), false);
});

test('buildRoundRecap includes chat-only topSupporterName and count', () => {
  const recap = buildRoundRecap({
    winnerName: 'Kairo',
    winnerSide: 'p1',
    winnerWins: 2,
    fighterDamage: { p1: 900, p2: 400 },
    p1Name: 'Kairo',
    p2Name: 'Freya',
    viewerDamage: {},
    roundGifters: [],
    overallGifters: [],
    chatCounts: {
      bima: { name: 'Bima', count: 3 },
      sari: { name: 'Sari', count: 7 },
    },
  });
  assert.equal(recap.topGifterCoins, 0);
  assert.equal(recap.topSupporterName, 'Sari');
  assert.equal(recap.topSupporterCount, 7);
});

test('parseChatCommand handles messy TikTok Live Studio chat variations for 1, 2, gas, heal, ult, and bantu', () => {
  // Votes: emojis, repeated digits, fullwidth, punctuation, slang
  assert.deepEqual(parseChatCommand('🔥 1'), { kind: 'vote', side: 'p1' });
  assert.deepEqual(parseChatCommand('1111'), { kind: 'vote', side: 'p1' });
  assert.deepEqual(parseChatCommand('１'), { kind: 'vote', side: 'p1' });
  assert.deepEqual(parseChatCommand('2!'), { kind: 'vote', side: 'p2' });
  assert.deepEqual(parseChatCommand('222'), { kind: 'vote', side: 'p2' });
  assert.deepEqual(parseChatCommand('no.2'), { kind: 'vote', side: 'p2' });
  assert.deepEqual(parseChatCommand('satuuu'), { kind: 'vote', side: 'p1' });
  assert.deepEqual(parseChatCommand('duaaa dong'), { kind: 'vote', side: 'p2' });
  assert.deepEqual(parseChatCommand('pilih p1'), { kind: 'vote', side: 'p1' });
  assert.deepEqual(parseChatCommand('tim2'), { kind: 'vote', side: 'p2' });

  // Action elongation, attached digits, emojis, mentions & hype prefixes
  assert.deepEqual(parseChatCommand('gasssss!'), { kind: 'attack', side: 'auto' });
  assert.deepEqual(parseChatCommand('gas1'), { kind: 'attack', side: 'p1' });
  assert.deepEqual(parseChatCommand('ayo gas 2'), { kind: 'attack', side: 'p2' });
  assert.deepEqual(parseChatCommand('1 gas'), { kind: 'attack', side: 'p1' });
  assert.deepEqual(parseChatCommand('heaaalll 2'), { kind: 'heal', side: 'p2' });
  assert.deepEqual(parseChatCommand('heal1'), { kind: 'heal', side: 'p1' });
  assert.deepEqual(parseChatCommand('tolong heal 1'), { kind: 'heal', side: 'p1' });
  assert.deepEqual(parseChatCommand('ultttt!!'), { kind: 'ultimate', side: 'auto' });
  assert.deepEqual(parseChatCommand('2 ult'), { kind: 'ultimate', side: 'p2' });
  assert.deepEqual(parseChatCommand('ult1'), { kind: 'ultimate', side: 'p1' });
  assert.deepEqual(parseChatCommand('bantuuuu 1'), { kind: 'assist', side: 'p1' });
  assert.deepEqual(parseChatCommand('@Kairo ayo bantu 2'), { kind: 'assist', side: 'p2' });
  assert.deepEqual(parseChatCommand('tolong bantu 2'), { kind: 'assist', side: 'p2' });
  assert.deepEqual(parseChatCommand('bntu1'), { kind: 'assist', side: 'p1' });
  assert.deepEqual(parseChatCommand('asist 2'), { kind: 'assist', side: 'p2' });

  // Invisible Unicode / fancy bold font normalization
  assert.equal(normalizeChatCommandText('\u200B𝐠𝐚𝐬\uFEFF１'), 'gas 1');
  assert.deepEqual(parseChatCommand('\u200B𝐠𝐚𝐬\uFEFF１'), { kind: 'attack', side: 'p1' });

  // Avoid false positives on non-vote numbers
  assert.deepEqual(parseChatCommand('100'), { kind: 'none' });
  assert.deepEqual(parseChatCommand('1.5'), { kind: 'none' });
  assert.deepEqual(parseChatCommand('1-2'), { kind: 'none' });
  assert.deepEqual(parseChatCommand('1 menit'), { kind: 'none' });
  assert.deepEqual(parseChatCommand('1 vs 2'), { kind: 'none' });
});

test('parseIncomingEvent keeps up to 80 chars for long chat commands and resolveChatSpamCooldownMs favors command switches', () => {
  const longMsg = 'ayo bang tolong bantu tim 2 sekarang juga sebelum kalah dong!';
  const evt = parseIncomingEvent({ type: 'chat', user: 'Dina', text: longMsg });
  assert.ok(evt && evt.type === 'chat');
  assert.equal(evt.text.length, longMsg.length);
  assert.deepEqual(parseChatCommand(evt.text), { kind: 'assist', side: 'p2' });

  assert.equal(resolveChatSpamCooldownMs(undefined, 'vote'), 0);
  assert.equal(resolveChatSpamCooldownMs('vote', 'attack'), 550);
  assert.equal(resolveChatSpamCooldownMs('attack', 'attack'), 1100);
});

test('createTournamentBracket and advanceTournamentWinner run a full 4-player bracket to champion', () => {
  const b4 = createTournamentBracket(['Ali', 'Budi', 'ali', 'Citra', 'Dina'], 4);
  assert.equal(b4.active, true);
  assert.equal(b4.size, 4);
  assert.equal(b4.maxRounds, 2);
  assert.equal(b4.matches.length, 2);
  assert.deepEqual(getCurrentTournamentMatch(b4), { p1: 'Ali', p2: 'Budi' });
  assert.equal(formatTournamentRoundLabel(b4.round, b4.maxRounds), 'SEMIFINAL');

  const afterM1 = advanceTournamentWinner(b4, 'Ali');
  assert.equal(afterM1.champion, null);
  assert.equal(afterM1.next.round, 1);
  assert.equal(afterM1.next.matchIndex, 1);
  assert.deepEqual(getCurrentTournamentMatch(afterM1.next), { p1: 'Citra', p2: 'Dina' });

  const afterM2 = advanceTournamentWinner(afterM1.next, 'Dina');
  assert.equal(afterM2.champion, null);
  assert.equal(afterM2.next.round, 2);
  assert.equal(afterM2.next.matchIndex, 0);
  assert.equal(formatTournamentRoundLabel(afterM2.next.round, afterM2.next.maxRounds), 'FINAL');
  assert.deepEqual(getCurrentTournamentMatch(afterM2.next), { p1: 'Ali', p2: 'Dina' });

  const finalRes = advanceTournamentWinner(afterM2.next, 'Dina');
  assert.equal(finalRes.champion, 'Dina');
  assert.equal(finalRes.next.active, false);
  assert.equal(finalRes.next.champion, 'Dina');

  const b8 = createTournamentBracket(['P1', 'P2', 'P3'], 8);
  assert.equal(b8.matches.length, 4);
  assert.equal(b8.maxRounds, 3);
  assert.equal(formatTournamentRoundLabel(1, 3), 'BABAK 8 BESAR');
});

test('registerReturningViewer detects returning viewers after gap and getTopSupporters sorts descending', () => {
  const t0 = 1_000_000;
  const r1 = registerReturningViewer({}, 'Bima', t0);
  assert.equal(r1.isReturning, false);
  assert.equal(r1.profile.visits, 1);
  assert.equal(r1.profile.totalChats, 1);

  // Within same session (2 min later) -> not counted as new visit
  const r2 = registerReturningViewer(r1.next, 'Bima', t0 + 2 * 60 * 1000);
  assert.equal(r2.isReturning, false);
  assert.equal(r2.profile.visits, 1);
  assert.equal(r2.profile.totalChats, 2);

  // After 20 min away -> returning viewer
  const r3 = registerReturningViewer(r2.next, 'Bima', t0 + 22 * 60 * 1000);
  assert.equal(r3.isReturning, true);
  assert.equal(r3.profile.visits, 2);
  assert.equal(r3.profile.totalChats, 3);

  const top = getTopSupporters(
    {
      bima: { name: 'Bima', count: 4 },
      siti: { name: 'Siti', count: 9 },
      andi: { name: 'Andi', count: 7 },
      dewi: { name: 'Dewi', count: 2 },
    },
    3,
  );
  assert.deepEqual(top, [
    { name: 'Siti', count: 9 },
    { name: 'Andi', count: 7 },
    { name: 'Bima', count: 4 },
  ]);
});

test('parseIncomingEvent supports TikFinity and StreamToEarn nested event/data payloads', () => {
  assert.deepEqual(
    parseIncomingEvent({ event: 'chat', data: { comment: 'gas 1!', nickname: 'Raka' } }),
    { type: 'chat', user: 'Raka', text: 'gas 1!' },
  );
  assert.deepEqual(
    parseIncomingEvent({ event: 'comment', data: { content: 'kuil', uniqueId: 'nadia_id' } }),
    { type: 'chat', user: 'nadia_id', text: 'kuil' },
  );
  assert.deepEqual(
    parseIncomingEvent({ event: 'member', data: { user: { nickname: 'Tono' } } }),
    { type: 'join', user: 'Tono' },
  );
  assert.deepEqual(
    parseIncomingEvent({ event: 'like', data: { likeCount: 15, nickname: 'Sari' } }),
    { type: 'like', user: 'Sari', count: 15 },
  );
  assert.deepEqual(
    parseIncomingEvent({ event: 'gift', data: { giftName: 'Rose', diamondCount: 1, repeatCount: 5, nickname: 'Budi' } }),
    { type: 'gift', user: 'Budi', gift: 'rose', coins: 5, target: undefined },
  );
});

test('getUltimatePhaseTimings, resolveAnnouncerDuckDurationMs, and computeSpeechDelayMs keep ultimate SFX and announcer speech synced', () => {
  const solarTiming = getUltimatePhaseTimings('solar');
  const violetTiming = getUltimatePhaseTimings('violet');
  assert.equal(solarTiming.chargeSec, 0.78);
  assert.equal(solarTiming.fireSec, 1.05);
  assert.equal(solarTiming.impactProgress, 0.48);
  assert.equal(violetTiming.chargeSec, 0.84);
  assert.equal(violetTiming.fireSec, 1.08);
  assert.equal(violetTiming.impactProgress, 0.5);

  assert.ok(resolveAnnouncerDuckDurationMs('boss_defeated') >= resolveAnnouncerDuckDurationMs('ko'));
  assert.ok(resolveAnnouncerDuckDurationMs('ko') > resolveAnnouncerDuckDurationMs('ultimate'));
  assert.ok(resolveAnnouncerDuckDurationMs('ultimate') > resolveAnnouncerDuckDurationMs('super'));

  assert.equal(computeSpeechDelayMs(true), 55);
  assert.equal(computeSpeechDelayMs(false), 0);
});

test('viewer progression, level thresholds, aura tiers, and win streaks persist accurately', () => {
  assert.equal(computeViewerLevel(0).level, 1);
  assert.equal(computeViewerLevel(40).level, 2);
  assert.equal(computeViewerLevel(105).level, 3);

  assert.equal(resolveAuraTier(1, 0), 'none');
  assert.equal(resolveAuraTier(2, 0), 'spark');
  assert.equal(resolveAuraTier(1, 1), 'spark');
  assert.equal(resolveAuraTier(5, 0), 'flame');
  assert.equal(resolveAuraTier(2, 3), 'flame');
  assert.equal(resolveAuraTier(8, 0), 'mythic');
  assert.equal(resolveAuraTier(2, 5), 'mythic');

  let reg = recordViewerProgress({}, 'Bima', 'win').next;
  assert.equal(reg.bima.winStreak, 1);
  assert.equal(reg.bima.totalWins, 1);
  assert.equal(reg.bima.level, 2);

  reg = recordViewerProgress(reg, 'Bima', 'win').next;
  reg = recordViewerProgress(reg, 'Bima', 'win').next;
  assert.equal(reg.bima.winStreak, 3);
  assert.equal(reg.bima.bestStreak, 3);
  assert.equal(resolveAuraTier(reg.bima.level, reg.bima.winStreak), 'flame');

  reg = recordViewerProgress(reg, 'Bima', 'loss').next;
  assert.equal(reg.bima.winStreak, 0);
  assert.equal(reg.bima.bestStreak, 3);
});

test('Survival scaling, Auto-Pilot tournament trigger, and Survival/Tag chat commands work cleanly', () => {
  assert.equal(computeSurvivalRecovery(500, 1000), 720);
  assert.equal(computeSurvivalRecovery(900, 1000), 1000);
  assert.equal(computeSurvivalChallengerHp(1000, 1), 1000);
  assert.equal(computeSurvivalChallengerHp(1000, 4), 1180);
  assert.equal(computeSurvivalChallengerHp(1000, 20), 1450);

  assert.deepEqual(parseChatCommand('survival'), { kind: 'mode_survival' });
  assert.deepEqual(parseChatCommand('bertahan'), { kind: 'mode_survival' });
  assert.deepEqual(parseChatCommand('tag 1'), { kind: 'tag_swap', side: 'p1' });
  assert.deepEqual(parseChatCommand('tukar 2'), { kind: 'tag_swap', side: 'p2' });
  assert.deepEqual(parseChatCommand('2v2'), { kind: 'tag_swap', side: 'auto' });

  assert.equal(
    shouldTriggerAutoPilotTournament({
      autoPilot: true,
      targetSize: 4,
      queueLength: 2,
      realJoinedCount: 2,
      tournamentActive: false,
      bossActive: false,
      matchMode: '1v1',
    }),
    true,
  );
  assert.equal(
    shouldTriggerAutoPilotTournament({
      autoPilot: true,
      targetSize: 4,
      queueLength: 5,
      realJoinedCount: 1,
      tournamentActive: false,
      bossActive: false,
      matchMode: '1v1',
    }),
    false,
  );
  assert.equal(
    shouldTriggerAutoPilotTournament({
      autoPilot: true,
      targetSize: 4,
      queueLength: 4,
      realJoinedCount: 3,
      tournamentActive: false,
      bossActive: false,
      matchMode: 'survival',
    }),
    false,
  );
});

test('computeKiAuraTransition transitions smoothly across gather, erupt, settle, sustain, and fade-out phases', () => {
  const idle = computeKiAuraTransition({
    enraged: false,
    powerTimer: 0,
    transformFlash: 0,
  });
  assert.equal(idle.active, false);
  assert.equal(idle.phase, 'idle');
  assert.equal(idle.auraOpacity, 0);

  const gatherStart = computeKiAuraTransition({
    enraged: true,
    powerTimer: 10.5,
    transformFlash: KI_TRANSFORM_DURATION_SEC,
  });
  assert.equal(gatherStart.active, true);
  assert.equal(gatherStart.phase, 'gather');
  assert.ok(gatherStart.gatherIntensity > 0);
  assert.equal(gatherStart.pillarIntensity, 0);
  assert.ok(gatherStart.scaleBoost < 0.95);

  const gatherLate = computeKiAuraTransition({
    enraged: true,
    powerTimer: 10.4,
    transformFlash: KI_TRANSFORM_DURATION_SEC - KI_GATHER_DURATION_SEC * 0.8,
  });
  assert.equal(gatherLate.phase, 'gather');
  assert.ok(gatherLate.auraOpacity > gatherStart.auraOpacity);

  const erupt = computeKiAuraTransition({
    enraged: true,
    powerTimer: 10.2,
    transformFlash: KI_TRANSFORM_DURATION_SEC - KI_GATHER_DURATION_SEC - 0.1,
  });
  assert.equal(erupt.phase, 'erupt');
  assert.ok(erupt.pillarIntensity > 0.5);
  assert.ok(erupt.scaleBoost > 1.2);
  assert.ok(erupt.vignetteAlpha > 0.1);

  const settle = computeKiAuraTransition({
    enraged: true,
    powerTimer: 9.8,
    transformFlash: 0.12,
  });
  assert.equal(settle.phase, 'settle');
  assert.ok(settle.pillarIntensity < erupt.pillarIntensity);
  assert.ok(settle.scaleBoost < erupt.scaleBoost);

  const sustain = computeKiAuraTransition({
    enraged: true,
    powerTimer: 5.0,
    transformFlash: 0,
  });
  assert.equal(sustain.phase, 'sustain');
  assert.equal(sustain.auraOpacity, 1);
  assert.equal(sustain.scaleBoost, 1);

  const fadeMid = computeKiAuraTransition({
    enraged: true,
    powerTimer: KI_FADE_TAIL_SEC * 0.5,
    transformFlash: 0,
  });
  assert.equal(fadeMid.phase, 'fade');
  assert.ok(fadeMid.auraOpacity > 0.4 && fadeMid.auraOpacity < 0.6);
  assert.ok(fadeMid.scaleBoost < 1);

  const fadeNearEnd = computeKiAuraTransition({
    enraged: true,
    powerTimer: 0.05,
    transformFlash: 0,
  });
  assert.equal(fadeNearEnd.phase, 'fade');
  assert.ok(fadeNearEnd.auraOpacity < 0.05);
});








