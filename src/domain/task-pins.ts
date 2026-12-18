import type { Objective, WorldPosition } from './game';

interface SvgMap {
  svg: string;
  west: number;
  east: number;
  north: number;
  south: number;
}

// SVG extents from the-hideout/tarkov-dev, src/data/maps.json (180° rotation).
export const svgMaps: Readonly<Partial<Record<string, SvgMap>>> = {
  '56f40101d2720b2a4d8b45d6': { svg: 'Customs', west: 698, east: -372, north: -307, south: 237 },
  '5704e3c2d2720bac5b8b4567': { svg: 'Woods', west: 646, east: -761, north: -914, south: 442 },
};

function project(position: WorldPosition, map: SvgMap) {
  const left = (100 * (position.x - map.west)) / (map.east - map.west);
  const top = (100 * (position.z - map.north)) / (map.south - map.north);
  if (left >= 0 && left <= 100 && top >= 0 && top <= 100) return { left, top };
}

export function taskPins(objectives: readonly Objective[], mapId: string) {
  const map = svgMaps[mapId];
  if (!map) return [];
  return objectives.flatMap((objective) => {
    const points = new Map<string, { left: number; top: number }>();
    const add = (position: WorldPosition | undefined) => {
      if (!position) return;
      const point = project(position, map);
      if (point) points.set(`${point.left}:${point.top}`, point);
    };
    for (const location of objective.possibleLocations ?? []) {
      if (location.map === mapId) location.positions.forEach(add);
    }
    for (const zone of objective.zones ?? []) {
      if (zone.map === mapId) add(zone.position);
    }
    return [...points.values()].map((point) => ({ ...point, objective }));
  });
}
