export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-label="BugScout AI" xmlns="http://www.w3.org/2000/svg">
      <circle cx="16" cy="16" r="14" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="16" cy="14" r="5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M11 14 Q8 10 6 8M21 14 Q24 10 26 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M11 17 Q8 20 7 23M21 17 Q24 20 25 23" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M13 19 Q16 24 16 27M19 19 Q16 24 16 27" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="16" cy="14" r="2" fill="currentColor" />
    </svg>
  );
}
