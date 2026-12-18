'use client';

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import type { MapImage } from '@/src/domain/task-maps';
import MapTiles from './MapTiles';
import {
  constrainMapView,
  initialMapView,
  moveMapView,
  type MapPoint,
  type MapFrame,
  fitMapImage,
  mapFrame,
  type MapSize,
} from '@/src/domain/map-viewport';

export default function MapViewport({
  image,
  name,
  controls,
  onMapInteraction,
  children,
}: {
  image: MapImage;
  name: string;
  controls?: ReactNode;
  onMapInteraction?: () => void;
  children: (view: MapFrame, size: MapSize) => ReactNode;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, MapPoint>());
  const [size, setSize] = useState<MapSize>({ width: 800, height: 533 });
  const [view, setView] = useState(initialMapView);
  const [ratio, setRatio] = useState(1.5);
  const [imageFailed, setImageFailed] = useState(false);
  const [svgReady, setSvgReady] = useState(false);
  const aspectRatio = image.kind === 'tiles' ? image.aspectRatio : ratio;
  const fit = fitMapImage(size, aspectRatio);
  const frame = mapFrame(view, fit);
  const zoom = (factor: number) => {
    onMapInteraction?.();
    setView((current) => moveMapView(current, { x: 0.5, y: 0.5 }, { x: 0.5, y: 0.5 }, factor, fit));
  };

  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = element.getBoundingClientRect();
      const point = {
        x: (event.clientX - rect.left) / rect.width,
        y: (event.clientY - rect.top) / rect.height,
      };
      const delta =
        event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rect.height : 1);
      setView((current) =>
        moveMapView(
          current,
          point,
          point,
          Math.exp(-Math.max(-200, Math.min(200, delta)) * 0.005),
          fitMapImage({ width: rect.width, height: rect.height }, aspectRatio),
        ),
      );
    };
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width && entry.contentRect.height)
        setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(element);
    element.addEventListener('wheel', wheel, { passive: false });
    return () => {
      observer.disconnect();
      element.removeEventListener('wheel', wheel);
    };
  }, [aspectRatio]);

  const pointFor = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width,
      y: (event.clientY - rect.top) / rect.height,
    };
  };
  const release = (event: PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(event.pointerId);
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
  };
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2">
      <div className="flex flex-wrap items-center gap-1" aria-label="地図操作">
        <button
          className="ui-control min-h-11 min-w-11"
          aria-label="地図を拡大"
          onClick={() => zoom(1.4)}
          disabled={view.scale >= 8}
        >
          ＋
        </button>
        <button
          className="ui-control min-h-11 min-w-11"
          aria-label="地図を縮小"
          onClick={() => zoom(1 / 1.4)}
          disabled={view.scale <= 1}
        >
          −
        </button>
        <button
          className="ui-control min-h-11"
          onClick={() => {
            onMapInteraction?.();
            setView(initialMapView);
          }}
        >
          全体表示
        </button>
        <span className="px-2 text-xs text-slate-400" aria-live="polite">
          {Math.round(view.scale * 100)}%
        </span>
        {controls}
      </div>
      {imageFailed && (
        <p role="alert" className="text-sm text-rose-300">
          地図画像を読み込めませんでした。目標一覧は引き続き確認できます。
          <button
            className="ui-control ml-2 min-h-11"
            onClick={() => {
              setImageFailed(false);
              setView(initialMapView);
            }}
          >
            再読み込み
          </button>
        </p>
      )}
      <div
        ref={viewport}
        role="group"
        aria-label={`${name} の地図。矢印キーで移動、プラス・マイナスで拡大縮小、Homeで全体表示`}
        aria-describedby="map-gesture-hint"
        tabIndex={0}
        className={`relative isolate min-h-0 w-full flex-1 touch-none overflow-hidden rounded border border-[var(--ui-line)] bg-slate-950 select-none ${view.scale > 1 ? 'cursor-grab active:cursor-grabbing' : ''}`}
        onWheelCapture={() => onMapInteraction?.()}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            onMapInteraction?.();
            return;
          }
          if (event.target !== event.currentTarget) return;
          onMapInteraction?.();
          const offsets: Record<string, MapPoint> = {
            ArrowLeft: { x: 0.1, y: 0 },
            ArrowRight: { x: -0.1, y: 0 },
            ArrowUp: { x: 0, y: 0.1 },
            ArrowDown: { x: 0, y: -0.1 },
          };
          if (offsets[event.key]) {
            event.preventDefault();
            const offset = offsets[event.key];
            setView((v) => constrainMapView({ ...v, x: v.x + offset.x, y: v.y + offset.y }, fit));
          } else if (['+', '=', '-', 'Home'].includes(event.key)) {
            event.preventDefault();
            if (event.key === 'Home') setView(initialMapView);
            else zoom(event.key === '-' ? 1 / 1.4 : 1.4);
          }
        }}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          onMapInteraction?.();
          pointers.current.set(event.pointerId, pointFor(event));
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          if (!pointers.current.has(event.pointerId)) return;
          const before = [...pointers.current.values()];
          const previous = pointers.current.get(event.pointerId)!;
          const next = pointFor(event);
          pointers.current.set(event.pointerId, next);
          const after = [...pointers.current.values()];
          const center = (points: MapPoint[]) => ({
            x: (points[0].x + points[1].x) / 2,
            y: (points[0].y + points[1].y) / 2,
          });
          if (before.length >= 2) {
            const rect = event.currentTarget.getBoundingClientRect();
            const distance = (p: MapPoint[]) =>
              Math.hypot((p[0].x - p[1].x) * rect.width, (p[0].y - p[1].y) * rect.height);
            const oldDistance = distance(before);
            if (oldDistance > 0)
              setView((v) =>
                moveMapView(v, center(before), center(after), distance(after) / oldDistance, fit),
              );
          } else setView((v) => moveMapView(v, previous, next, 1, fit));
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={(event) => pointers.current.delete(event.pointerId)}
      >
        {!imageFailed && (
          <>
            <div
              className="pointer-events-none absolute"
              style={{
                left: `${frame.x * 100}%`,
                top: `${frame.y * 100}%`,
                width: `${frame.width * 100}%`,
                height: `${frame.height * 100}%`,
              }}
            >
              {/* External SVG is displayed as a static image. */}
              {image.kind === 'tiles' ? (
                <MapTiles image={image} name={name} onError={() => setImageFailed(true)} />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={image.src}
                  alt={`${name} の地図`}
                  draggable={false}
                  className="h-full w-full"
                  onLoad={(event) => {
                    setSvgReady(true);
                    const img = event.currentTarget;
                    if (img.naturalWidth && img.naturalHeight)
                      setRatio(img.naturalWidth / img.naturalHeight);
                  }}
                  onError={() => setImageFailed(true)}
                />
              )}
              {image.kind === 'svg' && !svgReady && (
                <span
                  role="status"
                  aria-label="地図画像を読み込み中"
                  className="absolute top-3 left-3 rounded bg-slate-950/80 px-2 py-1 text-xs text-slate-300"
                >
                  地図画像を読み込み中…
                </span>
              )}
            </div>
            {children(frame, size)}
          </>
        )}
      </div>
      <p id="map-gesture-hint" className="text-xs text-slate-400">
        地図内：ホイール・ピンチで拡大縮小、ドラッグで移動。ページのスクロールは地図の外で操作。
      </p>
    </div>
  );
}
