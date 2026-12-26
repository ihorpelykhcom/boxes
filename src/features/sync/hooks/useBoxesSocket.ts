import { useCallback, useEffect, useRef, useState } from 'react';
import {
  GRID_COLS,
  countBits,
  createBitset,
  getBit,
  setBit,
} from '../../../../worker/bitset.ts';
import { BUCKET_STEP, MINIMAP_BUCKETS, type ConnectionState, type PulseEvent } from '../types.ts';

const LOCAL_CLICKS_KEY = 'boxes_my_clicks_v1';
const BATCH_MS = 80;
const viteEnv = (import.meta as ImportMeta & { env?: Record<string, string | boolean | undefined> }).env;
const API_BASE_URL = String(
  viteEnv?.VITE_API_BASE_URL ?? (viteEnv?.PROD ? '/v1/boxes' : '')
).replace(/\/+$/, '');
const USE_GO_API = Boolean(API_BASE_URL);

function indexToBucket(index: number): number {
  const row = Math.floor(index / GRID_COLS);
  const col = index % GRID_COLS;
  return Math.floor(row / BUCKET_STEP) * MINIMAP_BUCKETS + Math.floor(col / BUCKET_STEP);
}

function rebuildDensityCounts(bitset: Uint8Array, out: Uint16Array): void {
  out.fill(0);
  for (let i = 0; i < bitset.length; i++) {
    let byte = bitset[i];
    if (byte === 0) continue;
    const baseIdx = i << 3;
    for (let b = 0; b < 8; b++) {
      if ((byte & (1 << b)) !== 0) {
        out[indexToBucket(baseIdx + b)]++;
      }
    }
  }
}

export function useBoxesSocket() {
  const bitsetRef = useRef<Uint8Array>(createBitset());
  const densityCountsRef = useRef<Uint16Array>(new Uint16Array(MINIMAP_BUCKETS * MINIMAP_BUCKETS));
  const pulsesRef = useRef<PulseEvent[]>([]);
  const listenersRef = useRef<Set<() => void>>(new Set());

  const [ready, setReady] = useState(false);
  const [checkedCount, setCheckedCount] = useState(0);
  const [onlineCount, setOnlineCount] = useState(1);
  const [connection, setConnection] = useState<ConnectionState>('connecting');
  const [turnstileSiteKey, setTurnstileSiteKey] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [myClicks, setMyClicks] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(LOCAL_CLICKS_KEY) || '0') || 0;
    } catch {
      return 0;
    }
  });

  const wsRef = useRef<WebSocket | null>(null);
  const sseRef = useRef<EventSource | null>(null);
  const pendingOpsRef = useRef<Map<number, 0 | 1>>(new Map());
  const flushTimerRef = useRef<number | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const retryDelayRef = useRef<number>(800);
  const unmountedRef = useRef(false);

  const notifyDraw = useCallback(() => {
    for (const cb of listenersRef.current) cb();
  }, []);

  const subscribeDraw = useCallback((cb: () => void) => {
    listenersRef.current.add(cb);
    return () => {
      listenersRef.current.delete(cb);
    };
  }, []);

  const pushPulse = useCallback((index: number, value: boolean, mine: boolean) => {
    const arr = pulsesRef.current;
    arr.push({ index, value, ts: performance.now(), mine });
    if (arr.length > 180) {
      arr.splice(0, arr.length - 180);
    }
  }, []);

  const flushPending = useCallback(() => {
    flushTimerRef.current = null;
    if (pendingOpsRef.current.size === 0) return;

    if (USE_GO_API) {
      const ops: Array<[number, 0 | 1]> = [];
      for (const [idx, val] of pendingOpsRef.current.entries()) {
        ops.push([idx, val]);
        if (ops.length >= 40) break;
      }
      for (const [idx] of ops) pendingOpsRef.current.delete(idx);

      void fetch(`${API_BASE_URL}/toggle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ops }),
      }).catch(() => {
        // Ignore transient network errors; SSE keeps clients in sync.
      });

      if (pendingOpsRef.current.size > 0) {
        flushTimerRef.current = window.setTimeout(flushPending, BATCH_MS);
      }
      return;
    }

    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;

    const ops: Array<[number, 0 | 1]> = [];
    for (const [idx, val] of pendingOpsRef.current.entries()) {
      ops.push([idx, val]);
      if (ops.length >= 40) break;
    }
    for (const [idx] of ops) pendingOpsRef.current.delete(idx);

    ws.send(JSON.stringify({ type: 'toggle', ops }));

    if (pendingOpsRef.current.size > 0) {
      flushTimerRef.current = window.setTimeout(flushPending, BATCH_MS);
    }
  }, []);

  const toggleBox = useCallback(
    (index: number) => {
      const bitset = bitsetRef.current;
      const nextVal = !getBit(bitset, index);
      if (!setBit(bitset, index, nextVal)) return;

      const bucket = indexToBucket(index);
      const prevBucketCount = densityCountsRef.current[bucket];
      densityCountsRef.current[bucket] = Math.max(0, prevBucketCount + (nextVal ? 1 : -1));

      setCheckedCount((prev) => prev + (nextVal ? 1 : -1));
      pushPulse(index, nextVal, true);
      notifyDraw();

      setMyClicks((prev) => {
        const next = prev + 1;
        try {
          localStorage.setItem(LOCAL_CLICKS_KEY, String(next));
        } catch {
          // Ignore storage quota errors.
        }
        return next;
      });

      pendingOpsRef.current.set(index, nextVal ? 1 : 0);
      if (flushTimerRef.current === null) {
        flushTimerRef.current = window.setTimeout(flushPending, BATCH_MS);
      }
    },
    [flushPending, notifyDraw, pushPulse]
  );

  useEffect(() => {
    unmountedRef.current = false;

    const loadInitial = async () => {
      try {
        const cfgUrl = USE_GO_API ? `${API_BASE_URL}/config` : '/api/config';
        const stateUrl = USE_GO_API ? `${API_BASE_URL}/state` : '/api/state';
        const [cfgRes, stateRes] = await Promise.all([
          fetch(cfgUrl, { cache: 'no-store' }).catch(() => null),
          fetch(stateUrl, { cache: 'no-store' }),
        ]);

        let siteKey: string | null = null;
        if (cfgRes && cfgRes.ok) {
          const cfg = (await cfgRes.json()) as { turnstileSiteKey?: string | null };
          siteKey = cfg.turnstileSiteKey ?? null;
          if (!unmountedRef.current) setTurnstileSiteKey(siteKey);
        }

        if (!stateRes.ok) throw new Error('state_fetch_failed');
        const buf = await stateRes.arrayBuffer();
        const incoming = new Uint8Array(buf);
        if (incoming.length === bitsetRef.current.length) {
          bitsetRef.current.set(incoming);
          rebuildDensityCounts(bitsetRef.current, densityCountsRef.current);
          setCheckedCount(countBits(bitsetRef.current));
          notifyDraw();
        }
        const onlineHeader = Number(stateRes.headers.get('X-Boxes-Online'));
        if (Number.isFinite(onlineHeader) && onlineHeader > 0) {
          setOnlineCount(onlineHeader);
        }
        return siteKey;
      } catch {
        return null;
      } finally {
        if (!unmountedRef.current) setReady(true);
      }
    };

    const handleIncomingMessage = (rawData: string) => {
      let msg: { type?: string; checked?: number; online?: number; ops?: Array<[number, 0 | 1]> };
      try {
        msg = JSON.parse(rawData);
      } catch {
        return;
      }

      if (msg.type === 'init') {
        if (typeof msg.checked === 'number') setCheckedCount(msg.checked);
        if (typeof msg.online === 'number') setOnlineCount(Math.max(1, msg.online));
        return;
      }

      if (msg.type === 'online' && typeof msg.online === 'number') {
        setOnlineCount(Math.max(1, msg.online));
        return;
      }

      if (msg.type === 'patch' && Array.isArray(msg.ops)) {
        let changed = false;
        for (const [idx, val] of msg.ops) {
          if (pendingOpsRef.current.has(idx)) continue;
          const boolVal = val === 1;
          if (setBit(bitsetRef.current, idx, boolVal)) {
            const bucket = indexToBucket(idx);
            densityCountsRef.current[bucket] = Math.max(
              0,
              densityCountsRef.current[bucket] + (boolVal ? 1 : -1)
            );
            changed = true;
            pushPulse(idx, boolVal, false);
          }
        }
        if (changed) notifyDraw();
        if (typeof msg.checked === 'number') setCheckedCount(msg.checked);
      }
    };

    const connectSSE = () => {
      if (unmountedRef.current) return;
      const es = new EventSource(`${API_BASE_URL}/events`);
      sseRef.current = es;

      es.addEventListener('open', () => {
        retryDelayRef.current = 800;
        if (!unmountedRef.current) setConnection('live');
        if (pendingOpsRef.current.size > 0 && flushTimerRef.current === null) {
          flushTimerRef.current = window.setTimeout(flushPending, BATCH_MS);
        }
      });

      es.addEventListener('message', (event) => {
        if (typeof event.data === 'string') handleIncomingMessage(event.data);
      });

      es.addEventListener('error', () => {
        if (unmountedRef.current) return;
        setConnection('reconnecting');
      });
    };

    const connect = (token?: string | null) => {
      if (unmountedRef.current) return;
      if (USE_GO_API) {
        connectSSE();
        return;
      }
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const qs = token ? `?token=${encodeURIComponent(token)}` : '';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws${qs}`);
      wsRef.current = ws;

      ws.addEventListener('open', () => {
        retryDelayRef.current = 800;
        if (!unmountedRef.current) setConnection('live');
        if (pendingOpsRef.current.size > 0 && flushTimerRef.current === null) {
          flushTimerRef.current = window.setTimeout(flushPending, BATCH_MS);
        }
      });

      ws.addEventListener('message', (event) => {
        if (typeof event.data === 'string') handleIncomingMessage(event.data);
      });

      ws.addEventListener('close', () => {
        if (unmountedRef.current) return;
        setConnection('reconnecting');
        const delay = retryDelayRef.current;
        retryDelayRef.current = Math.min(delay * 1.8, 12_000);
        reconnectTimerRef.current = window.setTimeout(() => connect(token), delay);
      });

      ws.addEventListener('error', () => {
        try {
          ws.close();
        } catch {
          // Ignore.
        }
      });
    };

    if (turnstileToken) {
      connect(turnstileToken);
    } else {
      void loadInitial().then((siteKey) => {
        if (!siteKey) connect(null);
      });
    }

    return () => {
      unmountedRef.current = true;
      if (flushTimerRef.current !== null) clearTimeout(flushTimerRef.current);
      if (reconnectTimerRef.current !== null) clearTimeout(reconnectTimerRef.current);
      wsRef.current?.close();
      sseRef.current?.close();
    };
  }, [flushPending, notifyDraw, pushPulse, turnstileToken]);

  return {
    ready,
    bitsetRef,
    densityCountsRef,
    pulsesRef,
    subscribeDraw,
    checkedCount,
    onlineCount,
    connection,
    myClicks,
    turnstileSiteKey,
    turnstileToken,
    setTurnstileToken,
    toggleBox,
  };
}
