/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Crown, Flame, Heart, MessageSquare, Settings, Sparkles, Swords, Trophy, Volume2, VolumeX, X, Zap } from 'lucide-react';
import type {
  TikTokConnectionState,
  WsConnectionState,
} from './components/ControlDrawer';
import { PWAInstallButton } from './components/PWAInstallButton';

const ControlDrawer = lazy(() =>
  import('./components/ControlDrawer').then((m) => ({ default: m.ControlDrawer })),
);
import { KiClashEngine } from './game/engine';
import {
  ALL_ARENA_THEMES,
  ARENA_META,
  BOSS_PHASE_META,
  DEFAULT_STUDIO_SETTINGS,
  FIGHTER_STYLES,
  ROUND_MODIFIER_META,
  STYLE_DISPLAY_NAMES,
  colorForName,
  formatTournamentRoundLabel,
  isValidWsUrl,
  parseLiveStudioParams,
} from './game/rules';
import { getCutinSpriteUrl } from './game/sprites';
import { ArenaEventType, HudSnapshot, MatchMode, StudioSettings, TournamentSize } from './game/types';

function getDefaultWsUrl(): string {
  if (typeof window === 'undefined') return 'ws://localhost:3000/ws';
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws`;
}

const GUIDE_SLIDES = [
  {
    id: 'join_challenge',
    badge: 'IKUT & TANTANG',
    badgeColor: '#38bdf8',
    title: 'Masuk Arena & Tantang Lawan',
    desc: "Ketik 'ikut [api/es/petir]' untuk gabung antrean dengan elemen pilihan · 'tantang @nama' untuk duel langsung!",
    tags: ['ikut', 'ikut api', 'ikut petir', 'tantang Freya'],
  },
  {
    id: 'spells_reactions',
    badge: 'KOMBO ELEMEN',
    badgeColor: '#f97316',
    title: 'Jurus Elemen & Kombo Reaksi',
    desc: "Ketik 'api', 'es', 'petir', 'angin', 'void'! Api + Es = LELEH, Angin + Petir = BADAI!",
    tags: ['api', 'es', 'petir', 'angin', 'void'],
  },
  {
    id: 'controls',
    badge: 'KONTROL DUEL',
    badgeColor: '#facc15',
    title: 'Bantu Petarung di Arena',
    desc: "Vote/dorong: '1' / '2' · Serang cepat: 'gas' · Pulihkan HP: 'heal' · Assist: 'bantu' · Pamungkas: 'ult'!",
    tags: ['1', '2', 'gas', 'heal', 'bantu', 'ult'],
  },
  {
    id: 'boss_events',
    badge: 'EVENT & RAID',
    badgeColor: '#f43f5e',
    title: 'Panggil Boss & Badai Arena',
    desc: "Panggil Boss Raid: 'boss' · Badai batu: 'meteor' · Tap like layar untuk pemicu kombo Like Goal!",
    tags: ['boss', 'meteor', 'tap like'],
  },
];

function loadSavedTiktokHandle(): string {
  try {
    return window.localStorage.getItem('ki_clash_tiktok_handle') || '';
  } catch {
    return '';
  }
}

const INITIAL_HUD: HudSnapshot = {
  queue: ['Sora', 'Ruby', 'Zane', 'Nia', 'Leo', 'Hana'],
  leaderboard: [
    { name: 'Kairo', wins: 4 },
    { name: 'Freya', wins: 3 },
    { name: 'Sora', wins: 2 },
    { name: 'Nia', wins: 1 },
  ],
  topGifters: [],
  topSupporters: [],
  notifs: [],
  chatLogs: [],
  spotlight: null,
  commanderWelcome: null,
  returningBanner: null,
  tournament: null,
  matchMode: '1v1',
  survival: null,
  tagTeam: null,
  duelIntro: null,
  autoPilotActive: true,
  transformCutin: null,
  votes: { p1: 0, p2: 0 },
  likeGoal: { current: 0, target: 100, combosTriggered: 0 },
  giftGoal: { current: 0, target: 200, milestonesTriggered: 0 },
  chatHype: { current: 0, target: 8, burstsTriggered: 0 },
  beamActive: false,
  beamPhase: 'none',
  beamRatio: 0.5,
  flurryActive: false,
  ultimateActive: false,
  ultimateLabel: null,
  p1Name: 'Kairo',
  p2Name: 'Freya',
  p1Style: 'solar',
  p2Style: 'emerald',
  p1Level: 1,
  p2Level: 1,
  p1Streak: 0,
  p2Streak: 0,
  p1Hp: 1000,
  p2Hp: 1000,
  p1MaxHp: 1000,
  p2MaxHp: 1000,
  p1Rage: 0,
  p2Rage: 0,
  p1Super: false,
  p2Super: false,
  p1Combo: 0,
  p2Combo: 0,
  p1Wins: 0,
  p2Wins: 3,
  arenaTheme: 'canyon',
  floorDamage: 0,
  roundsToNextBoss: 3,
  roundModifier: 'normal',
  championBounty: {
    side: 'p2',
    name: 'Freya',
    wins: 3,
    bountyPoints: 15,
    tierLabel: 'RAJA ARENA',
  },
  arenaEvent: null,
  koFinisherActive: false,
  autoCrowdIdleActive: false,
  roundRecap: null,
  winnerText: null,
  bossRaid: null,
};

export default function App() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<KiClashEngine | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const wsReconnectTimerRef = useRef<number | null>(null);
  const wsManualCloseRef = useRef(false);
  const wsReconnectAttemptRef = useRef(0);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [settings, setSettings] = useState<StudioSettings>(DEFAULT_STUDIO_SETTINGS);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [liveMode, setLiveMode] = useState(false);
  const [wsUrl, setWsUrl] = useState<string>(getDefaultWsUrl);
  const [wsStatus, setWsStatus] = useState<WsConnectionState>('offline');
  const [bootError, setBootError] = useState<string | null>(null);
  const [tiktokHandle, setTiktokHandle] = useState<string>(loadSavedTiktokHandle);
  const [tiktokStatus, setTiktokStatus] = useState<TikTokConnectionState>({
    status: 'disconnected',
    uniqueId: '',
    viewerCount: 0,
    error: null,
  });

  const [guideSlide, setGuideSlide] = useState(0);
  const [guideMinimized, setGuideMinimized] = useState(false);
  const [guideDismissed, setGuideDismissed] = useState(false);
  const [guidePaused, setGuidePaused] = useState(false);

  useEffect(() => {
    if (guidePaused || guideDismissed || settings.showNewViewerGuide === false) return;
    const interval = window.setInterval(() => {
      setGuideSlide((prev) => (prev + 1) % GUIDE_SLIDES.length);
    }, 8500);
    return () => window.clearInterval(interval);
  }, [guidePaused, guideDismissed, settings.showNewViewerGuide]);

  const clearWsReconnect = useCallback(() => {
    if (wsReconnectTimerRef.current !== null) {
      window.clearTimeout(wsReconnectTimerRef.current);
      wsReconnectTimerRef.current = null;
    }
  }, []);

  const connectWebSocket = useCallback((targetUrl: string) => {
    const clean = targetUrl.trim();
    if (!isValidWsUrl(clean)) {
      setWsStatus('offline');
      return;
    }
    wsManualCloseRef.current = false;
    clearWsReconnect();
    if (wsRef.current) {
      const prev = wsRef.current;
      wsRef.current = null;
      prev.onclose = null;
      prev.close();
    }
    try {
      setWsStatus('connecting');
      const socket = new WebSocket(clean);
      wsRef.current = socket;
      socket.onopen = () => {
        wsReconnectAttemptRef.current = 0;
        setWsStatus('online');
      };
      socket.onmessage = (evt) => {
        try {
          const parsed = JSON.parse(String(evt.data));
          if (parsed && parsed.type === 'tiktok_status') {
            setTiktokStatus({
              status: parsed.status || 'disconnected',
              uniqueId: String(parsed.uniqueId || ''),
              viewerCount: Number(parsed.viewerCount || 0),
              error: parsed.error ? String(parsed.error) : null,
            });
            return;
          }
          engineRef.current?.handleIncomingPayload(parsed);
        } catch {
          // Ignore malformed external bridge packets
        }
      };
      socket.onerror = () => {
        setWsStatus('offline');
      };
      socket.onclose = () => {
        if (wsRef.current === socket) {
          wsRef.current = null;
        }
        setWsStatus('offline');
        if (!wsManualCloseRef.current) {
          const attempt = wsReconnectAttemptRef.current;
          const delayMs = Math.min(8000, 2000 * Math.pow(1.5, attempt));
          wsReconnectAttemptRef.current = Math.min(10, attempt + 1);
          clearWsReconnect();
          wsReconnectTimerRef.current = window.setTimeout(() => {
            wsReconnectTimerRef.current = null;
            if (!wsManualCloseRef.current) {
              connectWebSocket(clean);
            }
          }, delayMs);
        }
      };
    } catch {
      setWsStatus('offline');
    }
  }, [clearWsReconnect]);

  const handleTiktokHandleChange = useCallback((val: string) => {
    setTiktokHandle(val);
    try {
      window.localStorage.setItem('ki_clash_tiktok_handle', val);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const connectTiktok = useCallback(async (rawHandle: string) => {
    const clean = rawHandle.trim();
    if (!clean) return;
    handleTiktokHandleChange(clean);
    setTiktokStatus((prev) => ({
      ...prev,
      status: 'connecting',
      uniqueId: clean.replace(/^@+/, ''),
      error: null,
    }));
    try {
      const res = await fetch('/api/tiktok/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uniqueId: clean }),
      });
      const json = await res.json();
      if (json?.state) {
        setTiktokStatus({
          status: json.state.status || (json.ok ? 'connected' : 'error'),
          uniqueId: String(json.state.uniqueId || ''),
          viewerCount: Number(json.state.viewerCount || 0),
          error: json.state.error || (!json.ok ? json.error : null),
        });
      }
    } catch {
      setTiktokStatus((prev) => ({
        ...prev,
        status: 'error',
        error: 'Server lokal belum aktif (jalankan npm run dev / Start_Windows11.bat).',
      }));
    }
  }, [handleTiktokHandleChange]);

  const disconnectTiktok = useCallback(async () => {
    try {
      const res = await fetch('/api/tiktok/disconnect', { method: 'POST' });
      const json = await res.json();
      if (json?.state) {
        setTiktokStatus({
          status: json.state.status || 'disconnected',
          uniqueId: String(json.state.uniqueId || ''),
          viewerCount: Number(json.state.viewerCount || 0),
          error: null,
        });
      }
    } catch {
      setTiktokStatus((prev) => ({ ...prev, status: 'disconnected', error: null }));
    }
  }, []);

  const handleToggleWs = useCallback(() => {
    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING)
    ) {
      wsManualCloseRef.current = true;
      clearWsReconnect();
      wsRef.current.close();
      wsRef.current = null;
      setWsStatus('offline');
      return;
    }
    wsReconnectAttemptRef.current = 0;
    connectWebSocket(wsUrl);
  }, [clearWsReconnect, connectWebSocket, wsUrl]);

  // Mount Canvas & Simulation Engine once (zero React reconciliation in frame loop)
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    let engine: KiClashEngine;
    try {
      engine = new KiClashEngine(
        canvas,
        (snapshot) => {
          setHud(snapshot);
          document.body.dataset.state = snapshot.bossRaid?.active
            ? 'boss_raid'
            : snapshot.winnerText
              ? 'gameover'
              : snapshot.beamActive
                ? 'beam'
                : snapshot.ultimateActive
                  ? 'ultimate'
                  : 'playing';
        },
        (nextSettings) => {
          setSettings(nextSettings);
        },
      );
    } catch (err) {
      setBootError(err instanceof Error ? err.message : 'Canvas arena gagal diinisialisasi.');
      return;
    }
    engineRef.current = engine;

    const applySize = () => {
      const rect = stage.getBoundingClientRect();
      engine.resize(rect.width, rect.height);
    };
    applySize();

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            applySize();
          })
        : null;
    observer?.observe(stage);
    window.addEventListener('resize', applySize);

    let orientTimer: number | null = null;
    const handleOrientation = () => {
      if (orientTimer !== null) window.clearTimeout(orientTimer);
      orientTimer = window.setTimeout(() => {
        orientTimer = null;
        applySize();
      }, 180);
    };
    window.addEventListener('orientationchange', handleOrientation);

    const handleVisibility = () => {
      engine.setBackgroundPaused(document.hidden);
    };
    document.addEventListener('visibilitychange', handleVisibility);

    document.body.dataset.state = 'playing';
    engine.start();

    // Parse TikTok Live Studio URL parameters (?live=1&bg=chroma|transparent&fps=30|60&ws=...&tiktok=@user)
    const params = parseLiveStudioParams(window.location.search);
    if (params.liveMode) {
      setLiveMode(true);
    }
    if (params.backgroundMode) {
      engine.setBackgroundMode(params.backgroundMode, false);
    }
    if (params.fpsTarget) {
      engine.setFpsTarget(params.fpsTarget, false);
    }
    if (params.showChatFeed !== null) {
      engine.updateSettings({ showChatFeed: params.showChatFeed }, false);
    }
    const targetWs = params.wsUrl || getDefaultWsUrl();
    setWsUrl(targetWs);
    connectWebSocket(targetWs);

    fetch('/api/tiktok/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setTiktokStatus({
            status: data.status || 'disconnected',
            uniqueId: String(data.uniqueId || ''),
            viewerCount: Number(data.viewerCount || 0),
            error: data.error ? String(data.error) : null,
          });
        }
      })
      .catch(() => {
        // Offline/static fallback
      });

    if (params.tiktokHandle) {
      void connectTiktok(params.tiktokHandle);
    }

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', applySize);
      window.removeEventListener('orientationchange', handleOrientation);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (orientTimer !== null) window.clearTimeout(orientTimer);
      engine.destroy();
      engineRef.current = null;
      if (wsRef.current) {
        wsManualCloseRef.current = true;
        clearWsReconnect();
        wsRef.current.close();
        wsRef.current = null;
      } else {
        wsManualCloseRef.current = true;
        clearWsReconnect();
      }
    };
  }, [clearWsReconnect, connectTiktok, connectWebSocket]);

  useEffect(() => {
    document.body.classList.toggle('live-mode', liveMode);
    const id = window.setTimeout(() => {
      const stage = stageRef.current;
      if (stage && engineRef.current) {
        const rect = stage.getBoundingClientRect();
        engineRef.current.resize(rect.width, rect.height);
      }
    }, 50);
    return () => window.clearTimeout(id);
  }, [liveMode]);

  // Apply transparent or chroma key background cleanly for TikTok Live Studio / OBS compositing
  useEffect(() => {
    const prevHtmlBg = document.documentElement.style.background;
    const prevBodyBg = document.body.style.background;

    if (settings.backgroundMode === 'transparent') {
      document.documentElement.style.background = 'transparent';
      document.body.style.background = 'transparent';
    } else if (settings.backgroundMode === 'chroma') {
      document.documentElement.style.background = '#00ff00';
      document.body.style.background = '#00ff00';
    } else {
      document.documentElement.style.background = prevHtmlBg;
      document.body.style.background = prevBodyBg;
    }

    return () => {
      document.documentElement.style.background = prevHtmlBg;
      document.body.style.background = prevBodyBg;
    };
  }, [settings.backgroundMode]);

  const handleCanvasPointerDown = () => {
    engineRef.current?.unlockAudio();
  };

  const handleToggleMute = () => {
    const nextMuted = engineRef.current?.toggleMute() ?? !muted;
    setMuted(nextMuted);
  };

  const handleToggleLiveMode = () => {
    setDrawerOpen(false);
    setLiveMode((prev) => !prev);
  };

  const isChroma = settings.backgroundMode === 'chroma';
  const isTransparent = settings.backgroundMode === 'transparent';

  const totalVotes = hud.votes.p1 + hud.votes.p2;
  const p1VotePct = totalVotes > 0 ? Math.round((hud.votes.p1 / totalVotes) * 100) : 50;
  const likePct = Math.min(
    100,
    Math.round((hud.likeGoal.current / Math.max(1, hud.likeGoal.target)) * 100),
  );
  const giftPct = Math.min(
    100,
    Math.round((hud.giftGoal.current / Math.max(1, hud.giftGoal.target)) * 100),
  );
  const hypePct = Math.min(
    100,
    Math.round((hud.chatHype.current / Math.max(1, hud.chatHype.target)) * 100),
  );

  if (bootError) {
    return (
      <main className="flex h-dvh w-screen flex-col items-center justify-center bg-[#090e14] p-6 text-center text-slate-100">
        <div className="max-w-sm rounded-2xl border border-rose-500/40 bg-[#111827] p-6 shadow-2xl">
          <h1 className="font-anime text-xl font-black tracking-wide text-amber-300">
            KI CLASH ARENA
          </h1>
          <p className="mt-2 text-sm font-semibold text-slate-200">{bootError}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 cursor-pointer rounded-xl bg-amber-400 px-5 py-2 text-xs font-black text-slate-950 transition hover:bg-amber-300 active:scale-95"
          >
            Muat Ulang Game
          </button>
        </div>
      </main>
    );
  }

  return (
    <main
      className={`relative flex h-dvh w-screen items-center justify-center overflow-hidden ${
        liveMode ? 'p-0' : 'p-0 sm:p-2.5'
      } ${
        isTransparent
          ? 'bg-transparent'
          : isChroma
            ? 'bg-[#00ff00]'
            : liveMode
              ? 'bg-black'
              : ''
      }`}
    >
      {/* Friendly portrait-mode prompt only on short landscape phone screens */}
      <div className="pointer-events-auto fixed inset-0 z-50 hidden flex-col items-center justify-center gap-2 bg-[#090e14]/96 p-6 text-center [@media(max-height:480px)_and_(orientation:landscape)]:flex">
        <div className="h-10 w-6 rounded-md border-2 border-amber-300" />
        <h2 className="font-anime text-base font-black tracking-wide text-amber-300">
          PUTAR HP KE POSISI VERTIKAL
        </h2>
        <p className="max-w-xs text-[11px] font-semibold text-slate-300">
          Arena dirancang dalam rasio 9:16 agar pertarungan dan HUD terbaca jelas di layar HP.
        </p>
      </div>

      {/* Subtle hover-only control button when in full-bleed TikTok Live Mode */}
      {liveMode && (
        <button
          type="button"
          onClick={handleToggleLiveMode}
          aria-label="Keluar dari Mode Live"
          className="fixed top-[max(0.625rem,env(safe-area-inset-top))] right-[max(0.625rem,env(safe-area-inset-right))] z-50 flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-300/60 bg-[#0a121a]/85 px-3 py-1.5 text-[11px] font-extrabold text-amber-300 opacity-35 transition-opacity hover:opacity-100 active:opacity-100"
        >
          <Settings className="h-3.5 w-3.5" />
          Kontrol
        </button>
      )}

      {/* 9:16 Portrait Stage (TikTok Live Studio Standard) */}
      <div
        ref={stageRef}
        data-bg-mode={settings.backgroundMode}
        className={`relative overflow-hidden ${
          isTransparent
            ? 'bg-transparent'
            : isChroma
              ? 'bg-[#00ff00]'
              : 'bg-[#132541]'
        } ${
          liveMode
            ? 'h-dvh max-w-full rounded-none border-0 shadow-none'
            : isTransparent
              ? 'h-dvh sm:h-[min(96dvh,880px)] max-w-full rounded-none sm:rounded-[24px] border-0 sm:border-2 sm:border-dashed border-slate-400/60 shadow-none'
              : 'h-dvh sm:h-[min(96dvh,880px)] max-w-full rounded-none sm:rounded-[24px] border-0 sm:border-4 border-[#0a0f16] shadow-none sm:shadow-[0_24px_72px_rgba(0,0,0,0.86)]'
        }`}
        style={{ aspectRatio: '9 / 16' }}
      >
        <canvas
          ref={canvasRef}
          data-testid="arena-canvas"
          onPointerDown={handleCanvasPointerDown}
          onTouchEnd={handleCanvasPointerDown}
          className="block h-full w-full touch-none"
        />

        {/* Top HUD (No backdrop-blur over live Canvas2D for smooth GPU compositing) */}
        <div className="pointer-events-none absolute top-0 right-0 left-0 z-20 flex flex-col gap-1.5 px-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] pb-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5 rounded-lg bg-[#09111a]/84 px-2.5 py-1 text-[10px] font-black tracking-wider text-white">
              <span
                aria-hidden="true"
                className="h-2 w-2 shrink-0 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.85)]"
              />
              <span className="min-w-0 truncate">
                <span className="hidden sm:inline">KI CLASH · </span>
                <span className="text-amber-300">{ARENA_META[hud.arenaTheme].name}</span>
              </span>
              {hud.roundsToNextBoss !== null && !hud.bossRaid?.active && (
                <span data-testid="boss-countdown" className="shrink-0 text-[9px] text-rose-300">
                  · BOSS {hud.roundsToNextBoss}R
                </span>
              )}
              {hud.roundModifier !== 'normal' && !hud.bossRaid?.active && (
                <span
                  data-testid="round-modifier-badge"
                  style={{
                    backgroundColor: ROUND_MODIFIER_META[hud.roundModifier].badgeBg,
                    color: ROUND_MODIFIER_META[hud.roundModifier].badgeText,
                  }}
                  className="shrink-0 rounded px-1.5 py-0.2 text-[8px] font-black tracking-wide"
                >
                  {ROUND_MODIFIER_META[hud.roundModifier].shortTag}
                </span>
              )}
            </div>

            {!liveMode && (
              <div className="pointer-events-auto flex items-center gap-1.5">
                <PWAInstallButton compact />
                <button
                  type="button"
                  onClick={handleToggleMute}
                  aria-label={muted ? 'Aktifkan suara' : 'Bisukan suara'}
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-500/50 bg-[#09111a]/88 text-slate-100 transition hover:border-amber-300 active:scale-95"
                >
                  {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerOpen((prev) => !prev)}
                  aria-expanded={drawerOpen}
                  className="flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-slate-500/50 bg-[#09111a]/88 px-2.5 text-[11px] font-extrabold whitespace-nowrap text-slate-100 transition hover:border-amber-300 active:scale-95"
                >
                  <Settings className="h-3.5 w-3.5" />
                  Kontrol
                </button>
              </div>
            )}
          </div>

          {(hud.tournament ||
            (hud.survival?.active && !hud.bossRaid?.active) ||
            (hud.tagTeam?.active && !hud.bossRaid?.active) ||
            (hud.autoPilotActive && !hud.bossRaid?.active && hud.matchMode === '1v1')) && (
            <div className="flex flex-wrap items-center justify-start gap-1.5">
              {hud.tournament && (
                <div
                  data-testid="tournament-badge"
                  className="flex items-center gap-1 rounded-md border border-amber-400/60 bg-[#09111a]/90 px-2 py-0.5 text-[8.5px] font-black tracking-wide text-amber-300 shadow"
                >
                  <Trophy className="h-2.5 w-2.5 shrink-0 text-amber-300" />
                  {hud.tournament.champion ? (
                    <span>JUARA: {hud.tournament.champion.toUpperCase()}!</span>
                  ) : (
                    <span>
                      {formatTournamentRoundLabel(hud.tournament.round, hud.tournament.maxRounds)} ·{' '}
                      {hud.tournament.matchIndex + 1}/{hud.tournament.matches.length}
                    </span>
                  )}
                </div>
              )}
              {hud.survival?.active && !hud.bossRaid?.active && (
                <div
                  data-testid="survival-badge"
                  className="flex items-center gap-1 rounded-md border border-emerald-400/60 bg-[#09111a]/92 px-2 py-0.5 text-[8.5px] font-black tracking-wide text-emerald-300 shadow"
                >
                  <Flame className="h-2.5 w-2.5 shrink-0 text-emerald-400" />
                  <span>
                    SURVIVAL WAVE {hud.survival.wave} · BEST {hud.survival.bestWave}
                  </span>
                </div>
              )}
              {hud.tagTeam?.active && !hud.bossRaid?.active && (
                <div
                  data-testid="tag-mode-badge"
                  className="flex items-center gap-1 rounded-md border border-cyan-400/60 bg-[#09111a]/92 px-2 py-0.5 text-[8.5px] font-black tracking-wide text-cyan-300 shadow"
                >
                  <Swords className="h-2.5 w-2.5 shrink-0 text-cyan-300" />
                  <span>2v2 TAG CLASH</span>
                </div>
              )}
              {hud.autoPilotActive &&
                !hud.tournament &&
                hud.matchMode === '1v1' &&
                !hud.bossRaid?.active && (
                  <div
                    data-testid="autopilot-badge"
                    className="flex items-center gap-1 rounded-md border border-amber-300/35 bg-[#09111a]/88 px-1.5 py-0.5 text-[8px] font-black tracking-wide text-amber-200"
                  >
                    AUTO-PILOT {settings.autoPilotTournamentSize}P
                  </div>
                )}
            </div>
          )}

          {/* Floating Event Notification Feed */}
          <div aria-live="polite" className="flex min-h-[18px] flex-col items-center gap-1">
            {hud.notifs.map((n) => (
              <div
                key={n.id}
                style={{ backgroundColor: n.bg }}
                className="animate-notif max-w-[92%] truncate rounded-md px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow-md"
              >
                {n.text}
              </div>
            ))}
          </div>

          {/* Up Next Queue (Normal PvP) OR Sleek JRPG Raid Boss HP Bar */}
          {hud.bossRaid?.active ? (
            <section
              aria-label="Boss Raid HP"
              data-testid="boss-raid-bar"
              className={`rounded-xl border bg-[#090e18]/94 px-2.5 py-2 shadow-lg ${
                hud.bossRaid.phase === 3
                  ? 'border-amber-400/80'
                  : hud.bossRaid.phase === 2
                    ? 'border-purple-400/80'
                    : 'border-rose-500/80'
              }`}
            >
              <div className="mb-1 flex items-center justify-between gap-2 text-[9px] font-black tracking-wide">
                <span className="truncate text-rose-400">
                  {hud.bossRaid.name} · {hud.bossRaid.title}
                </span>
                <span
                  className={`shrink-0 rounded px-1.5 py-0.5 text-[8px] font-black ${
                    hud.bossRaid.phase === 3
                      ? 'bg-amber-400 text-slate-950'
                      : hud.bossRaid.phase === 2
                        ? 'bg-rose-600 text-white'
                        : 'bg-purple-600 text-white'
                  }`}
                >
                  {BOSS_PHASE_META[hud.bossRaid.phase].badgeLabel}
                </span>
                <span className="tabular-nums shrink-0 text-slate-200">
                  {hud.bossRaid.timer}s
                </span>
              </div>
              <div className="relative h-3 w-full overflow-hidden rounded bg-slate-800">
                <div
                  className={`h-full transition-[width] duration-150 ${
                    hud.bossRaid.phase === 3
                      ? 'bg-gradient-to-r from-orange-500 to-amber-300'
                      : hud.bossRaid.phase === 2
                        ? 'bg-gradient-to-r from-purple-600 to-rose-500'
                        : 'bg-gradient-to-r from-red-600 to-rose-400'
                  }`}
                  style={{
                    width: `${Math.max(0, Math.min(100, (hud.bossRaid.hp / Math.max(1, hud.bossRaid.maxHp)) * 100))}%`,
                  }}
                />
                <div className="pointer-events-none absolute inset-0 grid grid-cols-5">
                  <div className="border-r border-black/45" />
                  <div className="border-r border-black/45" />
                  <div className="border-r border-black/45" />
                  <div className="border-r border-black/45" />
                </div>
                <span className="tabular-nums pointer-events-none absolute inset-0 flex items-center justify-center text-[8.5px] font-black text-white drop-shadow">
                  {hud.bossRaid.hp.toLocaleString()} / {hud.bossRaid.maxHp.toLocaleString()} HP
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-2 text-[8.5px] font-black">
                <div className="flex min-w-0 flex-1 items-center gap-1.5">
                  <span className="max-w-[54px] truncate text-orange-300">{hud.p1Name}</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded bg-slate-800">
                    <div
                      className={`h-full transition-[width] duration-150 ${hud.p1Hp <= 0 ? 'bg-slate-600' : 'bg-emerald-400'}`}
                      style={{ width: `${Math.max(0, Math.min(100, (hud.p1Hp / Math.max(1, hud.p1MaxHp)) * 100))}%` }}
                    />
                  </div>
                  <span className={`tabular-nums ${hud.p1Hp <= 0 ? 'text-rose-400' : 'text-emerald-300'}`}>
                    {hud.p1Hp <= 0 ? 'KO' : hud.p1Hp}
                  </span>
                </div>
                <div className="flex min-w-0 flex-1 items-center gap-1.5">
                  <span className="max-w-[54px] truncate text-sky-300">{hud.p2Name}</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded bg-slate-800">
                    <div
                      className={`h-full transition-[width] duration-150 ${hud.p2Hp <= 0 ? 'bg-slate-600' : 'bg-emerald-400'}`}
                      style={{ width: `${Math.max(0, Math.min(100, (hud.p2Hp / Math.max(1, hud.p2MaxHp)) * 100))}%` }}
                    />
                  </div>
                  <span className={`tabular-nums ${hud.p2Hp <= 0 ? 'text-rose-400' : 'text-emerald-300'}`}>
                    {hud.p2Hp <= 0 ? 'KO' : hud.p2Hp}
                  </span>
                </div>
              </div>
              <div className="mt-1 flex h-[14px] items-center justify-center text-[8.5px] font-black tracking-widest">
                {hud.bossRaid.activeSkillLabel ? (
                  <span className="text-rose-300">⚠ {hud.bossRaid.activeSkillLabel}</span>
                ) : (
                  <span className="text-slate-500">KETIK HEAL JIKA HP RENDAH</span>
                )}
              </div>
            </section>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-[#09111a]/78 px-2.5 py-1.5">
              <span className="shrink-0 text-[9px] font-black tracking-wider text-amber-300">
                UP NEXT
              </span>
              <div className="flex flex-1 items-center gap-1 overflow-hidden">
                {hud.queue.slice(0, 7).map((name, idx) => {
                  const qStyle = hud.queueStyles?.[name.toLowerCase()];
                  const ringCol = qStyle ? FIGHTER_STYLES[qStyle].spark : '#ffffff';
                  return (
                    <div
                      key={`${name}-${idx}`}
                      title={`${name}${qStyle ? ` (${STYLE_DISPLAY_NAMES[qStyle]})` : ''}`}
                      style={{
                        backgroundColor: colorForName(name),
                        borderColor: ringCol,
                      }}
                      className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-2 text-[9px] font-black text-white"
                    >
                      {name.charAt(0).toUpperCase()}
                    </div>
                  );
                })}
              </div>
              <span
                data-testid="upnext-count"
                className="tabular-nums rounded bg-white/15 px-1.5 py-0.5 text-[9.5px] font-black text-white"
              >
                +{hud.queue.length}
              </span>
            </div>
          )}

          {/* 2v2 Tag-Team Reserve Partner Strip */}
          {hud.tagTeam?.active && !hud.bossRaid?.active && (
            <div
              data-testid="tag-partner-strip"
              className="flex items-center justify-between gap-2 rounded-lg border border-cyan-400/35 bg-[#09111a]/90 px-2 py-1 text-[8px] font-black"
            >
              <div className="flex min-w-0 flex-1 items-center gap-1.5">
                <span className="shrink-0 rounded bg-amber-400/20 px-1 text-[7px] text-amber-300">
                  CAD P1
                </span>
                <span className="truncate text-slate-100">{hud.tagTeam.p1Partner.name}</span>
                <span
                  className={`tabular-nums shrink-0 ${
                    hud.tagTeam.p1Partner.ko ? 'text-rose-400' : 'text-emerald-300'
                  }`}
                >
                  {hud.tagTeam.p1Partner.ko ? 'KO' : `${hud.tagTeam.p1Partner.hp}HP`}
                </span>
              </div>
              <span className="shrink-0 text-[7px] tracking-wider text-cyan-300">TAG / TUKAR</span>
              <div className="flex min-w-0 flex-1 items-center justify-end gap-1.5">
                <span
                  className={`tabular-nums shrink-0 ${
                    hud.tagTeam.p2Partner.ko ? 'text-rose-400' : 'text-emerald-300'
                  }`}
                >
                  {hud.tagTeam.p2Partner.ko ? 'KO' : `${hud.tagTeam.p2Partner.hp}HP`}
                </span>
                <span className="truncate text-slate-100">{hud.tagTeam.p2Partner.name}</span>
                <span className="shrink-0 rounded bg-sky-400/20 px-1 text-[7px] text-sky-300">
                  CAD P2
                </span>
              </div>
            </div>
          )}

          {/* Slim Non-Blocking Arena Event OR Champion Bounty Chip */}
          {hud.arenaEvent ? (
            <div className="flex justify-center">
              <div
                data-testid="arena-event-banner"
                style={{ borderColor: hud.arenaEvent.accentColor }}
                className="flex items-center gap-2 rounded-lg border bg-[#09111a]/90 px-2.5 py-0.5 text-[9px] font-black shadow-md"
              >
                <span style={{ color: hud.arenaEvent.accentColor }}>
                  {hud.arenaEvent.label}
                </span>
                <span className="tabular-nums text-white">{hud.arenaEvent.remaining}s</span>
              </div>
            </div>
          ) : hud.championBounty && !hud.bossRaid?.active ? (
            <div className="flex justify-center">
              <div
                data-testid="champion-bounty-badge"
                className="flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-[#09111a]/86 px-2.5 py-0.5 text-[8.5px] font-black text-amber-200"
              >
                <Crown className="h-2.5 w-2.5 shrink-0 text-amber-300" />
                <span className="truncate">
                  BOUNTY {hud.championBounty.name} ({hud.championBounty.wins}W)
                </span>
                <span className="tabular-nums shrink-0 text-amber-300">
                  +{hud.championBounty.bountyPoints} PTS
                </span>
              </div>
            </div>
          ) : null}
        </div>

        {/* Left Perimeter: Top Raiders (in Boss Raid) OR Top Winners & Top Gifters */}
        <div
          className={`pointer-events-none absolute left-2.5 z-15 flex w-[114px] flex-col gap-1.5 ${
            hud.bossRaid?.active ? 'top-[22%]' : 'top-[32%]'
          }`}
        >
          {hud.bossRaid?.active ? (
            <section
              aria-label="Top Raiders"
              className="rounded-xl border border-rose-500/35 bg-[#09111a]/86 px-2 py-1.5"
            >
              <div className="mb-1 border-b border-rose-500/25 pb-1 text-[8.5px] font-black tracking-wider text-rose-300">
                TOP RAIDERS
              </div>
              <div className="flex flex-col gap-1">
                {hud.bossRaid.topRaiders.length === 0 ? (
                  <div className="text-[8.5px] font-bold text-slate-400">
                    Ketik gas/ult!
                  </div>
                ) : (
                  hud.bossRaid.topRaiders.map((row, idx) => (
                    <div
                      key={row.name}
                      className="flex items-center justify-between gap-1 text-[9.5px] font-bold"
                    >
                      <div className="flex min-w-0 items-center gap-1">
                        <span className="tabular-nums w-2.5 text-[8.5px] text-amber-300">
                          {idx + 1}
                        </span>
                        <span className="max-w-[56px] truncate text-slate-100">{row.name}</span>
                      </div>
                      <span className="tabular-nums text-[8.5px] font-black text-rose-300">
                        {row.damage}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>
          ) : (
            <>
              <section
                aria-label="Top Winners"
                className="rounded-xl border border-white/15 bg-[#09111a]/80 px-2 py-1.5"
              >
                <div className="mb-1 border-b border-white/15 pb-1 text-[8.5px] font-black tracking-wider text-amber-300">
                  TOP WINNERS
                </div>
                <div className="flex flex-col gap-1">
                  {hud.leaderboard.map((row, idx) => (
                    <div
                      key={row.name}
                      className="flex items-center justify-between gap-1 text-[9.5px] font-bold"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-1">
                        <span className="tabular-nums w-2 shrink-0 text-[8.5px] text-slate-400">
                          {idx + 1}
                        </span>
                        <span
                          style={{
                            backgroundColor: colorForName(row.name),
                            boxShadow: row.rankLabel && row.rankColor ? `0 0 0 1.5px ${row.rankColor}` : undefined,
                          }}
                          className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full text-[8px] font-black text-white"
                        >
                          {row.name.charAt(0).toUpperCase()}
                        </span>
                        <span className="min-w-0 truncate text-slate-100">{row.name}</span>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {row.level && row.level >= 2 && (
                          <span className="tabular-nums rounded bg-amber-400/18 px-1 text-[6.5px] font-black text-amber-200">
                            L{row.level}
                          </span>
                        )}
                        {row.winStreak && row.winStreak >= 2 ? (
                          <span className="tabular-nums rounded bg-orange-500/25 px-1 text-[6.5px] font-black text-orange-300">
                            {row.winStreak}W
                          </span>
                        ) : row.rankLabel ? (
                          <span
                            style={{ backgroundColor: row.rankColor || '#334155' }}
                            className="rounded px-1 text-[6px] font-black text-slate-950"
                          >
                            {row.rankLabel.slice(0, 3)}
                          </span>
                        ) : null}
                        <span className="tabular-nums font-black text-amber-300">{row.wins}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {hud.topSupporters.length > 0 && (
                <section
                  aria-label="Top Supporters"
                  data-testid="top-supporters-card"
                  className="rounded-xl border border-sky-400/30 bg-[#09111a]/82 px-2 py-1.5"
                >
                  <div className="mb-1 flex items-center gap-1 border-b border-white/15 pb-1 text-[8.5px] font-black tracking-wider text-sky-300">
                    <MessageSquare className="h-2.5 w-2.5 text-sky-300" />
                    TOP SUPPORTERS
                  </div>
                  <div className="flex flex-col gap-1">
                    {hud.topSupporters.map((s, idx) => (
                      <div
                        key={s.name}
                        className="flex items-center justify-between gap-1 text-[9px] font-bold"
                      >
                        <span className="max-w-[66px] truncate text-slate-100">
                          {idx + 1}. {s.name}
                        </span>
                        <span className="tabular-nums font-black text-sky-300">
                          {s.count}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>

        {/* Right Perimeter: Live Arena Next Vote Tally */}
        {(() => {
          const voteEntries = ALL_ARENA_THEMES.map((theme) => ({
            theme,
            count: Math.max(0, Math.round(hud.arenaVotes?.[theme] || 0)),
          }))
            .filter((entry) => entry.count > 0)
            .sort((a, b) => b.count - a.count)
            .slice(0, 3);
          if (voteEntries.length === 0 || hud.bossRaid?.active) return null;
          return (
            <aside
              aria-label="Voting Arena Berikutnya"
              data-testid="arena-vote-tally"
              className="pointer-events-none absolute top-[32%] right-2.5 z-15 flex w-[112px] flex-col gap-1 rounded-xl border border-cyan-400/35 bg-[#09111a]/82 px-2 py-1.5"
            >
              <div className="border-b border-white/15 pb-1 text-[8.5px] font-black tracking-wider text-cyan-300">
                ARENA NEXT
              </div>
              {voteEntries.map((entry, idx) => (
                <div
                  key={entry.theme}
                  className="flex items-center justify-between gap-1 text-[9px] font-bold"
                >
                  <span className={`min-w-0 truncate ${idx === 0 ? 'text-amber-300' : 'text-slate-100'}`}>
                    {ARENA_META[entry.theme].name.split(' ')[0]}
                  </span>
                  <span className="tabular-nums shrink-0 font-black text-cyan-300">
                    {entry.count}
                  </span>
                </div>
              ))}
            </aside>
          );
        })()}

        {/* Automatic Top Gifter Spotlight Banner */}
        {hud.spotlight && (
          <div
            role="status"
            aria-live="assertive"
            data-testid="gifter-spotlight"
            className="pointer-events-none absolute top-[22%] right-3 left-3 z-30 flex justify-center"
          >
            <div className="animate-notif flex items-center gap-2 rounded-xl border-2 border-amber-300 bg-[#0c1522]/95 px-3 py-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.65)]">
              <Crown className="h-4 w-4 shrink-0 text-amber-300" />
              <div className="min-w-0 leading-tight">
                <div className="text-[8.5px] font-black tracking-wider text-amber-300">
                  {hud.spotlight.label}
                </div>
                <div className="truncate text-[12px] font-black text-white">
                  {hud.spotlight.name}{' '}
                  <span className="tabular-nums text-[10px] font-extrabold text-amber-200">
                    ({hud.spotlight.coins} koin)
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Returning Loyal Viewer Welcome Banner */}
        {hud.returningBanner &&
          !hud.spotlight &&
          !hud.transformCutin &&
          !hud.beamActive &&
          !hud.ultimateActive && (
            <div
              role="status"
              aria-live="polite"
              data-testid="returning-viewer-banner"
              className="pointer-events-none absolute top-[22%] right-3 left-3 z-25 flex justify-center"
            >
              <div className="animate-notif flex items-center gap-2 rounded-xl border-2 border-cyan-300 bg-[#091522]/95 px-3 py-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.68)]">
                <Sparkles className="h-4 w-4 shrink-0 text-cyan-300" />
                <div className="min-w-0 leading-tight">
                  <div className="flex items-center gap-1 text-[8px] font-black tracking-wider text-cyan-300">
                    <span>SELAMAT DATANG KEMBALI</span>
                    {hud.returningBanner.rankLabel && (
                      <span
                        style={{ backgroundColor: hud.returningBanner.rankColor || '#334155' }}
                        className="rounded px-1 text-[6.5px] font-black text-slate-950"
                      >
                        {hud.returningBanner.rankLabel}
                      </span>
                    )}
                  </div>
                  <div className="truncate text-[11.5px] font-black text-white">
                    {hud.returningBanner.name}{' '}
                    <span className="tabular-nums text-[9.5px] font-extrabold text-cyan-200">
                      · Kunjungan #{hud.returningBanner.visits}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

        {/* Commander Welcome Celebration Banner (for joined viewers) */}
        {hud.commanderWelcome &&
          !hud.spotlight &&
          !hud.transformCutin &&
          !hud.beamActive &&
          !hud.ultimateActive && (
            <div
              role="status"
              aria-live="polite"
              data-testid="commander-welcome"
              className="pointer-events-none absolute top-[22%] right-3 left-3 z-25 flex justify-center"
            >
              <div
                className={`animate-notif flex max-w-full flex-col items-center rounded-xl border-2 bg-[#0b1320]/94 px-3 py-1.5 text-center shadow-[0_8px_24px_rgba(0,0,0,0.7)] ${
                  hud.commanderWelcome.side === 'p1'
                    ? 'border-amber-400'
                    : 'border-sky-400'
                }`}
              >
                <div className="flex items-center gap-1.5 text-[8px] font-black tracking-wider text-amber-300">
                  <span>
                    KOMANDAN BARU! · {STYLE_DISPLAY_NAMES[hud.commanderWelcome.styleKey].toUpperCase()} ({hud.commanderWelcome.fighterName.toUpperCase()})
                  </span>
                  {hud.commanderWelcome.rankLabel && (
                    <span
                      style={{ backgroundColor: hud.commanderWelcome.rankColor || '#334155' }}
                      className="rounded px-1 py-0.2 text-[7px] font-black text-slate-950"
                    >
                      {hud.commanderWelcome.rankLabel}
                    </span>
                  )}
                </div>
                <div className="truncate text-[12.5px] font-black text-white">
                  {hud.commanderWelcome.user} +14 RAGE!
                </div>
                <div className="text-[8.5px] font-bold text-slate-200">
                  Ketik: <span className="text-orange-300">gas</span> ·{' '}
                  <span className="text-rose-300">marah</span> ·{' '}
                  <span className="text-sky-300">tembak</span> ·{' '}
                  <span className="text-emerald-300">heal</span> ·{' '}
                  <span className="text-amber-300">ult</span>
                </div>
              </div>
            </div>
          )}

        {/* Banner Panduan Perintah Chat Otomatis untuk Penonton Baru */}
        {settings.showNewViewerGuide !== false &&
          !guideDismissed &&
          !liveMode &&
          !hud.beamActive &&
          !hud.ultimateActive && (
            <aside
              aria-label="Panduan Perintah Chat"
              data-testid="new-viewer-guide-banner"
              onMouseEnter={() => setGuidePaused(true)}
              onMouseLeave={() => setGuidePaused(false)}
              onTouchStart={() => setGuidePaused(true)}
              onTouchEnd={() => setGuidePaused(false)}
              className="pointer-events-auto absolute top-[86px] right-2.5 left-2.5 z-25 mx-auto flex max-w-[390px] flex-col overflow-hidden rounded-xl border border-amber-400/40 bg-[#09111a]/95 shadow-xl backdrop-blur-sm transition-all"
            >
              {/* Header with slide indicators & minimize/close controls */}
              <div className="flex items-center justify-between border-b border-white/10 px-2.5 py-1 text-[8px] font-black">
                <div className="flex items-center gap-1.5">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-500" />
                  </span>
                  <span
                    style={{ color: GUIDE_SLIDES[guideSlide].badgeColor }}
                    className="tracking-wider uppercase"
                  >
                    PANDUAN CHAT · {GUIDE_SLIDES[guideSlide].badge}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  {/* Clickable slide dots */}
                  <div className="mr-1 flex items-center gap-0.5">
                    {GUIDE_SLIDES.map((s, idx) => (
                      <button
                        key={s.id}
                        type="button"
                        aria-label={`Slide ${idx + 1}`}
                        onClick={() => setGuideSlide(idx)}
                        className={`h-1.5 cursor-pointer rounded-full transition-all ${
                          guideSlide === idx
                            ? 'w-3.5 bg-amber-400'
                            : 'w-1.5 bg-slate-600 hover:bg-slate-400'
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    title={guideMinimized ? 'Perluas panduan' : 'Kecilkan panduan'}
                    onClick={() => setGuideMinimized((prev) => !prev)}
                    className="cursor-pointer rounded p-0.5 text-slate-400 hover:bg-white/10 hover:text-white"
                  >
                    {guideMinimized ? (
                      <ChevronDown className="h-3 w-3" />
                    ) : (
                      <ChevronUp className="h-3 w-3" />
                    )}
                  </button>
                  <button
                    type="button"
                    title="Tutup panduan sementara"
                    onClick={() => setGuideDismissed(true)}
                    className="cursor-pointer rounded p-0.5 text-slate-400 hover:bg-white/10 hover:text-rose-400"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              </div>

              {/* Body */}
              {!guideMinimized ? (
                <div className="flex flex-col gap-1 p-2">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10.5px] font-black text-white">
                      {GUIDE_SLIDES[guideSlide].title}
                    </span>
                    <span className="tabular-nums text-[7px] text-slate-400">
                      {guideSlide + 1}/{GUIDE_SLIDES.length}
                    </span>
                  </div>
                  <p className="text-[8.5px] leading-tight font-semibold text-slate-200">
                    {GUIDE_SLIDES[guideSlide].desc}
                  </p>
                  <div className="mt-0.5 flex flex-wrap gap-1">
                    {GUIDE_SLIDES[guideSlide].tags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => engineRef.current?.simulateChat('Host', tag)}
                        className="cursor-pointer rounded border border-white/15 bg-white/10 px-1.5 py-0.5 text-[8px] font-black text-amber-200 transition hover:border-amber-300 hover:bg-amber-400/20"
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between px-2.5 py-1 text-[8.5px] font-bold text-slate-200">
                  <span className="truncate">{GUIDE_SLIDES[guideSlide].desc}</span>
                </div>
              )}

              {/* Progress bar */}
              {!guidePaused && !guideMinimized && (
                <div className="h-0.5 w-full bg-slate-800">
                  <div
                    key={guideSlide}
                    className="h-full bg-gradient-to-r from-amber-400 to-orange-400"
                    style={{ animationDuration: '8.5s' }}
                  />
                </div>
              )}
            </aside>
          )}

        {/* Grudge Match Challenge Alert Banner */}
        {hud.recentChallenge && !hud.bossRaid?.active && !hud.beamActive && (
          <div
            role="status"
            aria-live="polite"
            data-testid="recent-challenge-banner"
            className="pointer-events-none absolute top-[16%] right-3 left-3 z-25 flex justify-center"
          >
            <div className="animate-notif flex max-w-[340px] items-center gap-2 rounded-xl border-2 border-amber-400/90 bg-[#09111a]/96 px-3 py-1.5 shadow-xl">
              <Swords className="h-4 w-4 shrink-0 text-amber-300" />
              <div className="min-w-0 flex-1">
                <div className="text-[7.5px] font-black tracking-wider text-amber-300">
                  TANTANGAN CHAT RESMI DITERIMA!
                </div>
                <div className="truncate text-[11px] font-black text-white">
                  <span className="text-amber-200">{hud.recentChallenge.challenger}</span> vs{' '}
                  <span className="text-sky-200">{hud.recentChallenge.target}</span>
                  {hud.recentChallenge.element && (
                    <span
                      style={{ color: FIGHTER_STYLES[hud.recentChallenge.element].spark }}
                      className="ml-1 text-[8px] uppercase"
                    >
                      ({STYLE_DISPLAY_NAMES[hud.recentChallenge.element]})
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Cinematic Elemental Reaction Cut-In Banner */}
        {hud.elementalReactionBanner && !hud.beamActive && !hud.ultimateActive && (
          <div
            role="status"
            aria-live="assertive"
            data-testid="elemental-reaction-banner"
            className="pointer-events-none absolute top-[27%] right-2 left-2 z-25 flex justify-center"
          >
            <div
              style={{
                borderColor: hud.elementalReactionBanner.color,
                boxShadow: `0 8px 30px ${hud.elementalReactionBanner.color}55`,
              }}
              className="animate-cutin flex max-w-[360px] flex-col items-center rounded-2xl border-2 bg-[#070e1a]/95 px-3 py-2 text-center"
            >
              <div className="flex items-center gap-1.5 text-[8px] font-black tracking-widest uppercase">
                <span style={{ color: hud.elementalReactionBanner.color }}>
                  KOMBO REAKSI ELEMEN!
                </span>
                {hud.elementalReactionBanner.user && (
                  <span className="rounded bg-white/15 px-1 py-0.2 text-[7px] text-white">
                    {hud.elementalReactionBanner.user}
                  </span>
                )}
              </div>
              <div
                className="font-anime mt-0.5 text-[22px] leading-tight font-black tracking-tight text-white"
                style={{
                  textShadow: `0 2px 0 #080f1a, 0 0 16px ${hud.elementalReactionBanner.color}`,
                  WebkitTextStroke: '0.8px #080f1a',
                }}
              >
                {hud.elementalReactionBanner.label}
              </div>
              <div className="text-[8px] font-bold text-slate-200">
                {hud.elementalReactionBanner.desc}
              </div>
            </div>
          </div>
        )}

        {/* Dramatic Anime Transformation Cut-In Banner (when enraged / awakened!) */}
        {hud.transformCutin && !hud.beamActive && !hud.ultimateActive && (
          <div
            role="status"
            aria-live="assertive"
            data-testid="transform-cutin"
            className="pointer-events-none absolute top-[20%] right-0 left-0 z-25 flex items-center"
          >
            <div
              key={`${hud.transformCutin.side}-${hud.transformCutin.formName}`}
              style={{ borderColor: hud.transformCutin.color }}
              className="animate-cutin relative flex h-[68px] w-full items-center justify-between overflow-hidden border-y-2 bg-[#070d18]/92 px-2.5 shadow-[0_10px_28px_rgba(0,0,0,0.85)]"
            >
              <div
                aria-hidden="true"
                className="animate-cutin-sheen pointer-events-none absolute inset-y-0 left-0 w-24"
                style={{
                  background: `linear-gradient(90deg, transparent 0%, ${hud.transformCutin.color}55 50%, transparent 100%)`,
                }}
              />
              <img
                src={getCutinSpriteUrl(hud.transformCutin.styleKey)}
                alt={hud.transformCutin.formName}
                className={`relative z-10 h-[78px] w-[124px] shrink-0 object-cover object-top ${
                  hud.transformCutin.side === 'p2' ? 'order-2 -scale-x-100' : 'order-1'
                }`}
              />
              <div
                className={`relative z-10 min-w-0 flex-1 px-2 ${
                  hud.transformCutin.side === 'p2' ? 'order-1 text-left' : 'order-2 text-right'
                }`}
              >
                <div
                  style={{ color: hud.transformCutin.color }}
                  className="truncate text-[8.5px] font-black tracking-wider uppercase"
                >
                  AMUKAN KI! · {hud.transformCutin.fighterName}
                </div>
                <div
                  className="font-anime text-[18px] leading-tight font-black tracking-tight text-white"
                  style={{
                    textShadow: `0 2px 0 #091018, 0 0 14px ${hud.transformCutin.color}`,
                    WebkitTextStroke: '0.8px #091018',
                  }}
                >
                  {hud.transformCutin.formName}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Hit Combo Counters */}
        {hud.p1Combo >= 2 && (
          <div
            data-testid="combo-p1"
            className="pointer-events-none absolute top-[24%] left-3 z-20 flex flex-col items-start"
          >
            <span
              className="font-anime text-[22px] leading-none font-black text-amber-300 italic"
              style={{ textShadow: '0 2px 0 #091018', WebkitTextStroke: '1px #091018' }}
            >
              {hud.p1Combo}x
            </span>
            <span className="text-[8.5px] font-black tracking-wider text-white">COMBO!</span>
          </div>
        )}
        {hud.p2Combo >= 2 && (
          <div
            data-testid="combo-p2"
            className="pointer-events-none absolute top-[24%] right-3 z-20 flex flex-col items-end"
          >
            <span
              className="font-anime text-[22px] leading-none font-black text-sky-300 italic"
              style={{ textShadow: '0 2px 0 #091018', WebkitTextStroke: '1px #091018' }}
            >
              {hud.p2Combo}x
            </span>
            <span className="text-[8.5px] font-black tracking-wider text-white">COMBO!</span>
          </div>
        )}

        {/* Ultimate Move Cut-In Banner */}
        <div
          aria-live="assertive"
          data-testid="ultimate-banner"
          className={`pointer-events-none absolute top-[19%] right-2 left-2 z-25 flex flex-col items-center transition-all duration-200 ${
            hud.ultimateActive && !hud.beamActive
              ? 'scale-100 opacity-100'
              : 'scale-90 opacity-0'
          }`}
        >
          <div className="rounded-md border border-amber-300/80 bg-[#09111a]/90 px-2.5 py-0.5 text-[9px] font-black tracking-widest text-amber-300">
            ULTIMATE!
          </div>
          <div
            className="font-anime mt-0.5 text-center text-[28px] leading-none font-black text-white"
            style={{
              textShadow: '0 4px 0 #091018, 0 0 20px rgba(251, 191, 36, 0.85)',
              WebkitTextStroke: '1.4px #091018',
            }}
          >
            {hud.ultimateLabel || ''}
          </div>
        </div>

        {/* Dramatic Beam Clash Banner */}
        <div
          aria-live="assertive"
          className={`pointer-events-none absolute top-[18.5%] right-0 left-0 z-25 flex flex-col items-center transition-all duration-200 ${
            hud.beamActive ? 'scale-100 opacity-100' : 'scale-90 opacity-0'
          }`}
        >
          <div
            className="font-anime text-[36px] leading-none font-black text-amber-300"
            style={{
              textShadow: '0 4px 0 #091018, 0 0 22px rgba(251, 191, 36, 0.8)',
              WebkitTextStroke: '1.8px #091018',
            }}
          >
            {hud.beamPhase === 'charge' ? 'CHARGE!' : 'BEAM CLASH!'}
          </div>
          {hud.beamPhase === 'firing' && (
            <>
              <div className="mt-1.5 w-[72%] overflow-hidden rounded-full border border-amber-300/70 bg-[#09111a]/92 p-0.5">
                <div className="flex h-2 w-full overflow-hidden rounded-full bg-sky-500">
                  <div
                    className="h-full bg-amber-400 transition-[width] duration-75"
                    style={{ width: `${Math.round(hud.beamRatio * 100)}%` }}
                  />
                </div>
              </div>
              <div className="mt-1 flex w-[72%] items-center justify-between text-[8.5px] font-black drop-shadow">
                <span className="tabular-nums text-amber-300">
                  TIM 1 · {Math.round(hud.beamRatio * 100)}%
                </span>
                <span className="tabular-nums text-sky-300">
                  {Math.round((1 - hud.beamRatio) * 100)}% · TIM 2
                </span>
              </div>
              <div
                data-testid="beam-clash-prompt"
                className="mt-1 rounded-md border border-amber-300 bg-[#09111a]/92 px-3 py-1 text-[9.5px] font-black tracking-wide text-white"
              >
                KETIK 1 / 2 ATAU DORONG 1 / 2!
              </div>
            </>
          )}
        </div>

        {/* Cinematic VS Duel Intro Card before round start */}
        {hud.duelIntro?.active && !hud.bossRaid?.active && (
          <div
            data-testid="duel-intro-card"
            role="status"
            aria-live="polite"
            className="pointer-events-none absolute top-[34%] right-3 left-3 z-30 flex justify-center"
          >
            <div className="animate-notif w-full max-w-[336px] overflow-hidden rounded-2xl border-2 border-amber-400/75 bg-[#080f1a]/95 px-3 py-2.5 shadow-[0_14px_36px_rgba(0,0,0,0.85)]">
              <div className="flex items-center justify-between border-b border-white/10 pb-1 text-[8px] font-black tracking-widest">
                <span className="text-amber-300">{hud.duelIntro.modeLabel}</span>
                <span className="text-slate-300">{hud.duelIntro.subLabel}</span>
              </div>
              <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                <div className="min-w-0 text-left">
                  <div className="flex items-center gap-1">
                    <span className="rounded bg-amber-400/20 px-1 text-[7.5px] font-black text-amber-300">
                      LV.{hud.duelIntro.p1Level}
                    </span>
                    {hud.duelIntro.p1Streak >= 2 && (
                      <span className="rounded bg-orange-500/25 px-1 text-[7.5px] font-black text-orange-300">
                        {hud.duelIntro.p1Streak}W
                      </span>
                    )}
                  </div>
                  <div
                    className="font-anime mt-0.5 truncate text-[16px] leading-tight font-black text-white"
                    style={{ textShadow: `0 2px 0 #080f1a, 0 0 12px ${FIGHTER_STYLES[hud.duelIntro.p1Style].spark}` }}
                  >
                    {hud.duelIntro.p1Name}
                  </div>
                  <div
                    style={{ color: FIGHTER_STYLES[hud.duelIntro.p1Style].spark }}
                    className="text-[8.5px] font-extrabold tracking-wider uppercase"
                  >
                    {STYLE_DISPLAY_NAMES[hud.duelIntro.p1Style]}
                  </div>
                </div>

                <div className="flex flex-col items-center px-1">
                  <span
                    className="font-anime text-[22px] leading-none font-black text-amber-300 italic"
                    style={{ textShadow: '0 3px 0 #091018', WebkitTextStroke: '1px #091018' }}
                  >
                    VS
                  </span>
                </div>

                <div className="min-w-0 text-right">
                  <div className="flex items-center justify-end gap-1">
                    {hud.duelIntro.p2Streak >= 2 && (
                      <span className="rounded bg-orange-500/25 px-1 text-[7.5px] font-black text-orange-300">
                        {hud.duelIntro.p2Streak}W
                      </span>
                    )}
                    <span className="rounded bg-sky-400/20 px-1 text-[7.5px] font-black text-sky-300">
                      LV.{hud.duelIntro.p2Level}
                    </span>
                  </div>
                  <div
                    className="font-anime mt-0.5 truncate text-[16px] leading-tight font-black text-white"
                    style={{ textShadow: `0 2px 0 #080f1a, 0 0 12px ${FIGHTER_STYLES[hud.duelIntro.p2Style].spark}` }}
                  >
                    {hud.duelIntro.p2Name}
                  </div>
                  <div
                    style={{ color: FIGHTER_STYLES[hud.duelIntro.p2Style].spark }}
                    className="text-[8.5px] font-extrabold tracking-wider uppercase"
                  >
                    {STYLE_DISPLAY_NAMES[hud.duelIntro.p2Style]}
                  </div>
                </div>
              </div>
              <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 via-white to-sky-400 transition-[width] duration-75"
                  style={{
                    width: `${Math.max(0, Math.min(100, (hud.duelIntro.timer / Math.max(0.1, hud.duelIntro.maxTimer)) * 100))}%`,
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Round MVP Recap Card during KO banner transition */}
        {hud.roundRecap && !hud.bossRaid?.active && (
          <div
            data-testid="round-recap-card"
            role="status"
            aria-live="polite"
            className="pointer-events-none absolute bottom-[72px] right-2.5 left-2.5 z-30 flex justify-center"
          >
            <div
              style={{
                borderColor: hud.roundRecap.winnerStyle
                  ? `${FIGHTER_STYLES[hud.roundRecap.winnerStyle].spark}99`
                  : undefined,
              }}
              className="animate-notif flex w-full max-w-[340px] flex-col rounded-xl border-2 border-amber-400/65 bg-[#09111a]/96 px-2.5 py-2 shadow-2xl"
            >
              <div className="flex items-center justify-between gap-1.5 border-b border-white/10 pb-1">
                <div className="flex min-w-0 items-center gap-1">
                  <Crown className="h-3 w-3 shrink-0 text-amber-300" />
                  <span className="truncate text-[9.5px] font-black tracking-wider text-amber-300">
                    {hud.roundRecap.winnerName.toUpperCase()} ({hud.roundRecap.winnerWins}W)
                  </span>
                  {hud.roundRecap.winnerLevel && hud.roundRecap.winnerLevel >= 1 && (
                    <span className="tabular-nums shrink-0 rounded bg-white/15 px-1 text-[7px] font-black text-white">
                      LV.{hud.roundRecap.winnerLevel}
                    </span>
                  )}
                  {hud.roundRecap.winnerStreak && hud.roundRecap.winnerStreak >= 2 && (
                    <span className="tabular-nums shrink-0 rounded bg-orange-500/30 px-1 text-[7px] font-black text-orange-200">
                      {hud.roundRecap.winnerStreak}W STREAK
                    </span>
                  )}
                </div>
                <span className="tabular-nums shrink-0 rounded bg-amber-400/20 px-1.5 py-0.2 text-[7.5px] font-black text-amber-300">
                  {hud.roundRecap.modeBadge || 'KO FINISHER'}
                </span>
              </div>
              <div className="mt-1 flex items-center justify-between gap-1 text-[8.5px]">
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="text-[7.5px] font-bold text-slate-400">MVP Ronde</span>
                  <span className="truncate font-black text-white">{hud.roundRecap.mvpName}</span>
                  <span className="tabular-nums truncate text-[7px] text-slate-300">
                    {hud.roundRecap.mvpDetail}
                  </span>
                </div>
                <div aria-hidden="true" className="h-6 w-px bg-white/10" />
                <div className="flex min-w-0 flex-1 flex-col px-1">
                  <span className="text-[7.5px] font-bold text-slate-400">Top Damage</span>
                  <span className="truncate font-black text-rose-300">
                    {hud.roundRecap.topDamagerName}
                  </span>
                  <span className="tabular-nums truncate text-[7px] text-rose-200">
                    {hud.roundRecap.topDamagerValue.toLocaleString()} DMG
                  </span>
                </div>
                <div aria-hidden="true" className="h-6 w-px bg-white/10" />
                <div className="flex min-w-0 flex-1 flex-col text-right">
                  <span className="text-[7.5px] font-bold text-slate-400">Top Supporter</span>
                  <span className="truncate font-black text-sky-300">
                    {hud.roundRecap.topSupporterName || 'Belum ada'}
                  </span>
                  <span className="tabular-nums truncate text-[7px] text-sky-200">
                    {(hud.roundRecap.topSupporterCount || 0) > 0
                      ? `${hud.roundRecap.topSupporterCount} Chat`
                      : '-'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Live Chat Feed + Interactive Meter Strip + Command Legend */}
        <div className="pointer-events-none absolute right-2.5 bottom-[max(0.5rem,env(safe-area-inset-bottom))] left-2.5 z-15 flex flex-col items-center gap-1.5">
          {settings.showChatFeed && hud.chatLogs.length > 0 && (
            <div
              data-testid="live-chat-feed"
              className="flex w-full flex-col gap-0.5 rounded-xl border border-white/15 bg-[#09111a]/78 px-2.5 py-1.5"
            >
              {hud.chatLogs.map((msg) => (
                <div key={msg.id} className="flex items-center gap-1 text-[9.5px] leading-tight">
                  {msg.team && (
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                        msg.team === 'p1' ? 'bg-orange-400' : 'bg-sky-400'
                      }`}
                    />
                  )}
                  {msg.badge && (
                    <span
                      style={{ backgroundColor: msg.color || '#334155' }}
                      className="shrink-0 rounded px-1 py-0.2 text-[8px] font-black text-slate-950"
                    >
                      {msg.badge}
                    </span>
                  )}
                  {msg.rankLabel && (
                    <span className="shrink-0 rounded bg-white/15 px-1 text-[7px] font-black text-amber-200">
                      {msg.rankLabel}
                    </span>
                  )}
                  {msg.level && msg.level >= 2 && (
                    <span className="tabular-nums shrink-0 rounded bg-amber-400/18 px-1 text-[7px] font-black text-amber-200">
                      L{msg.level}
                    </span>
                  )}
                  {msg.roleBadge && (
                    <span
                      style={{ color: msg.roleColor || '#38bdf8', borderColor: `${msg.roleColor || '#38bdf8'}55` }}
                      className="shrink-0 rounded border bg-slate-950/70 px-1 text-[6.5px] font-black"
                    >
                      {msg.roleBadge}
                    </span>
                  )}
                  <span
                    style={{ color: colorForName(msg.user) }}
                    className="max-w-[74px] shrink-0 truncate font-black"
                  >
                    {msg.user}:
                  </span>
                  <span className="min-w-0 flex-1 truncate font-semibold text-slate-100">
                    {msg.text}
                  </span>
                  {msg.streak && msg.streak >= 2 && (
                    <span className="tabular-nums shrink-0 rounded bg-amber-400/20 px-1 text-[8px] font-black text-amber-300">
                      x{msg.streak}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="flex w-full items-center gap-1 rounded-xl border border-white/15 bg-[#09111a]/82 px-2 py-1.5">
            {/* Like Goal (filled by chat 'like'/'tap') */}
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <div className="flex items-center justify-between text-[7.5px] font-black text-rose-200">
                <span className="flex items-center gap-0.5">
                  <Heart className="h-2 w-2 fill-rose-400 text-rose-400" />
                  LIKE
                </span>
                <span data-testid="like-goal-text" className="tabular-nums text-[7.5px]">
                  {hud.likeGoal.current}/{hud.likeGoal.target}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-rose-500 transition-[width] duration-150"
                  style={{ width: `${likePct}%` }}
                />
              </div>
            </div>

            <div aria-hidden="true" className="h-5 w-px bg-white/15" />

            {/* Chat Event Target */}
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <div className="flex items-center justify-between text-[7.5px] font-black text-amber-200">
                <span className="flex items-center gap-0.5">
                  <Crown className="h-2 w-2 text-amber-400" />
                  EVENT
                </span>
                <span data-testid="gift-goal-text" className="tabular-nums text-[7.5px]">
                  {hud.giftGoal.current}/{hud.giftGoal.target}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-amber-400 transition-[width] duration-150"
                  style={{ width: `${giftPct}%` }}
                />
              </div>
            </div>

            <div aria-hidden="true" className="h-5 w-px bg-white/15" />

            {/* Chat Hype Bonus */}
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <div className="flex items-center justify-between text-[7.5px] font-black text-orange-200">
                <span className="flex items-center gap-0.5">
                  <Flame className="h-2 w-2 fill-orange-400 text-orange-400" />
                  HYPE
                </span>
                <span data-testid="chat-hype-text" className="tabular-nums text-[7.5px]">
                  {hud.chatHype.current}/{hud.chatHype.target}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-orange-400 transition-[width] duration-150"
                  style={{ width: `${hypePct}%` }}
                />
              </div>
            </div>

            <div aria-hidden="true" className="h-5 w-px bg-white/15" />

            {/* Team Vote Tally */}
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <div className="flex items-center justify-between text-[7.5px] font-black">
                <span data-testid="vote-p1" className="tabular-nums text-orange-300">
                  1:{hud.votes.p1}
                </span>
                <span className="text-[6.5px] tracking-wider text-slate-400">VOTE</span>
                <span data-testid="vote-p2" className="tabular-nums text-sky-300">
                  2:{hud.votes.p2}
                </span>
              </div>
              <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-sky-500/80">
                <div
                  className="h-full bg-orange-500 transition-[width] duration-150"
                  style={{ width: `${p1VotePct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex max-w-full items-center gap-1 sm:gap-1.5 overflow-hidden whitespace-nowrap rounded-lg bg-[#09111a]/86 px-2 sm:px-2.5 py-1 text-[8px] sm:text-[8.5px] font-extrabold text-slate-100">
            {hud.beamActive ? (
              <>
                <span className="text-amber-300">CHAT:</span>
                <span className="text-orange-300">1</span>
                <span aria-hidden="true" className="text-slate-500">/</span>
                <span className="text-sky-300">2</span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="text-amber-200">dorong 1</span>
                <span aria-hidden="true" className="text-slate-500">/</span>
                <span className="text-sky-200">dorong 2</span>
              </>
            ) : hud.bossRaid?.active ? (
              <>
                <span className="text-rose-400">CHAT RAID:</span>
                <span className="text-orange-300">gas</span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="text-sky-300">tembak</span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="text-amber-200">ult</span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="text-emerald-300">heal</span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="text-cyan-300">bantu</span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="text-yellow-300">api/es/petir</span>
              </>
            ) : (
              <>
                <span className="text-amber-300">CHAT:</span>
                <span className="text-sky-300">ikut</span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span>1/2</span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="text-orange-300">gas</span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="text-emerald-300">heal</span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="text-cyan-300">bantu</span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="text-amber-200">ult</span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="text-rose-300">boss</span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="text-yellow-300">meteor</span>
              </>
            )}
          </div>
        </div>

        {/* Collapsible Control & Studio Drawer (lazy-loaded on first open for fast boot) */}
        {!liveMode && drawerOpen && (
          <Suspense fallback={null}>
            <ControlDrawer
              open={drawerOpen}
              onClose={() => setDrawerOpen(false)}
              settings={settings}
              hud={hud}
              wsUrl={wsUrl}
              onWsUrlChange={setWsUrl}
              wsStatus={wsStatus}
              onToggleWs={handleToggleWs}
              tiktokHandle={tiktokHandle}
              onTiktokHandleChange={handleTiktokHandleChange}
              tiktokStatus={tiktokStatus}
              onConnectTiktok={connectTiktok}
              onDisconnectTiktok={disconnectTiktok}
              onUpdateSettings={(patch) => engineRef.current?.updateSettings(patch)}
              onApplyPreset={(presetId) => engineRef.current?.applyPreset(presetId)}
              onClearSavedData={() => engineRef.current?.clearSavedData()}
              onClearCache={() => engineRef.current?.clearSpriteCaches()}
              onCycleStyle={(side) => engineRef.current?.cycleFighterStyle(side)}
              onJoinViewer={(name) => engineRef.current?.joinViewer(name)}
              onHeal={(side) => engineRef.current?.triggerHeal(side)}
              onTriggerAssist={(side) => engineRef.current?.triggerAssistStrike(side, 'Host')}
              onPowerUp={(side) => engineRef.current?.triggerPowerUp(side)}
              onRush={(side) => engineRef.current?.triggerRushCombo(side)}
              onVanish={(side) => engineRef.current?.triggerInstantVanish(side)}
              onBarrage={(side) => engineRef.current?.triggerKiBarrage(side)}
              onFlurry={() => engineRef.current?.triggerMidAirFlurry()}
              onUltimate={(side) => engineRef.current?.triggerUltimate(side)}
              onBeamClash={() => engineRef.current?.startBeamClash()}
              onSendLike={(count) => engineRef.current?.addLikes(count, 'Viewer')}
              onCastVote={(side) => engineRef.current?.castVote(side, 'Viewer')}
              onResetVotes={() => engineRef.current?.resetVotes()}
              onSimulateGift={(giftName, user, coins) =>
                engineRef.current?.handleGiftByName(giftName, user, coins)
              }
              onSimulateTopGifter={(name, coins) =>
                engineRef.current?.simulateTopGifter(name, coins)
              }
              onSimulateReturningViewer={(name) =>
                engineRef.current?.simulateReturningViewer(name)
              }
              onSimulateChat={(user, text) =>
                engineRef.current?.simulateChat(user, text)
              }
              onSpawnOrb={() => engineRef.current?.spawnArenaOrb()}
              onTriggerArenaEvent={(ev: ArenaEventType | undefined) =>
                engineRef.current?.triggerArenaEvent(ev)
              }
              onStartBossRaid={(hp) => engineRef.current?.startBossRaid(hp)}
              onStopBossRaid={() => engineRef.current?.endBossRaid(false)}
              onAttackBossRaid={(attacker, damage) =>
                engineRef.current?.attackBossRaid(attacker, damage)
              }
              onStartTournament={(size: TournamentSize) =>
                engineRef.current?.startTournament(size)
              }
              onStopTournament={() => engineRef.current?.stopTournament()}
              onSetMatchMode={(mode: MatchMode) => engineRef.current?.setMatchMode(mode)}
              onTriggerTagSwap={(side) => engineRef.current?.triggerTagSwap(side, 'Host')}
              onTriggerElementalSpell={(side, style) =>
                engineRef.current?.triggerElementalSpell(side, style, 'Host')
              }
              onChallengeViewer={(challenger, target, element) =>
                engineRef.current?.challengeViewer(challenger, target, element)
              }
              onToggleLiveMode={handleToggleLiveMode}
              onReset={() => engineRef.current?.resetArena()}
            />
          </Suspense>
        )}
      </div>
    </main>
  );
}
