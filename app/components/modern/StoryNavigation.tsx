'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { storyCatalog } from '@/src/domain/story';
export default function StoryNavigation() {
  const params = useSearchParams();
  const selected =
    storyCatalog.chapters.find((chapter) => chapter.id === params.get('chapter'))?.id ??
    storyCatalog.chapters[0]?.id;
  return (
    <nav aria-label="ストーリーの章" className="flex gap-1 overflow-x-auto text-xs">
      {storyCatalog.chapters.map((chapter) => (
        <Link
          key={chapter.id}
          href={`/story?chapter=${chapter.id}`}
          aria-label={chapter.name}
          title={chapter.name}
          aria-current={selected === chapter.id ? 'page' : undefined}
          className="ui-trader-link flex min-w-20 shrink-0 flex-col items-center gap-1 px-2"
        >
          <span
            aria-hidden="true"
            className="grid size-9 place-items-center rounded border border-[var(--ui-line)] text-xs"
          >
            {chapter.name
              .split(' ')
              .map((word) => word[0])
              .join('')
              .slice(0, 4)}
          </span>
          <span className="max-w-24 text-center">{chapter.name}</span>
        </Link>
      ))}
    </nav>
  );
}
