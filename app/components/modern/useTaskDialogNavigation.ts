'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';

interface TaskDialogView {
  owner: string;
  taskId: string;
  detailId: string;
  graphRootId: string | null;
  depth: number;
}

const historyKey = 'tarkovTaskDialog';

export function useTaskDialogNavigation() {
  const owner = useId();
  const [view, setView] = useState<TaskDialogView | null>(null);
  const travelling = useRef(false);
  const current = useCallback((): TaskDialogView | null => {
    const entry = window.history.state?.[historyKey] as TaskDialogView | undefined;
    return entry?.owner === owner ? entry : null;
  }, [owner]);
  const write = useCallback((next: TaskDialogView, replace = false) => {
    const state = { ...window.history.state, [historyKey]: next };
    // Preserve the Next.js router state and URL; this is an in-page history entry.
    if (replace) window.history.replaceState(state, '');
    else window.history.pushState(state, '');
    setView(next);
  }, []);

  useEffect(() => {
    const restore = () => {
      travelling.current = false;
      setView(current());
    };
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, [current]);

  const openTask = useCallback(
    (taskId: string) => {
      if (travelling.current) return;
      const previous = current();
      write(
        { owner, taskId, detailId: taskId, graphRootId: null, depth: previous?.depth ?? 1 },
        !!previous,
      );
    },
    [current, owner, write],
  );
  const openGraph = useCallback(
    (taskId: string) => {
      const previous = current();
      if (!previous || previous.graphRootId || travelling.current) return;
      write({ ...previous, graphRootId: taskId, depth: previous.depth + 1 });
    },
    [current, write],
  );
  const selectTask = useCallback(
    (detailId: string) => {
      const previous = current();
      if (previous && !travelling.current) write({ ...previous, detailId }, true);
    },
    [current, write],
  );
  const closeGraph = useCallback(() => {
    if (current()?.graphRootId && !travelling.current) {
      travelling.current = true;
      window.history.back();
    }
  }, [current]);
  const closeTask = useCallback(() => {
    if (travelling.current) return;
    const previous = current();
    if (previous) {
      travelling.current = true;
      window.history.go(-previous.depth);
    } else setView(null);
  }, [current]);

  return useMemo(
    () => ({ view, openTask, openGraph, selectTask, closeGraph, closeTask }),
    [view, openTask, openGraph, selectTask, closeGraph, closeTask],
  );
}

export type TaskDialogNavigation = ReturnType<typeof useTaskDialogNavigation>;
