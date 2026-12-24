import * as React from "react";
import type { SVGProps } from "react";

/**
 * Sahbi's mark: two friends side by side inside a speech bubble.
 * `color` is kept for old call sites; the mark always uses the brand gradient.
 */
const SvgLogo = ({ color: _color, ...props }: SVGProps<SVGSVGElement> & { color?: string }) => {
  const id = React.useId().replace(/:/g, "");
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Sahbi" {...props}>
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff4d3d" />
          <stop offset="1" stopColor="#ff8f1a" />
        </linearGradient>
      </defs>
      {/* speech bubble */}
      <path
        d="M14 4h36c5.5 0 10 4.5 10 10v26c0 5.5-4.5 10-10 10H30l-11 9.5c-1.3 1.1-3.3.2-3.3-1.5V50H14C8.5 50 4 45.5 4 40V14C4 8.5 8.5 4 14 4z"
        fill={`url(#g${id})`}
      />
      {/* two friends */}
      <circle cx="24" cy="20" r="6" fill="#fff" />
      <circle cx="40" cy="20" r="6" fill="#fff" fillOpacity=".85" />
      <path d="M13 40c0-6.6 4.9-11 11-11s11 4.4 11 11z" fill="#fff" />
      <path d="M29 40c0-6.6 4.9-11 11-11s11 4.4 11 11z" fill="#fff" fillOpacity=".85" />
    </svg>
  );
};

export default SvgLogo;
