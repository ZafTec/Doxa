"use client";

import { useEffect, useState } from "react";
import { eyebrowBaseClassName } from "@/app/components/ui/eyebrow";

/**
 * Compact destructive action that asks once inline ("Delete" -> "Confirm
 * delete") instead of opening a browser dialog. Resets after a few seconds.
 */
export function ConfirmButton({
  label,
  confirmLabel,
  onConfirm,
  disabled,
}: {
  label: string;
  confirmLabel?: string;
  onConfirm: () => Promise<void> | void;
  disabled?: boolean;
}) {
  const [armed, setArmed] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);

  async function handleClick() {
    if (!armed) {
      setArmed(true);
      return;
    }
    setPending(true);
    try {
      await onConfirm();
    } finally {
      setPending(false);
      setArmed(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled || pending}
      className={
        eyebrowBaseClassName +
        " transition-colors disabled:cursor-not-allowed disabled:opacity-40 " +
        (armed ? "text-foreground underline decoration-2 underline-offset-4" : "text-muted-foreground hover:text-foreground")
      }
    >
      {pending ? "Working…" : armed ? (confirmLabel ?? `Confirm ${label.toLowerCase()}`) : label}
    </button>
  );
}
