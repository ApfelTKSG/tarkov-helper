export interface MapView {
  scale: number;
  x: number;
  y: number;
}
export interface MapPoint {
  x: number;
  y: number;
}
export interface MapFit {
  x: number;
  y: number;
  width: number;
  height: number;
}
export type MapFrame = MapView & { width: number; height: number };
const fullFit: MapFit = { x: 0, y: 0, width: 1, height: 1 };
export function fitMapImage(size: MapSize, aspectRatio: number): MapFit {
  const width = Math.min(1, (size.height * aspectRatio) / size.width);
  const height = Math.min(1, size.width / aspectRatio / size.height);
  return { x: (1 - width) / 2, y: (1 - height) / 2, width, height };
}
export function mapFrame(view: MapView, fit: MapFit): MapFrame {
  const constrained = constrainMapView(view, fit);
  return {
    ...constrained,
    x: constrained.x + fit.x * constrained.scale,
    y: constrained.y + fit.y * constrained.scale,
    width: fit.width * constrained.scale,
    height: fit.height * constrained.scale,
  };
}
export const initialMapView: MapView = { scale: 1, x: 0, y: 0 };

// Coordinates are fractions of the viewport, so resizing preserves the visible region.
export function constrainMapView(view: MapView, fit: MapFit = fullFit): MapView {
  const scale = Math.max(1, Math.min(8, view.scale));
  const clamp = (offset: number, start: number, extent: number) =>
    extent * scale <= 1
      ? (1 - scale) / 2
      : Math.max(1 - (start + extent) * scale, Math.min(-start * scale || 0, offset));
  return { scale, x: clamp(view.x, fit.x, fit.width), y: clamp(view.y, fit.y, fit.height) };
}

export function moveMapView(
  view: MapView,
  from: MapPoint,
  to: MapPoint,
  factor = 1,
  fit: MapFit = fullFit,
): MapView {
  view = constrainMapView(view, fit);
  const scale = Math.max(1, Math.min(8, view.scale * factor));
  return constrainMapView(
    {
      scale,
      x: to.x - ((from.x - view.x) * scale) / view.scale,
      y: to.y - ((from.y - view.y) * scale) / view.scale,
    },
    fit,
  );
}

export interface MapSize {
  width: number;
  height: number;
}

export const mapPinSizes = [24, 32, 44] as const;
export type MapPinSize = (typeof mapPinSizes)[number];

// Merge overlapping hit areas, including the space occupied by grouped buttons.
export function layoutMapPins<T extends { left: number; top: number }>(
  pins: T[],
  view: MapView & { width?: number; height?: number },
  size: MapSize,
  pinSize: MapPinSize = 24,
  placement: 'above' | 'below' = 'above',
  widthForPin?: (pin: T) => number,
) {
  const groups = pins
    .filter((pin) => {
      const x = (view.x + (pin.left / 100) * (view.width ?? view.scale)) * size.width;
      const y = (view.y + (pin.top / 100) * (view.height ?? view.scale)) * size.height;
      return x >= 0 && x <= size.width && y >= 0 && y <= size.height;
    })
    .map((pin) => [pin]);
  const bounds = (group: T[]) => {
    const gap = 2;
    let width = Math.min(3, group.length) * (pinSize + gap) - gap;
    let rows = Math.ceil(group.length / 3);
    if (widthForPin) {
      const widths = group.map(widthForPin);
      width = Math.min(
        size.width,
        widths.reduce((sum, pinWidth) => sum + pinWidth + gap, -gap),
      );
      rows = 1;
      let rowWidth = 0;
      for (const pinWidth of widths) {
        if (rowWidth && rowWidth + gap + pinWidth > width) {
          rows++;
          rowWidth = 0;
        }
        rowWidth += rowWidth ? gap + pinWidth : pinWidth;
      }
    }
    const height = rows * (pinSize + gap) - gap;
    const x = Math.max(
      width / 2,
      Math.min(
        size.width - width / 2,
        (view.x + (group[0].left / 100) * (view.width ?? view.scale)) * size.width,
      ),
    );
    const y = Math.max(
      placement === 'above' ? height : 0,
      Math.min(
        placement === 'above' ? size.height : size.height - height,
        (view.y + (group[0].top / 100) * (view.height ?? view.scale)) * size.height,
      ),
    );
    return { x, y, width, height };
  };
  let merged = true;
  while (merged) {
    merged = false;
    for (let i = 0; i < groups.length && !merged; i++) {
      const a = bounds(groups[i]);
      for (let j = i + 1; j < groups.length; j++) {
        const b = bounds(groups[j]);
        if (
          Math.abs(a.x - b.x) < (a.width + b.width) / 2 + 4 &&
          (placement === 'above'
            ? a.y > b.y - b.height - 4 && b.y > a.y - a.height - 4
            : a.y < b.y + b.height + 4 && b.y < a.y + a.height + 4)
        ) {
          groups[i].push(...groups[j]);
          groups.splice(j, 1);
          merged = true;
          break;
        }
      }
    }
  }
  return groups.map((pins) => ({ pins, ...bounds(pins) }));
}
