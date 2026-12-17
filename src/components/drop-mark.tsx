/** The brand icon: a plain blood drop, drawn as a single shape. */
export function DropMark({ size = 24, className = "text-blood" }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className={`shrink-0 ${className}`}
    >
      <path
        fill="currentColor"
        d="M12 1.8c.3 0 .6.14.8.4C15.6 5.7 19 9.9 19 14.2a7 7 0 0 1-14 0c0-4.3 3.4-8.5 6.2-12 .2-.26.5-.4.8-.4Z"
      />
      <path
        fill="#fff"
        fillOpacity=".38"
        d="M8.4 14.6a.9.9 0 0 1 1.76-.3 2.55 2.55 0 0 0 1.9 1.95.9.9 0 1 1-.4 1.76 4.4 4.4 0 0 1-3.26-3.4Z"
      />
    </svg>
  );
}
