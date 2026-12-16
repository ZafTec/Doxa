import { inputClassName } from "@/app/components/ui/input";
import { Button } from "@/app/components/ui/button";
import { Field } from "@/app/components/ui/form-feedback";

export { inputClassName };

/** Admin label + control + red inline error; see app/components/ui/form-feedback.tsx. */
export function FormField({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <Field label={label} error={error}>
      {children}
    </Field>
  );
}

export function SubmitButton({
  pending,
  children,
}: {
  pending: boolean;
  children: React.ReactNode;
}) {
  return (
    <Button type="submit" disabled={pending} className="w-full">
      {pending ? "Saving…" : children}
    </Button>
  );
}
