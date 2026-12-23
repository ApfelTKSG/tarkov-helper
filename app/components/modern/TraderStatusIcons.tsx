const loyaltyMarks: Readonly<Record<number, string>> = { 1: 'Ⅰ', 2: 'Ⅱ', 3: 'Ⅲ', 4: '♚' };

export function TraderLoyaltyBadge({ level }: { level?: number }) {
  const label = level === undefined ? 'LL 未確定' : level === 0 ? '未解放' : `LL ${level}`;
  const mark = level === undefined ? undefined : loyaltyMarks[level];

  return (
    <span className="ui-badge text-[var(--ui-accent)]" title={label}>
      {mark ? (
        <>
          <span aria-hidden="true" className="font-serif text-sm leading-none">
            {mark}
          </span>
          <span className="sr-only">{label}</span>
        </>
      ) : (
        label
      )}
    </span>
  );
}

export function TraderReputationIcon({ label = '信頼度' }: { label?: string }) {
  return (
    <span role="img" aria-label={label} title={label} className="text-base leading-none">
      ⇧
    </span>
  );
}
