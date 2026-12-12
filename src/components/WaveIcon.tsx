export function WaveIcon({ className = "h-3 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 12" aria-hidden="true" className={className} fill="none">
      <path
        d="M1 7c2.2-2.4 3.6-2.4 5.8 0s3.6 2.4 5.8 0 3.6-2.4 5.8 0 3.6 2.4 5.8 0 3.6-2.4 5.8 0"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
