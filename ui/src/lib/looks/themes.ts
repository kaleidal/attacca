import type { Theme } from "../bindings";

export type Scheme = "light" | "dark";

/** The colour sets the page can wear; the system theme picks one of the last four. */
export type Painted = Exclude<Theme, "system"> | "luft-light" | "luft-dark";

export const themes: { id: Exclude<Theme, "system">; name: string }[] = [
  { id: "ink", name: "Ink" },
  { id: "paper", name: "Paper" },
  { id: "pitch", name: "Pitch" },
  { id: "dusk", name: "Dusk" },
  { id: "moss", name: "Moss" },
];

export const accents = ["#ff8f5e", "#f2b45a", "#b4e06a", "#5fc8b5", "#7cb8ff", "#9d8cf0", "#e87ea2"];

export const lightThemes: Painted[] = ["paper", "luft-light"];

/** The colours the system theme wears for a scheme, in Luft's own when the desktop has them. */
export function systemTheme(scheme: Scheme, luft: boolean): Painted {
  if (luft) return scheme === "light" ? "luft-light" : "luft-dark";
  return scheme === "light" ? "paper" : "ink";
}

/** The dark counterpart of a theme, for surfaces that always sit in the dark. */
export function night(theme: Painted): Painted {
  if (theme === "paper") return "ink";
  if (theme === "luft-light") return "luft-dark";
  return theme;
}
