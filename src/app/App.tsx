import { useCallback, useEffect, useRef, useState } from 'react';
import { CanvasHud, CheckboxCanvas, useGridViewport } from '../features/grid/index.ts';
import { LegalPage } from '../features/legal/LegalPage.tsx';
import type { LegalDocType } from '../features/legal/legalData.ts';
import { Minimap } from '../features/minimap/index.ts';
import { TurnstileGate, useBoxesSocket } from '../features/sync/index.ts';
import { JumpBar, StatsHeader } from '../features/toolbar/index.ts';
import { Badge } from '../shared/ui/badge.tsx';

function parseLegalPath(pathname: string): LegalDocType | null {
  if (pathname === '/privacy') return 'privacy';
  if (pathname === '/terms') return 'terms';
  if (pathname === '/cookies') return 'cookies';
  return null;
}

export function App() {
  const [pathname, setPathname] = useState<string>(() => window.location.pathname);
  const [dark, setDark] = useState<boolean>(() =>
    document.documentElement.classList.contains('dark')
  );

  useEffect(() => {
    const onPop = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((nextPath: string) => {
    if (nextPath !== window.location.pathname) {
      window.history.pushState({}, '', nextPath);
      setPathname(nextPath);
      window.scrollTo({ top: 0 });
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle('dark', next);
      try {
        localStorage.setItem('boxes-theme', next ? 'dark' : 'light');
      } catch {
        // Ignore.
      }
      return next;
    });
  }, []);

  const {
    ready,
    bitsetRef,
    densityCountsRef,
    pulsesRef,
    subscribeDraw,
    checkedCount,
    connection,
    turnstileSiteKey,
    turnstileToken,
    setTurnstileToken,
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

  const legalType = parseLegalPath(pathname);
  if (legalType) {
    return (
      <LegalPage
        type={legalType}
        dark={dark}
        onToggleTheme={toggleTheme}
        onNavigate={navigate}
      />
    );
  }

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-background text-foreground">
      <header className="z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-background px-3 sm:px-5">
        <StatsHeader
          checkedCount={checkedCount}
          connection={connection}
        />
        <JumpBar
          dark={dark}
          showMinimap={showMinimap}
          checkedCount={checkedCount}
          onToggleTheme={toggleTheme}
          onToggleMinimap={() => setShowMinimap((v) => !v)}
          onJump={handleJump}
          onNavigate={navigate}
        />
      </header>

      <main className="relative flex-1 overflow-hidden">
        <CheckboxCanvas
          bitsetRef={bitsetRef}
          pulsesRef={pulsesRef}
          cameraRef={cameraRef}
          highlightedRef={highlightedRef}
          dark={dark}
          subscribeDraw={subscribeDraw}
          subscribeCamera={subscribeCamera}
          onViewportResize={setViewport}
          onPan={panBy}
          onZoomAt={zoomAt}
          onToggle={toggleBox}
          onHoverIndex={setHoverIndex}
        />

        {toast && (
          <div className="pointer-events-none fixed left-1/2 top-18 z-30 -translate-x-1/2">
            <Badge variant="default" className="px-3 py-1 text-xs shadow-sm">
              {toast}
            </Badge>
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
          onNavigate={navigate}
        />

        {showMinimap && (
          <div className="fixed bottom-3 right-3 sm:bottom-4 sm:right-4 z-20 hidden sm:block">
            <Minimap
              densityCountsRef={densityCountsRef}
              pulsesRef={pulsesRef}
              cameraRef={cameraRef}
              dark={dark}
              subscribeDraw={subscribeDraw}
              subscribeCamera={subscribeCamera}
              onJumpTo={handleJump}
            />
          </div>
        )}

        {!ready && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-background/85">
            <span className="text-sm text-muted-foreground">Завантаження…</span>
          </div>
        )}

        {turnstileSiteKey && !turnstileToken && (
          <TurnstileGate
            siteKey={turnstileSiteKey}
            dark={dark}
            onToken={setTurnstileToken}
            onNavigate={navigate}
          />
        )}
      </main>
    </div>
  );
}
