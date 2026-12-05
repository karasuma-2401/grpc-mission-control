import { useState, type ReactNode } from "react";
import { Menu, Presentation, X } from "lucide-react";

import { useI18n } from "../../i18n/useI18n";
import type { TranslationKey } from "../../i18n/messages";
import Button from "../ui/Button";
import LanguageSwitcher from "./LanguageSwitcher";
import ThemeSwitcher from "./ThemeSwitcher";

export type LabPage =
  | "home"
  | "unary"
  | "server-streaming"
  | "client-streaming"
  | "bidirectional-streaming"
  | "data-transfer"
  | "performance"
  | "protobuf";

type LabShellProps = {
  children: ReactNode;
  page: LabPage;
  onNavigate: (page: LabPage) => void;
};

type NavGroup = {
  id: string;
  titleKey: TranslationKey;
  items: {
    page: LabPage;
    labelKey: TranslationKey;
    number: string;
  }[];
};

const groups: NavGroup[] = [
  {
    id: "start",
    titleKey: "nav.group.start",
    items: [
      { page: "home", labelKey: "nav.home", number: "00" },
      { page: "protobuf", labelKey: "nav.protobuf", number: "01" },
    ],
  },
  {
    id: "comm",
    titleKey: "nav.group.comm",
    items: [
      { page: "unary", labelKey: "nav.unary", number: "01" },
      {
        page: "server-streaming",
        labelKey: "nav.serverStreaming",
        number: "02",
      },
      {
        page: "client-streaming",
        labelKey: "nav.clientStreaming",
        number: "03",
      },
      {
        page: "bidirectional-streaming",
        labelKey: "nav.bidirectional",
        number: "04",
      },
    ],
  },
  {
    id: "exp",
    titleKey: "nav.group.exp",
    items: [
      { page: "data-transfer", labelKey: "nav.dataTransfer", number: "01" },
      { page: "performance", labelKey: "nav.performance", number: "02" },
    ],
  },
];

export default function LabShell({
  children,
  page,
  onNavigate,
}: LabShellProps) {
  const { t } = useI18n();
  const [presentation, setPresentation] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  function handleSelectPage(nextPage: LabPage) {
    onNavigate(nextPage);
    setMobileMenuOpen(false);
  }

  return (
    <div
      className={`min-h-screen bg-paper text-ink ${
        presentation ? "presentation" : ""
      }`}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:border focus:border-ink focus:bg-sage focus:px-4 focus:py-2.5 focus:text-sm focus:font-bold focus:text-on-sage focus:shadow-hard"
      >
        {t("app.skipToContent")}
      </a>

      <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur-sm transition-colors duration-150">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8">
          <div className="flex items-center gap-2.5">
            {!presentation && (
              <button
                type="button"
                aria-expanded={mobileMenuOpen}
                aria-controls="course-sidebar"
                aria-label={
                  mobileMenuOpen ? t("app.menuClose") : t("app.menuOpen")
                }
                onClick={() => setMobileMenuOpen((open) => !open)}
                className="inline-flex items-center justify-center rounded-lg border border-control-border bg-paper p-2 text-ink transition-colors hover:border-ink hover:bg-lavender hover:text-on-lavender lg:hidden"
              >
                {mobileMenuOpen ? (
                  <X size={18} aria-hidden="true" />
                ) : (
                  <Menu size={18} aria-hidden="true" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => handleSelectPage("home")}
              className="flex items-center gap-3 rounded-lg text-left"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-ink bg-sage font-mono text-sm font-bold text-on-sage shadow-hard sm:size-11 sm:text-base">
                gR
              </span>

              <span className="min-w-0">
                <span className="block truncate text-base font-bold text-ink sm:text-lg">
                  mission/control.
                </span>

                <span className="block truncate text-xs text-muted">
                  {t("app.tagline")}
                </span>
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <LanguageSwitcher />
            <ThemeSwitcher />
            <Button
              variant={presentation ? "primary" : "secondary"}
              aria-pressed={presentation}
              onClick={() => {
                setPresentation((p) => !p);
                setMobileMenuOpen(false);
              }}
              className="px-3 py-2 text-xs"
            >
              <Presentation size={15} aria-hidden="true" />
              <span>
                {presentation
                  ? t("app.presentationExit")
                  : t("app.presentationEnter")}
              </span>
            </Button>
          </div>
        </div>
      </header>

      <div
        className={`mx-auto grid max-w-[1600px] gap-6 p-4 sm:p-6 lg:p-8 ${
          presentation
            ? "grid-cols-1"
            : "lg:grid-cols-[240px_minmax(0,1fr)]"
        }`}
      >
        <aside
          id="course-sidebar"
          className={
            presentation
              ? "hidden"
              : `${
                  mobileMenuOpen
                    ? "block rounded-panel border border-line bg-surface p-4 shadow-paper"
                    : "hidden"
                } lg:sticky lg:top-24 lg:block lg:self-start lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none`
          }
        >
          <nav aria-label={t("app.navAria")} className="space-y-6">
            {groups.map((group) => (
              <section key={group.id}>
                <p className="mb-2.5 font-mono text-[11px] font-bold tracking-wider text-muted">
                  {t(group.titleKey)}
                </p>

                <div className="space-y-1">
                  {group.items.map((item) => {
                    const active = item.page === page;
                    return (
                      <button
                        key={item.page}
                        type="button"
                        aria-current={active ? "page" : undefined}
                        onClick={() => handleSelectPage(item.page)}
                        className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left text-sm transition-[background-color,border-color,transform] duration-150 ${
                          active
                            ? "border-ink bg-sage font-bold text-on-sage shadow-hard"
                            : "border-transparent text-ink hover:border-line hover:bg-surface"
                        }`}
                      >
                        <span
                          className={`font-mono text-xs ${
                            active ? "text-on-sage/85" : "text-muted"
                          }`}
                        >
                          {item.number}
                        </span>

                        <span className="leading-snug">{t(item.labelKey)}</span>
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
          </nav>

          <div className="mt-8 border-t border-line pt-4 font-mono text-xs text-muted">
            {t("app.sidebarFooter")}
          </div>
        </aside>

        <main id="main-content" className="min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
}
