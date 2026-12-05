// PulseARR logo (PulseARR change). Replaces the Bigcapital logo wherever the app shows it.
import React from 'react';
import { useIsDarkMode } from '@/hooks/useDarkMode';

interface PulseArrLogoProps {
  /** Light text and mark, for dark backgrounds. Follows the app's dark mode when left out. */
  onDark?: boolean;
  /** Only the square mark, without the name. */
  markOnly?: boolean;
  width?: number;
  height?: number;
  className?: string;
}

export function PulseArrLogo({
  onDark,
  markOnly = false,
  width,
  height = 28,
  className,
}: PulseArrLogoProps) {
  const isDarkMode = useIsDarkMode();
  const dark = onDark ?? isDarkMode;
  const ink = dark ? '#F5F5F5' : '#0F1115';
  const paper = dark ? '#0F1115' : '#F5F5F5';
  const muted = dark ? '#A1A1A1' : '#6F6F6F';
  const viewWidth = markOnly ? 24 : 132;
  const viewHeight = markOnly ? 24 : 28;
  const w = width ?? Math.round((height * viewWidth) / viewHeight);

  return (
    <svg
      data-icon="pulsearr"
      width={w}
      height={height}
      viewBox={`0 0 ${viewWidth} ${viewHeight}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="PulseARR"
    >
      <g transform={markOnly ? undefined : 'translate(0 2)'}>
        <rect width="24" height="24" rx="6" style={{ fill: ink }} />
        <path
          d="M4 13h3.5l2-5.5 4 10 2.5-6.5H20"
          style={{ fill: 'none', stroke: paper }}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      {!markOnly && (
        <text
          x="34"
          y="20.5"
          fontFamily="Geist, Inter, ui-sans-serif, system-ui, sans-serif"
          fontSize="19"
          fontWeight="600"
          letterSpacing="-0.4"
          style={{ fill: ink }}
        >
          Pulse<tspan style={{ fill: muted }}>ARR</tspan>
        </text>
      )}
    </svg>
  );
}
