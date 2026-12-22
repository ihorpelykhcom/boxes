import { Map, Moon, Search, Shuffle, Sun } from 'lucide-react';
import { useState } from 'react';
import { TOTAL_BOXES } from '../../../../worker/bitset.ts';
import { Button } from '../../../shared/ui/button.tsx';
import { Input } from '../../../shared/ui/input.tsx';

interface JumpBarProps {
  dark: boolean;
  showMinimap: boolean;
  onToggleTheme: () => void;
  onToggleMinimap: () => void;
  onJump: (index: number) => void;
}

export function JumpBar({
  dark,
  showMinimap,
  onToggleTheme,
  onToggleMinimap,
  onJump,
}: JumpBarProps) {
  const [value, setValue] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = value.replace(/\D/g, '');
    if (!raw) return;
    onJump(Number(raw));
  };

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-1.5 shrink-0">
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-2.5 size-3.5 text-muted-foreground" />
        <Input
          type="text"
          inputMode="numeric"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="#0 – 999999"
          aria-label="Перейти до номера галочки"
          className="w-28 sm:w-36 pl-8 tabular-nums"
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
        className="hidden sm:inline-flex"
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
  );
}
