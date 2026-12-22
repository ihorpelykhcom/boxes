import { Map, Menu, Moon, Search, Shuffle, Sun, Users, X } from 'lucide-react';
import { useState } from 'react';
import { TOTAL_BOXES } from '../../../../worker/bitset.ts';
import { Button } from '../../../shared/ui/button.tsx';
import { Input } from '../../../shared/ui/input.tsx';
import { Separator } from '../../../shared/ui/separator.tsx';

interface JumpBarProps {
  dark: boolean;
  showMinimap: boolean;
  checkedCount: number;
  onlineCount: number;
  myClicks: number;
  onToggleTheme: () => void;
  onToggleMinimap: () => void;
  onJump: (index: number) => void;
}

export function JumpBar({
  dark,
  showMinimap,
  checkedCount,
  onlineCount,
  myClicks,
  onToggleTheme,
  onToggleMinimap,
  onJump,
}: JumpBarProps) {
  const [value, setValue] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  const ratio = Math.min(100, (checkedCount / TOTAL_BOXES) * 100);
  const percentLabel = ratio.toFixed(checkedCount > 0 && checkedCount < 1000 ? 3 : 2);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = value.replace(/\D/g, '');
    if (!raw) return;
    onJump(Number(raw));
    setMenuOpen(false);
  };

  return (
    <div className="relative flex items-center gap-1.5 shrink-0">
      {/* Desktop controls */}
      <form onSubmit={handleSubmit} className="hidden sm:flex items-center gap-1.5">
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-2.5 size-3.5 text-muted-foreground" />
          <Input
            type="text"
            inputMode="numeric"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="#0 – 999999"
            aria-label="Перейти до номера галочки"
            className="w-36 pl-8 tabular-nums"
          />
        </div>

        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => onJump(Math.floor(Math.random() * TOTAL_BOXES))}
          title="Випадкова галочка"
          aria-label="Випадкова галочка"
        >
          <Shuffle className="size-3.5" />
        </Button>

        <Button
          type="button"
          variant={showMinimap ? 'secondary' : 'outline'}
          size="icon"
          onClick={onToggleMinimap}
          title="Мапа"
          aria-label="Показати або сховати мапу"
        >
          <Map className="size-3.5" />
        </Button>

        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={onToggleTheme}
          title={dark ? 'Світла тема' : 'Темна тема'}
          aria-label="Змінити тему"
        >
          {dark ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
        </Button>
      </form>

      {/* Mobile burger button */}
      <Button
        type="button"
        variant="outline"
        size="icon"
        onClick={() => setMenuOpen((v) => !v)}
        aria-label="Меню"
        aria-expanded={menuOpen}
        className="sm:hidden"
      >
        {menuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
      </Button>

      {/* Mobile dropdown panel */}
      {menuOpen && (
        <>
          <div
            className="fixed inset-0 z-30 sm:hidden"
            onClick={() => setMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="fixed right-3 top-16 z-40 w-[calc(100vw-24px)] max-w-xs rounded-xl border border-border bg-card p-3.5 shadow-lg sm:hidden">
            <div className="grid grid-cols-3 gap-2 text-center text-xs tabular-nums">
              <div className="rounded-lg border border-border bg-background/60 p-2">
                <div className="text-[10px] text-muted-foreground">Увімкнено</div>
                <div className="mt-0.5 font-semibold text-foreground">
                  {checkedCount.toLocaleString('en-US')}
                </div>
                <div className="text-[10px] text-muted-foreground">{percentLabel}%</div>
              </div>
              <div className="rounded-lg border border-border bg-background/60 p-2">
                <div className="text-[10px] text-muted-foreground">Онлайн</div>
                <div className="mt-0.5 inline-flex items-center justify-center gap-1 font-semibold text-foreground">
                  <Users className="size-3" />
                  {onlineCount}
                </div>
              </div>
              <div className="rounded-lg border border-border bg-background/60 p-2">
                <div className="text-[10px] text-muted-foreground">Мої</div>
                <div className="mt-0.5 font-semibold text-foreground">{myClicks}</div>
              </div>
            </div>

            <Separator className="my-3" />

            <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
                <Input
                  type="text"
                  inputMode="numeric"
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder="#0 – 999999"
                  aria-label="Перейти до номера галочки"
                  className="pl-8 tabular-nums"
                />
              </div>
              <Button type="submit" size="sm">
                Перейти
              </Button>
            </form>

            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  onJump(Math.floor(Math.random() * TOTAL_BOXES));
                  setMenuOpen(false);
                }}
              >
                <Shuffle className="size-3.5" />
                Випадкова
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  onToggleTheme();
                  setMenuOpen(false);
                }}
              >
                {dark ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
                {dark ? 'Світла' : 'Темна'}
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
