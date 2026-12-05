import { createContext } from "react";
import type { Theme } from "./storage";

export type ThemeTransitionOrigin = {
  x: number;
  y: number;
};

export type ThemeContextValue = {
  theme: Theme;
  setTheme: (theme: Theme, origin?: ThemeTransitionOrigin) => void;
  toggleTheme: (origin?: ThemeTransitionOrigin) => void;
};

export const ThemeContext = createContext<ThemeContextValue | null>(null);
