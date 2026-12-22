import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BITSET_BYTES,
  TOTAL_BOXES,
  buildDensityGrid,
  countBits,
  createBitset,
  getBit,
  isValidIndex,
  setBit,
} from '../worker/bitset.ts';

describe('bitset helpers', () => {
  it('allocates exactly 125,000 bytes for 1,000,000 bits', () => {
    const bitset = createBitset();
    assert.equal(bitset.length, BITSET_BYTES);
    assert.equal(BITSET_BYTES, 125_000);
    assert.equal(countBits(bitset), 0);
  });

  it('sets, gets, clears, and counts bits accurately', () => {
    const bitset = createBitset();
    assert.equal(setBit(bitset, 0, true), true);
    assert.equal(setBit(bitset, 0, true), false);
    assert.equal(setBit(bitset, 777_777, true), true);
    assert.equal(setBit(bitset, TOTAL_BOXES - 1, true), true);

    assert.equal(getBit(bitset, 0), true);
    assert.equal(getBit(bitset, 1), false);
    assert.equal(getBit(bitset, 777_777), true);
    assert.equal(getBit(bitset, TOTAL_BOXES - 1), true);
    assert.equal(countBits(bitset), 3);

    assert.equal(setBit(bitset, 777_777, false), true);
    assert.equal(getBit(bitset, 777_777), false);
    assert.equal(countBits(bitset), 2);
  });

  it('rejects out-of-range and non-integer indices', () => {
    const bitset = createBitset();
    assert.equal(isValidIndex(-1), false);
    assert.equal(isValidIndex(TOTAL_BOXES), false);
    assert.equal(isValidIndex(1.5), false);
    assert.equal(setBit(bitset, -5, true), false);
    assert.equal(setBit(bitset, TOTAL_BOXES, true), false);
    assert.equal(getBit(bitset, TOTAL_BOXES), false);
  });

  it('builds a density grid for the minimap radar', () => {
    const bitset = createBitset();
    setBit(bitset, 0, true);
    const grid = buildDensityGrid(bitset, 100);
    assert.equal(grid.length, 10_000);
    assert.ok(grid[0] > 0);
    assert.equal(grid[9_999], 0);
  });
});
