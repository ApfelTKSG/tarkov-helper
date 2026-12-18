import definitions from './task-map-definitions.json' with { type: 'json' };
import type { WorldPosition } from './game';

type Extent = { height: number[]; bounds?: (number[] | string)[][] };
export interface TaskMapLayer {
  id: string;
  name: string;
  source: string;
  extents: Extent[];
  excludeExtents?: Extent[];
  svgLayer?: string;
  transform?: number[];
  tileSize?: number;
  zoom?: number;
}
export interface TaskMap {
  id: string;
  name: string;
  bounds: number[][];
  rotation: number;
  source: string;
  author: string;
  authorLink: string;
  transform?: number[];
  tileSize?: number;
  zoom?: number;
  tileBounds?: number[];
  layers?: TaskMapLayer[];
  defaultLayer?: string;
}

// Bounds, rotations, tile transforms and floor extents are copied from:
// https://github.com/the-hideout/tarkov-dev/blob/main/src/data/maps.json
// SVGs use svgBounds when supplied (Reserve differs from its tile bounds).
export const taskMaps = Object.fromEntries(definitions.map((map) => [map.id, map])) as Readonly<
  Record<string, TaskMap>
>;

function rotate(position: { x: number; z: number }, rotation: number) {
  // Screen Y is inverted, as in tarkov.dev's Leaflet CRS.
  switch (rotation) {
    case 90:
      return { x: -position.z, y: -position.x };
    case 180:
      return { x: -position.x, y: position.z };
    case 270:
      return { x: position.z, y: position.x };
    default:
      return { x: position.x, y: -position.z };
  }
}

export function mapPlane(map: TaskMap) {
  // Icebreaker's published world bounds include a large undrawn area. Its floor
  // tiles occupy a 256×256 canvas at zoom 0; crop to that verified tile canvas.
  if (map.tileBounds && map.transform) {
    const [left, top, right, bottom] = map.tileBounds;
    const [scaleX, offsetX, scaleY, offsetY] = map.transform;
    return {
      left: (left - offsetX) / scaleX,
      right: (right - offsetX) / scaleX,
      top: (top - offsetY) / scaleY,
      bottom: (bottom - offsetY) / scaleY,
    };
  }
  const corners = map.bounds.map(([x, z]) => rotate({ x, z }, map.rotation));
  return {
    left: Math.min(...corners.map((p) => p.x)),
    right: Math.max(...corners.map((p) => p.x)),
    top: Math.min(...corners.map((p) => p.y)),
    bottom: Math.max(...corners.map((p) => p.y)),
  };
}

export function projectMapPosition(position: WorldPosition, map: TaskMap, allowOutside = false) {
  const plane = mapPlane(map);
  const point = rotate(position, map.rotation);
  const left = (100 * (point.x - plane.left)) / (plane.right - plane.left);
  const top = (100 * (point.y - plane.top)) / (plane.bottom - plane.top);
  if (
    Number.isFinite(position.y) &&
    Number.isFinite(left) &&
    Number.isFinite(top) &&
    (allowOutside || (left >= 0 && left <= 100 && top >= 0 && top <= 100))
  )
    return { left, top };
}

export function positionOnLayer(position: WorldPosition, layer: TaskMapLayer) {
  if (
    layer.excludeExtents?.length &&
    positionOnLayer(position, {
      ...layer,
      extents: layer.excludeExtents,
      excludeExtents: undefined,
    })
  )
    return false;
  return layer.extents.some(
    (extent) =>
      position.y >= extent.height[0] &&
      position.y < extent.height[1] &&
      (!extent.bounds ||
        extent.bounds.some(
          ([a, b]) =>
            Array.isArray(a) &&
            Array.isArray(b) &&
            position.x >= Math.min(a[0], b[0]) &&
            position.x <= Math.max(a[0], b[0]) &&
            position.z >= Math.min(a[1], b[1]) &&
            position.z <= Math.max(a[1], b[1]),
        )),
  );
}

export type MapImage =
  | {
      kind: 'svg';
      src: string;
      aspectRatio: number;
      svgLayer?: string;
      backgroundLayers?: string[];
    }
  | {
      kind: 'tiles';
      aspectRatio: number;
      tiles: { src: string; left: number; top: number; width: number; height: number }[];
    };

export function mapImage(map: TaskMap, layerId?: string): MapImage {
  const layer = map.layers?.find((layer) => layer.id === (layerId ?? map.defaultLayer));
  const source = layer?.source ?? map.source;
  const transform = layer?.transform ?? map.transform;
  const plane = mapPlane(map);
  if (!transform)
    return {
      kind: 'svg',
      src: source,
      aspectRatio: (plane.right - plane.left) / (plane.bottom - plane.top),
      ...(layer?.svgLayer
        ? {
            svgLayer: layer.svgLayer,
            backgroundLayers: [
              ...new Set(
                map.layers
                  ?.filter((entry) => entry.id === 'main' || entry.id === map.defaultLayer)
                  .flatMap((entry) => (entry.svgLayer ? [entry.svgLayer] : [])),
              ),
            ],
          }
        : {}),
    };
  const [scaleX, offsetX, scaleY, offsetY] = transform;
  const zoom = layer?.zoom ?? map.zoom ?? 2;
  const scale = 2 ** zoom;
  const left = (plane.left * scaleX + offsetX) * scale;
  const right = (plane.right * scaleX + offsetX) * scale;
  const top = (plane.top * scaleY + offsetY) * scale;
  const bottom = (plane.bottom * scaleY + offsetY) * scale;
  const tileSize = layer?.tileSize ?? map.tileSize ?? 256;
  const tiles = [];
  for (let y = Math.floor(top / tileSize); y < Math.ceil(bottom / tileSize); y++) {
    for (let x = Math.floor(left / tileSize); x < Math.ceil(right / tileSize); x++) {
      tiles.push({
        src: source
          .replace('{z}', String(zoom))
          .replace('{x}', String(x))
          .replace('{y}', String(y)),
        left: (100 * (x * tileSize - left)) / (right - left),
        top: (100 * (y * tileSize - top)) / (bottom - top),
        width: (100 * tileSize) / (right - left),
        height: (100 * tileSize) / (bottom - top),
      });
    }
  }
  return { kind: 'tiles', tiles, aspectRatio: (right - left) / (bottom - top) };
}
