import { exitPinVisible, type ExitFilter, type MapExitPin } from '@/src/domain/map-exits';
import { layoutMapPins, type MapFrame, type MapSize } from '@/src/domain/map-viewport';
import MapPinPopup from './MapPinPopup';

const filters = [
  { id: 'pmc', label: 'PMC脱出' },
  { id: 'scav', label: 'SCAV脱出' },
  { id: 'transit', label: 'トランジット' },
] as const;

const style = {
  pmc: { label: 'PMC脱出', mark: 'P', color: 'border-emerald-400/70 text-emerald-200' },
  scav: { label: 'SCAV脱出', mark: 'S', color: 'border-amber-400/70 text-amber-200' },
  coop: { label: 'PMC・SCAV協力脱出', mark: '共', color: 'border-violet-400/70 text-violet-200' },
  transit: { label: 'トランジット', mark: '⇢', color: 'border-sky-400/70 text-sky-200' },
};

function locationNote(point: MapExitPin) {
  return [point.atEdge && '地図の範囲外（地図端に表示）', !point.onLayer && '別階層']
    .filter(Boolean)
    .join(' · ');
}

export function MapExitFilters({
  points,
  enabled,
  onToggle,
}: {
  points: MapExitPin[];
  enabled: ReadonlySet<ExitFilter>;
  onToggle: (filter: ExitFilter) => void;
}) {
  if (!points.length) return null;
  return (
    <div
      role="group"
      aria-label="地図に表示する脱出地点"
      className="flex shrink-0 flex-wrap gap-1.5"
    >
      {filters.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          aria-pressed={enabled.has(id)}
          disabled={!points.some((point) => exitPinVisible(point, new Set([id])))}
          className="flex min-h-8 items-center gap-1.5 rounded-md border border-[var(--ui-line)] bg-[var(--ui-surface)] px-2.5 text-xs text-[var(--ui-muted)] enabled:hover:text-[var(--ui-text)] aria-pressed:border-[var(--ui-accent)]/60 aria-pressed:bg-[var(--ui-raised)] aria-pressed:text-[var(--ui-text)] disabled:opacity-40 pointer-coarse:min-h-10"
          onClick={() => onToggle(id)}
        >
          <span aria-hidden="true" className={style[id].color}>
            {style[id].mark}
          </span>
          {label}
        </button>
      ))}
    </div>
  );
}

export default function MapExitOverlay({
  points,
  enabled,
  view,
  size,
  selectedId,
  onSelect,
}: {
  points: MapExitPin[];
  enabled: ReadonlySet<ExitFilter>;
  view: MapFrame;
  size: MapSize;
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const markers = points
    .flatMap((point) =>
      point.kind === 'shared'
        ? (['pmc', 'scav'] as const).map((kind) => ({ ...point, id: `${point.id}:${kind}`, kind }))
        : [{ ...point, kind: point.kind }],
    )
    .filter((point) => exitPinVisible(point, enabled));
  const markerWidth = (point: MapExitPin) =>
    Math.min(Math.floor(size.width), 200, Math.max(38, point.name.length * 7 + 16));
  const groups = layoutMapPins(markers, view, size, 32, 'below', markerWidth);
  const selected = markers.find((point) => point.id === selectedId);
  const selectedGroup = selected && groups.find((group) => group.pins.includes(selected));
  return (
    <>
      {groups.map(({ pins, x, y, width }) => (
        <div
          key={pins[0].id}
          className="absolute flex -translate-x-1/2 flex-wrap justify-center gap-0.5"
          style={{ left: x, top: y, width }}
        >
          {pins.map((point) => {
            const { label, color } = style[point.kind];
            const note = locationNote(point);
            const conditional = !!point.conditions?.length;
            const unverified = point.kind !== 'transit' && point.conditions === undefined;
            const borderStyle = conditional
              ? 'border-2 border-dotted'
              : unverified || (point.kind === 'transit' && point.atEdge)
                ? 'border-dashed'
                : 'border-solid';
            const description = [
              label,
              point.name,
              conditional && point.conditions?.join(' · '),
              unverified && '条件未確認',
              note,
            ]
              .filter(Boolean)
              .join(' · ');
            return (
              <button
                key={point.id}
                type="button"
                data-map-exit={point.kind}
                aria-label={description}
                aria-expanded={selectedId === point.id}
                title={description}
                className={`grid h-8 shrink-0 place-items-center rounded-md border bg-neutral-950/90 px-1.5 text-center text-[11px] leading-3 font-semibold wrap-anywhere hover:brightness-125 aria-expanded:ring-1 aria-expanded:ring-white ${color} ${point.onLayer ? '' : 'opacity-60'} ${borderStyle}`}
                style={{ width: markerWidth(point) }}
                onPointerDown={(event) => event.stopPropagation()}
                onClick={() => onSelect(selectedId === point.id ? '' : point.id)}
              >
                {point.name}
              </button>
            );
          })}
        </div>
      ))}
      {selected && selectedGroup && (
        <MapPinPopup
          anchor={{
            x: selectedGroup.x,
            y: selectedGroup.y + selectedGroup.height,
            height: selectedGroup.height,
          }}
          size={size}
          ariaLabel={`${selected.name}の地点情報`}
          details={{
            summary: selected.kind === 'transit' ? `${selected.name}へ` : selected.name,
            instruction: selected.conditions?.join(' · ') || undefined,
          }}
          onClose={() => onSelect('')}
        />
      )}
    </>
  );
}
