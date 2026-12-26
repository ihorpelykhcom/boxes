import { useCallback, useEffect, useRef, useState } from 'react';
import { GRID_COLS, GRID_ROWS, TOTAL_BOXES } from '../../../../worker/bitset.ts';

export const MIN_CELL = 8;
export const MAX_CELL = 52;
export const DEFAULT_CELL = 30;

export interface CameraState {
  cellSize: number;
  offsetX: number;
  offsetY: number;
  viewportW: number;
  viewportH: number;
}

export function useGridViewport() {
  const cameraRef = useRef<CameraState>({
    cellSize: DEFAULT_CELL,
    offsetX: 0,
    offsetY: 0,
    viewportW: typeof window !== 'undefined' ? window.innerWidth : 1280,
    viewportH: typeof window !== 'undefined' ? window.innerHeight : 720,
  });
  const highlightedRef = useRef<number | null>(null);
  const highlightTimerRef = useRef<number | null>(null);
  const listenersRef = useRef<Set<() => void>>(new Set());
  const [zoomPercent, setZoomPercent] = useState(100);

  const notifyCamera = useCallback(() => {
    for (const cb of listenersRef.current) cb();
  }, []);

  const subscribeCamera = useCallback((cb: () => void) => {
    listenersRef.current.add(cb);
    return () => {
      listenersRef.current.delete(cb);
    };
  }, []);

  const clamp = useCallback((x: number, y: number, cs: number, vw: number, vh: number) => {
    const maxX = Math.max(0, GRID_COLS * cs - vw);
    const maxY = Math.max(0, GRID_ROWS * cs - vh);
    return {
      offsetX: Math.max(0, Math.min(maxX, x)),
      offsetY: Math.max(0, Math.min(maxY, y)),
    };
  }, []);

  const setViewport = useCallback(
    (w: number, h: number) => {
      const cam = cameraRef.current;
      const clamped = clamp(cam.offsetX, cam.offsetY, cam.cellSize, w, h);
      cam.viewportW = w;
      cam.viewportH = h;
      cam.offsetX = clamped.offsetX;
      cam.offsetY = clamped.offsetY;
      notifyCamera();
    },
    [clamp, notifyCamera]
  );

  const panBy = useCallback(
    (dx: number, dy: number) => {
      const cam = cameraRef.current;
      const clamped = clamp(cam.offsetX + dx, cam.offsetY + dy, cam.cellSize, cam.viewportW, cam.viewportH);
      if (clamped.offsetX === cam.offsetX && clamped.offsetY === cam.offsetY) return;
      cam.offsetX = clamped.offsetX;
      cam.offsetY = clamped.offsetY;
      if ((dx !== 0 || dy !== 0) && highlightedRef.current !== null) {
        highlightedRef.current = null;
        if (highlightTimerRef.current !== null) {
          clearTimeout(highlightTimerRef.current);
          highlightTimerRef.current = null;
        }
      }
      notifyCamera();
    },
    [clamp, notifyCamera]
  );

  const zoomAt = useCallback(
    (factor: number, clientX: number, clientY: number) => {
      const cam = cameraRef.current;
      const next = Math.max(MIN_CELL, Math.min(MAX_CELL, cam.cellSize * factor));
      if (next === cam.cellSize) return;
      const worldX = (cam.offsetX + clientX) / cam.cellSize;
      const worldY = (cam.offsetY + clientY) / cam.cellSize;
      const clamped = clamp(
        worldX * next - clientX,
        worldY * next - clientY,
        next,
        cam.viewportW,
        cam.viewportH
      );
      cam.cellSize = next;
      cam.offsetX = clamped.offsetX;
      cam.offsetY = clamped.offsetY;
      setZoomPercent(Math.round((next / DEFAULT_CELL) * 100));
      notifyCamera();
    },
    [clamp, notifyCamera]
  );

  const jumpToIndex = useCallback(
    (index: number) => {
      const cam = cameraRef.current;
      const clampedIdx = Math.max(0, Math.min(TOTAL_BOXES - 1, Math.floor(index)));
      const row = Math.floor(clampedIdx / GRID_COLS);
      const col = clampedIdx % GRID_COLS;
      const targetX = col * cam.cellSize - cam.viewportW / 2 + cam.cellSize / 2;
      const targetY = row * cam.cellSize - cam.viewportH / 2 + cam.cellSize / 2;
      const clamped = clamp(targetX, targetY, cam.cellSize, cam.viewportW, cam.viewportH);
      cam.offsetX = clamped.offsetX;
      cam.offsetY = clamped.offsetY;
      highlightedRef.current = clampedIdx;
      if (highlightTimerRef.current !== null) clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = window.setTimeout(() => {
        highlightTimerRef.current = null;
        if (highlightedRef.current === clampedIdx) {
          highlightedRef.current = null;
          notifyCamera();
        }
      }, 2200);
      notifyCamera();
      return clampedIdx;
    },
    [clamp, notifyCamera]
  );

  useEffect(() => {
    const onResize = () => setViewport(window.innerWidth, window.innerHeight);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      if (highlightTimerRef.current !== null) clearTimeout(highlightTimerRef.current);
    };
  }, [setViewport]);

  return {
    cameraRef,
    highlightedRef,
    subscribeCamera,
    setViewport,
    panBy,
    zoomAt,
    jumpToIndex,
    zoomPercent,
  };
}
