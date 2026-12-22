import { Check, Users } from 'lucide-react';
import { TOTAL_BOXES } from '../../../../worker/bitset.ts';
import { Badge } from '../../../shared/ui/badge.tsx';
import { Separator } from '../../../shared/ui/separator.tsx';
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
    <div className="flex items-center gap-3 min-w-0">
      <div className="flex items-center gap-2 shrink-0">
        <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <Check className="size-4" strokeWidth={2.5} />
        </span>
        <span className="text-sm font-semibold tracking-tight whitespace-nowrap">
          1,000,000
        </span>
      </div>

      <Separator orientation="vertical" className="h-5 hidden sm:block" />

      <div className="hidden sm:flex items-center gap-2.5 text-xs text-muted-foreground tabular-nums">
        <span>
          <strong className="font-semibold text-foreground">
            {checkedCount.toLocaleString('en-US')}
          </strong>{' '}
          ({percentLabel}%)
        </span>
        <Separator orientation="vertical" className="h-3.5" />
        <span className="inline-flex items-center gap-1">
          <Users className="size-3.5" />
          <strong className="font-medium text-foreground">{onlineCount}</strong>
        </span>
        <Separator orientation="vertical" className="h-3.5 hidden md:block" />
        <span className="hidden md:inline">
          мої: <strong className="font-medium text-foreground">{myClicks}</strong>
        </span>
      </div>

      <Badge variant={connection === 'live' ? 'outline' : 'secondary'} className="hidden lg:inline-flex">
        <span
          className={`size-1.5 rounded-full ${
            connection === 'live' ? 'bg-foreground' : 'bg-muted-foreground animate-pulse'
          }`}
        />
        {connection === 'live' ? 'Live' : connection}
      </Badge>
    </div>
  );
}
