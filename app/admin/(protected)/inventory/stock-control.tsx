"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus } from "lucide-react";
import { storeClientApi } from "@/lib/api/endpoints/store-client";
import { ApiError } from "@/lib/api/errors";
import { inputClassNameCompact } from "@/app/components/ui/input";
import { eyebrowBaseClassName } from "@/app/components/ui/eyebrow";
import { FieldError } from "@/app/components/ui/form-feedback";

/** Inline +1 / -1 and "set after a count" for one variant, with an optional note. */
export function StockControl({ variantId, stock }: { variantId: string; stock: number }) {
  const router = useRouter();
  const [count, setCount] = useState(String(stock));
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(payload: { mode: "add" | "set"; amount: number }) {
    setPending(true);
    setError(null);
    try {
      const result = await storeClientApi.adjustStock(variantId, { ...payload, note: note || null });
      setCount(String(result.stock));
      setNote("");
      router.refresh();
    } catch (err) {
      setError(ApiError.fromUnknown(err).message);
    } finally {
      setPending(false);
    }
  }

  const parsed = Number(count);
  const canSet = count.trim() !== "" && Number.isInteger(parsed) && parsed >= 0 && parsed !== stock;
  const step = "flex size-7 items-center justify-center border border-border transition-colors hover:border-muted-foreground hover:bg-muted active:scale-[0.94] disabled:opacity-40 disabled:hover:bg-transparent";

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-1.5">
        <button type="button" aria-label="Remove one" className={step} disabled={pending || stock <= 0} onClick={() => run({ mode: "add", amount: -1 })}>
          <Minus className="size-3" />
        </button>
        <input
          aria-label="Stock count"
          aria-invalid={(count.trim() !== "" && !(Number.isInteger(parsed) && parsed >= 0)) || Boolean(error) || undefined}
          inputMode="numeric"
          value={count}
          onChange={(e) => setCount(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && canSet) {
              e.preventDefault();
              void run({ mode: "set", amount: parsed });
            }
          }}
          className={inputClassNameCompact + " w-16 text-right tabular-nums"}
        />
        <button type="button" aria-label="Add one" className={step} disabled={pending} onClick={() => run({ mode: "add", amount: 1 })}>
          <Plus className="size-3" />
        </button>
        <button
          type="button"
          disabled={pending || !canSet}
          onClick={() => run({ mode: "set", amount: parsed })}
          className={eyebrowBaseClassName + " ml-1 text-muted-foreground hover:text-foreground disabled:opacity-40"}
        >
          Set
        </button>
      </div>
      <input
        aria-label="Note for this change"
        value={note}
        maxLength={200}
        placeholder="Note (optional)"
        onChange={(e) => setNote(e.target.value)}
        className={inputClassNameCompact + " w-[13.5rem]"}
      />
      <FieldError alert message={error} />
    </div>
  );
}
