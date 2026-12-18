'use client';

import { useEffect, useState, type ReactEventHandler } from 'react';
import type { MapImage } from '@/src/domain/task-maps';

const sources = new Map<string, Promise<string>>();
function svgSource(src: string) {
  let pending = sources.get(src);
  if (!pending) {
    pending = fetch(src)
      .then((response) => {
        if (!response.ok) throw new Error('地図を取得できませんでした');
        return response.text();
      })
      .catch((error) => {
        sources.delete(src);
        throw error;
      });
    sources.set(src, pending);
  }
  return pending;
}

export default function MapSvg({
  image,
  name,
  onLoad,
  onError,
}: {
  image: Extract<MapImage, { kind: 'svg' }>;
  name: string;
  onLoad: ReactEventHandler<HTMLImageElement>;
  onError: () => void;
}) {
  const { src, svgLayer } = image;
  const backgroundKey = image.backgroundLayers?.join(',') ?? '';
  const [prepared, setPrepared] = useState<{
    src: string;
    layer: string;
    backgroundKey: string;
    url: string;
  }>();
  useEffect(() => {
    if (!svgLayer) return;
    let cancelled = false;
    let url: string | undefined;
    svgSource(src)
      .then((text) => {
        if (cancelled) return;
        const document = new DOMParser().parseFromString(text, 'image/svg+xml');
        const root = document.documentElement;
        const groups = [...root.children].filter((child) => child.localName === 'g' && child.id);
        if (document.querySelector('parsererror') || !groups.some((group) => group.id === svgLayer))
          throw new Error('地図の階層を確認できませんでした');
        const backgrounds = backgroundKey.split(',');
        const foregrounds: Element[] = [];
        // Follow the source map's top-level groups, including its keep-with-group metadata.
        // Render the result as an image rather than inserting external markup into the page.
        for (const group of groups) {
          const keepWith = group.getAttribute('data-keep-with-group');
          if (group.id === svgLayer || keepWith === svgLayer) {
            foregrounds.push(group);
          } else if (
            backgrounds.includes(group.id) ||
            (keepWith && backgrounds.includes(keepWith))
          ) {
            group.setAttribute('opacity', '0.28');
          } else {
            group.setAttribute('display', 'none');
          }
        }
        // Underground drawings can precede ground drawings in the original SVG.
        // Keep the selected floor in front of the dim context, irrespective of source order.
        foregrounds.forEach((group) => root.appendChild(group));
        url = URL.createObjectURL(
          new Blob([new XMLSerializer().serializeToString(root)], { type: 'image/svg+xml' }),
        );
        setPrepared({ src, layer: svgLayer, backgroundKey, url });
      })
      .catch(() => {
        if (!cancelled) onError();
      });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [src, svgLayer, backgroundKey, onError]);

  const url = svgLayer
    ? prepared?.src === src &&
      prepared.layer === svgLayer &&
      prepared.backgroundKey === backgroundKey
      ? prepared.url
      : undefined
    : src;
  if (!url) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={`${name} の地図`}
      draggable={false}
      className="h-full w-full"
      onLoad={onLoad}
      onError={onError}
    />
  );
}
