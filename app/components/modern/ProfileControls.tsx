'use client';

import { useState } from 'react';
import { useGame } from '@/app/context/GameContext';
import {
  parseDatabase,
  resetProfileProgress,
  type ProfileDatabase,
  type Profile,
} from '@/src/domain/profiles';
import { updateDatabase } from '@/src/client/profile-store';

const field = 'ui-control';
export default function ProfileControls() {
  const { profile, database, snapshot, manifest, edit, storageError, notices, refresh, ready } =
    useGame();
  const [preview, setPreview] = useState<ProfileDatabase | null>(null);
  const [importError, setImportError] = useState('');
  const [importText, setImportText] = useState('');
  const [resetConfirmation, setResetConfirmation] = useState(false);
  const [beforeReset, setBeforeReset] = useState<Profile | null>(null);
  const exportBackup = () => {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(database, null, 2)], { type: 'application/json' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = `tarkov-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };
  return (
    <section className="space-y-3 rounded-xl border border-slate-700 bg-slate-800 p-4">
      {storageError && (
        <p role="alert" className="text-red-300">
          {storageError} バックアップを書き出してから復元してください。
        </p>
      )}
      {notices.map((notice, index) => (
        <p className="text-amber-300 text-sm" key={index}>
          {notice}
        </p>
      ))}
      <details open>
        <summary className="cursor-pointer text-slate-300">バックアップ・復元・データ更新</summary>
        <div className="mt-3 flex flex-wrap gap-3">
          <button className={field} onClick={exportBackup}>
            全プロフィールを書き出す
          </button>
          <button className={field} onClick={refresh}>
            配信データを再確認
          </button>
          <button
            className={`${field} border-red-500 text-red-300`}
            disabled={!ready || !!storageError}
            onClick={() => setResetConfirmation(true)}
          >
            セルフワイプ
          </button>
          {beforeReset?.id === profile.id && (
            <button
              className={field}
              disabled={!!storageError}
              onClick={() => {
                if (edit(() => beforeReset)) setBeforeReset(null);
              }}
            >
              ワイプ直前に戻す
            </button>
          )}
          {profile.pinnedRevision && (
            <button
              className={field}
              disabled={!!storageError}
              onClick={() => edit((p) => ({ ...p, pinnedRevision: undefined }))}
            >
              版固定を解除
            </button>
          )}
          <label className={`${field} cursor-pointer`}>
            バックアップを選ぶ
            <input
              className="block max-w-64 text-sm"
              type="file"
              accept=".json,application/json"
              onChange={async (event) => {
                setPreview(null);
                setImportError('');
                const file = event.target.files?.[0];
                if (!file) return;
                try {
                  if (file.size > 10_000_000) throw new Error('ファイルが大きすぎます');
                  const text = await file.text();
                  setImportText(text);
                  setPreview(parseDatabase(text));
                } catch (error) {
                  setImportError(error instanceof Error ? error.message : '読み込めません');
                }
              }}
            />
          </label>
        </div>
        {resetConfirmation && (
          <div
            className="mt-3 space-y-3 rounded border border-red-500/60 p-3"
            role="group"
            aria-label="セルフワイプの確認"
          >
            <p>
              「{profile.name}
              」のタスク・アイテム・ハイドアウト・スキル・信頼度・LL・お気に入り・手動確認をリセットし、PMCレベルを1に戻します。プレステージと陣営、表示設定、他のプロフィールは保持します。
            </p>
            <p className="text-sm text-slate-300">
              必要なら先に「全プロフィールを書き出す」でバックアップできます。
            </p>
            <div className="flex gap-3">
              <button
                className={`${field} border-red-500 text-red-300`}
                disabled={!ready || !!storageError}
                onClick={() => {
                  let original: Profile | undefined;
                  if (
                    edit((p) => {
                      original = p;
                      return resetProfileProgress(p);
                    })
                  ) {
                    setBeforeReset(original ?? null);
                    setResetConfirmation(false);
                  }
                }}
              >
                このプロフィールをワイプする
              </button>
              <button className={field} onClick={() => setResetConfirmation(false)}>
                キャンセル
              </button>
            </div>
          </div>
        )}
        {importError && (
          <p role="alert" className="mt-2 text-red-300">
            {importError}
          </p>
        )}
        {preview && (
          <div className="mt-3 rounded border border-amber-700 p-3">
            <p>復元プレビュー: {Object.keys(preview.profiles).length}プロフィール</p>
            <ul>
              {Object.values(preview.profiles).map((p) => (
                <li key={p.id}>
                  {p.name} — 完了 {Object.values(p.tasks).filter((s) => s === 'complete').length}
                  件・お気に入り {p.favorites.length}件
                </li>
              ))}
            </ul>
            <p className="my-2 text-amber-200">
              端末内の全プロフィールをこのバックアップで置き換えます。先に現在のバックアップを書き出してください。
            </p>
            <button
              className={field}
              onClick={() => {
                if (updateDatabase(() => parseDatabase(importText), true)) {
                  setPreview(null);
                  refresh();
                }
              }}
            >
              この内容で復元する
            </button>
            <button className={`${field} ml-2`} onClick={() => setPreview(null)}>
              キャンセル
            </button>
          </div>
        )}
        {manifest && snapshot && (
          <div className="mt-3 space-y-2 text-sm text-slate-300">
            <p>
              使用中: {snapshot.revision.slice(0, 12)} / 更新{' '}
              {new Date(snapshot.generatedAt).toLocaleString('ja-JP')}{' '}
              {profile.pinnedRevision ? '（版を固定中）' : ''}
            </p>
            <p>
              採用データ: {snapshot.tasks.length}タスク。保存済みの未知タスクID:{' '}
              {
                Object.keys(profile.tasks).filter(
                  (id) => !snapshot.tasks.some((t) => t.id === id) && !id.startsWith('hideout-'),
                ).length
              }
              件。未割当の旧アイテム進捗: {Object.keys(profile.legacyCollected).length}
              件（バックアップに保持）。
            </p>
            {!manifest.modes[profile.mode].diff.initial && (
              <p>
                配信版の差分: 追加 {manifest.modes[profile.mode].diff.added.length} / 削除{' '}
                {manifest.modes[profile.mode].diff.removed.length} / 変更{' '}
                {manifest.modes[profile.mode].diff.changed.length}
              </p>
            )}
            {!profile.pinnedRevision && (
              <button
                className={field}
                disabled={!!storageError}
                onClick={() => edit((p) => ({ ...p, pinnedRevision: snapshot.revision }))}
              >
                この版を固定
              </button>
            )}
            {manifest.modes[profile.mode].previous && (
              <button
                className={`${field} ml-2`}
                onClick={() =>
                  edit((p) => ({
                    ...p,
                    pinnedRevision: manifest.modes[profile.mode].previous!.revision,
                  }))
                }
              >
                直前の正常版を試す
              </button>
            )}
          </div>
        )}
      </details>
    </section>
  );
}
