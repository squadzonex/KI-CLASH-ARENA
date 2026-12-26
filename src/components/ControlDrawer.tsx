import { FormEvent, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Flame,
  Heart,
  MessageSquare,
  Palette,
  Plus,
  Radio,
  RotateCcw,
  Send,
  Skull,
  Sparkles,
  Swords,
  Trash2,
  UserPlus,
  Video,
  X,
  Zap,
} from 'lucide-react';
import {
  ALL_ARENA_THEMES,
  ARENA_META,
  GIFT_ACTION_OPTIONS,
  STUDIO_PRESETS,
  STYLE_DISPLAY_NAMES,
  ULTIMATE_MOVES,
} from '../game/rules';
import {
  ArenaSelectionMode,
  BackgroundMode,
  FighterSide,
  FpsTarget,
  GiftActionKey,
  GiftMappingRule,
  HudSnapshot,
  StudioSettings,
} from '../game/types';

export type WsConnectionState = 'offline' | 'connecting' | 'online';
type DrawerTab = 'aksi' | 'live' | 'tampilan';

export interface TikTokConnectionState {
  status: 'disconnected' | 'connecting' | 'connected' | 'error';
  uniqueId: string;
  viewerCount: number;
  error: string | null;
}

interface ControlDrawerProps {
  open: boolean;
  onClose: () => void;
  settings: StudioSettings;
  hud: HudSnapshot;
  wsUrl: string;
  onWsUrlChange: (url: string) => void;
  wsStatus: WsConnectionState;
  onToggleWs: () => void;
  tiktokHandle: string;
  onTiktokHandleChange: (handle: string) => void;
  tiktokStatus: TikTokConnectionState;
  onConnectTiktok: (handle: string) => void;
  onDisconnectTiktok: () => void;
  onUpdateSettings: (patch: Partial<StudioSettings>) => void;
  onApplyPreset: (presetId: string) => void;
  onClearSavedData: () => void;
  onCycleStyle: (side: FighterSide) => void;
  onJoinViewer: (name?: string) => void;
  onHeal: (side: FighterSide) => void;
  onPowerUp: (side: FighterSide) => void;
  onRush: (side: FighterSide) => void;
  onVanish: (side: FighterSide) => void;
  onBarrage: (side: FighterSide) => void;
  onFlurry: () => void;
  onUltimate: (side: FighterSide) => void;
  onBeamClash: () => void;
  onSendLike: (count: number) => void;
  onCastVote: (side: FighterSide) => void;
  onResetVotes: () => void;
  onSimulateGift: (giftName: string, user?: string, coins?: number) => void;
  onSimulateTopGifter: (name: string, coins: number) => void;
  onSimulateChat: (user: string, text: string) => void;
  onSpawnOrb: () => void;
  onStartBossRaid?: (hp?: number) => void;
  onStopBossRaid?: () => void;
  onAttackBossRaid?: (attacker: string, damage: number) => void;
  onToggleLiveMode: () => void;
  onReset: () => void;
}


export function ControlDrawer({
  open,
  onClose,
  settings,
  hud,
  wsUrl,
  onWsUrlChange,
  wsStatus,
  onToggleWs,
  tiktokHandle,
  onTiktokHandleChange,
  tiktokStatus,
  onConnectTiktok,
  onDisconnectTiktok,
  onUpdateSettings,
  onApplyPreset,
  onClearSavedData,
  onCycleStyle,
  onJoinViewer,
  onHeal,
  onPowerUp,
  onRush,
  onVanish,
  onBarrage,
  onFlurry,
  onUltimate,
  onBeamClash,
  onSendLike,
  onCastVote,
  onResetVotes,
  onSimulateGift,
  onSimulateTopGifter,
  onSimulateChat,
  onSpawnOrb,
  onStartBossRaid,
  onStopBossRaid,
  onAttackBossRaid,
  onToggleLiveMode,
  onReset,
}: ControlDrawerProps) {
  const [tab, setTab] = useState<DrawerTab>('aksi');
  const [joinName, setJoinName] = useState('');
  const [chatUser, setChatUser] = useState('Rizky');
  const [chatText, setChatText] = useState('');
  const [copiedLiveUrl, setCopiedLiveUrl] = useState(false);

  const [newGiftName, setNewGiftName] = useState('');
  const [newGiftCoins, setNewGiftCoins] = useState('25');
  const [newGiftAction, setNewGiftAction] = useState<GiftActionKey>('rush');

  if (!open) return null;

  const p1Ult = ULTIMATE_MOVES[hud.p1Style];
  const p2Ult = ULTIMATE_MOVES[hud.p2Style];
  const likePct = Math.min(
    100,
    Math.round((hud.likeGoal.current / Math.max(1, hud.likeGoal.target)) * 100),
  );

  const handleJoinSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = joinName.trim();
    if (!trimmed) return;
    onJoinViewer(trimmed);
    setJoinName('');
  };

  const handleCopyLiveUrl = async () => {
    const query = new URLSearchParams();
    query.set('live', '1');
    if (settings.backgroundMode !== 'normal') {
      query.set('bg', settings.backgroundMode);
    }
    if (settings.fpsTarget === 30) {
      query.set('fps', '30');
    }
    if (!settings.showChatFeed) {
      query.set('chat', '0');
    }
    const cleanHandle = tiktokHandle.trim().replace(/^@+/, '');
    if (cleanHandle) {
      query.set('tiktok', cleanHandle);
    }
    const url = `${window.location.origin}${window.location.pathname}?${query.toString()}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLiveUrl(true);
      window.setTimeout(() => setCopiedLiveUrl(false), 1800);
    } catch {
      // Clipboard may be restricted in sandboxed frames
    }
  };

  const handleUpdateMapping = (
    id: string,
    patch: Partial<GiftMappingRule>,
  ) => {
    const next = settings.giftMappings.map((m) =>
      m.id === id ? { ...m, ...patch } : m,
    );
    onUpdateSettings({ giftMappings: next });
  };

  const handleDeleteMapping = (id: string) => {
    const next = settings.giftMappings.filter((m) => m.id !== id);
    onUpdateSettings({ giftMappings: next });
  };

  const handleAddMapping = (e: FormEvent) => {
    e.preventDefault();
    const clean = newGiftName.trim().toLowerCase().slice(0, 20);
    if (!clean) return;
    const coins = Math.max(1, Math.round(Number(newGiftCoins) || 1));
    const id = `${clean}-${Date.now()}`;
    const label = clean.charAt(0).toUpperCase() + clean.slice(1);
    onUpdateSettings({
      giftMappings: [
        ...settings.giftMappings,
        {
          id,
          giftName: clean,
          label,
          coins,
          action: newGiftAction,
          target: 'auto',
        },
      ],
    });
    setNewGiftName('');
    setNewGiftCoins('25');
  };

  return (
    <aside
      aria-label="Panel Kontrol dan WebSocket Bridge"
      className="drawer-scroll absolute top-11 right-2.5 z-40 flex max-h-[calc(100%-58px)] w-[min(308px,calc(100%-20px))] flex-col gap-2 overflow-y-auto rounded-2xl border border-slate-500/45 bg-[#0b121c]/96 p-2.5 shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-slate-700/70 pb-1.5">
        <h2 className="text-[11px] font-black tracking-wider text-amber-300">
          PANEL KONTROL &amp; STUDIO
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup panel kontrol"
          className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border border-slate-600/80 bg-slate-800 text-slate-200 transition hover:border-amber-300 hover:text-amber-300"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* 3 Compact Tabs */}
      <div
        role="tablist"
        aria-label="Kategori kontrol"
        className="grid grid-cols-3 gap-1 rounded-xl border border-slate-700/70 bg-slate-900/90 p-1"
      >
        {(
          [
            { id: 'aksi', label: 'Aksi' },
            { id: 'live', label: 'Live' },
            { id: 'tampilan', label: 'Tampilan' },
          ] as Array<{ id: DrawerTab; label: string }>
        ).map((item) => (
          <button
            key={item.id}
            role="tab"
            type="button"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`cursor-pointer rounded-lg px-2 py-1 text-[10.5px] font-black transition ${
              tab === item.id
                ? 'bg-amber-400 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB 1: AKSI */}
      {tab === 'aksi' && (
        <>
          <section className="flex flex-col gap-1.5 rounded-xl border border-slate-700/60 bg-slate-900/85 p-2">
            <span className="text-[10px] font-bold tracking-wide text-slate-300">
              Tambah Penonton (Join)
            </span>
            <form onSubmit={handleJoinSubmit} className="flex gap-1.5">
              <input
                aria-label="Nama penonton"
                type="text"
                maxLength={12}
                value={joinName}
                onChange={(e) => setJoinName(e.target.value)}
                placeholder="Nama penonton..."
                className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-[#05080d] px-2 py-1.5 text-[11px] font-semibold text-white outline-none focus:border-amber-300"
              />
              <button
                type="submit"
                disabled={!joinName.trim()}
                className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-sky-400 px-2 py-1.5 text-[10px] font-extrabold whitespace-nowrap text-slate-950 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <UserPlus className="h-3 w-3" />
                Tambah
              </button>
              <button
                type="button"
                onClick={() => onJoinViewer()}
                className="shrink-0 cursor-pointer rounded-lg border border-slate-600 bg-slate-800 px-2 py-1.5 text-[10px] font-extrabold whitespace-nowrap text-slate-100 transition hover:border-amber-300"
              >
                Acak
              </button>
            </form>
          </section>

          <section className="flex flex-col gap-1.5 rounded-xl border border-slate-700/60 bg-slate-900/85 p-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold tracking-wide text-slate-300">
                Gaya &amp; Ultimate Petarung
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onCycleStyle('p1')}
                className="flex cursor-pointer items-center justify-center gap-1 rounded-lg border border-amber-400/50 bg-slate-800 px-2 py-1 text-[10px] font-extrabold text-amber-200 transition hover:border-amber-300"
              >
                <Palette className="h-3 w-3" />
                P1: {STYLE_DISPLAY_NAMES[hud.p1Style]}
              </button>
              <button
                type="button"
                onClick={() => onCycleStyle('p2')}
                className="flex cursor-pointer items-center justify-center gap-1 rounded-lg border border-sky-400/50 bg-slate-800 px-2 py-1 text-[10px] font-extrabold text-sky-200 transition hover:border-sky-300"
              >
                <Palette className="h-3 w-3" />
                P2: {STYLE_DISPLAY_NAMES[hud.p2Style]}
              </button>
              <button
                type="button"
                onClick={() => {
                  onUltimate('p1');
                  onClose();
                }}
                style={{ backgroundColor: p1Ult.color }}
                className="flex cursor-pointer items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[10px] font-black text-white shadow-sm transition hover:brightness-110 active:scale-95"
              >
                <Flame className="h-3 w-3" />
                ULT P1: {p1Ult.shortLabel}
              </button>
              <button
                type="button"
                onClick={() => {
                  onUltimate('p2');
                  onClose();
                }}
                style={{ backgroundColor: p2Ult.color }}
                className="flex cursor-pointer items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[10px] font-black text-white shadow-sm transition hover:brightness-110 active:scale-95"
              >
                <Flame className="h-3 w-3" />
                ULT P2: {p2Ult.shortLabel}
              </button>
            </div>
          </section>

          <section className="flex flex-col gap-1.5 rounded-xl border border-slate-700/60 bg-slate-900/85 p-2">
            <span className="text-[10px] font-bold tracking-wide text-slate-300">
              Simulator Jurus &amp; Koreografi
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onHeal('p1')}
                className="flex cursor-pointer items-center justify-center gap-1 rounded-lg bg-emerald-500 px-2 py-1.5 text-[10px] font-extrabold whitespace-nowrap text-emerald-950 transition hover:brightness-110 active:scale-95"
              >
                <Heart className="h-3 w-3" />
                +250 HP P1
              </button>
              <button
                type="button"
                onClick={() => onHeal('p2')}
                className="flex cursor-pointer items-center justify-center gap-1 rounded-lg bg-emerald-500 px-2 py-1.5 text-[10px] font-extrabold whitespace-nowrap text-emerald-950 transition hover:brightness-110 active:scale-95"
              >
                <Heart className="h-3 w-3" />
                +250 HP P2
              </button>
              <button
                type="button"
                onClick={() => {
                  onPowerUp('p1');
                  onClose();
                }}
                className="flex cursor-pointer items-center justify-center gap-1 rounded-lg bg-amber-400 px-2 py-1.5 text-[10px] font-extrabold whitespace-nowrap text-slate-950 transition hover:brightness-110 active:scale-95"
              >
                <Zap className="h-3 w-3" />
                Transformasi P1
              </button>
              <button
                type="button"
                onClick={() => {
                  onPowerUp('p2');
                  onClose();
                }}
                className="flex cursor-pointer items-center justify-center gap-1 rounded-lg bg-sky-400 px-2 py-1.5 text-[10px] font-extrabold whitespace-nowrap text-slate-950 transition hover:brightness-110 active:scale-95"
              >
                <Zap className="h-3 w-3" />
                Transformasi P2
              </button>
              <button
                type="button"
                onClick={() => {
                  onRush('p1');
                  onClose();
                }}
                className="cursor-pointer rounded-lg bg-orange-500 px-2 py-1.5 text-[10px] font-extrabold whitespace-nowrap text-white transition hover:brightness-110 active:scale-95"
              >
                Rush P1
              </button>
              <button
                type="button"
                onClick={() => {
                  onRush('p2');
                  onClose();
                }}
                className="cursor-pointer rounded-lg bg-indigo-500 px-2 py-1.5 text-[10px] font-extrabold whitespace-nowrap text-white transition hover:brightness-110 active:scale-95"
              >
                Rush P2
              </button>
              <button
                type="button"
                onClick={() => {
                  onVanish('p1');
                  onClose();
                }}
                className="flex cursor-pointer items-center justify-center gap-1 rounded-lg border border-slate-600 bg-slate-800 px-2 py-1.5 text-[10px] font-extrabold whitespace-nowrap text-slate-100 transition hover:border-amber-300 active:scale-95"
              >
                <Sparkles className="h-3 w-3" />
                Vanish P1
              </button>
              <button
                type="button"
                onClick={() => {
                  onVanish('p2');
                  onClose();
                }}
                className="flex cursor-pointer items-center justify-center gap-1 rounded-lg border border-slate-600 bg-slate-800 px-2 py-1.5 text-[10px] font-extrabold whitespace-nowrap text-slate-100 transition hover:border-sky-300 active:scale-95"
              >
                <Sparkles className="h-3 w-3" />
                Vanish P2
              </button>
              <button
                type="button"
                onClick={() => {
                  onBarrage('p1');
                  onClose();
                }}
                className="cursor-pointer rounded-lg border border-amber-500/50 bg-amber-950/75 px-2 py-1.5 text-[10px] font-extrabold whitespace-nowrap text-amber-200 transition hover:bg-amber-900/80 active:scale-95"
              >
                Ki Barrage P1
              </button>
              <button
                type="button"
                onClick={() => {
                  onBarrage('p2');
                  onClose();
                }}
                className="cursor-pointer rounded-lg border border-sky-500/50 bg-sky-950/75 px-2 py-1.5 text-[10px] font-extrabold whitespace-nowrap text-sky-200 transition hover:bg-sky-900/80 active:scale-95"
              >
                Ki Barrage P2
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                onSpawnOrb();
                onClose();
              }}
              className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-emerald-400/50 bg-emerald-950/75 px-2 py-1.5 text-[10.5px] font-extrabold whitespace-nowrap text-emerald-200 transition hover:bg-emerald-900/80 active:scale-95"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Jatuhkan Orb Bonus (Senzu / Rage)
            </button>

            <button
              type="button"
              onClick={() => {
                onFlurry();
                onClose();
              }}
              className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-violet-500 px-2 py-1.5 text-[10.5px] font-extrabold whitespace-nowrap text-white transition hover:brightness-110 active:scale-95"
            >
              <Swords className="h-3.5 w-3.5" />
              Clash Flurry Udara
            </button>

            <button
              type="button"
              onClick={() => {
                onBeamClash();
                onClose();
              }}
              className="font-anime flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-amber-400 px-2 py-2 text-sm font-black whitespace-nowrap text-slate-950 shadow-md transition hover:bg-amber-300 active:scale-95"
            >
              <Flame className="h-4 w-4" />
              BEAM CLASH!
            </button>

            {/* Boss Raid Co-op System */}
            <div className="mt-2 rounded-xl border border-rose-500/40 bg-gradient-to-br from-rose-950/60 via-slate-900 to-purple-950/60 p-2.5">
              <div className="flex items-center justify-between pb-1.5">
                <div className="flex items-center gap-1.5">
                  <Skull className="h-4 w-4 text-rose-400" />
                  <span className="font-anime text-xs font-black tracking-wide text-rose-200">
                    MODE BOSS RAID CO-OP
                  </span>
                </div>
                {hud.bossRaid?.active && (
                  <span className="animate-pulse rounded bg-rose-600 px-1.5 py-0.5 text-[9px] font-black text-white">
                    PHASE {hud.bossRaid.phase}
                  </span>
                )}
              </div>

              {hud.bossRaid?.active ? (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between text-[10px] font-bold text-slate-300">
                    <span>{hud.bossRaid.name} ({hud.bossRaid.title})</span>
                    <span className="tabular-nums font-mono text-rose-300 font-extrabold">
                      {hud.bossRaid.hp} / {hud.bossRaid.maxHp} HP
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full bg-gradient-to-r from-amber-400 via-rose-500 to-purple-500 transition-all duration-200"
                      style={{
                        width: `${Math.max(0, Math.min(100, (hud.bossRaid.hp / hud.bossRaid.maxHp) * 100))}%`,
                      }}
                    />
                  </div>
                  {hud.bossRaid.topRaiders?.[0] && (
                    <div className="text-[9.5px] text-amber-200 font-semibold">
                      👑 Top Raider: <span className="font-bold">{hud.bossRaid.topRaiders[0].name}</span> ({hud.bossRaid.topRaiders[0].damage.toLocaleString()} DMG)
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => onAttackBossRaid?.('Host', 250)}
                      className="cursor-pointer rounded-lg bg-rose-500 px-2 py-1.5 text-[10px] font-black text-white transition hover:bg-rose-400 active:scale-95"
                    >
                      💥 Serang (+250 DMG)
                    </button>
                    <button
                      type="button"
                      onClick={() => onAttackBossRaid?.('Mega Fan', 1000)}
                      className="cursor-pointer rounded-lg bg-purple-600 px-2 py-1.5 text-[10px] font-black text-white transition hover:bg-purple-500 active:scale-95"
                    >
                      ⚡ Co-op Ult (+1000 DMG)
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onStopBossRaid?.();
                      onClose();
                    }}
                    className="mt-1 cursor-pointer rounded-lg border border-slate-700 bg-slate-800/80 px-2 py-1 text-[10px] font-bold text-slate-300 transition hover:bg-slate-700"
                  >
                    Hentikan Boss Raid
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <p className="text-[9.5px] leading-tight text-slate-300">
                    Panggil monster raksasa Voidrax ke panggung! Seluruh chat penonton live otomatis bekerja sama menyerang boss hingga musnah.
                  </p>
                  <div className="grid grid-cols-3 gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        onStartBossRaid?.(3000);
                        onClose();
                      }}
                      className="cursor-pointer rounded-lg border border-amber-400/50 bg-amber-950/60 px-1.5 py-1.5 text-center text-[10px] font-bold text-amber-200 transition hover:bg-amber-900 active:scale-95"
                    >
                      Normal (3K HP)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onStartBossRaid?.(6000);
                        onClose();
                      }}
                      className="cursor-pointer rounded-lg border border-rose-500/50 bg-rose-950/60 px-1.5 py-1.5 text-center text-[10px] font-bold text-rose-200 transition hover:bg-rose-900 active:scale-95"
                    >
                      Hard (6K HP)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onStartBossRaid?.(10000);
                        onClose();
                      }}
                      className="cursor-pointer rounded-lg border border-purple-500/50 bg-purple-950/60 px-1.5 py-1.5 text-center text-[10px] font-bold text-purple-200 transition hover:bg-purple-900 active:scale-95"
                    >
                      Epic (10K HP)
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onStartBossRaid?.();
                      onClose();
                    }}
                    className="font-anime flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-rose-600 to-purple-600 px-2 py-2 text-xs font-black text-white shadow-md transition hover:brightness-110 active:scale-95"
                  >
                    <Skull className="h-4 w-4" />
                    PANGGIL BOSS RAID VOIDRAX
                  </button>
                </div>
              )}
            </div>
          </section>
        </>
      )}

      {/* TAB 2: LIVE */}
      {tab === 'live' && (
        <>
          {/* Direct TikTok Live PC Connector */}
          <section className="flex flex-col gap-1.5 rounded-xl border border-amber-400/35 bg-slate-900/90 p-2">
            <div className="flex items-center justify-between text-[10px] font-bold tracking-wide text-amber-300">
              <span className="flex items-center gap-1.5">
                <Video className="h-3 w-3 text-amber-300" />
                TikTok Live (@Username)
              </span>
              <span className="flex items-center gap-1 text-[9px] font-black text-slate-200">
                <span
                  className={`h-2 w-2 rounded-full ${
                    tiktokStatus.status === 'connected'
                      ? 'bg-emerald-400'
                      : tiktokStatus.status === 'connecting'
                        ? 'bg-amber-400'
                        : tiktokStatus.status === 'error'
                          ? 'bg-rose-500'
                          : 'bg-slate-500'
                  }`}
                />
                {tiktokStatus.status === 'connected'
                  ? `LIVE (${tiktokStatus.viewerCount})`
                  : tiktokStatus.status === 'connecting'
                    ? 'MENYAMBUNG'
                    : tiktokStatus.status === 'error'
                      ? 'ERROR'
                      : 'STANDBY'}
              </span>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (tiktokStatus.status === 'connected' || tiktokStatus.status === 'connecting') {
                  onDisconnectTiktok();
                } else if (tiktokHandle.trim()) {
                  onConnectTiktok(tiktokHandle);
                }
              }}
              className="flex gap-1.5"
            >
              <input
                aria-label="Username TikTok Live"
                type="text"
                value={tiktokHandle}
                onChange={(e) => onTiktokHandleChange(e.target.value)}
                placeholder="@username_tiktok"
                className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-[#05080d] px-2 py-1.5 text-[10.5px] font-semibold text-white outline-none focus:border-amber-300"
              />
              <button
                type="submit"
                disabled={
                  tiktokStatus.status !== 'connected' &&
                  tiktokStatus.status !== 'connecting' &&
                  !tiktokHandle.trim()
                }
                className={`shrink-0 cursor-pointer rounded-lg px-2.5 py-1.5 text-[10px] font-black whitespace-nowrap transition disabled:cursor-not-allowed disabled:opacity-45 ${
                  tiktokStatus.status === 'connected' || tiktokStatus.status === 'connecting'
                    ? 'border border-rose-500/60 bg-rose-950 text-rose-200 hover:bg-rose-900'
                    : 'bg-amber-400 text-slate-950 hover:brightness-110'
                }`}
              >
                {tiktokStatus.status === 'connected' || tiktokStatus.status === 'connecting'
                  ? 'Putus'
                  : 'Hubungkan'}
              </button>
            </form>
            {tiktokStatus.error && (
              <div className="rounded-md border border-rose-500/40 bg-rose-950/60 px-2 py-1 text-[9px] font-semibold text-rose-200">
                {tiktokStatus.error}
              </div>
            )}
            <button
              type="button"
              onClick={handleCopyLiveUrl}
              className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-800/75 px-2 py-1 text-[10px] font-bold text-sky-300 transition hover:border-sky-400 hover:bg-slate-800"
            >
              {copiedLiveUrl ? (
                <>
                  <Check className="h-3 w-3 text-emerald-400" />
                  URL TikTok Live Studio Disalin!
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  Salin URL Browser Source (Win11)
                </>
              )}
            </button>
          </section>

          <section className="flex flex-col gap-1.5 rounded-xl border border-slate-700/60 bg-slate-900/85 p-2">
            <div className="flex items-center justify-between text-[10px] font-bold tracking-wide text-slate-300">
              <span className="flex items-center gap-1.5">
                <Radio className="h-3 w-3 text-slate-400" />
                WebSocket Lokal / TikFinity
              </span>
              <span className="flex items-center gap-1 text-[9px] font-black">
                <span
                  className={`h-2 w-2 rounded-full ${
                    wsStatus === 'online'
                      ? 'bg-emerald-400'
                      : wsStatus === 'connecting'
                        ? 'bg-amber-400'
                        : 'bg-rose-500'
                  }`}
                />
                {wsStatus === 'online'
                  ? 'ONLINE'
                  : wsStatus === 'connecting'
                    ? 'CONNECTING'
                    : 'OFFLINE'}
              </span>
            </div>
            <div className="flex gap-1.5">
              <input
                aria-label="URL WebSocket Bridge"
                type="text"
                value={wsUrl}
                onChange={(e) => onWsUrlChange(e.target.value)}
                placeholder="ws://localhost:3000/ws"
                className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-[#05080d] px-2 py-1.5 text-[10.5px] font-semibold text-white outline-none focus:border-amber-300"
              />
              <button
                type="button"
                onClick={onToggleWs}
                className="shrink-0 cursor-pointer rounded-lg border border-slate-500 bg-slate-800 px-2 py-1.5 text-[10px] font-extrabold whitespace-nowrap text-slate-100 transition hover:border-amber-300"
              >
                {wsStatus === 'online' ? 'Putus' : 'Connect'}
              </button>
            </div>
          </section>

          {/* TikTok Live Chat Simulator */}
          <section className="flex flex-col gap-1.5 rounded-xl border border-slate-700/60 bg-slate-900/85 p-2">
            <span className="flex items-center gap-1.5 text-[10px] font-bold text-sky-300">
              <MessageSquare className="h-3 w-3" />
              Simulator Chat Penonton (Tanpa Simbol)
            </span>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!chatText.trim()) return;
                onSimulateChat(chatUser.trim() || 'Penonton', chatText.trim());
                setChatText('');
              }}
              className="flex gap-1"
            >
              <input
                aria-label="Nama pengirim chat"
                type="text"
                maxLength={12}
                value={chatUser}
                onChange={(e) => setChatUser(e.target.value)}
                placeholder="User"
                className="w-[68px] shrink-0 rounded-md border border-slate-700 bg-[#05080d] px-1.5 py-1 text-[10px] font-bold text-white outline-none focus:border-amber-300"
              />
              <input
                aria-label="Pesan chat penonton"
                type="text"
                maxLength={36}
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Ketik ikut, gas, marah, 1, 2..."
                className="min-w-0 flex-1 rounded-md border border-slate-700 bg-[#05080d] px-1.5 py-1 text-[10px] font-semibold text-white outline-none focus:border-amber-300"
              />
              <button
                type="submit"
                aria-label="Kirim chat simulasi"
                className="flex shrink-0 cursor-pointer items-center justify-center rounded-md bg-amber-400 px-2 text-slate-950 transition hover:brightness-110"
              >
                <Send className="h-3 w-3" />
              </button>
            </form>
            <div className="flex flex-wrap gap-1">
              {['ikut', '1', '2', 'gas', 'hajar', 'marah 1', 'tembak', 'heal', 'ult', 'adu'].map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => onSimulateChat(chatUser.trim() || 'Penonton', cmd)}
                  className="cursor-pointer rounded border border-slate-600 bg-slate-800 px-1.5 py-0.5 text-[9px] font-bold text-slate-100 transition hover:border-amber-300 hover:text-amber-200"
                >
                  {cmd}
                </button>
              ))}
            </div>
          </section>

          {/* Like Goal */}
          <section className="flex flex-col gap-1.5 rounded-xl border border-slate-700/60 bg-slate-900/85 p-2">
            <div className="flex items-center justify-between text-[10px] font-bold text-slate-200">
              <span>Like Goal Bonus</span>
              <span className="tabular-nums text-rose-300">
                {hud.likeGoal.current}/{hud.likeGoal.target}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full bg-rose-500 transition-[width] duration-150"
                style={{ width: `${likePct}%` }}
              />
            </div>
            <div className="grid grid-cols-3 gap-1">
              {[10, 50, 100].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => onSendLike(amt)}
                  className="cursor-pointer rounded-lg border border-rose-500/40 bg-rose-950/70 px-1.5 py-1 text-[10px] font-extrabold text-rose-200 transition hover:bg-rose-900/80"
                >
                  +{amt} Like
                </button>
              ))}
            </div>
          </section>

          {/* Team Vote */}
          <section className="flex flex-col gap-1.5 rounded-xl border border-slate-700/60 bg-slate-900/85 p-2">
            <div className="flex items-center justify-between text-[10px] font-bold text-slate-200">
              <span>Vote Kubu (ketik 1 / 2)</span>
              <button
                type="button"
                onClick={onResetVotes}
                className="cursor-pointer text-[9.5px] font-bold text-slate-400 hover:text-amber-300"
              >
                Reset Vote
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onCastVote('p1')}
                className="cursor-pointer rounded-lg bg-orange-500 px-2 py-1.5 text-[10px] font-black text-white transition hover:brightness-110"
              >
                Vote P1 ({hud.votes.p1})
              </button>
              <button
                type="button"
                onClick={() => onCastVote('p2')}
                className="cursor-pointer rounded-lg bg-sky-500 px-2 py-1.5 text-[10px] font-black text-slate-950 transition hover:brightness-110"
              >
                Vote P2 ({hud.votes.p2})
              </button>
            </div>
          </section>

          {/* Top Gifter Spotlight Test */}
          <section className="flex flex-col gap-1.5 rounded-xl border border-slate-700/60 bg-slate-900/85 p-2">
            <span className="flex items-center gap-1 text-[10px] font-bold text-amber-300">
              <Crown className="h-3 w-3" />
              Sorotan Top Gifter
            </span>
            <button
              type="button"
              onClick={() => {
                onSimulateTopGifter('SultanKI', 500);
                onClose();
              }}
              className="cursor-pointer rounded-lg bg-amber-400 px-2 py-1.5 text-[10px] font-black text-slate-950 transition hover:bg-amber-300"
            >
              Test Top Gifter Masuk (+500 koin)
            </button>
          </section>

          {/* Gift Mapping Editor & Simulator */}
          <section className="flex flex-col gap-1.5 rounded-xl border border-slate-700/60 bg-slate-900/85 p-2">
            <span className="text-[10px] font-bold text-slate-200">
              Pemetaan Gift → Jurus
            </span>
            <div className="flex flex-wrap gap-1">
              {settings.giftMappings.map((rule) => (
                <button
                  key={`sim-${rule.id}`}
                  type="button"
                  onClick={() => {
                    onSimulateGift(rule.giftName, 'Viewer', rule.coins);
                    if (
                      rule.action === 'ultimate' ||
                      rule.action === 'clash' ||
                      rule.action === 'flurry'
                    ) {
                      onClose();
                    }
                  }}
                  className="cursor-pointer rounded-md border border-slate-600 bg-slate-800 px-1.5 py-0.5 text-[9.5px] font-bold text-slate-100 hover:border-amber-300 hover:text-amber-200"
                >
                  {rule.label}
                </button>
              ))}
            </div>

            <div className="flex max-h-[140px] flex-col gap-1 overflow-y-auto pr-0.5">
              {settings.giftMappings.map((rule) => (
                <div
                  key={rule.id}
                  className="flex items-center gap-1 rounded-lg border border-slate-700/70 bg-[#070d16] p-1"
                >
                  <span className="w-[58px] truncate text-[9.5px] font-bold text-slate-200" title={rule.giftName}>
                    {rule.label}
                  </span>
                  <select
                    aria-label={`Jurus untuk ${rule.label}`}
                    value={rule.action}
                    onChange={(e) =>
                      handleUpdateMapping(rule.id, {
                        action: e.target.value as GiftActionKey,
                      })
                    }
                    className="min-w-0 flex-1 rounded bg-slate-800 px-1 py-0.5 text-[9.5px] font-bold text-amber-200 outline-none"
                  >
                    {GIFT_ACTION_OPTIONS.map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <input
                    aria-label={`Koin untuk ${rule.label}`}
                    type="number"
                    min={1}
                    max={99999}
                    value={rule.coins}
                    onChange={(e) =>
                      handleUpdateMapping(rule.id, {
                        coins: Math.max(1, Math.round(Number(e.target.value) || 1)),
                      })
                    }
                    className="tabular-nums w-11 rounded bg-slate-800 px-1 py-0.5 text-right text-[9.5px] font-bold text-white outline-none"
                  />
                  <button
                    type="button"
                    aria-label={`Hapus ${rule.label}`}
                    onClick={() => handleDeleteMapping(rule.id)}
                    className="cursor-pointer rounded p-0.5 text-slate-400 hover:bg-rose-950 hover:text-rose-300"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddMapping} className="flex gap-1 pt-0.5">
              <input
                aria-label="Nama gift baru"
                type="text"
                value={newGiftName}
                onChange={(e) => setNewGiftName(e.target.value)}
                placeholder="Gift..."
                className="min-w-0 flex-1 rounded-md border border-slate-700 bg-[#05080d] px-1.5 py-1 text-[10px] text-white outline-none focus:border-amber-300"
              />
              <select
                aria-label="Aksi gift baru"
                value={newGiftAction}
                onChange={(e) => setNewGiftAction(e.target.value as GiftActionKey)}
                className="w-[92px] rounded-md border border-slate-700 bg-slate-800 px-1 py-1 text-[9.5px] font-bold text-white outline-none"
              >
                {GIFT_ACTION_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <input
                aria-label="Koin gift baru"
                type="number"
                min={1}
                value={newGiftCoins}
                onChange={(e) => setNewGiftCoins(e.target.value)}
                className="tabular-nums w-10 rounded-md border border-slate-700 bg-[#05080d] px-1 py-1 text-center text-[9.5px] text-white outline-none"
              />
              <button
                type="submit"
                aria-label="Tambah mapping gift"
                className="flex cursor-pointer items-center justify-center rounded-md bg-sky-400 px-1.5 text-slate-950 hover:brightness-110"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </form>
          </section>
        </>
      )}

      {/* TAB 3: TAMPILAN */}
      {tab === 'tampilan' && (
        <>
          <section className="flex flex-col gap-1.5 rounded-xl border border-slate-700/60 bg-slate-900/85 p-2">
            <span className="text-[10px] font-bold text-slate-200">
              Preset Konfigurasi Live
            </span>
            <div className="flex flex-col gap-1">
              {STUDIO_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onApplyPreset(preset.id)}
                  className={`cursor-pointer rounded-lg border px-2 py-1.5 text-left transition ${
                    settings.activePresetId === preset.id
                      ? 'border-amber-300 bg-amber-500/20 text-amber-100'
                      : 'border-slate-700 bg-slate-800/80 text-slate-200 hover:border-slate-500'
                  }`}
                >
                  <div className="text-[10.5px] font-black">{preset.name}</div>
                  <div className="text-[9px] text-slate-400">{preset.description}</div>
                </button>
              ))}
            </div>
          </section>

          <section className="flex flex-col gap-1.5 rounded-xl border border-slate-700/60 bg-slate-900/85 p-2">
            <span className="text-[10px] font-bold text-slate-200">
              Arena Pertarungan ({ARENA_META[hud.arenaTheme].name})
            </span>
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => onUpdateSettings({ arenaMode: 'auto' })}
                className={`col-span-2 cursor-pointer rounded-lg border px-2 py-1.5 text-[10px] font-extrabold transition ${
                  settings.arenaMode === 'auto'
                    ? 'border-amber-300 bg-amber-400 text-slate-950'
                    : 'border-slate-700 bg-slate-800 text-slate-200 hover:border-slate-500'
                }`}
              >
                Otomatis (Ganti Tiap Ronde)
              </button>
              {ALL_ARENA_THEMES.map((themeKey) => (
                <button
                  key={themeKey}
                  type="button"
                  onClick={() => onUpdateSettings({ arenaMode: themeKey as ArenaSelectionMode })}
                  className={`cursor-pointer rounded-lg border px-1.5 py-1.5 text-[9.5px] font-extrabold transition ${
                    settings.arenaMode === themeKey
                      ? 'border-sky-300 bg-sky-400 text-slate-950'
                      : 'border-slate-700 bg-slate-800 text-slate-200 hover:border-slate-500'
                  }`}
                >
                  {ARENA_META[themeKey].name}
                </button>
              ))}
            </div>
          </section>

          <section className="flex flex-col gap-1.5 rounded-xl border border-slate-700/60 bg-slate-900/85 p-2">
            <span className="text-[10px] font-bold text-slate-200">
              Latar Mode Studio (OBS / TikTok Live)
            </span>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'normal', label: 'Arena Penuh' },
                  { id: 'chroma', label: 'Chroma Hijau' },
                  { id: 'transparent', label: 'Transparan' },
                ] as Array<{ id: BackgroundMode; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateSettings({ backgroundMode: opt.id })}
                  className={`cursor-pointer rounded-lg border px-1.5 py-1.5 text-[9.5px] font-extrabold transition ${
                    settings.backgroundMode === opt.id
                      ? 'border-amber-300 bg-amber-400 text-slate-950'
                      : 'border-slate-700 bg-slate-800 text-slate-200 hover:border-slate-500'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </section>

          <section className="flex flex-col gap-1.5 rounded-xl border border-slate-700/60 bg-slate-900/85 p-2">
            <span className="text-[10px] font-bold text-slate-200">
              Target Frame Rate (Kestabilan PC)
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {([60, 30] as FpsTarget[]).map((fps) => (
                <button
                  key={fps}
                  type="button"
                  onClick={() => onUpdateSettings({ fpsTarget: fps })}
                  className={`cursor-pointer rounded-lg border px-2 py-1.5 text-[10.5px] font-black transition ${
                    settings.fpsTarget === fps
                      ? 'border-emerald-300 bg-emerald-400 text-emerald-950'
                      : 'border-slate-700 bg-slate-800 text-slate-200 hover:border-slate-500'
                  }`}
                >
                  {fps} FPS {fps === 30 ? '(Ringan)' : '(Halus)'}
                </button>
              ))}
            </div>
          </section>

          <section className="flex flex-col gap-1.5 rounded-xl border border-slate-700/60 bg-slate-900/85 p-2">
            <span className="text-[10px] font-bold text-slate-200">
              Nama Default &amp; Target Like
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              <label className="flex flex-col gap-0.5 text-[9.5px] font-bold text-slate-400">
                P1 Default
                <input
                  type="text"
                  maxLength={12}
                  value={settings.defaultP1Name}
                  onChange={(e) => onUpdateSettings({ defaultP1Name: e.target.value })}
                  className="rounded-md border border-slate-700 bg-[#05080d] px-1.5 py-1 text-[10.5px] font-bold text-white outline-none focus:border-amber-300"
                />
              </label>
              <label className="flex flex-col gap-0.5 text-[9.5px] font-bold text-slate-400">
                P2 Default
                <input
                  type="text"
                  maxLength={12}
                  value={settings.defaultP2Name}
                  onChange={(e) => onUpdateSettings({ defaultP2Name: e.target.value })}
                  className="rounded-md border border-slate-700 bg-[#05080d] px-1.5 py-1 text-[10.5px] font-bold text-white outline-none focus:border-amber-300"
                />
              </label>
            </div>
            <label className="flex items-center justify-between gap-2 text-[10px] font-bold text-slate-300">
              Target Like Goal
              <input
                type="number"
                min={10}
                max={10000}
                step={10}
                value={settings.likeGoalTarget}
                onChange={(e) =>
                  onUpdateSettings({
                    likeGoalTarget: Math.max(10, Math.round(Number(e.target.value) || 100)),
                  })
                }
                className="tabular-nums w-20 rounded-md border border-slate-700 bg-[#05080d] px-2 py-1 text-right text-[10.5px] font-bold text-white outline-none focus:border-amber-300"
              />
            </label>
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <span className="text-[10px] font-bold text-slate-300">
                Tampilkan Feed Chat Live
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={settings.showChatFeed}
                onClick={() => onUpdateSettings({ showChatFeed: !settings.showChatFeed })}
                className={`cursor-pointer rounded-md border px-2 py-0.5 text-[9.5px] font-black transition ${
                  settings.showChatFeed
                    ? 'border-emerald-300 bg-emerald-400 text-emerald-950'
                    : 'border-slate-600 bg-slate-800 text-slate-300'
                }`}
              >
                {settings.showChatFeed ? 'AKTIF' : 'MATI'}
              </button>
            </div>
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <span className="text-[10px] font-bold text-slate-300">
                Musik BGM Anime Adaptif
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={settings.bgmEnabled}
                onClick={() => onUpdateSettings({ bgmEnabled: !settings.bgmEnabled })}
                className={`cursor-pointer rounded-md border px-2 py-0.5 text-[9.5px] font-black transition ${
                  settings.bgmEnabled
                    ? 'border-emerald-300 bg-emerald-400 text-emerald-950'
                    : 'border-slate-600 bg-slate-800 text-slate-300'
                }`}
              >
                {settings.bgmEnabled ? 'AKTIF' : 'MATI'}
              </button>
            </div>
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <span className="text-[10px] font-bold text-slate-300">
                Suara Announcer Anime &amp; Jurus
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={settings.announcerEnabled}
                onClick={() =>
                  onUpdateSettings({ announcerEnabled: !settings.announcerEnabled })
                }
                className={`cursor-pointer rounded-md border px-2 py-0.5 text-[9.5px] font-black transition ${
                  settings.announcerEnabled
                    ? 'border-emerald-300 bg-emerald-400 text-emerald-950'
                    : 'border-slate-600 bg-slate-800 text-slate-300'
                }`}
              >
                {settings.announcerEnabled ? 'AKTIF' : 'MATI'}
              </button>
            </div>
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <span className="text-[10px] font-bold text-slate-300">
                Boss Raid Otomatis (Tiap 3 Ronde)
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={settings.autoBossRaid}
                onClick={() =>
                  onUpdateSettings({ autoBossRaid: !settings.autoBossRaid })
                }
                className={`cursor-pointer rounded-md border px-2 py-0.5 text-[9.5px] font-black transition ${
                  settings.autoBossRaid
                    ? 'border-emerald-300 bg-emerald-400 text-emerald-950'
                    : 'border-slate-600 bg-slate-800 text-slate-300'
                }`}
              >
                {settings.autoBossRaid ? 'AKTIF' : 'MATI'}
              </button>
            </div>
          </section>

          <button
            type="button"
            onClick={onClearSavedData}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-rose-500/50 bg-rose-950/60 px-2 py-1.5 text-[10px] font-extrabold text-rose-200 transition hover:bg-rose-900/70"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Reset Data Tersimpan
          </button>
        </>
      )}

      {/* Persistent Footer Actions */}
      <div className="grid grid-cols-2 gap-1.5 border-t border-slate-700/70 pt-1.5">
        <button
          type="button"
          onClick={onToggleLiveMode}
          className="flex cursor-pointer items-center justify-center gap-1 rounded-lg bg-amber-300 px-2 py-1.5 text-[10.5px] font-extrabold whitespace-nowrap text-slate-950 transition hover:brightness-105 active:scale-95"
        >
          <Video className="h-3.5 w-3.5" />
          Mode Live
        </button>
        <button
          type="button"
          onClick={onReset}
          className="flex cursor-pointer items-center justify-center gap-1 rounded-lg border border-slate-600 bg-slate-800 px-2 py-1.5 text-[10.5px] font-extrabold whitespace-nowrap text-slate-100 transition hover:border-amber-300 active:scale-95"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>
    </aside>
  );
}
