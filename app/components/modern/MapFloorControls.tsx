'use client';

import { useEffect, useRef } from 'react';
import type { TaskMapLayer } from '@/src/domain/task-maps';

export default function MapFloorControls({
  layers,
  selectedId,
  onChange,
}: {
  layers: TaskMapLayer[];
  selectedId?: string;
  onChange: (id: string) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = container.current;
    const selected = element?.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
    if (!element || !selected) return;
    const top = selected.offsetTop;
    if (
      top < element.scrollTop ||
      top + selected.offsetHeight > element.scrollTop + element.clientHeight
    )
      element.scrollTop = top - (element.clientHeight - selected.offsetHeight) / 2;
  }, [selectedId]);
  const ordered = [...layers].sort(
    (a, b) =>
      Math.min(...b.extents.map((extent) => extent.height[0])) -
      Math.min(...a.extents.map((extent) => extent.height[0])),
  );
  return (
    <div
      ref={container}
      role="group"
      aria-label="階層"
      className="pointer-events-auto relative flex max-h-full flex-col gap-1 overflow-y-auto overscroll-contain rounded bg-[var(--ui-canvas)]/85 p-1 shadow-sm backdrop-blur-sm"
    >
      {ordered.map((layer) => (
        <button
          key={layer.id}
          type="button"
          aria-label={layer.name}
          aria-pressed={layer.id === selectedId}
          title={layer.name}
          onClick={() => onChange(layer.id)}
          className={`min-h-9 min-w-11 shrink-0 cursor-pointer rounded border px-2 py-1.5 text-xs leading-4 break-words pointer-coarse:min-h-11 ${
            layer.id === selectedId
              ? 'border-[var(--ui-accent)] bg-[var(--ui-raised)] text-[var(--ui-accent)]'
              : 'border-[var(--ui-line)] bg-[var(--ui-surface)] text-[var(--ui-muted)] hover:text-[var(--ui-text)]'
          }`}
        >
          {layer.name === '地上・1階'
            ? '1階'
            : layer.name === '駐車場（地下）・屋外'
              ? '地下・屋外'
              : layer.name}
        </button>
      ))}
    </div>
  );
}
