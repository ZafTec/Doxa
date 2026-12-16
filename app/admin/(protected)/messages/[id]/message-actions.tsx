"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { storeClientApi } from "@/lib/api/endpoints/store-client";
import { buttonVariants } from "@/app/components/ui/button";
import type { MessageStatus } from "@/lib/content/messages";
import { ApiError } from "@/lib/api/errors";
import { FieldError } from "@/app/components/ui/form-feedback";

export function MessageActions({ id, status }: { id: string; status: MessageStatus }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = async (next: MessageStatus, thenBack = false) => {
    setPending(true);
    setError(null);
    try {
      await storeClientApi.setMessageStatus(id, next);
      if (thenBack) router.push("/admin/messages");
      router.refresh();
    } catch (err) {
      setError(ApiError.fromUnknown(err).message);
    } finally {
      setPending(false);
    }
  };

  const secondary = buttonVariants({ variant: "secondary", size: "xs" });
  return (
    <>
      {status !== "REPLIED" && (
        <button type="button" disabled={pending} onClick={() => set("REPLIED")} className={secondary}>
          Mark replied
        </button>
      )}
      {status !== "ARCHIVED" ? (
        <button type="button" disabled={pending} onClick={() => set("ARCHIVED", true)} className={secondary}>
          Archive
        </button>
      ) : (
        <button type="button" disabled={pending} onClick={() => set("READ")} className={secondary}>
          Move to inbox
        </button>
      )}
      {status !== "NEW" && status !== "ARCHIVED" && (
        <button type="button" disabled={pending} onClick={() => set("NEW", true)} className={buttonVariants({ variant: "ghost", size: "xs" })}>
          Mark unread
        </button>
      )}
      <FieldError alert message={error} />
    </>
  );
}
