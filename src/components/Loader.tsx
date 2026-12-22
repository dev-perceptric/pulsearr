"use client";

// The four-dot loader. Loading a screen uses the skeleton `Loading` (ui.tsx); the loader is for work in progress inside a button or a line ("Syncing Stripe").

/** Four dots blinking in turn. Takes the text color; `size` is one dot. */
export function Loader({ size = 6, className = "text-brand" }: { size?: number; className?: string }) {
  return (
    <span className={`loader ${className}`} style={{ "--l": `${size}px` } as React.CSSProperties} aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}
