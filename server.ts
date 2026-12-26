import express from 'express';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
import { ControlEvent, TikTokLiveConnection, WebcastEvent } from 'tiktok-live-connector';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const EXTERNAL_BRIDGE_PORT = Number(process.env.BRIDGE_PORT || 8081);
const IS_PROD = process.env.NODE_ENV === 'production';

type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

interface TikTokSessionState {
  status: ConnectionStatus;
  uniqueId: string;
  roomId: string | null;
  viewerCount: number;
  error: string | null;
  lastEventAt: number | null;
}

const sessionState: TikTokSessionState = {
  status: 'disconnected',
  uniqueId: '',
  roomId: null,
  viewerCount: 0,
  error: null,
  lastEventAt: null,
};

let activeConnection: TikTokLiveConnection | null = null;
const activeClients = new Set<WebSocket>();
const giftStreakMap = new Map<string, number>();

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

async function disconnectTikTok(): Promise<void> {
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
  broadcastStatus();
}

async function connectTikTok(rawHandle: string): Promise<TikTokSessionState> {
  const handle = String(rawHandle || '')
    .trim()
    .replace(/^@+/, '')
    .replace(/[^a-zA-Z0-9._]/g, '')
    .slice(0, 40);

  if (!handle) {
    throw new Error('Username TikTok tidak valid');
  }

  await disconnectTikTok();

  sessionState.status = 'connecting';
  sessionState.uniqueId = handle;
  sessionState.error = null;
  broadcastStatus();

  const conn = new TikTokLiveConnection(handle, {
    enableExtendedGiftInfo: true,
    processInitialData: false,
    fetchRoomInfoOnConnect: true,
  });
  activeConnection = conn;

  conn.on(ControlEvent.CONNECTED, (state) => {
    if (activeConnection !== conn) return;
    sessionState.status = 'connected';
    sessionState.roomId = state.roomId || null;
    sessionState.error = null;
    broadcastStatus();
  });

  conn.on(ControlEvent.DISCONNECTED, () => {
    if (activeConnection !== conn) return;
    sessionState.status = 'disconnected';
    sessionState.roomId = null;
    broadcastStatus();
  });

  conn.on(ControlEvent.ERROR, (err) => {
    if (activeConnection !== conn) return;
    const msg = err instanceof Error ? err.message : String(err?.info || err?.message || 'Koneksi TikTok terputus');
    sessionState.error = msg;
    if (sessionState.status === 'connecting') {
      sessionState.status = 'error';
    }
    broadcastStatus();
  });

  conn.on(WebcastEvent.ROOM_USER, (data) => {
    if (activeConnection !== conn) return;
    const msg = data as unknown as { viewerCount?: number; total?: number };
    sessionState.viewerCount = Number(msg?.viewerCount ?? msg?.total ?? 0);
  });

  conn.on(WebcastEvent.CHAT, (data) => {
    if (activeConnection !== conn) return;
    const msg = data as unknown as {
      comment?: string;
      content?: string;
      user?: { nickname?: string; uniqueId?: string };
    };
    const text = String(msg?.comment ?? msg?.content ?? '').trim();
    if (!text) return;
    broadcastEvent({
      type: 'chat',
      user: pickUserName(msg?.user),
      text,
    });
  });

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
      platform: process.platform,
      node: process.version,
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
    const spritesDir = path.resolve(__dirname, 'src', 'assets', 'sprites');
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

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, allowedHosts: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(
        express.static(distDir, {
          setHeaders(res, filePath) {
            if (filePath.endsWith('index.html')) {
              res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
            } else if (filePath.includes(`${path.sep}assets${path.sep}`) && !filePath.includes(`${path.sep}src${path.sep}assets${path.sep}`)) {
              res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
            } else if (filePath.endsWith('.webp') || filePath.endsWith('.png') || filePath.endsWith('.jpg')) {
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

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`KI CLASH ARENA server running at http://localhost:${PORT}`);
    console.log(`TikTok Live Studio Browser Source URL: http://localhost:${PORT}/?live=1`);
  });

  // Optional external WebSocket bridge on :8081 (TikFinity / StreamToEarn compatible)
  if (EXTERNAL_BRIDGE_PORT > 0 && EXTERNAL_BRIDGE_PORT !== PORT) {
    try {
      const bridgeWss = new WebSocketServer({ host: '0.0.0.0', port: EXTERNAL_BRIDGE_PORT });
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
        // Ignore if port 8081 is already used by TikFinity or another local bridge
      });
    } catch {
      // Safe fallback
    }
  }
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
