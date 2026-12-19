import { useId } from "react";

type Props = { size?: number | string; tile?: boolean; title?: string; className?: string };

// The Mend mark: a bowl mended with gold. `tile` adds the cornflower app-icon square.
export function BowlMark({ size = 120, tile = false, title = "Mend", className }: Props) {
  const clip = useId();
  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      role="img"
      aria-label={title}
      className={className}
    >
      {tile && <rect width="120" height="120" rx="27" fill="var(--cornflower)" />}
      <ellipse cx="61" cy="92" rx="31" ry="5" fill="#00000026" />
      <g transform="rotate(-7 60 62)">
        <clipPath id={clip}>
          <path d="M19 50h82c0 23-18 38-41 38S19 73 19 50z" />
        </clipPath>
        <path d="M19 50h82c0 23-18 38-41 38S19 73 19 50z" fill="var(--oat)" />
        <path d="M67 50h34c0 23-18 38-41 38 19-8 23-23 7-38z" fill="var(--oat-shade)" />
        <g fill="#c9b9a0" opacity=".7">
          <circle cx="31" cy="62" r="1.3" />
          <circle cx="40" cy="74" r="1.1" />
          <circle cx="58" cy="80" r="1.3" />
          <circle cx="76" cy="70" r="1.1" />
          <circle cx="86" cy="60" r="1.2" />
          <circle cx="66" cy="64" r="1" />
        </g>
        <ellipse cx="60" cy="50" rx="41" ry="8.5" fill="#fffaf2" />
        <ellipse cx="60" cy="50" rx="35" ry="5.5" fill="var(--oat-shade)" />
        <path
          d="M45 59l6 8-3 7 7 5-1 3M51 67l7-1"
          clipPath={`url(#${clip})`}
          fill="none"
          stroke="var(--gold)"
          strokeWidth="4.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}
