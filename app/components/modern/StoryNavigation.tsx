'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import ApiImage from './ApiImage';
import storyImages from '@/src/domain/story-images.json';
import { storyCatalog } from '@/src/domain/story';
function chapterImage(id: string) {
  const file = storyImages.images[id as keyof typeof storyImages.images]?.file;
  return file
    ? `${process.env.NODE_ENV === 'production' ? '/tarkov-helper' : ''}${file}`
    : undefined;
}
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
          <ApiImage
            src={chapterImage(chapter.id)}
            name={chapter.name}
            className="size-10 shrink-0 rounded object-contain"
          />
          <span className="max-w-24 text-center">{chapter.name}</span>
        </Link>
      ))}
    </nav>
  );
}
