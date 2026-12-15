export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return <p className="border border-border bg-muted px-4 py-3 text-sm">{message}</p>;
}

export function FormNotice({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="status" className="border border-border px-4 py-3 text-sm">
      {message}
    </p>
  );
}
