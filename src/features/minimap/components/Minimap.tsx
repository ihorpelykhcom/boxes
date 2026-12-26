import { useEffect, useRef } from 'react';
import { GRID_COLS, GRID_ROWS } from '../../../../worker/bitset.ts';
import type { CameraState } from '../../grid/index.ts';
import { MINIMAP_BUCKETS, type PulseEvent } from '../../sync/index.ts';

interface MinimapProps {
  densityCountsRef: React.MutableRefObject<Uint16Array>;
  pulsesRef: React.MutableRefObject<PulseEvent[]>;
  cameraRef: React.MutableRefObject<CameraState>;
  dark: boolean;
  subscribeDraw: (cb: () => void) => () => void;
  subscribeCamera: (cb: () => void) => () => void;
  onJumpTo: (index: number) => void;
}

const SIZE = 140;
const PULSE_MS = 650;

export function Minimap({
  densityCountsRef,
  pulsesRef,
  cameraRef,
  dark,
  subscribeDraw,
  subscribeCamera,
  onJumpTo,
}: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number>(0);
  const darkRef = useRef(dark);
  darkRef.current = dark;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const draw = () => {
      rafRef.current = 0;
      const isDark = darkRef.current;

      ctx.fillStyle = isDark ? '#18181b' : '#f4f4f5';
      ctx.fillRect(0, 0, SIZE, SIZE);

      const counts = densityCountsRef.current;
      const px = SIZE / MINIMAP_BUCKETS;
      for (let y = 0; y < MINIMAP_BUCKETS; y++) {
        const rowBase = y * MINIMAP_BUCKETS;
        for (let x = 0; x < MINIMAP_BUCKETS; x++) {
          const val = counts[rowBase + x];
          if (val === 0) continue;
          const alpha = Math.min(1, 0.35 + (val / 100) * 0.65);
          ctx.fillStyle = isDark
            ? `rgba(161,161,170,${alpha})`
            : `rgba(63,63,70,${alpha})`;
          ctx.fillRect(x * px, y * px, Math.ceil(px), Math.ceil(px));
        }
      }

      const now = performance.now();
      let hasActivePulses = false;
      for (const p of pulsesRef.current) {
        const age = now - p.ts;
        if (age > PULSE_MS) continue;
        hasActivePulses = true;
        const r = Math.floor(p.index / GRID_COLS);
        const c = p.index % GRID_COLS;
        ctx.fillStyle = isDark ? '#ffffff' : '#000000';
        ctx.fillRect((c / GRID_COLS) * SIZE - 1.5, (r / GRID_ROWS) * SIZE - 1.5, 3, 3);
      }

      const cam = cameraRef.current;
      const totalW = GRID_COLS * cam.cellSize;
      const totalH = GRID_ROWS * cam.cellSize;
      const rx = (cam.offsetX / totalW) * SIZE;
      const ry = (cam.offsetY / totalH) * SIZE;
      const rw = Math.max(6, (cam.viewportW / totalW) * SIZE);
      const rh = Math.max(6, (cam.viewportH / totalH) * SIZE);

      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.8)' : 'rgba(0,0,0,0.75)';
      ctx.lineWidth = 1.25;
      ctx.strokeRect(rx, ry, rw, rh);

      if (hasActivePulses) {
        rafRef.current = requestAnimationFrame(draw);
      }
    };

    const scheduleDraw = () => {
      if (rafRef.current === 0) {
        rafRef.current = requestAnimationFrame(draw);
      }
    };

    scheduleDraw();
    const unsubDraw = subscribeDraw(scheduleDraw);
    const unsubCam = subscribeCamera(scheduleDraw);

    return () => {
      unsubDraw();
      unsubCam();
      if (rafRef.current !== 0) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, [cameraRef, dark, densityCountsRef, pulsesRef, subscribeCamera, subscribeDraw]);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = Math.max(0, Math.min(0.9999, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(0.9999, (e.clientY - rect.top) / rect.height));
    const col = Math.floor(nx * GRID_COLS);
    const row = Math.floor(ny * GRID_ROWS);
    onJumpTo(row * GRID_COLS + col);
  };

  return (
    <div className="rounded-xl border border-border bg-card p-2 shadow-sm">
      <canvas
        ref={canvasRef}
        width={SIZE}
        height={SIZE}
        onClick={handleClick}
        className="block rounded-md border border-border cursor-pointer"
        title="Натисни, щоб перейти"
      />
      <div className="mt-1.5 flex items-center justify-between px-0.5 text-[10px] text-muted-foreground tabular-nums">
        <span>1000 × 1000</span>
        <span>мапа</span>
      </div>
    </div>
  );
}
