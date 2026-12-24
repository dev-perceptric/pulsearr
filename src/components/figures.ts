import { drawer, hub, laptop, padlock, patch, terminal } from "@lucasmarkes/hairline";

// The Hairline figures the settings use, in their own file so they load after the page (src/components/Figure.tsx).
export const FIGURES = { drawer, laptop, hub, padlock, patch, terminal };
export type FigureKind = keyof typeof FIGURES;
