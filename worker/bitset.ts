export const TOTAL_BOXES = 1_000_000;
export const GRID_COLS = 1000;
export const GRID_ROWS = 1000;
export const BITSET_BYTES = TOTAL_BOXES / 8;

const POPCOUNT_TABLE = new Uint8Array(256);
for (let i = 0; i < 256; i++) {
  let n = i;
  let c = 0;
  while (n > 0) {
    c += n & 1;
    n >>= 1;
  }
  POPCOUNT_TABLE[i] = c;
}

export function createBitset(): Uint8Array {
  return new Uint8Array(BITSET_BYTES);
}

export function isValidIndex(index: number): boolean {
  return Number.isInteger(index) && index >= 0 && index < TOTAL_BOXES;
}

export function getBit(bitset: Uint8Array, index: number): boolean {
  if (!isValidIndex(index)) return false;
  return (bitset[index >>> 3] & (1 << (index & 7))) !== 0;
}

export function setBit(bitset: Uint8Array, index: number, value: boolean): boolean {
  if (!isValidIndex(index)) return false;
  const byteIndex = index >>> 3;
  const mask = 1 << (index & 7);
  const current = (bitset[byteIndex] & mask) !== 0;
  if (current === value) return false;
  if (value) {
    bitset[byteIndex] |= mask;
  } else {
    bitset[byteIndex] &= ~mask;
  }
  return true;
}

export function countBits(bitset: Uint8Array): number {
  let total = 0;
  for (let i = 0; i < bitset.length; i++) {
    total += POPCOUNT_TABLE[bitset[i]];
  }
  return total;
}

export function buildDensityGrid(bitset: Uint8Array, buckets = 100): Uint8Array {
  const step = GRID_COLS / buckets;
  const out = new Uint8Array(buckets * buckets);
  const maxPerBucket = step * step;
  for (let by = 0; by < buckets; by++) {
    for (let bx = 0; bx < buckets; bx++) {
      let c = 0;
      const startRow = Math.floor(by * step);
      const startCol = Math.floor(bx * step);
      for (let r = startRow; r < startRow + step; r++) {
        const rowBase = r * GRID_COLS + startCol;
        for (let k = 0; k < step; k++) {
          const idx = rowBase + k;
          if ((bitset[idx >>> 3] & (1 << (idx & 7))) !== 0) c++;
        }
      }
      out[by * buckets + bx] = Math.round((c / maxPerBucket) * 255);
    }
  }
  return out;
}
