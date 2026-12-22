// The sidebar's icons: small flat drawings in the play colors (docs/brand.md, "The app's look"). The words beside them
// name the screen. Line icons for everything else are in Icons.tsx.

const icon = (name: string, art: React.ReactNode) => {
  const Icon = ({ size = 28 }: { size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true" className="shrink-0">
      {art}
    </svg>
  );
  Icon.displayName = name;
  return Icon;
};

export const HomeIcon = icon(
  "HomeIcon",
  <>
    <path d="M4 15 16 5l12 10v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="var(--sun)" />
    <path d="M3.500 15.500 16 5l12.500 10.500" stroke="var(--coral)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M12 28v-7a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v7z" fill="var(--sun-ink)" />
  </>,
);

export const BellIcon = icon(
  "BellIcon",
  <>
    <path d="M12 26h8q0 4-4 4t-4-4z" fill="var(--coral-deep)" />
    <path d="M16 3q9.500 0 9.500 11v5.500l3 3.500q.5 1.500-1 1.500h-23q-1.500 0-1-1.500l3-3.500V14Q6.500 3 16 3z" fill="var(--coral)" />
  </>,
);

export const PeopleIcon = icon(
  "PeopleIcon",
  <>
    <circle cx="22" cy="12" r="5.500" fill="var(--sky)" />
    <path d="M13 28q1-9 9-9t9 9z" fill="var(--sky)" />
    <circle cx="12" cy="10.500" r="6.500" fill="var(--pulse-blue)" />
    <path d="M1 29q1-11 11-11t11 11z" fill="var(--pulse-blue)" />
  </>,
);

export const CupIcon = icon(
  "CupIcon",
  <>
    <path d="M7 7H4q0 9 7 9M25 7h3q0 9-7 9" stroke="var(--sun-deep)" strokeWidth="3" strokeLinecap="round" />
    <path d="M7 4h18v9q0 9-9 9t-9-9z" fill="var(--sun)" />
    <path d="M14 21h4v5h-4z" fill="var(--sun-deep)" />
    <rect x="8" y="25" width="16" height="5" rx="2" fill="var(--coral)" />
  </>,
);

export const GearIcon = icon(
  "GearIcon",
  <>
    <circle cx="16" cy="16" r="8" stroke="var(--silver-deep)" strokeWidth="7" />
    <path d="M16 4v2M16 26v2M4 16h2M26 16h2M7.500 7.500l1.400 1.400M23.100 23.100l1.400 1.400M7.500 24.500l1.400-1.400M23.100 8.900l1.400-1.400" stroke="var(--silver-deep)" strokeWidth="6" strokeLinecap="round" />
  </>,
);
