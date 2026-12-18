export interface LinkRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export function clipLinkRect(
  rect: LinkRect,
  clip: LinkRect,
  x = true,
  y = true,
): LinkRect | undefined {
  const result = {
    left: x ? Math.max(rect.left, clip.left) : rect.left,
    right: x ? Math.min(rect.right, clip.right) : rect.right,
    top: y ? Math.max(rect.top, clip.top) : rect.top,
    bottom: y ? Math.min(rect.bottom, clip.bottom) : rect.bottom,
  };
  return result.right > result.left && result.bottom > result.top ? result : undefined;
}

/** Connect the nearest row edge to the rim of a circular pin, in screen coordinates. */
export function taskPinLink(row: LinkRect, pin: LinkRect) {
  const center = { x: (pin.left + pin.right) / 2, y: (pin.top + pin.bottom) / 2 };
  const rowCenter = { x: (row.left + row.right) / 2, y: (row.top + row.bottom) / 2 };
  const horizontal = Math.abs(rowCenter.x - center.x) >= Math.abs(rowCenter.y - center.y);
  const from = horizontal
    ? { x: center.x < rowCenter.x ? row.left : row.right, y: rowCenter.y }
    : { x: rowCenter.x, y: center.y < rowCenter.y ? row.top : row.bottom };
  const dx = from.x - center.x;
  const dy = from.y - center.y;
  const distance = Math.hypot(dx, dy) || 1;
  const radius = Math.min(pin.right - pin.left, pin.bottom - pin.top) / 2;
  const to = { x: center.x + (dx * radius) / distance, y: center.y + (dy * radius) / distance };
  const n = (value: number) => Math.round(value * 10) / 10;
  const midX = (from.x + to.x) / 2;
  const midY = (from.y + to.y) / 2;
  const d = horizontal
    ? `M ${n(from.x)} ${n(from.y)} C ${n(midX)} ${n(from.y)}, ${n(midX)} ${n(to.y)}, ${n(to.x)} ${n(to.y)}`
    : `M ${n(from.x)} ${n(from.y)} C ${n(from.x)} ${n(midY)}, ${n(to.x)} ${n(midY)}, ${n(to.x)} ${n(to.y)}`;
  return { from, to, d };
}
