import { useI18n } from "../../i18n/useI18n";

type TechnicalDetailsProps = {
  detail: string;
  className?: string;
};

export default function TechnicalDetails({
  detail,
  className = "",
}: TechnicalDetailsProps) {
  const { t } = useI18n();

  return (
    <details className={`mt-2.5 text-xs ${className}`}>
      <summary className="cursor-pointer select-none font-semibold underline decoration-dotted underline-offset-4">
        {t("common.technicalDetails")}
      </summary>
      <p className="mt-2 wrap-break-words rounded-md border border-line bg-paper/80 p-2.5 font-mono text-[11px] leading-5 text-ink">
        {detail}
      </p>
    </details>
  );
}
