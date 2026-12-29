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
  RefreshCw,
  RotateCcw,
  Send,
  Skull,
  Sparkles,
  Swords,
  Trash2,
  Trophy,
  UserPlus,
  Video,
  X,
  Zap,
} from 'lucide-react';
import {
  ALL_ARENA_THEMES,
  ARENA_META,
  BOSS_INTERVAL_OPTIONS,
  FIGHTER_HP_OPTIONS,
  GIFT_ACTION_OPTIONS,
  STUDIO_PRESETS,
  STYLE_DISPLAY_NAMES,
  ULTIMATE_MOVES,
  formatTournamentRoundLabel,
} from '../game/rules';
import {
  ArenaEventType,
  ArenaSelectionMode,
  BackgroundMode,
  FighterSide,
  FpsTarget,
  GiftActionKey,
  GiftMappingRule,
  HudSnapshot,
  MatchMode,
  StudioSettings,
  TournamentSize,
  FighterStyleKey,
} from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';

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
  onClearCache?: () => void;
  onCycleStyle: (side: FighterSide) => void;
  onJoinViewer: (name?: string) => void;
  onHeal: (side: FighterSide) => void;
  onTriggerAssist?: (side: FighterSide) => void;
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
  onSimulateReturningViewer?: (name: string) => void;
  onSimulateChat: (user: string, text: string) => void;
  onSpawnOrb: () => void;
  onTriggerArenaEvent?: (type?: ArenaEventType) => void;
  onStartBossRaid?: (hp?: number) => void;
  onStopBossRaid?: () => void;
  onAttackBossRaid?: (attacker: string, damage: number) => void;
  onStartTournament?: (size: TournamentSize) => void;
  onStopTournament?: () => void;
  onSetMatchMode?: (mode: MatchMode) => void;
  onTriggerTagSwap?: (side: FighterSide) => void;
  onTriggerElementalSpell?: (side: FighterSide, style: FighterStyleKey) => void;
  onChallengeViewer?: (challenger: string, target: string, element?: FighterStyleKey) => void;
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
  onClearCache,
  onCycleStyle,
  onJoinViewer,
  onHeal,
  onTriggerAssist,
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
  onSimulateReturningViewer,
  onSimulateChat,
  onSpawnOrb,
  onTriggerArenaEvent,
  onStartBossRaid,
  onStopBossRaid,
  onAttackBossRaid,
  onStartTournament,
  onStopTournament,
  onSetMatchMode,
  onTriggerTagSwap,
  onTriggerElementalSpell,
  onChallengeViewer,
  onToggleLiveMode,
  onReset,
}: ControlDrawerProps) {
  const [tab, setTab] = useState<DrawerTab>('aksi');
  const [joinName, setJoinName] = useState('');
  const [chatUser, setChatUser] = useState('Rizky');
  const [chatText, setChatText] = useState('');
  const [simSide, setSimSide] = useState<'auto' | FighterSide>('auto');
  const [tourneySize, setTourneySize] = useState<TournamentSize>(
    settings.autoPilotTournamentSize || 4,
  );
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
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(url);
      } else {
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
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
      className="drawer-scroll absolute top-[max(2.75rem,calc(env(safe-area-inset-top)+2.25rem))] right-2.5 z-40 flex max-h-[calc(100%-68px-env(safe-area-inset-top)-env(safe-area-inset-bottom))] w-[min(308px,calc(100%-20px))] flex-col gap-2 overflow-y-auto rounded-2xl border border-slate-500/45 bg-[#0b121c]/98 p-2.5 shadow-2xl"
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

          {/* Mode Pertarungan: 1v1 Duel / Survival / 2v2 Tag */}
          <section className="flex flex-col gap-1.5 rounded-xl border border-cyan-400/35 bg-slate-900/90 p-2">
            <div className="flex items-center justify-between">
              <span className="font-anime text-[10.5px] font-black tracking-wide text-cyan-200">
                MODE PERTARUNGAN
              </span>
              {hud.matchMode === 'survival' && hud.survival?.active && (
                <span className="tabular-nums rounded bg-emerald-500/20 px-1.5 py-0.5 text-[8.5px] font-black text-emerald-300">
                  Wave {hud.survival.wave} · Best {hud.survival.bestWave}
                </span>
              )}
              {hud.matchMode === 'tag2v2' && (
                <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-[8.5px] font-black text-cyan-300">
                  2v2 AKTIF
                </span>
              )}
            </div>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: '1v1', label: '1v1 Duel' },
                  { id: 'survival', label: 'Survival' },
                  { id: 'tag2v2', label: '2v2 Tag' },
                ] as Array<{ id: MatchMode; label: string }>
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSetMatchMode?.(m.id)}
                  className={`cursor-pointer rounded-lg border px-1.5 py-1.5 text-[9.5px] font-black whitespace-nowrap transition ${
                    hud.matchMode === m.id
                      ? 'border-cyan-300 bg-cyan-400 text-slate-950'
                      : 'border-slate-700 bg-slate-800 text-slate-200 hover:border-slate-500'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            {hud.matchMode === 'tag2v2' && hud.tagTeam?.active && (
              <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                <button
                  type="button"
                  disabled={hud.tagTeam.p1Partner.ko}
                  onClick={() => onTriggerTagSwap?.('p1')}
                  className="cursor-pointer truncate rounded-lg border border-amber-400/50 bg-amber-950/60 px-2 py-1 text-[9.5px] font-black text-amber-200 transition hover:bg-amber-900/70 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Tukar P1 ({hud.tagTeam.p1Partner.name})
                </button>
                <button
                  type="button"
                  disabled={hud.tagTeam.p2Partner.ko}
                  onClick={() => onTriggerTagSwap?.('p2')}
                  className="cursor-pointer truncate rounded-lg border border-sky-400/50 bg-sky-950/60 px-2 py-1 text-[9.5px] font-black text-sky-200 transition hover:bg-sky-900/70 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Tukar P2 ({hud.tagTeam.p2Partner.name})
                </button>
              </div>
            )}
          </section>

          {/* Mini Tournament Chat Bracket (4 / 8 players) */}
          <section className="rounded-xl border border-amber-400/40 bg-gradient-to-br from-amber-950/45 via-slate-900 to-slate-900 p-2">
            <div className="flex items-center justify-between pb-1.5">
              <div className="flex items-center gap-1.5">
                <Trophy className="h-3.5 w-3.5 text-amber-300" />
                <span className="font-anime text-[11px] font-black tracking-wide text-amber-200">
                  MODE TURNAMEN CHAT
                </span>
              </div>
              {hud.tournament?.active && (
                <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[8.5px] font-black text-slate-950">
                  {formatTournamentRoundLabel(hud.tournament.round, hud.tournament.maxRounds)}
                </span>
              )}
            </div>
            {hud.tournament?.active ? (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-[10px] font-bold text-slate-200">
                  <span className="truncate">
                    Match {hud.tournament.matchIndex + 1}/{hud.tournament.matches.length}:{' '}
                    <span className="text-amber-300">{hud.p1Name}</span> vs{' '}
                    <span className="text-sky-300">{hud.p2Name}</span>
                  </span>
                  <span className="tabular-nums shrink-0 text-[9px] text-slate-400">
                    {hud.tournament.size}P
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onStopTournament?.()}
                  className="cursor-pointer rounded-lg border border-slate-600 bg-slate-800 px-2 py-1 text-[10px] font-black text-slate-200 transition hover:border-rose-400 hover:text-rose-200"
                >
                  BATALKAN TURNAMEN
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5">
                  <div className="flex shrink-0 rounded-lg border border-slate-700 bg-slate-950/70 p-0.5">
                    {([4, 8] as TournamentSize[]).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => {
                          setTourneySize(sz);
                          onUpdateSettings({ autoPilotTournamentSize: sz });
                        }}
                        className={`shrink-0 cursor-pointer rounded-md px-2 py-1 text-[9.5px] font-black whitespace-nowrap transition ${
                          tourneySize === sz
                            ? 'bg-amber-400 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {sz} Pemain
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onStartTournament?.(tourneySize);
                      onClose();
                    }}
                    className="flex min-w-0 flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg bg-amber-400 px-2 py-1.5 text-[10px] font-black whitespace-nowrap text-slate-950 transition hover:bg-amber-300 active:scale-95"
                  >
                    <Trophy className="h-3 w-3 shrink-0" />
                    MULAI TURNAMEN
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <span className="text-[9.5px] font-bold text-slate-300">
                    Auto-Pilot Saat Antre Penuh
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.autoPilotTournament}
                    onClick={() =>
                      onUpdateSettings({
                        autoPilotTournament: !settings.autoPilotTournament,
                        autoPilotTournamentSize: tourneySize,
                      })
                    }
                    className={`cursor-pointer rounded-md border px-2 py-0.5 text-[9px] font-black transition ${
                      settings.autoPilotTournament
                        ? 'border-emerald-300 bg-emerald-400 text-emerald-950'
                        : 'border-slate-600 bg-slate-800 text-slate-300'
                    }`}
                  >
                    {settings.autoPilotTournament ? 'AKTIF' : 'MATI'}
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Boss Raid Co-op System (prominently placed for instant 1-click launch) */}
          <section className="rounded-xl border border-rose-500/45 bg-gradient-to-br from-rose-950/65 via-slate-900 to-purple-950/65 p-2">
            <div className="flex items-center justify-between pb-1.5">
              <div className="flex items-center gap-1.5">
                <Skull className="h-3.5 w-3.5 text-rose-400" />
                <span className="font-anime text-[11px] font-black tracking-wide text-rose-200">
                  MODE BOSS RAID CO-OP
                </span>
              </div>
              {hud.bossRaid?.active && (
                <span className="animate-pulse rounded bg-rose-600 px-1.5 py-0.5 text-[8.5px] font-black text-white">
                  PHASE {hud.bossRaid.phase}
                </span>
              )}
            </div>

            {hud.bossRaid?.active ? (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-[10px] font-bold text-slate-300">
                  <span>{hud.bossRaid.name}</span>
                  <span className="tabular-nums font-mono font-extrabold text-rose-300">
                    {hud.bossRaid.hp.toLocaleString()} / {hud.bossRaid.maxHp.toLocaleString()} HP
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full bg-gradient-to-r from-amber-400 via-rose-500 to-purple-500 transition-all duration-200"
                    style={{
                      width: `${Math.max(0, Math.min(100, (hud.bossRaid.hp / Math.max(1, hud.bossRaid.maxHp)) * 100))}%`,
                    }}
                  />
                </div>
                {hud.bossRaid.topRaiders?.[0] && (
                  <div className="flex items-center gap-1 text-[9.5px] font-semibold text-amber-200">
                    <Crown className="h-3 w-3 shrink-0 text-amber-300" />
                    <span className="truncate">
                      Top: <span className="font-bold">{hud.bossRaid.topRaiders[0].name}</span> ({hud.bossRaid.topRaiders[0].damage.toLocaleString()} DMG)
                    </span>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                  <button
                    type="button"
                    onClick={() => onAttackBossRaid?.('Host', 250)}
                    className="flex cursor-pointer items-center justify-center gap-1 rounded-lg bg-rose-500 px-2 py-1.5 text-[10px] font-black text-white transition hover:bg-rose-400 active:scale-95"
                  >
                    <Flame className="h-3 w-3" />
                    Serang (-250)
                  </button>
                  <button
                    type="button"
                    onClick={() => onAttackBossRaid?.('Mega Fan', 1000)}
                    className="flex cursor-pointer items-center justify-center gap-1 rounded-lg bg-purple-600 px-2 py-1.5 text-[10px] font-black text-white transition hover:bg-purple-500 active:scale-95"
                  >
                    <Zap className="h-3 w-3" />
                    Co-op Ult (-1000)
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onStopBossRaid?.();
                    onClose();
                  }}
                  className="cursor-pointer rounded-lg border border-slate-700 bg-slate-800/80 px-2 py-1 text-[10px] font-bold text-slate-300 transition hover:bg-slate-700"
                >
                  Hentikan Boss Raid
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                <div className="grid grid-cols-3 gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      onStartBossRaid?.(3000);
                      onClose();
                    }}
                    className="cursor-pointer rounded-lg border border-amber-400/50 bg-amber-950/60 px-1 py-1 text-center text-[9.5px] font-bold text-amber-200 transition hover:bg-amber-900 active:scale-95"
                  >
                    3K HP
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onStartBossRaid?.(6000);
                      onClose();
                    }}
                    className="cursor-pointer rounded-lg border border-rose-500/50 bg-rose-950/60 px-1 py-1 text-center text-[9.5px] font-bold text-rose-200 transition hover:bg-rose-900 active:scale-95"
                  >
                    6K HP
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onStartBossRaid?.(10000);
                      onClose();
                    }}
                    className="cursor-pointer rounded-lg border border-purple-500/50 bg-purple-950/60 px-1 py-1 text-center text-[9.5px] font-bold text-purple-200 transition hover:bg-purple-900 active:scale-95"
                  >
                    10K HP
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onStartBossRaid?.();
                    onClose();
                  }}
                  className="font-anime flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-rose-600 to-purple-600 px-2 py-1.5 text-xs font-black text-white shadow-md transition hover:brightness-110 active:scale-95"
                >
                  <Skull className="h-3.5 w-3.5" />
                  PANGGIL BOSS RAID VOIDRAX
                </button>
              </div>
            )}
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
                  onTriggerAssist?.('p1');
                  onClose();
                }}
                className="flex cursor-pointer items-center justify-center gap-1 rounded-lg border border-cyan-400/50 bg-cyan-950/70 px-2 py-1.5 text-[10px] font-extrabold whitespace-nowrap text-cyan-200 transition hover:bg-cyan-900/80 active:scale-95"
              >
                <Sparkles className="h-3 w-3" />
                Assist P1
              </button>
              <button
                type="button"
                onClick={() => {
                  onTriggerAssist?.('p2');
                  onClose();
                }}
                className="flex cursor-pointer items-center justify-center gap-1 rounded-lg border border-cyan-400/50 bg-cyan-950/70 px-2 py-1.5 text-[10px] font-extrabold whitespace-nowrap text-cyan-200 transition hover:bg-cyan-900/80 active:scale-95"
              >
                <Sparkles className="h-3 w-3" />
                Assist P2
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

            {/* Quick Elemental Spells & Reactions */}
            <div className="flex flex-col gap-1 pt-0.5">
              <span className="text-[9.5px] font-bold text-amber-200">
                Jurus Elemen &amp; Kombo Reaksi Chat
              </span>
              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  onClick={() => {
                    onTriggerElementalSpell?.('p1', 'solar');
                    onClose();
                  }}
                  className="cursor-pointer rounded-lg border border-orange-500/50 bg-orange-950/60 px-1 py-1.5 text-[9px] font-extrabold text-orange-200 transition hover:bg-orange-900 active:scale-95"
                >
                  Bola Api P1
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onTriggerElementalSpell?.('p2', 'azure');
                    onClose();
                  }}
                  className="cursor-pointer rounded-lg border border-sky-500/50 bg-sky-950/60 px-1 py-1.5 text-[9px] font-extrabold text-sky-200 transition hover:bg-sky-900 active:scale-95"
                >
                  Tombak Es P2
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onTriggerElementalSpell?.('p1', 'amber');
                    onClose();
                  }}
                  className="cursor-pointer rounded-lg border border-yellow-500/50 bg-yellow-950/60 px-1 py-1.5 text-[9px] font-extrabold text-yellow-200 transition hover:bg-yellow-900 active:scale-95"
                >
                  Kilat Petir P1
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onTriggerElementalSpell?.('p2', 'emerald');
                    onClose();
                  }}
                  className="cursor-pointer rounded-lg border border-emerald-500/50 bg-emerald-950/60 px-1 py-1.5 text-[9px] font-extrabold text-emerald-200 transition hover:bg-emerald-900 active:scale-95"
                >
                  Bilah Angin P2
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onTriggerElementalSpell?.('p1', 'violet');
                    onClose();
                  }}
                  className="cursor-pointer rounded-lg border border-purple-500/50 bg-purple-950/60 px-1 py-1.5 text-[9px] font-extrabold text-purple-200 transition hover:bg-purple-900 active:scale-95"
                >
                  Retakan Void P1
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onChallengeViewer?.('Penonton', hud.p1Name, 'amber');
                    onClose();
                  }}
                  className="cursor-pointer rounded-lg border border-amber-400/70 bg-amber-950/70 px-1 py-1.5 text-[9px] font-extrabold text-amber-300 transition hover:bg-amber-900 active:scale-95"
                >
                  Tantang P1
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1 pt-0.5">
              <span className="text-[9.5px] font-bold text-amber-200">
                Event Acak Arena
              </span>
              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  onClick={() => {
                    onTriggerArenaEvent?.('orb_rain');
                    onClose();
                  }}
                  className="cursor-pointer rounded-lg border border-emerald-400/50 bg-emerald-950/60 px-1 py-1.5 text-[9.5px] font-extrabold text-emerald-200 transition hover:bg-emerald-900 active:scale-95"
                >
                  Hujan Orb
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onTriggerArenaEvent?.('meteor_storm');
                    onClose();
                  }}
                  className="cursor-pointer rounded-lg border border-orange-400/50 bg-orange-950/60 px-1 py-1.5 text-[9.5px] font-extrabold text-orange-200 transition hover:bg-orange-900 active:scale-95"
                >
                  Badai Meteor
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onTriggerArenaEvent?.('ki_surge');
                    onClose();
                  }}
                  className="cursor-pointer rounded-lg border border-yellow-400/50 bg-yellow-950/60 px-1 py-1.5 text-[9.5px] font-extrabold text-yellow-200 transition hover:bg-yellow-900 active:scale-95"
                >
                  Badai Ki
                </button>
              </div>
            </div>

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
            <PWAInstallButton />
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

          {/* Contextual Idle Auto-Crowd Simulation */}
          <section className="flex flex-col gap-1.5 rounded-xl border border-slate-700/60 bg-slate-900/85 p-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold text-slate-200">
                Simulasi Penonton Otomatis (Saat Sepi)
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={settings.autoCrowdEnabled}
                onClick={() =>
                  onUpdateSettings({ autoCrowdEnabled: !settings.autoCrowdEnabled })
                }
                className={`shrink-0 whitespace-nowrap cursor-pointer rounded-md border px-2 py-0.5 text-[9px] font-black transition ${
                  settings.autoCrowdEnabled
                    ? hud.autoCrowdIdleActive
                      ? 'border-amber-300 bg-amber-400 text-slate-950'
                      : 'border-emerald-300 bg-emerald-400 text-emerald-950'
                    : 'border-slate-600 bg-slate-800 text-slate-300'
                }`}
              >
                {settings.autoCrowdEnabled
                  ? hud.autoCrowdIdleActive
                    ? 'AKTIF · JALAN'
                    : 'AKTIF'
                  : 'MATI'}
              </button>
            </div>
            <p className="text-[8.5px] leading-tight text-slate-400">
              Kirim chat natural otomatis jika live sepi &gt;8s. Langsung jeda saat penonton asli berinteraksi.
            </p>
          </section>

          {/* Compact Chat Command Cheat-Sheet */}
          <section
            data-testid="chat-cheatsheet"
            className="flex flex-col gap-1 rounded-xl border border-sky-500/30 bg-slate-900/85 p-2"
          >
            <span className="text-[10px] font-bold text-sky-300">
              Panduan Perintah Chat Penonton
            </span>
            <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[8.5px] leading-snug text-slate-200">
              <div><span className="font-black text-amber-300">ikut</span> · antri main</div>
              <div><span className="font-black text-orange-300">1 / 2</span> · dukung tim</div>
              <div><span className="font-black text-orange-300">gas</span> · kombo serang</div>
              <div><span className="font-black text-sky-300">tembak</span> · bola ki</div>
              <div><span className="font-black text-emerald-300">heal</span> · +90 HP / revive</div>
              <div><span className="font-black text-cyan-300">bantu</span> · panggil assist</div>
              <div><span className="font-black text-amber-200">ult</span> · jurus pamungkas</div>
              <div><span className="font-black text-rose-300">marah</span> · isi rage</div>
              <div><span className="font-black text-yellow-300">api/es/petir</span> · reaksi</div>
              <div><span className="font-black text-purple-300">kuil/kota/kawah</span> · arena</div>
              <div><span className="font-black text-rose-400">boss</span> · panggil raid</div>
              <div><span className="font-black text-amber-400">meteor / like</span> · event</div>
              <div><span className="font-black text-emerald-300">survival</span> · mode wave</div>
              <div><span className="font-black text-cyan-300">tag / tukar</span> · partner 2v2</div>
            </div>
            <p className="text-[8px] leading-tight text-slate-400">
              5x chat tim sama (6 dtk) = <strong className="text-amber-300">TEAM RUSH</strong>. Anti-spam pintar &amp; filter kata otomatis aktif.
            </p>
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
              {['ikut', '1', '2', 'gas', 'bantu 1', 'bantu 2', 'hajar', 'marah 1', 'tembak', 'heal', 'ult', 'adu'].map((cmd) => (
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
            <div className="flex flex-col gap-1 border-t border-slate-700/60 pt-1.5">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[9.5px] font-bold text-amber-300">
                  Tes Elemen &amp; Dorong
                </span>
                <div className="flex gap-1">
                  {(
                    [
                      { id: 'auto', label: 'Auto' },
                      { id: 'p1', label: 'Tim 1' },
                      { id: 'p2', label: 'Tim 2' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSimSide(opt.id)}
                      className={`cursor-pointer rounded px-1.5 py-0.5 text-[8.5px] font-black transition ${
                        simSide === opt.id
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-slate-800 text-slate-300 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap gap-1">
                {(['api', 'es', 'petir', 'angin', 'magma', 'void'] as const).map((el) => {
                  const cmd = simSide === 'p1' ? `${el} 1` : simSide === 'p2' ? `${el} 2` : el;
                  return (
                    <button
                      key={el}
                      type="button"
                      onClick={() => onSimulateChat(chatUser.trim() || 'Penonton', cmd)}
                      className="cursor-pointer rounded border border-amber-400/40 bg-amber-950/50 px-1.5 py-0.5 text-[9px] font-bold text-amber-200 transition hover:border-amber-300 hover:bg-amber-900/70"
                    >
                      {cmd}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => onSimulateChat(chatUser.trim() || 'Penonton', 'dorong 1')}
                  className="cursor-pointer rounded border border-orange-400/40 bg-orange-950/60 px-1.5 py-0.5 text-[9px] font-bold text-orange-200 transition hover:border-orange-300"
                >
                  dorong 1
                </button>
                <button
                  type="button"
                  onClick={() => onSimulateChat(chatUser.trim() || 'Penonton', 'dorong 2')}
                  className="cursor-pointer rounded border border-sky-400/40 bg-sky-950/60 px-1.5 py-0.5 text-[9px] font-bold text-sky-200 transition hover:border-sky-300"
                >
                  dorong 2
                </button>
              </div>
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

          {/* Returning Loyal Viewer Welcome Banner Test */}
          <section className="flex flex-col gap-1.5 rounded-xl border border-cyan-500/35 bg-slate-900/85 p-2">
            <span className="flex items-center gap-1 text-[10px] font-bold text-cyan-300">
              <Sparkles className="h-3 w-3" />
              Sorotan Penonton Setia
            </span>
            <button
              type="button"
              onClick={() => {
                if (onSimulateReturningViewer) {
                  onSimulateReturningViewer('Bima');
                } else {
                  onSimulateTopGifter('Bima', 0);
                }
                onClose();
              }}
              className="cursor-pointer rounded-lg bg-cyan-400 px-2 py-1.5 text-[10px] font-black text-slate-950 transition hover:bg-cyan-300"
            >
              Test Sapaan Penonton Kembali
            </button>
          </section>

          {/* Legacy Gift Mapping Editor (collapsed so Tab Live stays chat-only by default) */}
          <details className="rounded-xl border border-slate-700/50 bg-slate-900/60 p-2">
            <summary className="cursor-pointer text-[9.5px] font-bold text-slate-400 select-none hover:text-slate-200">
              Pengaturan Lanjutan (Opsional Legacy)
            </summary>
            <div className="mt-2 flex flex-col gap-1.5">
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
                    inputMode="numeric"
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
                inputMode="numeric"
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
            </div>
          </details>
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
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <span className="text-[10px] font-bold text-slate-300">
                Kualitas Adaptif (Hemat CPU)
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={settings.adaptiveQuality}
                onClick={() =>
                  onUpdateSettings({ adaptiveQuality: !settings.adaptiveQuality })
                }
                className={`cursor-pointer rounded-md border px-2 py-0.5 text-[9.5px] font-black transition ${
                  settings.adaptiveQuality
                    ? 'border-emerald-300 bg-emerald-400 text-emerald-950'
                    : 'border-slate-600 bg-slate-800 text-slate-300'
                }`}
              >
                {settings.adaptiveQuality ? 'AKTIF' : 'MATI'}
              </button>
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
                inputMode="numeric"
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
            <label className="flex items-center justify-between gap-2 text-[10px] font-bold text-slate-300">
              Target Event Goal (Chat)
              <input
                type="number"
                inputMode="numeric"
                min={20}
                max={50000}
                step={20}
                value={settings.giftGoalTarget}
                onChange={(e) =>
                  onUpdateSettings({
                    giftGoalTarget: Math.max(20, Math.round(Number(e.target.value) || 200)),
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
                Banner Panduan Penonton Baru
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={settings.showNewViewerGuide !== false}
                onClick={() =>
                  onUpdateSettings({ showNewViewerGuide: settings.showNewViewerGuide === false })
                }
                className={`cursor-pointer rounded-md border px-2 py-0.5 text-[9.5px] font-black transition ${
                  settings.showNewViewerGuide !== false
                    ? 'border-emerald-300 bg-emerald-400 text-emerald-950'
                    : 'border-slate-600 bg-slate-800 text-slate-300'
                }`}
              >
                {settings.showNewViewerGuide !== false ? 'AKTIF' : 'MATI'}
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
                Boss Raid Otomatis (Tiap {settings.bossAutoInterval} Ronde)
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
            <div className="flex flex-col gap-1 pt-0.5">
              <span className="text-[9.5px] font-bold text-slate-400">
                Interval Boss Otomatis
              </span>
              <div className="grid grid-cols-4 gap-1">
                {BOSS_INTERVAL_OPTIONS.map((iv) => (
                  <button
                    key={iv}
                    type="button"
                    onClick={() => onUpdateSettings({ bossAutoInterval: iv })}
                    className={`cursor-pointer rounded-md border py-1 text-[9.5px] font-black transition ${
                      settings.bossAutoInterval === iv
                        ? 'border-rose-300 bg-rose-500 text-white'
                        : 'border-slate-700 bg-slate-800 text-slate-200 hover:border-slate-500'
                    }`}
                  >
                    {iv}R
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-1 pt-0.5">
              <span className="text-[9.5px] font-bold text-slate-400">
                HP Awal Petarung
              </span>
              <div className="grid grid-cols-4 gap-1">
                {FIGHTER_HP_OPTIONS.map((hpOpt) => (
                  <button
                    key={hpOpt}
                    type="button"
                    onClick={() => onUpdateSettings({ fighterMaxHp: hpOpt })}
                    className={`tabular-nums cursor-pointer rounded-md border py-1 text-[9.5px] font-black transition ${
                      settings.fighterMaxHp === hpOpt
                        ? 'border-amber-300 bg-amber-400 text-slate-950'
                        : 'border-slate-700 bg-slate-800 text-slate-200 hover:border-slate-500'
                    }`}
                  >
                    {hpOpt}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {onClearCache && (
            <button
              type="button"
              data-testid="clear-cache-btn"
              onClick={onClearCache}
              className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-sky-400/50 bg-sky-950/60 px-2 py-1.5 text-[10px] font-extrabold text-sky-200 transition hover:bg-sky-900/70"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Bersihkan Cache Memori
            </button>
          )}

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
