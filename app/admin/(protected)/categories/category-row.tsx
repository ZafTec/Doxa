"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { categoriesClientApi } from "@/lib/api/endpoints/categories-client";
import { ApiError } from "@/lib/api/errors";
import type { Category } from "@/lib/api/endpoints/types";
import { Input } from "@/app/components/ui/input";
import { eyebrowBaseClassName } from "@/app/components/ui/eyebrow";
import { ConfirmButton } from "@/app/admin/components/confirm-button";
import { FieldError } from "@/app/components/ui/form-feedback";

export function CategoryRow({ category }: { category: Category }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(category.name);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function save() {
    setPending(true);
    setError(null);
    try {
      await categoriesClientApi.update(category.id, { name });
      setEditing(false);
      router.refresh();
    } catch (err) {
      setError(ApiError.fromUnknown(err).message);
    } finally {
      setPending(false);
    }
  }

  const action = eyebrowBaseClassName + " text-muted-foreground transition-colors hover:text-foreground";

  return (
    <li className="flex items-center justify-between gap-4 py-3 text-sm">
      {editing ? (
        <form
          className="flex flex-1 items-center gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <Input compact value={name} onChange={(e) => setName(e.target.value)} autoFocus className="max-w-xs" />
          <button type="submit" disabled={pending || !name.trim()} className={action}>
            Save
          </button>
          <button type="button" onClick={() => setEditing(false)} className={action}>
            Cancel
          </button>
        </form>
      ) : (
        <span>{category.name}</span>
      )}
      <div className="flex items-center gap-4">
        <FieldError alert message={error} />
        {!editing && (
          <button type="button" onClick={() => setEditing(true)} className={action}>
            Rename
          </button>
        )}
        <ConfirmButton
          label="Delete"
          onConfirm={async () => {
            setError(null);
            try {
              await categoriesClientApi.remove(category.id);
              router.refresh();
            } catch (err) {
              setError(ApiError.fromUnknown(err).message);
            }
          }}
        />
      </div>
    </li>
  );
}
