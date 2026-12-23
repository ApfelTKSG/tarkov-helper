'use client';

import { useRef, useState } from 'react';
import type { MapImage } from '@/src/domain/task-maps';

export default function MapTiles({
  image,
  name,
  onError,
}: {
  image: Extract<MapImage, { kind: 'tiles' }>;
  name: string;
  onError: () => void;
}) {
  const failed = useRef(new Set<string>());
  const settled = useRef(new Set<string>());
  const [pending, setPending] = useState(image.tiles.length);
  const finish = (src: string) => {
    settled.current.add(src);
    setPending(image.tiles.length - settled.current.size);
  };
  return (
    <div role="img" aria-label={`${name} の地図`} className="absolute inset-0 overflow-hidden">
      {image.tiles.map((tile) => (
        // Tile images may be absent outside the drawn part of a floor. Leave those areas empty.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={tile.src}
          src={tile.src}
          alt=""
          draggable={false}
          className="absolute max-w-none"
          style={{
            left: `${tile.left}%`,
            top: `${tile.top}%`,
            width: `${tile.width}%`,
            height: `${tile.height}%`,
          }}
          onError={(event) => {
            event.currentTarget.style.visibility = 'hidden';
            failed.current.add(tile.src);
            finish(tile.src);
            if (failed.current.size === image.tiles.length) onError();
          }}
          onLoad={() => finish(tile.src)}
        />
      ))}
      {pending > 0 && (
        <span
          role="status"
          aria-label="地図画像を読み込み中"
          className="absolute top-3 left-3 rounded bg-slate-950/80 px-2 py-1 text-xs text-slate-300"
        >
          地図画像を読み込み中…
        </span>
      )}
    </div>
  );
}
