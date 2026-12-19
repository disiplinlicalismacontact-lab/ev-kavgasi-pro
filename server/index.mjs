import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIST_DIR = path.resolve(__dirname, '..', 'dist');
const PORT = Number(process.env.PORT || 3002);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ico': 'image/x-icon'
};

const rooms = new Map();
const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const IDLE_ROOM_TTL_MS = 30 * 60 * 1000; // 30 minutes

function makeCode() {
  for (let i = 0; i < 100; i++) {
    let c = '';
    for (let k = 0; k < 4; k++) c += CHARS[Math.floor(Math.random() * CHARS.length)];
    if (!rooms.has(c)) return c;
  }
  return String(Date.now()).slice(-4);
}

function sendJson(ws, data) {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(data));
}

function getLanIps() {
  const nets = os.networkInterfaces();
  const out = [];
  for (const name of Object.keys(nets)) {
    for (const n of nets[name] || []) {
      if (n.family === 'IPv4' && !n.internal) out.push(n.address);
    }
  }
  return out;
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (urlPath === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, port: PORT, rooms: rooms.size }));
    return;
  }
  if (urlPath === '/rooms') {
    const openRooms = [];
    for (const r of rooms.values()) {
      if (r.host && !r.guest) {
        openRooms.push({ code: r.code, hostName: r.hostName });
      }
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, rooms: openRooms }));
    return;
  }
  if (!fs.existsSync(DIST_DIR)) {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Ev Kavgasi Pro 3D sunucusu aktif.');
    return;
  }
  let file = path.join(DIST_DIR, urlPath === '/' ? 'index.html' : urlPath);
  if (!file.startsWith(DIST_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    file = path.join(DIST_DIR, 'index.html');
  }
  const ext = path.extname(file).toLowerCase();
  fs.readFile(file, (err, buf) => {
    if (err) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(buf);
  });
});

const wss = new WebSocketServer({ server });

function cleanup(ws) {
  const code = ws.roomCode;
  if (!code) return;
  const r = rooms.get(code);
  ws.roomCode = null;
  ws.role = null;
  if (!r) return;
  if (r.host === ws) {
    r.host = null;
    if (r.guest) {
      sendJson(r.guest, { type: 'opponent_left', reason: 'Oda kurucusu ayrıldı.' });
      r.guest.roomCode = null;
      r.guest = null;
    }
    rooms.delete(code);
  } else if (r.guest === ws) {
    r.guest = null;
    if (r.host) sendJson(r.host, { type: 'opponent_left', reason: 'Rakip odadan ayrıldı.' });
    else rooms.delete(code);
  }
}

wss.on('connection', (ws) => {
  ws.roomCode = null;
  ws.role = null;
  ws.isAlive = true;
  ws.on('pong', () => {
    ws.isAlive = true;
  });

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }
    if (!msg || typeof msg.type !== 'string') return;
    if (msg.type === 'ping') {
      sendJson(ws, { type: 'pong', t: msg.t });
      return;
    }
    if (msg.type === 'create_room') {
      cleanup(ws);
      const code = makeCode();
      const hostName = String(msg.name || 'Oyuncu 1').trim().slice(0, 14) || 'Oyuncu 1';
      rooms.set(code, {
        code,
        host: ws,
        guest: null,
        hostName,
        guestName: 'Oyuncu 2',
        lastActivity: Date.now(),
        rematchVotes: new Set()
      });
      ws.roomCode = code;
      ws.role = 'host';
      sendJson(ws, { type: 'room_created', code, hostName });
      return;
    }
    if (msg.type === 'join_room') {
      cleanup(ws);
      const code = String(msg.code || '').trim().toUpperCase();
      const r = rooms.get(code);
      if (!r || !r.host) {
        sendJson(ws, { type: 'error', message: `"${code}" kodlu oda bulunamadı.` });
        return;
      }
      if (r.guest) {
        sendJson(ws, { type: 'error', message: 'Oda dolu (2/2).' });
        return;
      }
      const guestName = String(msg.name || 'Oyuncu 2').trim().slice(0, 14) || 'Oyuncu 2';
      r.guest = ws;
      r.guestName = guestName;
      r.lastActivity = Date.now();
      r.rematchVotes.clear();
      ws.roomCode = code;
      ws.role = 'guest';
      sendJson(ws, { type: 'room_joined', code, hostName: r.hostName, guestName });
      const ready = { type: 'match_ready', code, hostName: r.hostName, guestName };
      sendJson(r.host, ready);
      sendJson(r.guest, ready);
      return;
    }
    if (msg.type === 'leave_room') {
      cleanup(ws);
      return;
    }
    const r = ws.roomCode ? rooms.get(ws.roomCode) : null;
    if (!r) return;
    r.lastActivity = Date.now();

    if (msg.type === 'rematch' && (ws.role === 'host' || ws.role === 'guest')) {
      r.rematchVotes.add(ws.role);
      if (r.rematchVotes.has('host') && r.rematchVotes.has('guest') && r.host && r.guest) {
        r.rematchVotes.clear();
        sendJson(r.host, { type: 'rematch_start' });
        sendJson(r.guest, { type: 'rematch_start' });
      }
      return;
    }
    if (msg.type === 'input' && ws.role === 'guest' && r.host) {
      sendJson(r.host, { type: 'input', payload: msg.payload });
    } else if ((msg.type === 'state' || msg.type === 'event') && ws.role === 'host' && r.guest) {
      sendJson(r.guest, { type: msg.type, payload: msg.payload });
    }
  });
  ws.on('close', () => cleanup(ws));
  ws.on('error', () => cleanup(ws));
});

// 30s WebSocket heartbeat + idle/empty room sweep
const heartbeatInterval = setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) {
      cleanup(ws);
      ws.terminate();
      continue;
    }
    ws.isAlive = false;
    ws.ping();
  }
  const now = Date.now();
  for (const [code, r] of rooms.entries()) {
    const isEmpty = !r.host && !r.guest;
    const isIdle = now - (r.lastActivity || now) > IDLE_ROOM_TTL_MS;
    if (isEmpty || isIdle) {
      if (r.host) {
        r.host.roomCode = null;
        r.host.role = null;
      }
      if (r.guest) {
        r.guest.roomCode = null;
        r.guest.role = null;
      }
      rooms.delete(code);
    }
  }
}, 30000);

wss.on('close', () => clearInterval(heartbeatInterval));

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n=== ZAM KAVGASI 3D SUNUCUSU (PORT ${PORT}) ===`);
  console.log(`Tarayici : http://localhost:${PORT}`);
  for (const ip of getLanIps()) {
    console.log(`Wi-Fi APK: ws://${ip}:${PORT}`);
  }
});
