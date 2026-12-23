import GameWorkspace from '@/app/components/modern/GameWorkspace';
import { Suspense } from 'react';
export default function MapsPage() {
  return (
    <Suspense fallback={<p className="p-4">マップを読み込み中…</p>}>
      <GameWorkspace section="maps" />
    </Suspense>
  );
}
