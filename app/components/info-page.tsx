import { Eyebrow } from "./ui/eyebrow";

/** Plain text page in the editorial style: eyebrow, title, intro, sections. */
export function InfoPage({
  eyebrow,
  title,
  intro,
  sections,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
  sections: Array<{ heading: string; body: React.ReactNode }>;
}) {
  return (
    <main className="mx-auto w-full max-w-[720px] px-6 py-20 md:px-12">
      <Eyebrow className="mb-3">{eyebrow}</Eyebrow>
      <h1 className="mb-4 text-3xl font-semibold tracking-tight">{title}</h1>
      {intro && <p className="mb-12 text-sm leading-[1.55] text-muted-foreground">{intro}</p>}
      <div className="space-y-10">
        {sections.map((s) => (
          <section key={s.heading}>
            <h2 className="mb-2 text-sm font-medium">{s.heading}</h2>
            <div className="space-y-3 text-sm leading-[1.6] text-muted-foreground">{s.body}</div>
          </section>
        ))}
      </div>
    </main>
  );
}
