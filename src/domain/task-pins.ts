import type { Objective, TaskZone, WorldPosition } from './game';
import { taskMaps, projectMapPosition, positionOnLayer, type TaskMapLayer } from './task-maps.ts';
import { objectiveMapLocations } from './objective-map-locations.ts';
import type { MapLocationContext } from './map-exits';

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
  includeOtherLayers = false,
) {
  const map = taskMaps[mapId];
  const layer = map?.layers?.find((entry) => entry.id === (layerId ?? map.defaultLayer));
  if (!map) return [];
  return objectives.flatMap((objective) => {
    const points = new Map<string, { left: number; top: number; onLayer: boolean }>();
    const add = (position: WorldPosition | undefined, zoneMatches?: boolean) => {
      if (!position) return;
      const onLayer = zoneMatches ?? (!layer || positionOnLayer(position, layer));
      if (!onLayer && !includeOtherLayers) return;
      const point = projectMapPosition(position, map);
      if (point) {
        const key = `${point.left}:${point.top}`;
        points.set(key, { ...point, onLayer: onLayer || points.get(key)?.onLayer === true });
      }
    };
    if (objective.type !== 'shoot') {
      for (const location of objective.possibleLocations ?? []) {
        if (location.map === mapId) location.positions.forEach((position) => add(position));
      }
      for (const point of objectiveMapLocations(objective, mapId, context)) add(point.position);
    }
    for (const zone of objective.zones ?? []) {
      if (zone.map === mapId && (objective.type !== 'shoot' || hasArea(zone)))
        add(zone.position, zoneOnLayer(zone, layer));
    }
    return [...points.values()].map((point) => ({ ...point, objective }));
  });
}

/** Render supplied polygons, never a fabricated radius around a map-wide kill objective. */
export function taskAreas(
  objectives: readonly Objective[],
  mapId: string,
  layerId?: string,
  includeOtherLayers = false,
) {
  const map = taskMaps[mapId];
  if (!map) return [];
  const layer = map.layers?.find((entry) => entry.id === (layerId ?? map.defaultLayer));
  const areas = new Map<
    string,
    { objective: Objective; points: { left: number; top: number }[]; onLayer: boolean }
  >();
  for (const objective of objectives) {
    if (objective.type !== 'shoot') continue;
    for (const zone of objective.zones ?? []) {
      if (zone.map !== mapId || !hasArea(zone)) continue;
      const onLayer = zoneOnLayer(zone, layer);
      if (!onLayer && !includeOtherLayers) continue;
      const points = zone.outline!.map((position) => projectMapPosition(position, map, true));
      if (points.some((point) => !point)) continue;
      const polygon = points as { left: number; top: number }[];
      const key = `${objective.id}:${JSON.stringify(polygon)}`;
      areas.set(key, {
        objective,
        points: polygon,
        onLayer: onLayer || areas.get(key)?.onLayer === true,
      });
    }
  }
  return [...areas.values()];
}
