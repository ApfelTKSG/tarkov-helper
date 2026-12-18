'use client';

import { useEffect, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { clipLinkRect, taskPinLink, type LinkRect } from '@/src/domain/task-pin-links';

function visibleRect(element: HTMLElement): LinkRect | undefined {
  let visible = clipLinkRect(element.getBoundingClientRect(), {
    left: 0,
    top: 0,
    right: window.innerWidth,
    bottom: window.innerHeight,
  });
  for (let parent = element.parentElement; parent && visible; parent = parent.parentElement) {
    const style = getComputedStyle(parent);
    const clips = (value: string) => /^(auto|scroll|hidden|clip)$/.test(value);
    if (clips(style.overflowX) || clips(style.overflowY)) {
      const rect = parent.getBoundingClientRect();
      visible = clipLinkRect(
        visible,
        {
          left: rect.left + parent.clientLeft,
          top: rect.top + parent.clientTop,
          right: rect.left + parent.clientLeft + parent.clientWidth,
          bottom: rect.top + parent.clientTop + parent.clientHeight,
        },
        clips(style.overflowX),
        clips(style.overflowY),
      );
    }
  }
  return visible;
}

export default function TaskPinConnections({
  root,
  taskId,
}: {
  root: RefObject<HTMLElement | null>;
  taskId: string;
}) {
  const [drawing, setDrawing] = useState({ taskId: '', paths: [] as string[] });
  useEffect(() => {
    const element = root.current;
    if (!element || !taskId) return;
    let frame = 0;
    let previous = '';
    const measure = () => {
      frame = 0;
      const row = [...element.querySelectorAll<HTMLElement>('[data-task-row]')].find(
        (row) => row.dataset.taskRow === taskId,
      );
      let rowRect = row && visibleRect(row);
      const header = row?.closest('table')?.querySelector('thead')?.getBoundingClientRect();
      if (rowRect && header)
        rowRect = clipLinkRect(rowRect, { ...rowRect, top: Math.max(rowRect.top, header.bottom) });
      const paths: string[] = [];
      if (rowRect) {
        for (const pin of element.querySelectorAll<HTMLElement>('[data-task-pin]')) {
          if (pin.dataset.taskPin !== taskId) continue;
          const rect = pin.getBoundingClientRect();
          const visible = visibleRect(pin);
          const x = (rect.left + rect.right) / 2;
          const y = (rect.top + rect.bottom) / 2;
          if (
            visible &&
            x >= visible.left &&
            x <= visible.right &&
            y >= visible.top &&
            y <= visible.bottom
          )
            paths.push(taskPinLink(rowRect, rect).d);
        }
      }
      const signature = JSON.stringify(paths);
      if (signature !== previous) {
        previous = signature;
        setDrawing({ taskId, paths });
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    const resize = new ResizeObserver(schedule);
    resize.observe(element);
    for (const target of element.querySelectorAll(
      '[data-task-row], [data-task-pin], [data-task-scroll]',
    ))
      resize.observe(target);
    const mutations = new MutationObserver(schedule);
    mutations.observe(element, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['style', 'class', 'hidden'],
    });
    window.addEventListener('scroll', schedule, true);
    window.addEventListener('resize', schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      mutations.disconnect();
      window.removeEventListener('scroll', schedule, true);
      window.removeEventListener('resize', schedule);
    };
  }, [root, taskId]);

  if (!taskId || drawing.taskId !== taskId || !drawing.paths.length) return null;
  return createPortal(
    <svg
      aria-hidden="true"
      data-task-connections={taskId}
      className="pointer-events-none fixed inset-0 z-30 h-full w-full overflow-hidden"
    >
      {drawing.paths.map((d, index) => (
        <path
          key={index}
          d={d}
          fill="none"
          stroke="white"
          strokeOpacity="0.45"
          strokeWidth="1.25"
        />
      ))}
    </svg>,
    document.body,
  );
}
