import { describe, expect, it } from 'vitest';
import { buildNeighborMap, getProximity, travelMinutes, TRAVEL_MINUTES } from '../src/domain/areas.js';

describe('areas', () => {
  // 1 — 2 — 3 (1 and 3 are not neighbours)
  const neighbors = buildNeighborMap([
    [1, 2],
    [2, 3],
  ]);

  it('builds a symmetric neighbour map from pairs stored once', () => {
    expect(neighbors.get(1)?.has(2)).toBe(true);
    expect(neighbors.get(2)?.has(1)).toBe(true);
    expect(neighbors.get(1)?.has(3)).toBe(false);
  });

  it('classifies proximity as same, neighbour or far', () => {
    expect(getProximity(neighbors, 1, 1)).toBe('same');
    expect(getProximity(neighbors, 3, 2)).toBe('neighbor');
    expect(getProximity(neighbors, 1, 3)).toBe('far');
  });

  it('maps proximity to travel minutes', () => {
    expect(travelMinutes(neighbors, 2, 2)).toBe(TRAVEL_MINUTES.same);
    expect(travelMinutes(neighbors, 1, 2)).toBe(TRAVEL_MINUTES.neighbor);
    expect(travelMinutes(neighbors, 1, 3)).toBe(TRAVEL_MINUTES.far);
  });
});