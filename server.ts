import express from 'express';
import compression from 'compression';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
import { ControlEvent, TikTokLiveConnection, WebcastEvent } from 'tiktok-live-connector';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = fs.existsSync(path.resolve(__dirname, 'dist', 'index.html')) ||
  fs.existsSync(path.resolve(__dirname, 'package.json'))
  ? __dirname
  : path.resolve(__dirname, '..');

const PORT = Number(process.env.PORT || 3000);
const EXTERNAL_BRIDGE_PORT = Number(process.env.BRIDGE_PORT || 8081);
const IS_PROD = process.env.NODE_ENV === 'production' || process.argv.includes('--prod');
const STARTED_AT = Date.now();
const MAX_RECONNECT_ATTEMPTS = 5;

type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

interface TikTokSessionState {
  status: ConnectionStatus;
  uniqueId: string;
  roomId: string | null;
  viewerCount: number;
  error: string | null;
  lastEventAt: number | null;
  reconnectAttempt?: number;
}

const sessionState: TikTokSessionState = {
  status: 'disconnected',
  uniqueId: '',
  roomId: null,
  viewerCount: 0,
  error: null,
  lastEventAt: null,
  reconnectAttempt: 0,
};

let activeConnection: TikTokLiveConnection | null = null;
let manualDisconnect = false;
let reconnectTimer: NodeJS.Timeout | null = null;
let reconnectAttempt = 0;
let lastViewerBroadcastAt = 0;
let bridgePortActive: number | null = null;
const activeClients = new Set<WebSocket>();
const giftStreakMap = new Map<string, number>();
const recentChatIds = new Set<string>();

function clearReconnectTimer(): void {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
}

function scheduleReconnect(handle: string): void {
  if (manualDisconnect || !handle) return;
  if (reconnectAttempt >= MAX_RECONNECT_ATTEMPTS) {
    sessionState.status = 'error';
    sessionState.error = `Koneksi @${handle} terputus. Pastikan live aktif lalu klik Hubungkan ulang.`;
    broadcastStatus();
    return;
  }
  clearReconnectTimer();
  reconnectAttempt += 1;
  const delayMs = Math.min(20000, 3000 * Math.pow(1.75, reconnectAttempt - 1));
  sessionState.status = 'connecting';
  sessionState.reconnectAttempt = reconnectAttempt;
  sessionState.error = `Menyambung ulang ke @${handle} (${reconnectAttempt}/${MAX_RECONNECT_ATTEMPTS})...`;
  broadcastStatus();
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    if (manualDisconnect) return;
    void connectTikTok(handle, true).catch(() => {
      scheduleReconnect(handle);
    });
  }, delayMs);
}

function rememberChatId(msgId: string): boolean {
  if (!msgId) return true;
  if (recentChatIds.has(msgId)) return false;
  recentChatIds.add(msgId);
  if (recentChatIds.size > 300) {
    const oldest = recentChatIds.values().next().value;
    if (oldest) recentChatIds.delete(oldest);
  }
  return true;
}

function broadcastEvent(payload: Record<string, unknown>): void {
  sessionState.lastEventAt = Date.now();
  const data = JSON.stringify(payload);
  for (const client of activeClients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  }
}

function broadcastStatus(): void {
  const data = JSON.stringify({
    type: 'tiktok_status',
    ...sessionState,
    connectedClients: activeClients.size,
  });
  for (const client of activeClients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  }
}

function pickUserName(user?: { nickname?: string; uniqueId?: string }): string {
  const raw = user?.nickname || user?.uniqueId || 'Penonton';
  return String(raw).replace(/[\r\n\t]+/g, ' ').trim().slice(0, 12) || 'Penonton';
}

async function disconnectTikTok(isManual = true): Promise<void> {
  if (isManual) {
    manualDisconnect = true;
    reconnectAttempt = 0;
    clearReconnectTimer();
  }
  if (activeConnection) {
    try {
      await activeConnection.disconnect();
    } catch {
      // Ignore cleanup errors
    }
    activeConnection = null;
  }
  giftStreakMap.clear();
  sessionState.status = 'disconnected';
  sessionState.roomId = null;
  sessionState.viewerCount = 0;
  sessionState.reconnectAttempt = reconnectAttempt;
  if (isManual) {
    sessionState.error = null;
  }
  broadcastStatus();
}

async function connectTikTok(rawHandle: string, isReconnect = false): Promise<TikTokSessionState> {
  const handle = String(rawHandle || '')
    .trim()
    .replace(/^@+/, '')
    .replace(/[^a-zA-Z0-9._]/g, '')
    .slice(0, 40);

  if (!handle) {
    throw new Error('Username TikTok tidak valid');
  }

  manualDisconnect = false;
  if (!isReconnect) {
    reconnectAttempt = 0;
    clearReconnectTimer();
  }

  await disconnectTikTok(false);

  sessionState.status = 'connecting';
  sessionState.uniqueId = handle;
  sessionState.reconnectAttempt = reconnectAttempt;
  sessionState.error = isReconnect
    ? `Menyambung ulang ke @${handle} (${reconnectAttempt}/${MAX_RECONNECT_ATTEMPTS})...`
    : null;
  broadcastStatus();

  const conn = new TikTokLiveConnection(handle, {
    enableExtendedGiftInfo: false,
    processInitialData: false,
    fetchRoomInfoOnConnect: true,
  });
  activeConnection = conn;

  conn.on(ControlEvent.CONNECTED, (state) => {
    if (activeConnection !== conn) return;
    reconnectAttempt = 0;
    clearReconnectTimer();
    sessionState.status = 'connected';
    sessionState.roomId = state.roomId || null;
    sessionState.reconnectAttempt = 0;
    sessionState.error = null;
    broadcastStatus();
  });

  conn.on(ControlEvent.DISCONNECTED, () => {
    if (activeConnection !== conn) return;
    activeConnection = null;
    sessionState.roomId = null;
    if (!manualDisconnect) {
      scheduleReconnect(handle);
      return;
    }
    sessionState.status = 'disconnected';
    broadcastStatus();
  });

  conn.on(ControlEvent.ERROR, (err) => {
    if (activeConnection !== conn) return;
    const msg = err instanceof Error ? err.message : String(err?.info || err?.message || 'Koneksi TikTok terputus');
    sessionState.error = msg;
    if (sessionState.status === 'connecting' && !isReconnect) {
      sessionState.status = 'error';
    }
    broadcastStatus();
  });

  conn.on(WebcastEvent.ROOM_USER, (data) => {
    if (activeConnection !== conn) return;
    const msg = data as unknown as { viewerCount?: number; total?: number };
    const nextCount = Number(msg?.viewerCount ?? msg?.total ?? 0);
    const prevCount = sessionState.viewerCount;
    sessionState.viewerCount = Number.isFinite(nextCount) ? nextCount : prevCount;
    const now = Date.now();
    if (sessionState.viewerCount !== prevCount && (prevCount === 0 || now - lastViewerBroadcastAt >= 2500)) {
      lastViewerBroadcastAt = now;
      broadcastStatus();
    }
  });

  conn.on(WebcastEvent.CHAT, (data) => {
    if (activeConnection !== conn) return;
    const msg = data as unknown as {
      msgId?: string | number;
      comment?: string;
      content?: string;
      message?: string;
      user?: { nickname?: string; uniqueId?: string };
    };
    if (msg?.msgId !== undefined && msg?.msgId !== null && !rememberChatId(String(msg.msgId))) {
      return;
    }
    const text = String(msg?.comment ?? msg?.content ?? msg?.message ?? '')
      .replace(/[\u200B-\u200D\uFEFF\u2060\r\n\t]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!text) return;
    broadcastEvent({
      type: 'chat',
      user: pickUserName(msg?.user),
      text,
    });
  });

  const allowNonChat = process.env.ALLOW_NON_CHAT_EVENTS === '1';

  if (allowNonChat) {
    conn.on(WebcastEvent.MEMBER, (data) => {
      if (activeConnection !== conn) return;
      const msg = data as unknown as { user?: { nickname?: string; uniqueId?: string } };
      broadcastEvent({
        type: 'join',
        user: pickUserName(msg?.user),
      });
    });

    conn.on(WebcastEvent.LIKE, (data) => {
      if (activeConnection !== conn) return;
      const msg = data as unknown as {
        likeCount?: number;
        count?: number;
        user?: { nickname?: string; uniqueId?: string };
      };
      const count = Math.max(1, Number(msg?.likeCount ?? msg?.count ?? 1));
      broadcastEvent({
        type: 'like',
        user: pickUserName(msg?.user),
        count,
      });
    });

    conn.on(WebcastEvent.FOLLOW, (data) => {
      if (activeConnection !== conn) return;
      const msg = data as unknown as { user?: { nickname?: string; uniqueId?: string } };
      broadcastEvent({
        type: 'join',
        user: pickUserName(msg?.user),
      });
    });

    conn.on(WebcastEvent.GIFT, (data) => {
      if (activeConnection !== conn) return;
      const msg = data as unknown as {
        user?: { nickname?: string; uniqueId?: string };
        giftId?: number | string;
        groupId?: number | string;
        repeatCount?: number;
        repeatEnd?: number | boolean;
        giftDetails?: { giftName?: string; diamondCount?: number };
        extendedGiftInfo?: { name?: string; diamond_count?: number };
        gift?: { name?: string; diamondCount?: number };
      };
      const user = pickUserName(msg?.user);
      const giftName = String(
        msg?.giftDetails?.giftName ||
          msg?.extendedGiftInfo?.name ||
          msg?.gift?.name ||
          `gift_${msg?.giftId || 'rose'}`,
      )
        .trim()
        .toLowerCase();
      const diamondPerUnit = Math.max(
        1,
        Number(msg?.giftDetails?.diamondCount ?? msg?.extendedGiftInfo?.diamond_count ?? msg?.gift?.diamondCount ?? 1),
      );
      const repeatCount = Math.max(1, Number(msg?.repeatCount || 1));
      const groupKey = `${user}:${msg?.giftId || giftName}:${msg?.groupId || 'g'}`;
      const prevCount = giftStreakMap.get(groupKey) || 0;
      const delta = Math.max(0, repeatCount - prevCount);
      if (msg?.repeatEnd) {
        giftStreakMap.delete(groupKey);
      } else {
        giftStreakMap.set(groupKey, repeatCount);
      }

      if (delta > 0) {
        broadcastEvent({
          type: 'gift',
          user,
          gift: giftName,
          coins: diamondPerUnit * delta,
        });
      }
    });
  }

  try {
    const state = await conn.connect();
    sessionState.status = 'connected';
    sessionState.roomId = state.roomId || null;
    sessionState.error = null;
    broadcastStatus();
    return { ...sessionState };
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : String(err || 'Gagal terhubung ke TikTok Live');
    sessionState.status = 'error';
    sessionState.error = /offline|not live|roomid/i.test(rawMsg)
      ? `Akun @${handle} sedang tidak Live di TikTok.`
      : rawMsg;
    activeConnection = null;
    broadcastStatus();
    throw new Error(sessionState.error);
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(compression({ threshold: 1024 }));
  app.use(express.json());
  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    if (origin && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    }
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      mode: IS_PROD ? 'production' : 'development',
      platform: process.platform,
      node: process.version,
      port: PORT,
      bridgePort: bridgePortActive,
      uptimeSec: Math.round((Date.now() - STARTED_AT) / 1000),
      tiktok: sessionState,
      connectedClients: activeClients.size,
    });
  });

  app.get('/api/tiktok/status', (_req, res) => {
    res.json({
      ...sessionState,
      connectedClients: activeClients.size,
    });
  });

  app.post('/api/tiktok/connect', async (req, res) => {
    const uniqueId = typeof req.body?.uniqueId === 'string' ? req.body.uniqueId : '';
    try {
      const state = await connectTikTok(uniqueId);
      res.json({ ok: true, state });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Gagal menghubungkan TikTok Live',
        state: { ...sessionState },
      });
    }
  });

  app.post('/api/tiktok/disconnect', async (_req, res) => {
    await disconnectTikTok();
    res.json({ ok: true, state: { ...sessionState } });
  });

  app.post('/api/tiktok/simulate', (req, res) => {
    const payload = req.body;
    if (!payload || typeof payload !== 'object') {
      res.status(400).json({ ok: false, error: 'Payload tidak valid' });
      return;
    }
    broadcastEvent(payload as Record<string, unknown>);
    res.json({ ok: true, clients: activeClients.size });
  });

  if (!IS_PROD) {
    const spritesDir = path.resolve(PROJECT_ROOT, 'src', 'assets', 'sprites');
    app.get('/src/assets/sprites/:file', (req, res, next) => {
      const safeName = path.basename(String(req.params.file || ''));
      if (!safeName.endsWith('.webp')) {
        next();
        return;
      }
      const targetPath = path.resolve(spritesDir, safeName);
      if (!targetPath.startsWith(spritesDir + path.sep) || !fs.existsSync(targetPath)) {
        next();
        return;
      }
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.type('image/webp');
      res.sendFile(targetPath);
    });

    // Serve a clean no-HMR @vite/client shim in dev so remote preview / Live Studio never
    // attempts a blocked port-24678 WebSocket connection ("WebSocket closed without opened").
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript');
      res.setHeader('Cache-Control', 'no-cache');
      res.send(`
const sheetsMap = new Map();
const linkSheetsMap = new Map();
if (typeof document !== 'undefined') {
  document.querySelectorAll('style[data-vite-dev-id]').forEach((el) => {
    sheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
}
let lastInsertedStyle;
function updateStyle(id, content) {
  if (linkSheetsMap.has(id) || typeof document === 'undefined') return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = undefined; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement('afterend', style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
function removeStyle(id) {
  if (typeof document === 'undefined') return;
  if (linkSheetsMap.has(id)) {
    document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id="' + CSS.escape(id) + '"]').forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style && style.parentNode) {
    style.parentNode.removeChild(style);
    sheetsMap.delete(id);
  }
}
function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
class ErrorOverlay {}
export { ErrorOverlay, createHotContext, injectQuery, removeStyle, updateStyle };
`.trimStart());
    });

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: false,
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(PROJECT_ROOT, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(
        express.static(distDir, {
          setHeaders(res, filePath) {
            const base = path.basename(filePath);
            if (
              base === 'index.html' ||
              base === 'sw.js' ||
              base === 'registerSW.js' ||
              base === 'manifest.webmanifest'
            ) {
              res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
            } else if (filePath.includes(`${path.sep}assets${path.sep}`) && !filePath.includes(`${path.sep}src${path.sep}assets${path.sep}`)) {
              res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
            } else if (
              filePath.endsWith('.webp') ||
              filePath.endsWith('.png') ||
              filePath.endsWith('.jpg') ||
              filePath.endsWith('.ico') ||
              filePath.endsWith('.svg')
            ) {
              res.setHeader('Cache-Control', 'public, max-age=86400');
            }
          },
        }),
      );
      app.get(/^\/(assets|src\/assets)\//, (_req, res) => {
        res.status(404).end('Asset not found');
      });
      app.get('*', (_req, res) => {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        res.sendFile(path.join(distDir, 'index.html'));
      });
    } else {
      app.get('*', (_req, res) => {
        res
          .status(503)
          .type('html')
          .send(
            '<!doctype html><html lang="id"><body style="margin:0;background:#090e14;color:#f8fafc;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;text-align:center"><div><h2 style="color:#fcd34d">KI CLASH ARENA</h2><p>Folder build <b>dist/</b> belum tersedia. Jalankan <code>npm run build</code> terlebih dahulu.</p></div></body></html>',
          );
      });
    }
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (socket) => {
    activeClients.add(socket);
    socket.send(
      JSON.stringify({
        type: 'tiktok_status',
        ...sessionState,
        connectedClients: activeClients.size,
      }),
    );

    socket.on('message', (raw) => {
      try {
        const parsed = JSON.parse(String(raw));
        if (parsed && typeof parsed === 'object') {
          broadcastEvent(parsed as Record<string, unknown>);
        }
      } catch {
        // Ignore malformed packets
      }
    });

    socket.on('close', () => {
      activeClients.delete(socket);
    });
  });

  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`[ERROR] Port ${PORT} sedang dipakai aplikasi lain.`);
      console.error('Tutup jendela KI CLASH ARENA sebelumnya (atau restart PC), lalu jalankan ulang.');
      process.exit(1);
    }
    console.error('Server error:', err);
    process.exit(1);
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`KI CLASH ARENA server (${IS_PROD ? 'production' : 'dev'}) running at http://localhost:${PORT}`);
    console.log(`TikTok Live Studio Browser Source URL: http://localhost:${PORT}/?live=1`);
  });

  // Optional external WebSocket bridge on :8081 (TikFinity / StreamToEarn compatible)
  if (EXTERNAL_BRIDGE_PORT > 0 && EXTERNAL_BRIDGE_PORT !== PORT) {
    try {
      const bridgeWss = new WebSocketServer({ host: '0.0.0.0', port: EXTERNAL_BRIDGE_PORT });
      bridgeWss.on('listening', () => {
        bridgePortActive = EXTERNAL_BRIDGE_PORT;
        console.log(`External WS Bridge ready at ws://localhost:${EXTERNAL_BRIDGE_PORT}`);
      });
      bridgeWss.on('connection', (socket) => {
        activeClients.add(socket);
        socket.on('message', (raw) => {
          try {
            const parsed = JSON.parse(String(raw));
            if (parsed && typeof parsed === 'object') {
              broadcastEvent(parsed as Record<string, unknown>);
            }
          } catch {
            // Ignore malformed external packets
          }
        });
        socket.on('close', () => {
          activeClients.delete(socket);
        });
      });
      bridgeWss.on('error', () => {
        bridgePortActive = null;
        // Ignore if port 8081 is already used by TikFinity or another local bridge
      });
    } catch {
      bridgePortActive = null;
      // Safe fallback
    }
  }

  const shutdown = async () => {
    await disconnectTikTok(true);
    wss.close();
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 2000).unref();
  };
  process.on('SIGINT', () => void shutdown());
  process.on('SIGTERM', () => void shutdown());
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
