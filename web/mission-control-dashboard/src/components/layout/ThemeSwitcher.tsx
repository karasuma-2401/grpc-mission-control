import type { MouseEvent } from "react";
import { Moon, Sun } from "lucide-react";
import { useI18n } from "../../i18n/useI18n";
import { useTheme } from "../../theme/useTheme";

export default function ThemeSwitcher() {
  const { theme, toggleTheme } = useTheme();
  const { t } = useI18n();

  const isDark = theme === "dark";
  const label = isDark ? t("app.switchToLight") : t("app.switchToDark");

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x =
      event.clientX > 0 ? event.clientX : rect.left + rect.width / 2;
    const y =
      event.clientY > 0 ? event.clientY : rect.top + rect.height / 2;
    toggleTheme({ x, y });
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={isDark}
      aria-label={label}
      title={label}
      className="group inline-flex items-center gap-2 rounded-lg border border-control-border bg-paper px-3 py-2 text-xs font-semibold text-ink transition-colors duration-150 hover:border-ink hover:bg-lavender hover:text-on-lavender"
    >
      <span className="relative grid size-4 place-items-center" aria-hidden="true">
        <Sun
          size={16}
          className={`absolute transition-[transform,opacity] duration-300 motion-reduce:transition-none ${
            isDark
              ? "rotate-0 scale-100 opacity-100"
              : "-rotate-90 scale-50 opacity-0"
          }`}
        />
        <Moon
          size={16}
          className={`absolute transition-[transform,opacity] duration-300 motion-reduce:transition-none ${
            isDark
              ? "rotate-90 scale-50 opacity-0"
              : "rotate-0 scale-100 opacity-100"
          }`}
        />
      </span>
      <span className="hidden sm:inline">
        {isDark ? t("app.themeDark") : t("app.themeLight")}
      </span>
    </button>
  );
}
