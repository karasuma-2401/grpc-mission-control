type LabIntroProps = {
  chapter: string;
  title: string;
  description: string;
};

export default function LabIntro({
  chapter,
  title,
  description,
}: LabIntroProps) {
  return (
    <header className="space-y-3">
      <p
        className="font-mono text-xs
                    font-semibold tracking-widest
                    text-muted"
      >
        {chapter}
      </p>

      <h2
        className="font-display text-4xl
                     leading-tight tracking-tight
                     sm:text-5xl"
      >
        {title}
      </h2>

      <p
        className="max-w-2xl text-sm
                    leading-7 text-muted"
      >
        {description}
      </p>
    </header>
  );
}
