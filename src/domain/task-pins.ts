import type { Objective, TaskZone, WorldPosition } from './game';
import { taskMaps, projectMapPosition, positionOnLayer, type TaskMapLayer } from './task-maps.ts';
import { objectiveMapLocations, type MapLocationContext } from './objective-map-locations.ts';

const hasArea = (zone: TaskZone) =>
  (zone.outline?.length ?? 0) >= 3 &&
  zone.outline!.every((point) => [point.x, point.y, point.z].every(Number.isFinite));
function zoneOnLayer(zone: TaskZone, layer?: TaskMapLayer) {
  if (!layer) return true;
  if (zone.top !== undefined && zone.bottom !== undefined) {
    const position = zone.position ?? zone.outline?.[0];
    return (
      !!position &&
      layer.extents.some(
        (extent) =>
          zone.top! >= extent.height[0] &&
          zone.bottom! < extent.height[1] &&
          positionOnLayer(
            { ...position, y: Math.max(zone.bottom!, extent.height[0]) },
            { ...layer, extents: [extent] },
          ),
      )
    );
  }
  return !!zone.position && positionOnLayer(zone.position, layer);
}

export function taskPins(
  objectives: readonly Objective[],
  mapId: string,
  layerId?: string,
  context?: MapLocationContext,
) {
  const map = taskMaps[mapId];
  const layer = map?.layers?.find((entry) => entry.id === (layerId ?? map.defaultLayer));
  if (!map) return [];
  return objectives.flatMap((objective) => {
    const points = new Map<string, { left: number; top: number }>();
    const add = (position: WorldPosition | undefined, alreadyOnLayer = false) => {
      if (!position || (!alreadyOnLayer && layer && !positionOnLayer(position, layer))) return;
      const point = projectMapPosition(position, map);
      if (point) points.set(`${point.left}:${point.top}`, point);
    };
    if (objective.type !== 'shoot') {
      for (const location of objective.possibleLocations ?? []) {
        if (location.map === mapId) location.positions.forEach((position) => add(position));
      }
      for (const point of objectiveMapLocations(objective, mapId, context)) add(point.position);
    }
    for (const zone of objective.zones ?? []) {
      if (
        zone.map === mapId &&
        (objective.type !== 'shoot' || hasArea(zone)) &&
        zoneOnLayer(zone, layer)
      )
        add(zone.position, true);
    }
    return [...points.values()].map((point) => ({ ...point, objective }));
  });
}

/** Render supplied polygons, never a fabricated radius around a map-wide kill objective. */
export function taskAreas(objectives: readonly Objective[], mapId: string, layerId?: string) {
  const map = taskMaps[mapId];
  if (!map) return [];
  const layer = map.layers?.find((entry) => entry.id === (layerId ?? map.defaultLayer));
  const areas = new Map<
    string,
    { objective: Objective; points: { left: number; top: number }[] }
  >();
  for (const objective of objectives) {
    if (objective.type !== 'shoot') continue;
    for (const zone of objective.zones ?? []) {
      if (zone.map !== mapId || !hasArea(zone) || !zoneOnLayer(zone, layer)) continue;
      const points = zone.outline!.map((position) => projectMapPosition(position, map, true));
      if (points.some((point) => !point)) continue;
      const polygon = points as { left: number; top: number }[];
      areas.set(`${objective.id}:${JSON.stringify(polygon)}`, { objective, points: polygon });
    }
  }
  return [...areas.values()];
}
