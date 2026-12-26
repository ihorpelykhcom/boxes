import { useCallback, useEffect, useRef } from 'react';
import { GRID_COLS, GRID_ROWS, getBit } from '../../../../worker/bitset.ts';
import type { PulseEvent } from '../../sync/index.ts';
import type { CameraState } from '../hooks/useGridViewport.ts';

interface CheckboxCanvasProps {
  bitsetRef: React.MutableRefObject<Uint8Array>;
  pulsesRef: React.MutableRefObject<PulseEvent[]>;
  cameraRef: React.MutableRefObject<CameraState>;
  highlightedRef: React.MutableRefObject<number | null>;
  dark: boolean;
  subscribeDraw: (cb: () => void) => () => void;
  subscribeCamera: (cb: () => void) => () => void;
  onViewportResize: (w: number, h: number) => void;
  onPan: (dx: number, dy: number) => void;
  onZoomAt: (factor: number, clientX: number, clientY: number) => void;
  onToggle: (index: number) => void;
  onHoverIndex: (index: number | null) => void;
}

const GAP_RATIO = 0.18;
const PULSE_MS = 650;

export function CheckboxCanvas({
  bitsetRef,
  pulsesRef,
  cameraRef,
  highlightedRef,
  dark,
  subscribeDraw,
  subscribeCamera,
  onViewportResize,
  onPan,
  onZoomAt,
  onToggle,
  onHoverIndex,
}: CheckboxCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hoverRef = useRef<number | null>(null);
  const rafRef = useRef<number>(0);
  const lastHoverSentRef = useRef<number | null>(null);
  const darkRef = useRef<boolean>(dark);
  darkRef.current = dark;

  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragRef = useRef<{ moved: boolean; lastX: number; lastY: number }>({
    moved: false,
    lastX: 0,
    lastY: 0,
  });
  const pinchDistRef = useRef<number | null>(null);

  const screenToIndex = useCallback(
    (clientX: number, clientY: number): number | null => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      const { cellSize, offsetX, offsetY } = cameraRef.current;
      const col = Math.floor((clientX - rect.left + offsetX) / cellSize);
      const row = Math.floor((clientY - rect.top + offsetY) / cellSize);
      if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return null;
      return row * GRID_COLS + col;
    },
    [cameraRef]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const draw = () => {
      rafRef.current = 0;

      const isDark = darkRef.current;
      const cam = cameraRef.current;
      const width = cam.viewportW;
      const height = cam.viewportH;
      const size = cam.cellSize;
      const ox = cam.offsetX;
      const oy = cam.offsetY;
      const bitset = bitsetRef.current;
      const pulses = pulsesRef.current;
      const now = performance.now();

      const bgColor = isDark ? '#121214' : '#f4f4f5';
      const cellBg = isDark ? '#1a1a1e' : '#ffffff';
      const cellBorder = isDark ? 'rgba(255,255,255,0.065)' : 'rgba(0,0,0,0.08)';
      const checkedBg = isDark ? '#3f3f46' : '#3f3f46';
      const checkedBorder = isDark ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.22)';
      const checkStroke = isDark ? '#e4e4e7' : '#fafafa';
      const hoverBorder = isDark ? 'rgba(228,228,231,0.42)' : 'rgba(39,39,42,0.45)';
      const hiBorder = isDark ? '#d4d4d8' : '#27272a';

      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, width, height);

      const gap = Math.max(1, size * GAP_RATIO);
      const box = Math.max(1, size - gap);
      const radius = size >= 15 ? Math.min(5, box * 0.22) : 0;

      const startCol = Math.max(0, Math.floor(ox / size));
      const endCol = Math.min(GRID_COLS - 1, Math.ceil((ox + width) / size));
      const startRow = Math.max(0, Math.floor(oy / size));
      const endRow = Math.min(GRID_ROWS - 1, Math.ceil((oy + height) / size));

      // Unchecked cells
      ctx.fillStyle = cellBg;
      ctx.beginPath();
      for (let r = startRow; r <= endRow; r++) {
        const y = r * size - oy + gap * 0.5;
        const rowBase = r * GRID_COLS;
        for (let c = startCol; c <= endCol; c++) {
          if (getBit(bitset, rowBase + c)) continue;
          const x = c * size - ox + gap * 0.5;
          if (radius > 0) ctx.roundRect(x, y, box, box, radius);
          else ctx.rect(x, y, box, box);
        }
      }
      ctx.fill();

      if (size >= 14) {
        ctx.strokeStyle = cellBorder;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Checked cells
      ctx.fillStyle = checkedBg;
      ctx.beginPath();
      for (let r = startRow; r <= endRow; r++) {
        const y = r * size - oy + gap * 0.5;
        const rowBase = r * GRID_COLS;
        for (let c = startCol; c <= endCol; c++) {
          if (!getBit(bitset, rowBase + c)) continue;
          const x = c * size - ox + gap * 0.5;
          if (radius > 0) ctx.roundRect(x, y, box, box, radius);
          else ctx.rect(x, y, box, box);
        }
      }
      ctx.fill();
      if (size >= 14) {
        ctx.strokeStyle = checkedBorder;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Crisp checkmarks
      if (size >= 18) {
        ctx.strokeStyle = checkStroke;
        ctx.lineWidth = Math.max(1.75, box * 0.11);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        for (let r = startRow; r <= endRow; r++) {
          const y = r * size - oy + gap * 0.5;
          const rowBase = r * GRID_COLS;
          for (let c = startCol; c <= endCol; c++) {
            if (!getBit(bitset, rowBase + c)) continue;
            const x = c * size - ox + gap * 0.5;
            ctx.moveTo(x + box * 0.27, y + box * 0.52);
            ctx.lineTo(x + box * 0.44, y + box * 0.69);
            ctx.lineTo(x + box * 0.74, y + box * 0.34);
          }
        }
        ctx.stroke();
      }

      // Hover border
      const hover = hoverRef.current;
      if (hover !== null && size >= 10) {
        const hr = Math.floor(hover / GRID_COLS);
        const hc = hover % GRID_COLS;
        const hx = hc * size - ox + gap * 0.5;
        const hy = hr * size - oy + gap * 0.5;
        ctx.strokeStyle = hoverBorder;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        if (radius > 0) ctx.roundRect(hx - 1, hy - 1, box + 2, box + 2, radius + 1);
        else ctx.rect(hx - 1, hy - 1, box + 2, box + 2);
        ctx.stroke();
      }

      // Jump highlight
      const hi = highlightedRef.current;
      let keepAnimating = false;
      if (hi !== null) {
        const hr = Math.floor(hi / GRID_COLS);
        const hc = hi % GRID_COLS;
        const hx = hc * size - ox + gap * 0.5;
        const hy = hr * size - oy + gap * 0.5;
        const pulse = 0.45 + 0.55 * Math.sin(now / 180);
        ctx.strokeStyle = hiBorder;
        ctx.globalAlpha = pulse;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(hx - 3, hy - 3, box + 6, box + 6, Math.max(3, radius + 2));
        ctx.stroke();
        ctx.globalAlpha = 1;
        keepAnimating = true;
      }

      // Subtle monochrome click ripples
      let write = 0;
      for (let i = 0; i < pulses.length; i++) {
        const p = pulses[i];
        const age = now - p.ts;
        if (age > PULSE_MS) continue;
        pulses[write++] = p;
        keepAnimating = true;
        const t = age / PULSE_MS;
        const pr = Math.floor(p.index / GRID_COLS);
        const pc = p.index % GRID_COLS;
        const cx = pc * size - ox + size * 0.5;
        const cy = pr * size - oy + size * 0.5;
        if (cx < -60 || cy < -60 || cx > width + 60 || cy > height + 60) continue;
        ctx.beginPath();
        ctx.arc(cx, cy, box * (0.5 + t * 0.9), 0, Math.PI * 2);
        ctx.strokeStyle = isDark
          ? `rgba(255,255,255,${(1 - t) * 0.42})`
          : `rgba(0,0,0,${(1 - t) * 0.32})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      pulses.length = write;

      if (hoverRef.current !== lastHoverSentRef.current) {
        lastHoverSentRef.current = hoverRef.current;
        onHoverIndex(hoverRef.current);
      }

      if (keepAnimating) {
        rafRef.current = requestAnimationFrame(draw);
      }
    };

    const scheduleDraw = () => {
      if (rafRef.current === 0) {
        rafRef.current = requestAnimationFrame(draw);
      }
    };

    const applySize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(canvas.clientWidth));
      const h = Math.max(1, Math.floor(canvas.clientHeight));
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      onViewportResize(w, h);
      scheduleDraw();
    };

    const ro = new ResizeObserver(applySize);
    ro.observe(canvas);
    applySize();

    const unsubDraw = subscribeDraw(scheduleDraw);
    const unsubCam = subscribeCamera(scheduleDraw);

    return () => {
      ro.disconnect();
      unsubDraw();
      unsubCam();
      if (rafRef.current !== 0) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, [
    bitsetRef,
    cameraRef,
    dark,
    highlightedRef,
    onHoverIndex,
    onViewportResize,
    pulsesRef,
    subscribeCamera,
    subscribeDraw,
  ]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    e.currentTarget.setPointerCapture(e.pointerId);
    if (pointersRef.current.size === 1) {
      dragRef.current = { moved: false, lastX: e.clientX, lastY: e.clientY };
      pinchDistRef.current = null;
    } else if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      pinchDistRef.current = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      dragRef.current.moved = true;
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pointers = pointersRef.current;
    if (pointers.has(e.pointerId)) {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (pointers.size === 2) {
      const pts = Array.from(pointers.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      if (pinchDistRef.current && dist > 0) {
        const midX = (pts[0].x + pts[1].x) / 2;
        const midY = (pts[0].y + pts[1].y) / 2;
        onZoomAt(dist / pinchDistRef.current, midX, midY);
      }
      pinchDistRef.current = dist;
      return;
    }

    if (pointers.size === 1) {
      const dx = e.clientX - dragRef.current.lastX;
      const dy = e.clientY - dragRef.current.lastY;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) dragRef.current.moved = true;
      if (dragRef.current.moved) onPan(-dx, -dy);
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;
    }

    const idx = screenToIndex(e.clientX, e.clientY);
    if (idx !== hoverRef.current) {
      hoverRef.current = idx;
      if (rafRef.current === 0) onHoverIndex(idx);
      const canvas = canvasRef.current;
      if (canvas) onPan(0, 0);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasSingle = pointersRef.current.size === 1;
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) pinchDistRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Already released.
    }
    if (wasSingle && !dragRef.current.moved) {
      const idx = screenToIndex(e.clientX, e.clientY);
      if (idx !== null) onToggle(idx);
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onNativeWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        const factor = e.deltaY < 0 ? 1.14 : 1 / 1.14;
        onZoomAt(factor, e.clientX, e.clientY);
      } else {
        onPan(e.deltaX, e.deltaY);
      }
    };
    canvas.addEventListener('wheel', onNativeWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onNativeWheel);
  }, [onPan, onZoomAt]);

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={() => {
        if (hoverRef.current !== null) {
          hoverRef.current = null;
          onHoverIndex(null);
        }
      }}
      className="block h-full w-full touch-none cursor-pointer"
    />
  );
}
