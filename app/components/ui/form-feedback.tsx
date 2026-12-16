"use client";

import {
  Children,
  cloneElement,
  isValidElement,
  useEffect,
  useId,
  useRef,
  type ReactElement,
  type ReactNode,
} from "react";
import { CircleAlert } from "lucide-react";
import { eyebrowClassName } from "@/app/components/ui/eyebrow";

/*
 * One way to show a problem with a form, everywhere (storefront and admin):
 *
 * - a field that failed gets aria-invalid, which turns its border red
 *   (see inputClassName) and points at its message with aria-describedby;
 * - the message sits right under the field, in red, with an icon so the
 *   meaning doesn't rest on color alone;
 * - a problem with the form as a whole (server said no, network failed) is a
 *   red alert that takes focus so it's seen and announced;
 * - after a failed submit, focus lands on the first invalid field.
 *
 * Red is the only color in the system besides ink and paper, and it only
 * ever means "this needs fixing". Tokens: --danger / --danger-muted in
 * globals.css, with AA contrast in both themes.
 */

type ControlProps = {
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false";
};

/** Inline message under a field. Renders nothing without a message. */
export function FieldError({
  id,
  message,
  alert = false,
  className = "",
}: {
  id?: string;
  message?: string | null;
  /** Announce it as it appears (for row actions that have no field to point at). */
  alert?: boolean;
  className?: string;
}) {
  if (!message) return null;
  return (
    <p id={id} role={alert ? "alert" : undefined} className={"flex items-start gap-1.5 text-xs font-medium text-danger " + className}>
      <CircleAlert aria-hidden className="mt-px size-3.5 shrink-0" strokeWidth={2.25} />
      <span>{message}</span>
    </p>
  );
}

/**
 * Label + one control + its error. The control is cloned to carry an id,
 * aria-invalid and aria-describedby, so callers just pass the bare input.
 */
export function Field({
  label,
  hint,
  error,
  children,
  className = "",
  labelClassName = eyebrowClassName,
}: {
  label: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  children: ReactNode;
  className?: string;
  labelClassName?: string;
}) {
  const uid = useId();
  const only = Children.count(children) === 1 ? Children.toArray(children)[0] : null;
  const child = isValidElement<ControlProps>(only) ? (only as ReactElement<ControlProps>) : null;
  const controlId = child?.props.id ?? `${uid}-control`;
  const errorId = `${uid}-error`;

  const control = child
    ? cloneElement(child, {
        id: controlId,
        "aria-invalid": error ? true : child.props["aria-invalid"],
        "aria-describedby":
          [child.props["aria-describedby"], error ? errorId : null].filter(Boolean).join(" ") || undefined,
      })
    : children;

  return (
    <div className={"space-y-2 " + className}>
      <label htmlFor={child ? controlId : undefined} className={"block " + labelClassName}>
        {label}
        {hint && <span className="ml-2 normal-case tracking-normal">{hint}</span>}
      </label>
      {control}
      <FieldError id={errorId} message={error} />
    </div>
  );
}

function AlertBox({ children, className }: { children: ReactNode; className: string }) {
  const ref = useRef<HTMLDivElement>(null);
  // Mounts each time a new problem appears (callers clear it before retrying),
  // so focus moves to it once and screen readers announce it.
  useEffect(() => {
    ref.current?.focus({ preventScroll: false });
  }, []);
  return (
    <div
      ref={ref}
      role="alert"
      tabIndex={-1}
      className={
        "flex scroll-mt-24 items-start gap-2.5 border border-danger/50 bg-danger-muted px-4 py-3 text-sm text-danger outline-none " +
        className
      }
    >
      <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" strokeWidth={2.25} />
      <div className="min-w-0 flex-1 space-y-1">{children}</div>
    </div>
  );
}

/** A problem with the whole form, in red. Pass `message`, or children for richer help. */
export function FormAlert({
  message,
  children,
  className = "",
}: {
  message?: string | null;
  children?: ReactNode;
  className?: string;
}) {
  const content = children ?? message;
  if (!content) return null;
  return (
    <AlertBox key={typeof message === "string" ? message : undefined} className={className}>
      {content}
    </AlertBox>
  );
}

/**
 * Focus the first invalid control inside `root` once React has painted the
 * errors. Call it right after setting field errors on a failed submit.
 */
export function focusFirstInvalid(root: HTMLElement | null) {
  if (!root || typeof window === "undefined") return;
  window.requestAnimationFrame(() => {
    root.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  });
}
