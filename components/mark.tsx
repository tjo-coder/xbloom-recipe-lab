export function Mark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="1.2" y="1.2" width="29.6" height="29.6" rx="7" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path d="M9.5 10.2h13L20.2 16a5.2 5.2 0 0 1-8.4 0L9.5 10.2z" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path d="M16 16.6v5.2" stroke="currentColor" strokeWidth="1.3" />
      <circle cx="16" cy="23.6" r="1.15" fill="currentColor" />
    </svg>
  );
}
