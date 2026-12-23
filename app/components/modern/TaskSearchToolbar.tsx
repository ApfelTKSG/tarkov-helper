'use client';

import type { ReactNode } from 'react';

export function ToolbarFilterButton({
  label,
  count,
  pressed,
  disabled,
  onClick,
}: {
  label: string;
  count?: number;
  pressed: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      disabled={disabled}
      className="flex min-h-8 items-center gap-1.5 rounded-md px-2 text-xs whitespace-nowrap text-[var(--ui-muted)] hover:text-[var(--ui-text)] aria-pressed:bg-[var(--ui-raised)] aria-pressed:text-[var(--ui-accent)] disabled:opacity-40 sm:px-3"
      onClick={onClick}
    >
      {label}
      {count !== undefined && <span className="tabular-nums">{count}</span>}
    </button>
  );
}

export default function TaskSearchToolbar<Filter extends string>({
  query,
  onQueryChange,
  placeholder = 'タスク・アイテム・マップを検索',
  searchLabel = 'タスク・アイテム検索',
  filterLabel = 'タスクの表示範囲',
  filters = [],
  activeFilter,
  onFilterChange,
  disabled = false,
  actions,
  footer,
}: {
  query: string;
  onQueryChange: (query: string) => void;
  placeholder?: string;
  searchLabel?: string;
  filterLabel?: string;
  filters?: readonly { value: Filter; label: string; count?: number }[];
  activeFilter?: Filter;
  onFilterChange?: (filter: Filter) => void;
  disabled?: boolean;
  actions?: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-3 border-b border-[var(--ui-line)] p-3 sm:px-4">
      <div className="flex min-w-0 flex-[1_1_100%] flex-wrap items-center gap-2">
        <input
          type="search"
          aria-label={searchLabel}
          className="ui-control min-h-10 min-w-0 flex-[1_1_14rem] rounded-lg"
          placeholder={placeholder}
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
        />
        {filters.length > 0 && (
          <div
            role="group"
            aria-label={filterLabel}
            className="flex max-w-full flex-wrap gap-1 rounded-lg bg-[var(--ui-canvas)] p-1"
          >
            {filters.map(({ value, label, count }) => (
              <ToolbarFilterButton
                key={value}
                label={label}
                count={count}
                pressed={activeFilter === value}
                disabled={disabled}
                onClick={() => onFilterChange?.(value)}
              />
            ))}
          </div>
        )}
        {actions}
      </div>
      {footer}
    </div>
  );
}
