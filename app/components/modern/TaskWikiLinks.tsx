import type { GameTask } from '@/src/domain/game';

export default function TaskWikiLinks({
  task,
  traderName,
  compact = false,
}: {
  task: GameTask;
  traderName?: string;
  compact?: boolean;
}) {
  const englishName = (task.englishName || task.name).replace(/\s*\[PVP ZONE\]$/i, '').trim();
  const japaneseWiki = task.story
    ? `https://wikiwiki.jp/eft/ストーリータスク/${encodeURIComponent(task.name)}`
    : traderName &&
      `https://wikiwiki.jp/eft/${encodeURIComponent(traderName)}/${encodeURIComponent(englishName)}`;
  const links = [
    {
      label: '英語Wiki',
      href:
        task.wikiLink ??
        `https://escapefromtarkov.fandom.com/wiki/Special:Search?query=${encodeURIComponent(englishName)}`,
    },
    { label: '日本語Wiki', href: japaneseWiki },
  ];
  return (
    <div className={compact ? 'flex flex-col items-end gap-1' : 'flex flex-wrap gap-1.5'}>
      {links.map(({ label, href }) =>
        href ? (
          <a
            key={label}
            href={href}
            target="_blank"
            rel="noreferrer"
            aria-label={`${task.name} ${label}を開く`}
            className={`ui-link inline-flex items-center gap-1 text-xs whitespace-nowrap ${compact ? 'hover:underline' : 'min-h-8 rounded-md border border-[var(--ui-line)] px-2 hover:bg-[var(--ui-raised)]'}`}
          >
            {label}
            <span aria-hidden="true">↗</span>
          </a>
        ) : null,
      )}
    </div>
  );
}
