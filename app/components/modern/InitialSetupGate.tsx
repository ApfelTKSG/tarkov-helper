'use client';

import { useEffect, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useGame } from '@/app/context/GameContext';

export default function InitialSetupGate({ children }: { children: ReactNode }) {
  const { database, ready, storageError } = useGame();
  const pathname = usePathname();
  const router = useRouter();
  const redirect =
    ready && !storageError && database.setupPending === true && pathname !== '/setup';
  useEffect(() => {
    if (redirect) router.replace('/setup');
  }, [redirect, router]);
  return redirect ? (
    <p role="status" className="p-4 text-sm text-[var(--ui-muted)]">
      初期設定を開いています…
    </p>
  ) : (
    children
  );
}
