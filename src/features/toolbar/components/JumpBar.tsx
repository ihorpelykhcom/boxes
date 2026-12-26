import { Map, Menu, Moon, Search, Shuffle, Sun, X } from 'lucide-react';
import { useState } from 'react';
import { TOTAL_BOXES } from '../../../../worker/bitset.ts';
import { Button } from '../../../shared/ui/button.tsx';
import { Input } from '../../../shared/ui/input.tsx';
import { Separator } from '../../../shared/ui/separator.tsx';

interface JumpBarProps {
  dark: boolean;
  showMinimap: boolean;
  checkedCount: number;
  onToggleTheme: () => void;
  onToggleMinimap: () => void;
  onJump: (index: number) => void;
  onNavigate: (path: string) => void;
}

export function JumpBar({
  dark,
  showMinimap,
  checkedCount,
  onToggleTheme,
  onToggleMinimap,
  onJump,
  onNavigate,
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
            <div className="flex items-center justify-between rounded-lg border border-border bg-background/60 px-3 py-2 text-xs tabular-nums">
              <span className="text-muted-foreground">Увімкнено</span>
              <span className="font-semibold text-foreground">
                {checkedCount.toLocaleString('en-US')}{' '}
                <span className="font-normal text-muted-foreground">({percentLabel}%)</span>
              </span>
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

            <Separator className="my-3" />

            <nav aria-label="Юридичні посилання" className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onNavigate('/privacy');
                }}
                className="hover:text-foreground"
              >
                Конфіденційність
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onNavigate('/terms');
                }}
                className="hover:text-foreground"
              >
                Умови
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onNavigate('/cookies');
                }}
                className="hover:text-foreground"
              >
                Cookies
              </button>
            </nav>
          </div>
        </>
      )}
    </div>
  );
}
