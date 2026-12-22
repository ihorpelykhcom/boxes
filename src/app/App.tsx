import { useCallback, useEffect, useRef, useState } from 'react';
import { CanvasHud, CheckboxCanvas, useGridViewport } from '../features/grid/index.ts';
import { Minimap } from '../features/minimap/index.ts';
import { useBoxesSocket } from '../features/sync/index.ts';
import { JumpBar, StatsHeader } from '../features/toolbar/index.ts';

export function App() {
  const {
    ready,
    bitsetRef,
    densityCountsRef,
    pulsesRef,
    subscribeDraw,
    checkedCount,
    onlineCount,
    connection,
    myClicks,
    toggleBox,
  } = useBoxesSocket();

  const {
    cameraRef,
    highlightedRef,
    subscribeCamera,
    setViewport,
    panBy,
    zoomAt,
    jumpToIndex,
    zoomPercent,
  } = useGridViewport();

  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [showMinimap, setShowMinimap] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const handleJump = useCallback(
    (index: number) => {
      const target = jumpToIndex(index);
      setToast(`#${target.toLocaleString('en-US')}`);
      if (toastTimerRef.current !== null) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => setToast(null), 1800);
    },
    [jumpToIndex]
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) clearTimeout(toastTimerRef.current);
    };
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#09090b]">
      <CheckboxCanvas
        bitsetRef={bitsetRef}
        pulsesRef={pulsesRef}
        cameraRef={cameraRef}
        highlightedRef={highlightedRef}
        subscribeDraw={subscribeDraw}
        subscribeCamera={subscribeCamera}
        onViewportResize={setViewport}
        onPan={panBy}
        onZoomAt={zoomAt}
        onToggle={toggleBox}
        onHoverIndex={setHoverIndex}
      />

      {/* Top Floating Bar */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-wrap items-start justify-between gap-2 p-3 sm:p-4">
        <StatsHeader
          checkedCount={checkedCount}
          onlineCount={onlineCount}
          myClicks={myClicks}
          connection={connection}
        />
        <JumpBar
          showMinimap={showMinimap}
          onToggleMinimap={() => setShowMinimap((v) => !v)}
          onJump={handleJump}
        />
      </header>

      {/* Jump Toast */}
      {toast && (
        <div className="pointer-events-none fixed left-1/2 top-20 z-30 -translate-x-1/2">
          <div className="glass-panel rounded-full px-3.5 py-1 text-xs font-mono-num text-amber-300">
            Jumped to {toast}
          </div>
        </div>
      )}

      <CanvasHud
        zoomPercent={zoomPercent}
        hoverIndex={hoverIndex}
        onZoomOut={() =>
          zoomAt(1 / 1.25, cameraRef.current.viewportW / 2, cameraRef.current.viewportH / 2)
        }
        onZoomIn={() =>
          zoomAt(1.25, cameraRef.current.viewportW / 2, cameraRef.current.viewportH / 2)
        }
      />

      {showMinimap && (
        <div className="fixed bottom-3 right-3 sm:bottom-4 sm:right-4 z-20 hidden sm:block">
          <Minimap
            densityCountsRef={densityCountsRef}
            pulsesRef={pulsesRef}
            cameraRef={cameraRef}
            subscribeDraw={subscribeDraw}
            subscribeCamera={subscribeCamera}
            onJumpTo={handleJump}
          />
        </div>
      )}

      {!ready && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#09090b]/90 backdrop-blur-md">
          <div className="glass-panel flex items-center gap-3 rounded-2xl px-5 py-3.5 text-sm text-zinc-200">
            <span className="h-2 w-2 rounded-full bg-sky-400 animate-pulse" />
            Завантаження 1,000,000 галочок…
          </div>
        </div>
      )}
    </div>
  );
}
