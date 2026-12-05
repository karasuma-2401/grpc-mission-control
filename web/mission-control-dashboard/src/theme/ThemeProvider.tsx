import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { ThemeContext, type ThemeTransitionOrigin } from "./context";
import {
  applyThemeToDocument,
  readStoredTheme,
  writeStoredTheme,
  type Theme,
} from "./storage";

type DocumentWithViewTransition = Document & {
  startViewTransition?: (callback: () => void) => {
    ready: Promise<void>;
    finished: Promise<void>;
  };
};

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => readStoredTheme());

  useEffect(() => {
    applyThemeToDocument(theme);
    writeStoredTheme(theme);
  }, [theme]);

  const transitionToTheme = useCallback(
    (nextTheme: Theme, origin?: ThemeTransitionOrigin) => {
      const doc = document as DocumentWithViewTransition;

      if (
        typeof window === "undefined" ||
        prefersReducedMotion() ||
        typeof doc.startViewTransition !== "function"
      ) {
        setThemeState(nextTheme);
        return;
      }

      const x = origin?.x ?? window.innerWidth - 48;
      const y = origin?.y ?? 28;
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      );

      const transition = doc.startViewTransition(() => {
        flushSync(() => {
          setThemeState(nextTheme);
        });
        applyThemeToDocument(nextTheme);
      });

      void transition.finished.catch(() => {
        // Ignore aborted transition if user toggles rapidly.
      });

      void transition.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 500,
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
              pseudoElement: "::view-transition-new(root)",
            },
          );
        })
        .catch(() => {
          // Ignore aborted transition if user toggles rapidly.
        });
    },
    [],
  );

  const setTheme = useCallback(
    (nextTheme: Theme, origin?: ThemeTransitionOrigin) => {
      if (nextTheme === theme) return;
      transitionToTheme(nextTheme, origin);
    },
    [theme, transitionToTheme],
  );

  const toggleTheme = useCallback(
    (origin?: ThemeTransitionOrigin) => {
      const nextTheme: Theme = theme === "light" ? "dark" : "light";
      transitionToTheme(nextTheme, origin);
    },
    [theme, transitionToTheme],
  );

  const value = useMemo(
    () => ({ theme, setTheme, toggleTheme }),
    [theme, setTheme, toggleTheme],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}
