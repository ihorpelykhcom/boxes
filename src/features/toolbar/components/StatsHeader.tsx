import { CheckSquare, Users, Wifi, WifiOff } from 'lucide-react';
import { TOTAL_BOXES } from '../../../../worker/bitset.ts';
import type { ConnectionState } from '../../sync/index.ts';

interface StatsHeaderProps {
  checkedCount: number;
  onlineCount: number;
  myClicks: number;
  connection: ConnectionState;
}

export function StatsHeader({ checkedCount, onlineCount, myClicks, connection }: StatsHeaderProps) {
  const ratio = Math.min(100, (checkedCount / TOTAL_BOXES) * 100);
  const percentLabel = ratio.toFixed(checkedCount > 0 && checkedCount < 1000 ? 3 : 2);

  return (
    <div className="glass-panel pointer-events-auto flex flex-col gap-2 rounded-2xl px-3.5 py-2.5">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-sky-400/30 bg-sky-500/15 text-sky-400">
            <CheckSquare className="h-4 w-4" />
          </span>
          <div>
            <div className="text-sm font-semibold leading-none tracking-tight text-white">
              1,000,000
            </div>
            <div className="mt-1 text-[10px] font-medium leading-none">
              {connection === 'live' ? (
                <span className="inline-flex items-center gap-1 text-emerald-400">
                  <Wifi className="h-3 w-3" /> live
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-amber-400">
                  <WifiOff className="h-3 w-3" /> {connection}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="h-7 w-px bg-white/10" />

        <div className="flex items-center gap-4 text-xs font-mono-num">
          <div>
            <span className="text-zinc-500">ON </span>
            <span className="font-semibold text-white">{checkedCount.toLocaleString('en-US')}</span>
            <span className="ml-1 text-zinc-500">({percentLabel}%)</span>
          </div>
          <div className="hidden sm:flex items-center gap-1 text-zinc-200">
            <Users className="h-3.5 w-3.5 text-emerald-400" />
            <span>{onlineCount}</span>
          </div>
          <div className="hidden md:block text-zinc-400">
            my <span className="font-semibold text-sky-400">{myClicks}</span>
          </div>
        </div>
      </div>

      <div className="h-1 w-full overflow-hidden rounded-full bg-white/8">
        <div
          className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-[width] duration-300"
          style={{ width: `${Math.max(ratio, checkedCount > 0 ? 0.4 : 0)}%` }}
        />
      </div>
    </div>
  );
}
