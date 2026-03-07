/**
 * Broadway Auto logo (minimal car silhouette).
 * Use currentColor so it matches header text in light/dark mode.
 */
export default function Logo({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <path d="M6 20v-2a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v2" />
      <path d="M6 20h20" />
      <circle cx="9" cy="22" r="2" fill="currentColor" />
      <circle cx="23" cy="22" r="2" fill="currentColor" />
      <path d="M10 20V14a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v6" />
    </svg>
  );
}
