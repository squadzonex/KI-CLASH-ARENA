import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_ARENA_THEMES,
  ALL_STYLE_KEYS,
  ARENA_META,
  BOSS_ATTACK_META,
  BOSS_PHASE_META,
  DEFAULT_GIFT_MAPPINGS,
  STYLE_DISPLAY_NAMES,
  SUPER_FORMS,
  ULTIMATE_MOVES,
  addChallengerToQueue,
  advanceChatHype,
  advanceFloorDamage,
  advanceLikeGoal,
  clampBeamRatio,
  clampDt,
  clampRage,
  colorForName,
  computeDamage,
  computeTimeScale,
  computeBossPhase,
  ensureQueueSize,
  getTopGifters,
  getTopLeaderboard,
  getTopRaidersList,
  initBossRaidState,
  isFighterEnraged,
  isTopGifter,
  isValidWsUrl,
  layoutNameplates,
  parseChatCommand,
  parseElementFromChat,
  parseIncomingEvent,
  parseLiveStudioParams,
  parseTeamVoteFromChat,
  pickHueShiftForViewer,
  pickNextArenaTheme,
  pickNextBossAttack,
  pickNextMeleeAction,
  pickStyleForViewer,
  pushBeamRatio,
  recordBossRaidDamage,
  recordGifterContribution,
  recordLeaderboardWin,
  resolveBeamWinner,
  resolveChatRaidDamage,
  resolveGiftAction,
  resolveGiftRaidDamage,
  sanitizeViewerName,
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
  assert.equal(computeTimeScale(0.95), 0.22);
  assert.equal(computeTimeScale(0.3), 0.22);
  const midRamp = computeTimeScale(0.125);
  assert.ok(midRamp > 0.22 && midRamp < 1);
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


