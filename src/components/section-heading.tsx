interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
}: SectionHeadingProps) {
  return (
    <div className="space-y-2">
      {eyebrow ? (
        <p className="text-sm font-medium uppercase tracking-[0.2em] text-amber-700">
          {eyebrow}
        </p>
      ) : null}
      <h1 className="text-3xl font-semibold tracking-tight text-stone-900">
        {title}
      </h1>
      {description ? (
        <p className="max-w-2xl text-base leading-7 text-stone-600">
          {description}
        </p>
      ) : null}
    </div>
  );
}
