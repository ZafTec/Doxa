"use client";

import { useRouter } from "next/navigation";
import { ConfirmButton } from "@/app/admin/components/confirm-button";
import { storeClientApi } from "@/lib/api/endpoints/store-client";

export function RemoveSubscriber({ id, email }: { id: string; email: string }) {
  const router = useRouter();
  return (
    <ConfirmButton
      label="Remove"
      confirmLabel={`Remove ${email.split("@")[0]}?`}
      onConfirm={async () => {
        await storeClientApi.removeSubscriber(id);
        router.refresh();
      }}
    />
  );
}
