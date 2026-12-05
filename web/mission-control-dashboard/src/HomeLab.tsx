import type { LabPage } from "./components/layout/LabShell";
import type { TranslationKey } from "./i18n/messages";
import { useI18n } from "./i18n/useI18n";

import Button from "./components/ui/Button";
import Panel from "./components/ui/Panel";
import RpcScene from "./components/illustrations/RpcScene";

type CourseCard = {
  page: LabPage;
  number: string;
  titleKey: TranslationKey;
  descriptionKey: TranslationKey;
  requests: number;
  responses: number;
};

const courses: CourseCard[] = [
  {
    page: "unary",
    number: "01",
    titleKey: "nav.unary",
    descriptionKey: "home.course.unary",
    requests: 1,
    responses: 1,
  },
  {
    page: "server-streaming",
    number: "02",
    titleKey: "nav.serverStreaming",
    descriptionKey: "home.course.server",
    requests: 1,
    responses: 3,
  },
  {
    page: "client-streaming",
    number: "03",
    titleKey: "nav.clientStreaming",
    descriptionKey: "home.course.client",
    requests: 3,
    responses: 1,
  },
  {
    page: "bidirectional-streaming",
    number: "04",
    titleKey: "nav.bidirectional",
    descriptionKey: "home.course.bidi",
    requests: 3,
    responses: 3,
  },
];

function MiniFlow({
  requests,
  responses,
}: {
  requests: number;
  responses: number;
}) {
  return (
    <svg viewBox="0 0 260 100" className="w-full font-mono" aria-hidden="true">
      <rect
        x="4"
        y="12"
        width="48"
        height="76"
        rx="7"
        fill="var(--mc-scene-top)"
        stroke="var(--mc-ink)"
        strokeWidth="1.2"
      />

      <rect
        x="208"
        y="12"
        width="48"
        height="76"
        rx="7"
        fill="var(--mc-lavender)"
        stroke="var(--mc-ink)"
        strokeWidth="1.2"
      />

      <text
        x="28"
        y="55"
        textAnchor="middle"
        fontSize="11"
        fontWeight="bold"
        fill="var(--mc-ink)"
      >
        C
      </text>

      <text
        x="232"
        y="55"
        textAnchor="middle"
        fontSize="11"
        fontWeight="bold"
        fill="var(--mc-on-lavender)"
      >
        S
      </text>

      <path d="M57 32H202" stroke="var(--mc-request)" strokeWidth="1.6" />
      <path d="M202 32L194 28V36Z" fill="var(--mc-request)" />

      <path d="M202 68H57" stroke="var(--mc-response)" strokeWidth="1.6" />
      <path d="M57 68L65 64V72Z" fill="var(--mc-response)" />

      {Array.from({ length: requests }, (_, i) => (
        <rect
          key={`request-${i}`}
          x={requests === 1 ? 117 : 75 + i * 40}
          y="21"
          width="26"
          height="22"
          rx="4"
          fill="var(--mc-apricot)"
          stroke="var(--mc-request)"
          strokeWidth="1.2"
        />
      ))}

      {Array.from({ length: responses }, (_, i) => (
        <rect
          key={`response-${i}`}
          x={responses === 1 ? 117 : 75 + i * 40}
          y="57"
          width="26"
          height="22"
          rx="4"
          fill="var(--mc-sage)"
          stroke="var(--mc-response)"
          strokeWidth="1.2"
        />
      ))}
    </svg>
  );
}

export default function HomeLab({
  onNavigate,
}: {
  onNavigate: (page: LabPage) => void;
}) {
  const { t } = useI18n();

  return (
    <div className="space-y-8">
      {/* Editorial hero */}
      <section className="rounded-panel border border-line bg-surface p-6 shadow-paper sm:p-8">
        <p className="font-mono text-xs font-bold tracking-widest text-muted">
          {t("home.eyebrow")}
        </p>

        <h1 className="mt-4 max-w-4xl font-display text-4xl leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
          {t("home.heroTitleLine1")}
          <br />
          {t("home.heroTitleLine2")}
        </h1>

        <p className="mt-4 max-w-2xl text-sm leading-7 text-muted">
          {t("home.heroDescription")}
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Button onClick={() => onNavigate("unary")}>
            {t("home.ctaStart")}
          </Button>

          <Button variant="secondary" onClick={() => onNavigate("protobuf")}>
            {t("home.ctaProtobuf")}
          </Button>
        </div>

        <div className="mt-7">
          <RpcScene
            mode="overview"
            requestLabel={t("home.sceneRequest")}
            responseLabel={t("home.sceneResponse")}
            caption={t("home.sceneFootnote")}
          />
        </div>
      </section>

      {/* Course chapters */}
      <section>
        <p className="font-mono text-xs font-bold text-muted">
          {t("home.conceptsEyebrow")}
        </p>

        <h2 className="mt-2 font-display text-3xl sm:text-4xl">
          {t("home.conceptsTitle")}
        </h2>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {courses.map((course) => (
            <button
              key={course.page}
              type="button"
              onClick={() => onNavigate(course.page)}
              className="rounded-panel border border-line bg-surface p-5 text-left shadow-paper transition-[transform,border-color,box-shadow] duration-150 hover:border-ink hover:shadow-hard motion-safe:hover:-translate-y-0.5"
            >
              <p className="font-mono text-xs text-muted">
                {t("home.chapterLabel", { number: course.number })}
              </p>

              <div className="my-4 rounded-lg border border-line bg-paper p-3">
                <MiniFlow
                  requests={course.requests}
                  responses={course.responses}
                />
              </div>

              <h3 className="text-lg font-bold text-ink">
                {t(course.titleKey)}
              </h3>

              <p className="mt-2 text-sm text-muted">
                {t(course.descriptionKey)}
              </p>

              <p className="mt-4 text-xs font-bold text-response-text">
                {t("home.exploreChapter")}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Engineering experiments */}
      <section>
        <p className="font-mono text-xs font-bold text-muted">
          {t("home.experimentsEyebrow")}
        </p>

        <h2 className="mt-2 font-display text-3xl sm:text-4xl">
          {t("home.experimentsTitle")}
        </h2>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Panel className="bg-apricot-soft">
            <p className="font-mono text-xs font-bold text-on-apricot">
              {t("home.exp01Tag")}
            </p>

            <h3 className="mt-3 text-xl font-bold text-on-apricot">
              {t("home.exp01Title")}
            </h3>

            <p className="mt-3 text-sm leading-6 text-on-apricot/85">
              {t("home.exp01Desc")}
            </p>

            <Button
              variant="secondary"
              className="mt-5"
              onClick={() => onNavigate("data-transfer")}
            >
              {t("home.exp01Cta")}
            </Button>
          </Panel>

          <Panel className="bg-lavender-soft">
            <p className="font-mono text-xs font-bold text-on-lavender">
              {t("home.exp02Tag")}
            </p>

            <h3 className="mt-3 text-xl font-bold text-on-lavender">
              {t("home.exp02Title")}
            </h3>

            <p className="mt-3 text-sm leading-6 text-on-lavender/85">
              {t("home.exp02Desc")}
            </p>

            <Button
              variant="secondary"
              className="mt-5"
              onClick={() => onNavigate("performance")}
            >
              {t("home.exp02Cta")}
            </Button>
          </Panel>
        </div>
      </section>

      <footer className="border-t border-line py-6 text-xs text-muted">
        {t("home.footer")}
      </footer>
    </div>
  );
}
