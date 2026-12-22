export interface PulseEvent {
  index: number;
  value: boolean;
  ts: number;
  mine: boolean;
}

export type ConnectionState = 'connecting' | 'live' | 'reconnecting' | 'offline';

export const MINIMAP_BUCKETS = 100;
export const BUCKET_STEP = 10;
