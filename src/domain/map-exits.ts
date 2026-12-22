import catalog from './map-location-catalog.json' with { type: 'json' };
import type { GameSnapshot, MapLocations, WorldPosition } from './game';
import { positionOnLayer, projectMapPosition, taskMaps } from './task-maps.ts';
import { isCooperativeExit, mapExitConditions } from './map-exit-conditions.ts';

export type MapLocationContext = Pick<GameSnapshot, 'mode' | 'maps'>;
export type ExitFilter = 'pmc' | 'scav' | 'transit';
type ExitKind = ExitFilter | 'shared' | 'coop';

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

// The coordinate catalog retains retired exits and an old alias for Entrance to Catacombs.
const excludedExitIds = new Set([
  // Factory: Gate 2
  'f3494ee4a96ff19ab2946746e7e15ba0d12871dc',
  // Customs: RUAF Roadblock
  'aa56e9228b8452533873eeffa11b587007f49429', // PMC
  'ad8fc418508df45199927afc5ea8c981337ecd64', // SCAV
  // Shoreline: Rock Passage, Ruined House Fence and the old Cliff Descent pin
  // https://leprestore.com/guides/eft/tarkov-shoreline-map/
  // https://wikiwiki.jp/eft/SHORELINE
  'fd880bdc668a7a177b5f2eedde4b40a9661e68b1',
  '1c7d8b060c38232059ce879b560a5979d12d7239',
  'eeddbe9a8476361059a69eab4c0deeadac93ab5c',
  // Interchange: Hole in the Fence
  // https://wikiwiki.jp/eft/INTERCHANGE#p8fa75cb
  '9aa4d38482dc1996ba1f191e2f897e193e05f982',
  // Streets: Scav Checkpoint and Basement Entrance
  // https://primagames.com/tips/all-transit-locations-in-escape-from-tarkov
  // https://wikiwiki.jp/eft/STREETS%20OF%20TARKOV
  'f44cf9cd1192e55035944c19fb2745c9c8c58692',
  '238a87ecf9488888592df0fc488eb2ccd607d68f',
]);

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
  const visibleExtracts = extracts.filter((point) => !excludedExitIds.has(point.id));
  const project = (
    id: string,
    faction: Exclude<ExitKind, 'coop'>,
    name: string,
    position?: WorldPosition,
  ): MapExitPin[] => {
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
        id: `${faction}:${id}`,
        kind: faction !== 'transit' && isCooperativeExit(name) ? 'coop' : faction,
        name,
        left,
        top,
        onLayer: !layer || positionOnLayer(position, layer),
        atEdge: edgeDistance > 0,
        conditions: faction === 'transit' ? [] : mapExitConditions(mapId, name, faction),
      },
    ];
  };
  return [
    ...visibleExtracts.flatMap(({ id, faction, name, position }) =>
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
  return pin.kind === 'shared' || pin.kind === 'coop'
    ? filters.has('pmc') || filters.has('scav')
    : filters.has(pin.kind);
}
