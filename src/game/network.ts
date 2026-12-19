import { NetGameEvent, NetPlayerInput, NetWorldState } from './types';

export interface NetCallbacks {
  onRoomCreated?: (code: string, hostName: string) => void;
  onRoomJoined?: (code: string, hostName: string, guestName: string) => void;
  onMatchReady?: (code: string, hostName: string, guestName: string) => void;
  onRematchStart?: () => void;
  onOpponentLeft?: (reason: string) => void;
  onError?: (msg: string) => void;
  onGuestInput?: (inp: NetPlayerInput) => void;
  onWorldState?: (st: NetWorldState) => void;
  onGameEvent?: (ev: NetGameEvent) => void;
  onPing?: (ms: number) => void;
}

export function getDefaultServerUrl(): string {
  const saved = localStorage.getItem('ev_kavgasi_server_url');
  if (saved) return saved;
  if (typeof window !== 'undefined' && window.location.protocol.startsWith('http')) {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    if (window.location.port === '5174') {
      return `ws://${window.location.hostname}:3002`;
    }
    return `${proto}//${window.location.host}`;
  }
  return 'ws://192.168.0.194:3002';
}

export function normalizeWsUrl(raw: string): string {
  const s = raw.trim();
  if (!s) return getDefaultServerUrl();
  if (s.startsWith('https://')) return 'wss://' + s.slice(8);
  if (s.startsWith('http://')) return 'ws://' + s.slice(7);
  if (!s.startsWith('ws://') && !s.startsWith('wss://')) return 'ws://' + s;
  return s;
}

export interface LanRoomEntry {
  code: string;
  hostName: string;
}

export async function fetchLanRooms(serverUrl: string): Promise<LanRoomEntry[]> {
  const wsUrl = normalizeWsUrl(serverUrl);
  const httpUrl = wsUrl.replace(/^wss:\/\//, 'https://').replace(/^ws:\/\//, 'http://').replace(/\/+$/, '');
  const res = await fetch(`${httpUrl}/rooms`, { method: 'GET' });
  if (!res.ok) throw new Error('Sunucuya ulaşılamadı.');
  const json = (await res.json()) as { ok: boolean; rooms?: LanRoomEntry[] };
  return Array.isArray(json.rooms) ? json.rooms : [];
}

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private pingTimer: number | null = null;
  public pingMs = 0;
  public role: 'host' | 'guest' | null = null;
  public roomCode: string | null = null;
  public callbacks: NetCallbacks = {};

  private connect(url: string): Promise<void> {
    const wsUrl = normalizeWsUrl(url);
    localStorage.setItem('ev_kavgasi_server_url', wsUrl);
    if (this.ws && this.ws.readyState === WebSocket.OPEN && this.ws.url.startsWith(wsUrl)) {
      return Promise.resolve();
    }
    this.disconnect();
    return new Promise((resolve, reject) => {
      let settled = false;
      const ws = new WebSocket(wsUrl);
      this.ws = ws;
      const t = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          ws.close();
          reject(new Error('Sunucuya bağlanılamadı (zaman aşımı).'));
        }
      }, 6000);

      ws.onopen = () => {
        window.clearTimeout(t);
        if (!settled) {
          settled = true;
          this.startPing();
          resolve();
        }
      };
      ws.onerror = () => {
        window.clearTimeout(t);
        if (!settled) {
          settled = true;
          reject(new Error('Sunucuya bağlanılamadı.'));
        }
      };
      ws.onclose = () => {
        this.stopPing();
        if (this.ws === ws) this.ws = null;
      };
      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(String(ev.data)) as Record<string, unknown>;
          this.handle(msg);
        } catch {
          // ignore
        }
      };
    });
  }

  private startPing(): void {
    this.stopPing();
    this.pingTimer = window.setInterval(() => {
      this.send({ type: 'ping', t: Date.now() });
    }, 2500);
  }

  private stopPing(): void {
    if (this.pingTimer !== null) {
      window.clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private handle(msg: Record<string, unknown>): void {
    switch (msg.type) {
      case 'pong': {
        const sent = Number(msg.t || 0);
        if (sent > 0) {
          this.pingMs = Math.max(1, Date.now() - sent);
          this.callbacks.onPing?.(this.pingMs);
        }
        break;
      }
      case 'room_created':
        this.role = 'host';
        this.roomCode = String(msg.code || '');
        this.callbacks.onRoomCreated?.(this.roomCode, String(msg.hostName || 'Oyuncu 1'));
        break;
      case 'room_joined':
        this.role = 'guest';
        this.roomCode = String(msg.code || '');
        this.callbacks.onRoomJoined?.(
          this.roomCode,
          String(msg.hostName || 'Oyuncu 1'),
          String(msg.guestName || 'Oyuncu 2')
        );
        break;
      case 'match_ready':
        this.callbacks.onMatchReady?.(
          String(msg.code || ''),
          String(msg.hostName || 'Oyuncu 1'),
          String(msg.guestName || 'Oyuncu 2')
        );
        break;
      case 'rematch_start':
        this.callbacks.onRematchStart?.();
        break;
      case 'input':
        this.callbacks.onGuestInput?.(msg.payload as NetPlayerInput);
        break;
      case 'state':
        this.callbacks.onWorldState?.(msg.payload as NetWorldState);
        break;
      case 'event':
        this.callbacks.onGameEvent?.(msg.payload as NetGameEvent);
        break;
      case 'opponent_left':
        this.callbacks.onOpponentLeft?.(String(msg.reason || 'Rakip ayrıldı.'));
        break;
      case 'error':
        this.callbacks.onError?.(String(msg.message || 'Sunucu hatası.'));
        break;
    }
  }

  private send(d: unknown): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(d));
    }
  }

  public async createRoom(url: string, name: string): Promise<void> {
    await this.connect(url);
    this.send({ type: 'create_room', name });
  }

  public async joinRoom(url: string, code: string, name: string): Promise<void> {
    await this.connect(url);
    this.send({ type: 'join_room', code: code.trim().toUpperCase(), name });
  }

  public sendInput(p: NetPlayerInput): void {
    this.send({ type: 'input', payload: p });
  }

  public sendState(p: NetWorldState): void {
    this.send({ type: 'state', payload: p });
  }

  public sendEvent(p: NetGameEvent): void {
    this.send({ type: 'event', payload: p });
  }

  public sendRematch(): void {
    this.send({ type: 'rematch' });
  }

  public leaveRoom(): void {
    this.send({ type: 'leave_room' });
    this.role = null;
    this.roomCode = null;
  }

  public disconnect(): void {
    this.stopPing();
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.role = null;
    this.roomCode = null;
  }
}
