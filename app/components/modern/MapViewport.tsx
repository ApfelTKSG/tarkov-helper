'use client';

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from 'react';
import type { MapImage } from '@/src/domain/task-maps';
import MapTiles from './MapTiles';
import MapSvg from './MapSvg';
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

const ignoreBackgroundEvent = () => {};

export default function MapViewport({
  image,
  backgroundImage,
  name,
  controls,
  floorControls,
  attribution,
  onMapInteraction,
  children,
}: {
  image: MapImage;
  backgroundImage?: MapImage;
  name: string;
  controls?: ReactNode;
  floorControls?: ReactNode;
  attribution?: ReactNode;
  onMapInteraction?: () => void;
  children: (view: MapFrame, size: MapSize) => ReactNode;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, MapPoint>());
  const [size, setSize] = useState<MapSize>({ width: 800, height: 533 });
  const [view, setView] = useState(initialMapView);
  const [controlsOpen, setControlsOpen] = useState(true);
  const controlsId = useId();
  const imageId =
    image.kind === 'svg' ? `${image.src}#${image.svgLayer ?? ''}` : (image.tiles[0]?.src ?? '');
  const [failedImage, setFailedImage] = useState<string>();
  const [loadedSvg, setLoadedSvg] = useState<string>();
  const imageFailed = failedImage === imageId;
  const failImage = useCallback(() => setFailedImage(imageId), [imageId]);
  const svgReady = loadedSvg === imageId;
  const aspectRatio = image.aspectRatio;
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
      if (event.target instanceof Element && event.target.closest('[data-map-popup]')) return;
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
      {imageFailed && (
        <p role="alert" className="text-sm text-rose-300">
          地図画像を読み込めませんでした。目標一覧は引き続き確認できます。
          <button
            className="ui-control ml-2 min-h-11"
            onClick={() => {
              setFailedImage(undefined);
              setLoadedSvg(undefined);
            }}
          >
            再読み込み
          </button>
        </p>
      )}
      <div className="relative min-h-0 flex-1">
        <div
          ref={viewport}
          role="group"
          aria-label={`${name} の地図。矢印キーで移動、プラス・マイナスで拡大縮小、Homeで全体表示`}
          tabIndex={0}
          className={`absolute inset-0 isolate touch-none overflow-hidden rounded border border-[var(--ui-line)] bg-slate-950 select-none ${view.scale > 1 ? 'cursor-grab active:cursor-grabbing' : ''}`}
          onWheelCapture={(event) => {
            if (event.target instanceof Element && event.target.closest('[data-map-popup]')) return;
            onMapInteraction?.();
          }}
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
                {backgroundImage && (
                  <div aria-hidden="true" className="absolute inset-0 opacity-[0.28]">
                    {backgroundImage.kind === 'svg' ? (
                      <MapSvg
                        image={backgroundImage}
                        name={`${name} 背景`}
                        onLoad={ignoreBackgroundEvent}
                        onError={ignoreBackgroundEvent}
                      />
                    ) : (
                      <MapTiles
                        image={backgroundImage}
                        name={`${name} 背景`}
                        onError={ignoreBackgroundEvent}
                      />
                    )}
                  </div>
                )}
                {image.kind === 'tiles' ? (
                  <MapTiles key={imageId} image={image} name={name} onError={failImage} />
                ) : (
                  <div className="absolute inset-0">
                    <MapSvg
                      key={imageId}
                      image={image}
                      name={name}
                      onLoad={() => setLoadedSvg(imageId)}
                      onError={failImage}
                    />
                  </div>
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
        {floorControls && (
          <div className="pointer-events-none absolute top-2 bottom-16 left-2 z-20 flex max-w-24 flex-col items-start">
            {floorControls}
          </div>
        )}
        {attribution && (
          <details className="absolute top-2 right-2 z-20 text-xs text-[var(--ui-muted)]">
            <summary
              aria-label="地図の出典とライセンス"
              title="地図の出典とライセンス"
              className="ml-auto grid size-7 cursor-pointer list-none place-items-center rounded bg-[var(--ui-canvas)]/85 backdrop-blur-sm [&::-webkit-details-marker]:hidden"
            >
              ©
            </summary>
            <div className="absolute top-9 right-0 w-56 rounded border border-[var(--ui-line)] bg-[var(--ui-canvas)]/95 p-3 leading-5 shadow-sm">
              {attribution}
            </div>
          </details>
        )}
        <div
          aria-label="地図操作"
          className="absolute right-2 bottom-2 z-20 flex max-w-[calc(100%-1rem)] items-center gap-1 rounded border border-[var(--ui-line)] bg-[var(--ui-canvas)]/85 p-1 shadow-sm backdrop-blur-sm"
        >
          <button
            type="button"
            aria-label={controlsOpen ? '地図操作を折りたたむ' : '地図操作を開く'}
            aria-expanded={controlsOpen}
            aria-controls={controlsId}
            title={controlsOpen ? '地図操作を折りたたむ' : '地図操作を開く'}
            className="ui-control min-h-9 min-w-7 px-1 text-lg pointer-coarse:min-h-11 pointer-coarse:min-w-9"
            onClick={() => setControlsOpen((open) => !open)}
          >
            {controlsOpen ? '›' : '‹'}
          </button>
          <div
            id={controlsId}
            hidden={!controlsOpen}
            className={controlsOpen ? 'flex min-w-0 items-center gap-1' : 'hidden'}
          >
            <button
              className="ui-control min-h-9 min-w-9 pointer-coarse:min-h-11 pointer-coarse:min-w-11"
              aria-label="地図を拡大"
              onClick={() => zoom(1.4)}
              disabled={view.scale >= 8}
            >
              ＋
            </button>
            <button
              className="ui-control min-h-9 min-w-9 pointer-coarse:min-h-11 pointer-coarse:min-w-11"
              aria-label="地図を縮小"
              onClick={() => zoom(1 / 1.4)}
              disabled={view.scale <= 1}
            >
              −
            </button>
            <button
              aria-label="全体表示"
              className="ui-control min-h-9 text-xs pointer-coarse:min-h-11"
              onClick={() => {
                onMapInteraction?.();
                setView(initialMapView);
              }}
            >
              <span className="sm:hidden">全体</span>
              <span className="hidden sm:inline">全体表示</span>
            </button>
            <span
              className="hidden px-1 text-[11px] text-[var(--ui-muted)] sm:inline"
              aria-live="polite"
            >
              {Math.round(view.scale * 100)}%
            </span>
            {controls}
          </div>
        </div>
      </div>
    </div>
  );
}
