import type { SVGProps } from "react";

/** Curls, beard and a redaction bar. Uses currentColor for the hair and `--mark-face` for the cut-outs. */
export function Mark(props: SVGProps<SVGSVGElement>) {
  const face = "var(--mark-face, var(--background))";
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" {...props}>
      <g fill="currentColor">
        <circle cx="32" cy="25" r="19" />
        <circle cx="13" cy="42" r="7" />
        <circle cx="9" cy="31" r="8" />
        <circle cx="13" cy="19" r="9" />
        <circle cx="24" cy="11" r="9" />
        <circle cx="38" cy="10" r="9.5" />
        <circle cx="50" cy="18" r="9" />
        <circle cx="55" cy="31" r="8" />
        <circle cx="51" cy="42" r="7" />
      </g>
      <path d="M18 34h28v10c0 9-6 15-14 15s-14-6-14-15z" fill={face} />
      <path d="M20.500 46c1 16 22 16 23 0" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <rect x="11" y="30" width="42" height="11" rx="1.5" fill="var(--mark-bar)" stroke={face} strokeWidth="2.5" />
    </svg>
  );
}
