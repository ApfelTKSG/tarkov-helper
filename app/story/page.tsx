import { Suspense } from 'react';
import GameWorkspace from '@/app/components/modern/GameWorkspace';
export default function StoryPage() {
  return (
    <Suspense fallback={<p className="p-4">ストーリーを読み込み中…</p>}>
      <GameWorkspace section="story" />
    </Suspense>
  );
}
