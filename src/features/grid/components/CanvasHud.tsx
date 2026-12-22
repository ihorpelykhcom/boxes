import { Minus, Plus } from 'lucide-react';

interface CanvasHudProps {
  zoomPercent: number;
  hoverIndex: number | null;
  onZoomOut: () => void;
  onZoomIn: () => void;
}

export function CanvasHud({ zoomPercent, hoverIndex, onZoomOut, onZoomIn }: CanvasHudProps) {
  return (
    <div className="pointer-events-none fixed bottom-3 left-3 sm:bottom-4 sm:left-4 z-20 flex flex-wrap items-center gap-2">
      <div className="glass-panel pointer-events-auto flex items-center gap-0.5 rounded-xl p-1">
        <button
          type="button"
          onClick={onZoomOut}
          aria-label="Зменшити"
          title="Зменшити (Ctrl + Scroll)"
          className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-300 transition hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="min-w-[44px] text-center text-[11px] font-mono-num text-zinc-400">
          {zoomPercent}%
        </span>
        <button
          type="button"
          onClick={onZoomIn}
          aria-label="Збільшити"
          title="Збільшити (Ctrl + Scroll)"
          className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-300 transition hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      {hoverIndex !== null && (
        <div className="glass-panel rounded-xl px-3 py-1.5 text-xs font-mono-num text-zinc-200">
          #{hoverIndex.toLocaleString('en-US')}
        </div>
      )}

      <div className="glass-panel hidden lg:flex items-center gap-2 rounded-xl px-3 py-1.5 text-[11px] text-zinc-400">
        <span>Click — toggle</span>
        <span className="text-zinc-600">·</span>
        <span>Drag — pan</span>
        <span className="text-zinc-600">·</span>
        <span>Ctrl+Scroll — zoom</span>
      </div>
    </div>
  );
}
