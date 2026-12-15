"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { storeClientApi } from "@/lib/api/endpoints/store-client";
import { ApiError } from "@/lib/api/errors";
import { Button } from "@/app/components/ui/button";
import { ConfirmButton } from "@/app/admin/components/confirm-button";
import { FormError, FormNotice } from "@/app/admin/components/form-error";

export function DemoCatalog({ demoItems }: { demoItems: number }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function run(action: () => Promise<string>) {
    setPending(true);
    setError(null);
    setNotice(null);
    try {
      setNotice(await action());
      router.refresh();
    } catch (err) {
      setError(ApiError.fromUnknown(err).message);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Sample watches with licensed Unsplash photos and a placeholder brand, labelled &ldquo;Demo
        listing&rdquo; in the store. Edit them like any item; untick &ldquo;Demo listing&rdquo; on an
        item to keep it when the demo catalog is removed. {demoItems} demo{" "}
        {demoItems === 1 ? "item is" : "items are"} live now.
      </p>
      <FormError message={error} />
      <FormNotice message={notice} />
      <div className="flex flex-wrap items-center gap-6">
        <Button
          size="sm"
          disabled={pending}
          onClick={() =>
            run(async () => {
              const r = await storeClientApi.loadDemo();
              return `Loaded ${r.items} demo items with ${r.variants} variants.`;
            })
          }
        >
          {demoItems > 0 ? "Reload demo catalog" : "Load demo catalog"}
        </Button>
        {demoItems > 0 && (
          <ConfirmButton
            label="Remove demo catalog"
            disabled={pending}
            onConfirm={() =>
              run(async () => {
                const r = await storeClientApi.removeDemo();
                return `Removed ${r.items} demo items.`;
              })
            }
          />
        )}
      </div>
    </div>
  );
}
