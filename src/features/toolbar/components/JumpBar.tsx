import { Map, Search, Shuffle } from 'lucide-react';
import { useState } from 'react';
import { TOTAL_BOXES } from '../../../../worker/bitset.ts';

interface JumpBarProps {
  showMinimap: boolean;
  onToggleMinimap: () => void;
  onJump: (index: number) => void;
}

export function JumpBar({ showMinimap, onToggleMinimap, onJump }: JumpBarProps) {
  const [value, setValue] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = value.replace(/\D/g, '');
    if (!raw) return;
    onJump(Number(raw));
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="glass-panel pointer-events-auto flex items-center gap-1.5 rounded-2xl p-1.5"
    >
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-zinc-500" />
        <input
          type="text"
          inputMode="numeric"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="#0 – 999999"
          aria-label="Перейти до номера галочки"
          className="w-28 sm:w-36 rounded-xl bg-white/[0.06] py-1.5 pl-8 pr-2.5 text-xs font-mono-num text-white placeholder:text-zinc-500 transition focus:bg-white/[0.09] focus:outline-none focus:ring-1 focus:ring-sky-500/60"
        />
      </div>

      <button
        type="button"
        onClick={() => onJump(Math.floor(Math.random() * TOTAL_BOXES))}
        title="Випадкова галочка"
        aria-label="Випадкова галочка"
        className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-zinc-300 transition hover:bg-white/10 hover:text-white cursor-pointer"
      >
        <Shuffle className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        onClick={onToggleMinimap}
        title="Радар / Міні-мапа"
        aria-label="Показати або сховати міні-мапу"
        className={`hidden sm:flex h-8 w-8 items-center justify-center rounded-xl border transition cursor-pointer ${
          showMinimap
            ? 'border-sky-400/40 bg-sky-500/15 text-sky-400'
            : 'border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/10 hover:text-white'
        }`}
      >
        <Map className="h-3.5 w-3.5" />
      </button>
    </form>
  );
}
