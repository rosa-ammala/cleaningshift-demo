/** Area id -> ids of its neighbouring areas. */
export type NeighborMap = Map<number, Set<number>>;

export type Proximity = 'same' | 'neighbor' | 'far';

/** Simplified travel time between areas, used instead of a real routing API. */
export const TRAVEL_MINUTES: Record<Proximity, number> = {
  same: 15,
  neighbor: 25,
  far: 40,
};

/** Builds a symmetric lookup from pairs stored once in the database. */
export function buildNeighborMap(pairs: [number, number][]): NeighborMap {
  const map: NeighborMap = new Map();
  const add = (from: number, to: number) => {
    let set = map.get(from);
    if (!set) {
      set = new Set();
      map.set(from, set);
    }
    set.add(to);
  };
  for (const [a, b] of pairs) {
    add(a, b);
    add(b, a);
  }
  return map;
}

export function getProximity(neighbors: NeighborMap, fromArea: number, toArea: number): Proximity {
  if (fromArea === toArea) return 'same';
  return neighbors.get(fromArea)?.has(toArea) ? 'neighbor' : 'far';
}

export function travelMinutes(neighbors: NeighborMap, fromArea: number, toArea: number): number {
  return TRAVEL_MINUTES[getProximity(neighbors, fromArea, toArea)];
}