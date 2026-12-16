import { FormAlert } from "@/app/components/ui/form-feedback";

/** A failed save or action, in red. Kept as a name the admin forms already use. */
export function FormError({ message }: { message: string | null }) {
  return <FormAlert message={message} />;
}

export function FormNotice({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="status" className="border border-border px-4 py-3 text-sm">
      {message}
    </p>
  );
}
