import type { Paper } from "../types";

/**
 * Density levels, from roomy to tight. Auto fit picks the roomiest level that
 * still gives the smallest possible page count, so a short CV is set large and
 * a growing CV tightens step by step before it spills onto another page.
 */
export interface Density {
  fs: number; // body font size, pt
  lh: number; // line height
  g: number; // spacing multiplier
  m: number; // page margin multiplier
}

export const LEVELS: Density[] = [
  { fs: 11, lh: 1.4, g: 1.15, m: 1.1 },
  { fs: 10.5, lh: 1.36, g: 1, m: 1 },
  { fs: 10, lh: 1.33, g: 0.9, m: 0.95 },
  { fs: 9.5, lh: 1.3, g: 0.8, m: 0.9 },
  { fs: 9, lh: 1.27, g: 0.7, m: 0.85 },
  { fs: 8.5, lh: 1.24, g: 0.62, m: 0.8 },
];

const MM = 96 / 25.4;
export const PAPER: Record<Paper, { w: number; h: number; ptW: number; ptH: number; label: string }> = {
  a4: { w: 210 * MM, h: 297 * MM, ptW: 595.28, ptH: 841.89, label: "A4" },
  letter: { w: 816, h: 1056, ptW: 612, ptH: 792, label: "US Letter" },
};

export function densityVars(d: Density): Record<string, string> {
  return {
    "--fs": `${d.fs}pt`,
    "--lh": String(d.lh),
    "--g": String(d.g),
    "--m": String(d.m),
  };
}
