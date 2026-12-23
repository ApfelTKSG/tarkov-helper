import { useEffect, useRef, type ReactNode } from 'react';

export default function DetailDrawer({
  name,
  title,
  onClose,
  children,
}: {
  name: string;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current!;
    const trigger = document.activeElement;
    element.showModal();
    return () => {
      element.close();
      if (trigger instanceof HTMLElement && trigger.isConnected)
        trigger.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-label={`${name} 詳細`}
      className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-[min(100vw,38rem)] max-w-none overflow-y-auto overscroll-contain border-l border-[var(--ui-line)] bg-[var(--ui-canvas)] px-4 pb-4 text-[var(--ui-text)] shadow-2xl backdrop:bg-black/60 sm:px-6"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < bounds.left ||
          event.clientX > bounds.right ||
          event.clientY < bounds.top ||
          event.clientY > bounds.bottom
        )
          onClose();
      }}
    >
      <header className="sticky top-0 z-10 mb-3 flex shrink-0 items-center justify-between gap-3 border-b border-[var(--ui-line)] bg-[var(--ui-canvas)] py-3">
        <h2 className="shrink-0 font-semibold">{title}</h2>
        <button type="button" autoFocus className="ui-control rounded-md" onClick={onClose}>
          閉じる（Esc）
        </button>
      </header>
      {children}
    </dialog>
  );
}
