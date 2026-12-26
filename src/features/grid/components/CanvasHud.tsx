import { Minus, Plus } from 'lucide-react';
import { Badge } from '../../../shared/ui/badge.tsx';
import { Button } from '../../../shared/ui/button.tsx';
import { Separator } from '../../../shared/ui/separator.tsx';

interface CanvasHudProps {
  zoomPercent: number;
  hoverIndex: number | null;
  onZoomOut: () => void;
  onZoomIn: () => void;
  onNavigate: (path: string) => void;
}

export function CanvasHud({
  zoomPercent,
  hoverIndex,
  onZoomOut,
  onZoomIn,
  onNavigate,
}: CanvasHudProps) {
  return (
    <div className="pointer-events-none fixed bottom-3 left-3 sm:bottom-4 sm:left-4 z-20 flex items-center gap-2">
      <div className="pointer-events-auto flex items-center gap-1 rounded-lg border border-border bg-card p-1 shadow-sm">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={onZoomOut}
          aria-label="Зменшити"
          title="Зменшити (Ctrl + Scroll)"
        >
          <Minus className="size-3.5" />
        </Button>
        <span className="min-w-[44px] text-center text-xs font-medium text-muted-foreground tabular-nums">
          {zoomPercent}%
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={onZoomIn}
          aria-label="Збільшити"
          title="Збільшити (Ctrl + Scroll)"
        >
          <Plus className="size-3.5" />
        </Button>
      </div>

      {hoverIndex !== null && (
        <Badge variant="outline" className="h-9 bg-card px-3 text-xs font-medium shadow-sm">
          #{hoverIndex.toLocaleString('en-US')}
        </Badge>
      )}

      <div className="hidden lg:flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3 text-xs text-muted-foreground shadow-sm">
        <span>Клік — перемкнути</span>
        <Separator orientation="vertical" className="h-3.5" />
        <span>Drag — рух</span>
        <Separator orientation="vertical" className="h-3.5" />
        <span>Ctrl+Scroll — масштаб</span>
      </div>

      <nav
        aria-label="Юридичні посилання"
        className="pointer-events-auto hidden sm:flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3 text-xs text-muted-foreground shadow-sm"
      >
        <button type="button" onClick={() => onNavigate('/privacy')} className="hover:text-foreground">
          Конфіденційність
        </button>
        <Separator orientation="vertical" className="h-3.5" />
        <button type="button" onClick={() => onNavigate('/terms')} className="hover:text-foreground">
          Умови
        </button>
        <Separator orientation="vertical" className="h-3.5" />
        <button type="button" onClick={() => onNavigate('/cookies')} className="hover:text-foreground">
          Cookies
        </button>
      </nav>
    </div>
  );
}
