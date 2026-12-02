/** Концентрические дуги: образ опоры. Чисто декоративная векторная сцена. */
export function Arcs({ className = '' }: { className?: string }) {
  const radii = [120, 200, 280, 360, 440, 520];
  return (
    <svg
      className={`arcs ${className}`}
      viewBox="0 0 1000 560"
      aria-hidden="true"
      focusable="false"
      preserveAspectRatio="xMidYMax slice"
    >
      {radii.map((r, i) => (
        <path
          key={r}
          className="arcs__ring"
          data-ring={i}
          d={`M ${500 - r} 560 A ${r} ${r} 0 0 1 ${500 + r} 560`}
          fill="none"
          pathLength={1}
        />
      ))}
      <circle className="arcs__dot" cx="500" cy="440" r="7" />
    </svg>
  );
}

export function Mark({ size = 28 }: { size?: number }) {
  return (
    <svg className="mark" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <path
        d="M4 28 A12 12 0 0 1 28 28"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M10 28 A6 6 0 0 1 22 28"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}
