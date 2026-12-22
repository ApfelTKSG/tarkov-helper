import catalog from './map-location-catalog.json' with { type: 'json' };
import type { GameSnapshot, MapLocations, WorldPosition } from './game';
import { positionOnLayer, projectMapPosition, taskMaps } from './task-maps.ts';
import { mapExitConditions } from './map-exit-conditions.ts';

export type MapLocationContext = Pick<GameSnapshot, 'mode' | 'maps'>;
export type ExitFilter = 'pmc' | 'scav' | 'transit';
type ExitKind = ExitFilter | 'shared';

export interface MapExitPin {
  id: string;
  kind: ExitKind;
  name: string;
  left: number;
  top: number;
  onLayer: boolean;
  atEdge: boolean;
  conditions?: readonly string[];
}

const clampToImage = (percent: number) => Math.min(100, Math.max(0, percent));

export function mapLocations(mapId: string, context?: MapLocationContext): Required<MapLocations> {
  const map = context?.maps.find((entry) => entry.id === mapId);
  const fallback = (catalog[context?.mode ?? 'regular'] as Record<string, MapLocations>)[mapId];
  return {
    transits: map?.transits ?? fallback?.transits ?? [],
    extracts: map?.extracts ?? fallback?.extracts ?? [],
  };
}

export function mapExitPins(
  mapId: string,
  layerId: string | undefined,
  context: MapLocationContext,
): MapExitPin[] {
  const map = taskMaps[mapId];
  if (!map) return [];
  const layer = map.layers?.find((entry) => entry.id === (layerId ?? map.defaultLayer));
  const { extracts, transits } = mapLocations(mapId, context);
  const project = (id: string, kind: ExitKind, name: string, position?: WorldPosition) => {
    if (!position) return [];
    const point = projectMapPosition(position, map, true);
    if (!point) return [];
    const left = clampToImage(point.left);
    const top = clampToImage(point.top);
    const edgeDistance = Math.max(Math.abs(left - point.left), Math.abs(top - point.top));
    // Some exits sit just outside the artwork. Avoid implying coordinates for distant outliers.
    if (edgeDistance > 5) return [];
    return [
      {
        id: `${kind}:${id}`,
        kind,
        name,
        left,
        top,
        onLayer: !layer || positionOnLayer(position, layer),
        atEdge: edgeDistance > 0,
        conditions: kind === 'transit' ? [] : mapExitConditions(mapId, name, kind),
      },
    ];
  };
  return [
    ...extracts.flatMap(({ id, faction, name, position }) =>
      faction === 'pmc' || faction === 'scav' || faction === 'shared'
        ? project(id, faction, name, position)
        : [],
    ),
    ...transits.flatMap(({ id, map: destination, position }) =>
      project(
        id,
        'transit',
        context.maps.find((entry) => entry.id === destination)?.name ??
          taskMaps[destination]?.name ??
          '行き先不明',
        position,
      ),
    ),
  ];
}

export function exitPinVisible(pin: MapExitPin, filters: ReadonlySet<ExitFilter>) {
  return pin.kind === 'shared' ? filters.has('pmc') || filters.has('scav') : filters.has(pin.kind);
}
