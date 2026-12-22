import { BITSET_BYTES, countBits, createBitset, isValidIndex, setBit } from './bitset.ts';

const CHUNK_SIZE = 25_000;
const CHUNK_COUNT = BITSET_BYTES / CHUNK_SIZE;
const FLUSH_DELAY_MS = 15_000;
const MAX_OPS_PER_MESSAGE = 40;
const RATE_LIMIT_PER_SEC = 30;
const MAX_SOCKETS_PER_IP = 5;
const MAX_MESSAGE_BYTES = 1024;

interface RateState {
  windowStart: number;
  count: number;
}

interface SocketMeta {
  ip: string;
}

export class BoxesDurableObject implements DurableObject {
  private bitset: Uint8Array | null = null;
  private checkedCount = 0;
  private dirtyChunks = new Set<number>();
  private ratesByIp = new Map<string, RateState>();

  constructor(private readonly ctx: DurableObjectState) {
    this.ctx.blockConcurrencyWhile(async () => {
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS bitset_chunks (
          id INTEGER PRIMARY KEY,
          data BLOB NOT NULL
        );
      `);
      this.loadBitset();
    });
  }

  private loadBitset(): Uint8Array {
    if (this.bitset) return this.bitset;
    const next = createBitset();
    const cursor = this.ctx.storage.sql.exec<{ id: number; data: ArrayBuffer }>(
      'SELECT id, data FROM bitset_chunks ORDER BY id ASC'
    );
    for (const row of cursor) {
      if (row.id >= 0 && row.id < CHUNK_COUNT && row.data) {
        const bytes = new Uint8Array(row.data);
        next.set(bytes.subarray(0, CHUNK_SIZE), row.id * CHUNK_SIZE);
      }
    }
    this.bitset = next;
    this.checkedCount = countBits(next);
    return next;
  }

  private flushDirtyChunks(): void {
    if (this.dirtyChunks.size === 0 || !this.bitset) return;
    for (const chunkId of this.dirtyChunks) {
      const start = chunkId * CHUNK_SIZE;
      const slice = this.bitset.slice(start, start + CHUNK_SIZE);
      this.ctx.storage.sql.exec(
        'INSERT INTO bitset_chunks (id, data) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data',
        chunkId,
        slice.buffer
      );
    }
    this.dirtyChunks.clear();
  }

  private broadcast(payload: string, exclude?: WebSocket): void {
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === exclude) continue;
      try {
        ws.send(payload);
      } catch {
        // Ignore broken sockets; runtime cleans them up.
      }
    }
  }

  private onlineCount(): number {
    return this.ctx.getWebSockets().length;
  }

  private countSocketsForIp(ip: string): number {
    let count = 0;
    for (const ws of this.ctx.getWebSockets()) {
      const meta = ws.deserializeAttachment() as SocketMeta | null;
      if (meta?.ip === ip) count++;
    }
    return count;
  }

  private pruneRates(now: number): void {
    if (this.ratesByIp.size < 5000) return;
    for (const [k, st] of this.ratesByIp) {
      if (now - st.windowStart > 10_000) this.ratesByIp.delete(k);
    }
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const bitset = this.loadBitset();

    if (url.pathname === '/api/state' && request.method === 'GET') {
      return new Response(bitset.slice(), {
        status: 200,
        headers: {
          'Content-Type': 'application/octet-stream',
          'Cache-Control': 'no-store',
          'X-Boxes-Checked': String(this.checkedCount),
          'X-Boxes-Online': String(this.onlineCount()),
        },
      });
    }

    if (url.pathname === '/api/stats' && request.method === 'GET') {
      return Response.json({
        total: 1_000_000,
        checked: this.checkedCount,
        online: this.onlineCount(),
      });
    }

    if (url.pathname === '/ws') {
      if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
        return new Response('Expected WebSocket', { status: 426 });
      }
      const ip = request.headers.get('X-Client-Ip') || 'unknown';
      if (this.countSocketsForIp(ip) >= MAX_SOCKETS_PER_IP) {
        return new Response('Too many open connections', { status: 429 });
      }
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      server.serializeAttachment({ ip } satisfies SocketMeta);
      this.ctx.acceptWebSocket(server);
      const online = this.onlineCount();
      server.send(JSON.stringify({ type: 'init', checked: this.checkedCount, online }));
      this.broadcast(JSON.stringify({ type: 'online', online }), server);
      return new Response(null, { status: 101, webSocket: client });
    }

    return new Response('Not Found', { status: 404 });
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
    if (typeof message !== 'string' || message.length > MAX_MESSAGE_BYTES) return;

    let parsed: unknown;
    try {
      parsed = JSON.parse(message);
    } catch {
      return;
    }

    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      (parsed as { type?: string }).type !== 'toggle' ||
      !Array.isArray((parsed as { ops?: unknown }).ops)
    ) {
      return;
    }

    const meta = ws.deserializeAttachment() as SocketMeta | null;
    const ip = meta?.ip || 'unknown';
    const now = Date.now();
    this.pruneRates(now);

    let rate = this.ratesByIp.get(ip);
    if (!rate || now - rate.windowStart >= 1000) {
      rate = { windowStart: now, count: 0 };
      this.ratesByIp.set(ip, rate);
    }

    const rawOps = (parsed as { ops: unknown[] }).ops.slice(0, MAX_OPS_PER_MESSAGE);
    if (rate.count + rawOps.length > RATE_LIMIT_PER_SEC) {
      return;
    }
    rate.count += rawOps.length;

    const bitset = this.loadBitset();
    const applied: Array<[number, 0 | 1]> = [];

    for (const item of rawOps) {
      if (!Array.isArray(item) || item.length !== 2) continue;
      const [idx, val] = item;
      if (!isValidIndex(idx as number)) continue;
      if (val !== 0 && val !== 1) continue;
      const boolVal = val === 1;
      if (setBit(bitset, idx as number, boolVal)) {
        this.checkedCount += boolVal ? 1 : -1;
        this.dirtyChunks.add(Math.floor(((idx as number) >>> 3) / CHUNK_SIZE));
        applied.push([idx as number, val]);
      }
    }

    if (applied.length > 0) {
      this.broadcast(
        JSON.stringify({ type: 'patch', ops: applied, checked: this.checkedCount })
      );
      const currentAlarm = await this.ctx.storage.getAlarm();
      if (currentAlarm === null) {
        await this.ctx.storage.setAlarm(Date.now() + FLUSH_DELAY_MS);
      }
    }
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    try {
      ws.close();
    } catch {
      // Already closed.
    }
    this.broadcast(
      JSON.stringify({ type: 'online', online: Math.max(0, this.onlineCount() - 1) }),
      ws
    );
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    try {
      ws.close(1011, 'WebSocket error');
    } catch {
      // Ignore.
    }
  }

  async alarm(): Promise<void> {
    this.flushDirtyChunks();
  }
}
