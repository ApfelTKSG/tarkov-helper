'use client';

import { useEffect, useRef, useState } from 'react';
import type { MapPoint, MapSize } from '@/src/domain/map-viewport';
import type { objectivePopupDetails } from '@/src/domain/objective-popup';

export default function MapPinPopup({
  anchor,
  size,
  label,
  details,
  taskName,
  ariaLabel = 'ピンの目標',
  onClose,
}: {
  anchor: MapPoint & { height: number };
  size: MapSize;
  label?: string;
  details: { summary: string } & Partial<ReturnType<typeof objectivePopupDetails>>;
  taskName?: string;
  ariaLabel?: string;
  onClose: () => void;
}) {
  const popup = useRef<HTMLDivElement>(null);
  const [measuredHeight, setMeasuredHeight] = useState<number>();
  useEffect(() => {
    const element = popup.current;
    if (!element) return;
    const observer = new ResizeObserver(() =>
      setMeasuredHeight(element.getBoundingClientRect().height),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const width = Math.min(280, size.width - 16);
  const compact = size.height < 180;
  const maxHeight = Math.min(compact ? 120 : 176, size.height - 16);
  const height = Math.min(measuredHeight ?? maxHeight, maxHeight);
  const left = Math.max(8, Math.min(size.width - width - 8, anchor.x - width / 2));
  const top =
    anchor.y - anchor.height - height - 8 >= 8
      ? anchor.y - anchor.height - height - 8
      : Math.max(8, Math.min(size.height - height - 8, anchor.y + 8));
  return (
    <div
      ref={popup}
      role="dialog"
      aria-label={ariaLabel}
      data-map-popup
      tabIndex={0}
      className="absolute z-10 space-y-1 overflow-y-auto overscroll-contain rounded border border-white/20 bg-slate-950/85 px-3 py-2 text-slate-100 shadow-sm"
      style={{ left, top, width, maxHeight }}
      onPointerDown={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          onClose();
        }
      }}
    >
      {!compact && taskName && (
        <p className="truncate text-xs text-slate-300" title={taskName}>
          {taskName}
        </p>
      )}
      <p className="text-sm leading-5 break-words">
        {label ? (
          <>
            <span className="font-semibold">{label}：</span>
            {details.summary}
          </>
        ) : (
          <span className="font-semibold">{details.summary}</span>
        )}
        {details.foundInRaid && '（FiR必須）'}
      </p>
      {details.instruction && (
        <p className="text-xs leading-4 break-words text-slate-200">{details.instruction}</p>
      )}
      {!!details.requiredKeys?.length && (
        <p className="text-xs leading-4 break-words">
          <span className="font-semibold">必要な鍵：</span>
          {details.requiredKeys.map((group) => group.join(' / ')).join('、')}
        </p>
      )}
      {!!details.taskKeys?.length && (
        <p className="text-xs leading-4 break-words text-slate-300">
          タスク全体の鍵候補（この目標との対応は未確認）：{details.taskKeys.join(' / ')}
        </p>
      )}
      {details.originalInstruction && (
        <details className="text-xs leading-4 text-slate-400">
          <summary className="cursor-pointer">元の目標文</summary>
          <p className="mt-1 break-words text-slate-200">{details.originalInstruction}</p>
        </details>
      )}
    </div>
  );
}
