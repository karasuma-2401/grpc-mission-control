import { useI18n } from "../../i18n/useI18n";
import type { Language } from "../../i18n/types";

const options: { code: Language; short: string; labelKey: "app.langVi" | "app.langEn" }[] = [
  { code: "vi", short: "VI", labelKey: "app.langVi" },
  { code: "en", short: "EN", labelKey: "app.langEn" },
];

export default function LanguageSwitcher() {
  const { language, setLanguage, t } = useI18n();

  return (
    <div
      role="group"
      aria-label={t("app.langGroupAria")}
      className="inline-flex items-center rounded-lg border border-control-border bg-paper p-0.5"
    >
      {options.map((opt) => {
        const active = language === opt.code;
        return (
          <button
            key={opt.code}
            type="button"
            aria-pressed={active}
            aria-label={t(opt.labelKey)}
            title={t(opt.labelKey)}
            onClick={() => setLanguage(opt.code)}
            className={`rounded-md px-2.5 py-1.5 font-mono text-xs font-bold transition-colors duration-150 ${
              active
                ? "bg-sage text-on-sage shadow-xs"
                : "text-muted hover:text-ink"
            }`}
          >
            {opt.short}
          </button>
        );
      })}
    </div>
  );
}
