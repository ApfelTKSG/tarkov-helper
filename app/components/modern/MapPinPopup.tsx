'use client';

import type { MapPoint, MapSize } from '@/src/domain/map-viewport';

export default function MapPinPopup({
  anchor,
  size,
  label,
  summary,
  taskName,
  onClose,
}: {
  anchor: MapPoint & { height: number };
  size: MapSize;
  label: string;
  summary: string;
  taskName: string;
  onClose: () => void;
}) {
  const width = Math.min(216, size.width - 16);
  const compact = size.height < 180;
  const height = Math.min(compact ? 60 : 80, size.height - 16);
  const left = Math.max(8, Math.min(size.width - width - 8, anchor.x - width / 2));
  const top =
    anchor.y - anchor.height - height - 8 >= 8
      ? anchor.y - anchor.height - height - 8
      : Math.max(8, Math.min(size.height - height - 8, anchor.y + 8));
  return (
    <div
      role="dialog"
      aria-label="ピンの目標"
      className="absolute z-10 rounded border border-white/20 bg-slate-950/80 px-3 py-2 text-slate-100 shadow-sm"
      style={{ left, top, width, maxHeight: height }}
      onPointerDown={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          onClose();
        }
      }}
    >
      <button
        type="button"
        aria-label="ピンのポップアップを閉じる"
        className="absolute top-0.5 right-0.5 grid size-7 place-items-center rounded text-slate-300 hover:bg-white/10"
        onClick={onClose}
      >
        ×
      </button>
      {!compact && (
        <p className="truncate pr-5 text-xs text-slate-300" title={taskName}>
          {taskName}
        </p>
      )}
      <p
        className={`${compact ? 'pr-4' : 'mt-1'} line-clamp-2 text-sm leading-5 break-words`}
        title={`${label}：${summary}`}
      >
        <span className="font-semibold">{label}：</span>
        {summary}
      </p>
    </div>
  );
}
