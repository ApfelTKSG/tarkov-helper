'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useGame } from '@/app/context/GameContext';
import { updateDatabase } from '@/src/client/profile-store';
import AccessSettings from '@/app/components/modern/AccessSettings';
import CharacterSettings from '@/app/components/modern/CharacterSettings';
import LanguageSettings from '@/app/components/modern/LanguageSettings';

export default function SetupPage() {
  const { database, ready, storageError } = useGame();
  const router = useRouter();
  const pending = database.setupPending === true;

  return (
    <main className="workspace mx-auto max-w-2xl space-y-4 px-4 py-6 sm:py-10">
      <h1 className="text-2xl font-semibold">初期設定</h1>
      {ready ? (
        <>
          <AccessSettings />
          <CharacterSettings />
          <LanguageSettings />
          <div className="flex flex-wrap items-center justify-between gap-3">
            {storageError ? (
              <>
                <p role="alert" className="text-sm text-red-300">
                  {storageError}
                </p>
                <Link href="/settings" className="ui-control">
                  設定を開く
                </Link>
              </>
            ) : pending ? (
              <button
                type="button"
                className="ml-auto rounded-lg bg-[var(--ui-accent)] px-4 py-2 text-sm font-semibold text-[var(--ui-canvas)] hover:brightness-110"
                onClick={() => {
                  if (updateDatabase((current) => ({ ...current, setupPending: false })))
                    router.replace('/');
                }}
              >
                はじめる
              </button>
            ) : (
              <Link href="/settings" className="ui-control ml-auto rounded-lg">
                設定に戻る
              </Link>
            )}
          </div>
        </>
      ) : (
        <p role="status" className="text-sm text-[var(--ui-muted)]">
          設定を読み込み中…
        </p>
      )}
    </main>
  );
}
