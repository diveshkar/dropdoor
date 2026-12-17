/** The logo mark: a blood drop with a wave through it, for Trincomalee's bay. Also drawn in src/app/icon.svg. */
export function DropMark({ size = 24, className = "text-blood" }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="2 2 60 60"
      aria-hidden="true"
      focusable="false"
      className={`shrink-0 ${className}`}
    >
      <g fill="currentColor">
        <path d="M32 3c.9 0 1.7.4 2.3 1.2C43 15 52 27.6 52 40C46 46 38 46 32 40S18 34 12 40C12 27.6 21 15 29.7 4.2C30.3 3.4 31.1 3 32 3Z" />
        <path d="M12.9 46C18.5 40.5 26 40 32 46S45.5 51.5 51.1 46A20 20 0 0 1 12.9 46Z" />
      </g>
    </svg>
  );
}
