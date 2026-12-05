import React from "react";

/** PulseARR mark: a pulse line in a light square. */
export const LogoMark = ({ size = 24 }: { size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <rect width="24" height="24" rx="6" fill="#F5F5F5" />
    <path
      d="M4 13h3.5l2-5.5 4 10 2.5-6.5H20"
      stroke="#0F1115"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** PulseARR mark plus wordmark. */
const Logo = ({ size = 24 }: { size?: number }) => (
  <div className="flex items-center" style={{ gap: size * 0.4 }}>
    <LogoMark size={size} />
    <span
      style={{
        fontSize: size * 0.75,
        fontWeight: 600,
        letterSpacing: "-0.02em",
        lineHeight: 1,
        color: "var(--pa-fg)",
      }}
    >
      Pulse<span style={{ color: "var(--pa-muted)" }}>ARR</span>
    </span>
  </div>
);

export default Logo;
