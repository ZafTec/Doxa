"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { storeClientApi } from "@/lib/api/endpoints/store-client";
import { eyebrowBaseClassName } from "@/app/components/ui/eyebrow";

export function HandledToggle({ id, handled }: { id: string; handled: boolean }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  return (
    <button
      type="button"
      disabled={pending}
      onClick={async () => {
        setPending(true);
        try {
          await storeClientApi.setMessageHandled(id, !handled);
          router.refresh();
        } finally {
          setPending(false);
        }
      }}
      className={eyebrowBaseClassName + " text-muted-foreground hover:text-foreground disabled:opacity-40"}
    >
      {handled ? "Mark as open" : "Mark as handled"}
    </button>
  );
}
