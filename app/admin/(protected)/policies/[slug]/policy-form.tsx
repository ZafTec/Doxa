"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { storeClientApi } from "@/lib/api/endpoints/store-client";
import { ApiError } from "@/lib/api/errors";
import type { PolicyDto } from "@/lib/server/policy/service";
import { fillPolicyTokens } from "@/lib/util/policy-text";
import { PolicyBody } from "@/app/components/policy-body";
import { Button } from "@/app/components/ui/button";
import { badgeVariants } from "@/app/components/ui/badge";
import { FormField, inputClassName } from "@/app/admin/components/form-field";
import { FormError, FormNotice } from "@/app/admin/components/form-error";
import { ConfirmButton } from "@/app/admin/components/confirm-button";
import { FieldError } from "@/app/components/ui/form-feedback";

export function PolicyForm({ policy }: { policy: PolicyDto }) {
  const router = useRouter();
  const [title, setTitle] = useState(policy.title);
  const [body, setBody] = useState(policy.body);
  const [isDraft, setIsDraft] = useState(policy.isDraft);
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function save(nextDraft: boolean) {
    setPending(true);
    setError(null);
    setNotice(null);
    try {
      const saved = await storeClientApi.updatePolicy(policy.slug, { title, body, isDraft: nextDraft });
      setIsDraft(saved.isDraft);
      setNotice(saved.isDraft ? "Saved as a draft. Shoppers see it with a Draft note." : "Published. Shoppers see it without the Draft note.");
      router.refresh();
    } catch (err) {
      setError(ApiError.fromUnknown(err).message);
    } finally {
      setPending(false);
    }
  }

  async function reset() {
    setPending(true);
    setError(null);
    try {
      const fresh = await storeClientApi.resetPolicy(policy.slug);
      setTitle(fresh.title);
      setBody(fresh.body);
      setIsDraft(fresh.isDraft);
      setNotice("Back to the built-in draft.");
      router.refresh();
    } catch (err) {
      setError(ApiError.fromUnknown(err).message);
    } finally {
      setPending(false);
    }
  }

  const tabClass = (t: "edit" | "preview") => badgeVariants({ variant: tab === t ? "solid" : "outline" }) + " cursor-pointer";
  // Preview with placeholder contact details; the live page uses Store settings.
  const preview = fillPolicyTokens(body, { deliveryArea: "Addis Ababa", contactEmail: null, contactPhone: null });

  return (
    <div className="space-y-6">
      <FormError message={error} />
      <FormNotice message={notice} />
      <p className="text-sm">
        Status: <span className={badgeVariants({ variant: isDraft ? "outline" : "solid" })}>{isDraft ? "Draft" : "Published"}</span>
      </p>

      <FormField label="Title" error={title.trim() ? undefined : "Add a title"}>
        <input className={inputClassName} value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} />
      </FormField>

      <div className="flex gap-2">
        <button type="button" className={tabClass("edit")} onClick={() => setTab("edit")}>
          Edit
        </button>
        <button type="button" className={tabClass("preview")} onClick={() => setTab("preview")}>
          Preview
        </button>
      </div>
      {tab === "edit" ? (
        <>
        <textarea
          aria-label="Policy text"
          aria-invalid={body.trim() ? undefined : true}
          aria-describedby={body.trim() ? undefined : "policy-body-error"}
          rows={24}
          className={inputClassName + " font-mono text-xs leading-relaxed"}
          value={body}
          maxLength={20_000}
          onChange={(e) => setBody(e.target.value)}
        />
        <FieldError id="policy-body-error" message={body.trim() ? null : "Add the policy text"} />
        </>
      ) : (
        <div className="border border-border p-6">
          <PolicyBody source={preview} />
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <Button type="button" disabled={pending || !title.trim() || !body.trim()} onClick={() => save(true)} variant="secondary">
          {pending ? "Saving…" : "Save as draft"}
        </Button>
        <Button type="button" disabled={pending || !title.trim() || !body.trim()} onClick={() => save(false)}>
          {pending ? "Saving…" : "Publish"}
        </Button>
        {!policy.isDefault && (
          <ConfirmButton label="Reset to built-in draft" confirmLabel="Confirm reset" onConfirm={reset} disabled={pending} />
        )}
      </div>
    </div>
  );
}
