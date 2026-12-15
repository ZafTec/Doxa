"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { itemsClientApi } from "@/lib/api/endpoints/items-client";
import { ApiError } from "@/lib/api/errors";
import { ConfirmButton } from "@/app/admin/components/confirm-button";

export function DeleteItemButton({ itemId }: { itemId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="flex items-center gap-3">
      {error && <span className="text-xs underline decoration-2 underline-offset-2">{error}</span>}
      <ConfirmButton
        label="Delete item"
        onConfirm={async () => {
          try {
            await itemsClientApi.remove(itemId);
            router.push("/admin/items");
            router.refresh();
          } catch (err) {
            setError(ApiError.fromUnknown(err).message);
          }
        }}
      />
    </span>
  );
}

export function DeleteVariantButton({ variantId }: { variantId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="flex items-center gap-3">
      {error && <span className="text-xs underline decoration-2 underline-offset-2">{error}</span>}
      <ConfirmButton
        label="Delete"
        onConfirm={async () => {
          try {
            await itemsClientApi.removeVariant(variantId);
            router.refresh();
          } catch (err) {
            setError(ApiError.fromUnknown(err).message);
          }
        }}
      />
    </span>
  );
}

/** Demo items can be turned into real ones (and back) once edited with real data. */
export function DemoToggle({ itemId, isDemo }: { itemId: string; isDemo: boolean }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  return (
    <label className="flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        checked={isDemo}
        disabled={pending}
        onChange={async (e) => {
          setPending(true);
          try {
            await itemsClientApi.update(itemId, { isDemo: e.target.checked });
            router.refresh();
          } finally {
            setPending(false);
          }
        }}
      />
      Demo listing (labelled on the storefront, removed with the demo catalog)
    </label>
  );
}
