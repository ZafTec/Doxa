/** Every admin screen opens the same way: what this is, one line of help, the main action. */
export function PageHeader({
  title,
  help,
  action,
}: {
  title: string;
  help?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-xl">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        {help && <p className="mt-1.5 text-sm leading-[1.55] text-muted-foreground">{help}</p>}
      </div>
      {action}
    </div>
  );
}
