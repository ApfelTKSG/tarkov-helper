'use client';
import { useSearchParams } from 'next/navigation';
import { useGame } from '@/app/context/GameContext';
import {
  storyCatalog,
  storyTasks,
  storyTaskComplete,
  storyObjectiveKey,
  storyObjectiveMaps,
  setStoryTaskActive,
  setStoryObjectiveComplete,
} from '@/src/domain/story';
import { visibleMap } from '@/src/domain/maps';

export default function StoryWorkspace() {
  const params = useSearchParams();
  const { profile, snapshot, edit, storageError } = useGame();
  const chapter =
    storyCatalog.chapters.find((entry) => entry.id === params.get('chapter')) ??
    storyCatalog.chapters[0];
  if (!snapshot || !chapter) return null;
  const groups = storyTasks(chapter);
  const finished = chapter.objectives.filter(
    (objective) => profile.storyObjectives?.[storyObjectiveKey(chapter.id, objective.id)],
  ).length;
  const maps = snapshot.maps.filter(visibleMap);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">{chapter.name}</h2>
        <span className="text-sm text-[var(--ui-muted)]">
          収録目標 {finished} / {chapter.objectives.length} 完了
        </span>
      </div>
      <progress
        aria-label={`${chapter.name}の進捗`}
        value={finished}
        max={chapter.objectives.length}
        className="h-2 w-full accent-[var(--ui-accent)]"
      />
      <div className="flex flex-wrap gap-4 text-sm">
        {chapter.wikiLink && (
          <a className="ui-link underline" href={chapter.wikiLink} target="_blank" rel="noreferrer">
            英語Wiki ↗
          </a>
        )}
        <a
          className="ui-link underline"
          href={`https://wikiwiki.jp/eft/ストーリータスク/${encodeURIComponent(chapter.name)}`}
          target="_blank"
          rel="noreferrer"
        >
          日本語Wiki ↗
        </a>
      </div>
      {chapter.activation?.summary && (
        <p className="text-sm text-[var(--ui-muted)]">開始のヒント：{chapter.activation.summary}</p>
      )}
      {!!chapter.chapterRequirements?.length && (
        <p className="text-sm">
          前提の章：{chapter.chapterRequirements.map((entry) => entry.name).join(' / ')}
        </p>
      )}
      <p className="text-xs text-[var(--ui-muted)]">
        掲載順は目安です。ゲーム内で取り組んでいるタスクを「進行中」にしてください。マップを登録した未完了目標が、マップ画面にも表示されます。
      </p>
      {chapter.referenceCoverage?.partial && (
        <p role="note" className="border-l-2 border-[var(--ui-accent)] pl-3 text-sm">
          この章のデータは一部のみ収録されています。完了表示は収録されている目標が対象です。分岐や未収録の目標はゲーム内でも確認してください。
        </p>
      )}
      {!!chapter.mutuallyExclusiveQuestPairs?.length && (
        <p className="text-xs text-[var(--ui-muted)]">
          分岐を含む章です。選んだルートのタスクだけを進行中にしてください。
        </p>
      )}
      <ol className="divide-y divide-[var(--ui-line)] border-y border-[var(--ui-line)]">
        {groups.map((group) => {
          const complete = storyTaskComplete(group, profile);
          const active = profile.storyTasks?.[group.id] === 'active';
          return (
            <li key={group.id} className="py-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-semibold">
                  タスク {group.index}{' '}
                  <span className="ml-2 text-xs font-normal text-[var(--ui-muted)]">
                    {complete ? '完了' : active ? '進行中' : '未着手'}
                  </span>
                </h3>
                <button
                  type="button"
                  className="ui-control min-h-11 text-sm"
                  disabled={!!storageError || complete}
                  aria-label={`${chapter.name} タスク ${group.index} ${active ? '進行中を解除' : '進行中にする'}`}
                  aria-pressed={active}
                  onClick={() => edit((current) => setStoryTaskActive(current, group.id, !active))}
                >
                  {active ? '進行中を解除' : '進行中にする'}
                </button>
              </div>
              <ul className="space-y-2">
                {group.objectives.map((objective) => {
                  const key = storyObjectiveKey(chapter.id, objective.id);
                  const done = profile.storyObjectives?.[key] === true;
                  const assigned = storyObjectiveMaps(chapter.id, objective, profile, snapshot);
                  return (
                    <li key={objective.id} className="border-l border-[var(--ui-line)] pl-3">
                      <label className="flex min-h-11 cursor-pointer items-start gap-3 py-2 text-sm">
                        <input
                          type="checkbox"
                          aria-label={`${chapter.name}: ${objective.description} 完了`}
                          checked={done}
                          disabled={!!storageError}
                          className="mt-1 size-4 shrink-0 accent-[var(--ui-accent)]"
                          onChange={(event) => {
                            const checked = event.target.checked;
                            edit((current) =>
                              setStoryObjectiveComplete(current, chapter.id, objective.id, checked),
                            );
                          }}
                        />
                        <span className={done ? 'text-[var(--ui-muted)] line-through' : ''}>
                          {objective.description}
                          {objective.type === 'optional' && (
                            <span className="ml-2 text-xs text-[var(--ui-muted)]">任意</span>
                          )}
                        </span>
                      </label>
                      <details className="mb-2 text-xs text-[var(--ui-muted)]">
                        <summary className="cursor-pointer py-1">
                          マップ：
                          {assigned
                            .map(
                              (id) =>
                                snapshot.maps.find((map) => map.id === id)?.name ??
                                '名称不明のマップ',
                            )
                            .join(' / ') || '未登録'}
                        </summary>
                        <p className="my-2">
                          ゲーム内やWikiで確認したマップを登録できます。地点座標は未収録のためピンは表示しません。
                        </p>
                        <button
                          type="button"
                          className="ui-control mb-2 min-h-11"
                          disabled={
                            !!storageError || profile.storyObjectiveMaps?.[key] === undefined
                          }
                          onClick={() =>
                            edit((current) => {
                              const assignments = { ...current.storyObjectiveMaps };
                              delete assignments[key];
                              return { ...current, storyObjectiveMaps: assignments };
                            })
                          }
                        >
                          マップ登録をデータに戻す
                        </button>
                        <div className="flex flex-wrap gap-x-4">
                          {maps.map((map) => (
                            <label
                              key={map.id}
                              className="flex min-h-11 cursor-pointer items-center gap-2"
                            >
                              <input
                                type="checkbox"
                                aria-label={`${objective.description} のマップ ${map.name}`}
                                checked={assigned.includes(map.id)}
                                disabled={!!storageError}
                                onChange={(event) => {
                                  const checked = event.target.checked;
                                  edit((current) => {
                                    const ids = storyObjectiveMaps(
                                      chapter.id,
                                      objective,
                                      current,
                                      snapshot,
                                    );
                                    return {
                                      ...current,
                                      storyObjectiveMaps: {
                                        ...current.storyObjectiveMaps,
                                        [key]: checked
                                          ? [...new Set([...ids, map.id])]
                                          : ids.filter((id) => id !== map.id),
                                      },
                                    };
                                  });
                                }}
                              />
                              {map.name}
                            </label>
                          ))}
                        </div>
                      </details>
                    </li>
                  );
                })}
              </ul>
            </li>
          );
        })}
      </ol>
      <p className="text-xs text-[var(--ui-muted)]">
        データ：tarkov-data-overlay {storyCatalog.source.version}（
        {storyCatalog.source.generated.slice(0, 10)}
        ）。章アイコン © Battlestate Games。ゲームモードによる差分は未検証です。
        <a
          href="https://github.com/tarkovtracker-org/tarkov-data-overlay"
          className="ml-1 underline"
          target="_blank"
          rel="noreferrer"
        >
          出典
        </a>
        <a
          className="ml-2 underline"
          href={`${process.env.NODE_ENV === 'production' ? '/tarkov-helper' : ''}/story-data-license.txt`}
          target="_blank"
          rel="noreferrer"
        >
          MITライセンス
        </a>
        <a
          className="ml-2 underline"
          href="https://github.com/szepiz/tarkov-questing-companion/tree/a7ad1b865a9e8b85c7f2a624a28993c6e2838683/images"
          target="_blank"
          rel="noreferrer"
        >
          画像の出典
        </a>
      </p>
    </div>
  );
}
