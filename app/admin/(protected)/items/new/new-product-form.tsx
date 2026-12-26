"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ImagePlus, Plus, X } from "lucide-react";
import { assetsClientApi, hashFile, uploadAssetFile } from "@/lib/api/endpoints/assets-client";
import { itemsClientApi } from "@/lib/api/endpoints/items-client";
import { ApiError } from "@/lib/api/errors";
import {
  ALLOWED_ASSET_IMAGE_TYPES,
  MAX_ASSET_IMAGE_SIZE,
  MAX_ASSETS_PER_VARIANT,
  type AssetImageType,
  type Category,
} from "@/lib/api/endpoints/types";
import { createItemSchema, itemVariantFormSchema } from "@/lib/validation/admin-schemas";
import { formatPriceWithCurrencyLabel, parseMajorToMinor } from "@/lib/util/money";
import { Button } from "@/app/components/ui/button";
import { Field, FormAlert, focusFirstInvalid } from "@/app/components/ui/form-feedback";
import { inputClassName } from "@/app/components/ui/input";

type Colour = { key: string; color: string; price: string; stock: string; files: File[] };
/** What already reached the server, so pressing Publish again doesn't create it twice. */
type Saved = { itemId?: string; variants: Record<string, string>; files: Set<File> };

const blank = (): Colour => ({ key: crypto.randomUUID(), color: "", price: "", stock: "1", files: [] });
const input = inputClassName + " h-11";

function Section({ title, help, children }: { title: string; help: string; children: React.ReactNode }) {
  return (
    <section className="space-y-5 border-t border-foreground pt-5">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        <p className="text-sm text-muted-foreground">{help}</p>
      </div>
      {children}
    </section>
  );
}

function useObjectUrls(files: File[]) {
  const urls = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);
  return urls;
}

function Photos({ files, onChange }: { files: File[]; onChange: (files: File[]) => void }) {
  const urls = useObjectUrls(files);
  const [problem, setProblem] = useState<string | null>(null);

  async function add(list: FileList | null) {
    const picked = Array.from(list ?? []);
    const ok = picked.filter(
      (f) => (ALLOWED_ASSET_IMAGE_TYPES as readonly string[]).includes(f.type) && f.size <= MAX_ASSET_IMAGE_SIZE,
    );
    const seen = new Set(await Promise.all(files.map(hashFile)));
    const fresh: File[] = [];
    for (const file of ok) {
      const hash = await hashFile(file);
      if (!seen.has(hash)) fresh.push(file);
      seen.add(hash);
    }
    setProblem(
      ok.length < picked.length
        ? "Some files were skipped. Use JPEG, PNG, WebP or AVIF, up to 10 MB each."
        : fresh.length < ok.length
          ? "That photo is already added, so it was skipped."
          : null,
    );
    onChange([...files, ...fresh].slice(0, MAX_ASSETS_PER_VARIANT));
  }

  return (
    <div className="space-y-3">
      {files.length > 0 && (
        <ul className="flex flex-wrap gap-3">
          {urls.map((url, i) => (
            <li key={url} className="relative">
              <Image src={url} alt={files[i].name} width={96} height={96} unoptimized className="size-24 border border-border object-cover" />
              {i === 0 && <span className="absolute inset-x-0 bottom-0 bg-foreground py-0.5 text-center text-xs text-background">Main</span>}
              <button
                type="button"
                aria-label={`Remove ${files[i].name}`}
                onClick={() => onChange(files.filter((_, n) => n !== i))}
                className="absolute -right-2 -top-2 flex size-7 items-center justify-center border border-border bg-background hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <label
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          add(e.dataTransfer.files);
        }}
        className="flex min-h-28 cursor-pointer flex-col items-center justify-center gap-1 border border-dashed border-muted-foreground px-4 py-5 text-center transition-colors hover:bg-muted has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-accent"
      >
        <ImagePlus className="size-5" aria-hidden />
        <span className="text-sm font-medium">Drop photos here or choose files</span>
        <span className="text-xs text-muted-foreground">The first photo is the one shoppers see first.</span>
        <input
          type="file"
          multiple
          accept={ALLOWED_ASSET_IMAGE_TYPES.join(",")}
          className="sr-only"
          onChange={(e) => {
            add(e.target.files);
            e.target.value = "";
          }}
        />
      </label>
      {problem && <p role="alert" className="text-sm text-danger">{problem}</p>}
    </div>
  );
}

export function NewProductForm({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const saved = useRef<Saved>({ variants: {}, files: new Set() });
  const [product, setProduct] = useState({ name: "", brand: "", categoryId: "", description: "" });
  const [colours, setColours] = useState<Colour[]>(() => [blank()]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [step, setStep] = useState<string | null>(null);
  const [savedColours, setSavedColours] = useState<string[]>([]);

  const firstUrls = useObjectUrls(colours[0].files);
  const firstPrice = parseMajorToMinor(colours[0].price);
  const edit = (key: string, patch: Partial<Colour>) =>
    setColours((all) => all.map((c) => (c.key === key ? { ...c, ...patch } : c)));

  function validate() {
    const found: Record<string, string> = {};
    const item = createItemSchema.safeParse(product);
    if (!item.success) for (const i of item.error.issues) found[String(i.path[0])] = i.message;
    if (!product.name.trim()) found.name = "Name is required";
    for (const c of colours) {
      const parsed = itemVariantFormSchema.safeParse(variantInput(c));
      if (!parsed.success)
        for (const i of parsed.error.issues) if (i.path[0] !== "name") found[`${c.key}.${String(i.path[0])}`] = i.message;
    }
    setErrors(found);
    return Object.keys(found).length === 0;
  }

  const variantInput = (c: Colour) => ({
    name: product.name,
    description: product.description,
    color: c.color,
    price: c.price,
    stockQuantity: c.stock,
  });

  async function publish(e: FormEvent) {
    e.preventDefault();
    setFailure(null);
    if (!validate()) {
      requestAnimationFrame(() => focusFirstInvalid(formRef.current));
      return;
    }
    const done = saved.current;
    try {
      setStep("Saving the product…");
      const details = createItemSchema.parse(product);
      if (done.itemId) await itemsClientApi.update(done.itemId, details);
      else done.itemId = (await itemsClientApi.create(details)).id;

      for (const c of colours) {
        const variant = itemVariantFormSchema.parse(variantInput(c));
        if (done.variants[c.key]) await itemsClientApi.updateVariant(done.variants[c.key], variant);
        else done.variants[c.key] = (await itemsClientApi.createVariant({ ...variant, itemId: done.itemId })).id;

        setSavedColours((keys) => [...keys, c.key]);
        const itemVariantId = done.variants[c.key];
        for (const [i, file] of c.files.entries()) {
          if (done.files.has(file)) continue;
          setStep(`Uploading ${c.color} photo ${i + 1} of ${c.files.length}…`);
          const contentType = file.type as AssetImageType;
          const sha256 = await hashFile(file);
          const ticket = await assetsClientApi.presign({ sha256, itemVariantId, fileName: file.name, contentType, size: file.size });
          await uploadAssetFile(ticket, file, { onProgress: () => {} });
          await assetsClientApi.complete({
            sha256,
            itemVariantId,
            key: ticket.key,
            originalName: file.name,
            expectedContentType: contentType,
            expectedSize: file.size,
          });
          done.files.add(file);
        }
      }
      router.push(`/admin/items/${done.itemId}`);
      router.refresh();
    } catch (err) {
      const why = ApiError.fromUnknown(err).message;
      setFailure(
        done.itemId
          ? `${why}. What was already saved is kept: press Publish again to finish, or open it under Products.`
          : why,
      );
      setStep(null);
    }
  }

  const missing = [
    !product.name.trim() && "name",
    !product.brand.trim() && "brand",
    !product.categoryId && "category",
    !product.description.trim() && "description",
    colours.some((c) => !c.color.trim()) && "colour",
    colours.some((c) => parseMajorToMinor(c.price) === null) && "price",
  ].filter(Boolean);

  return (
    <form ref={formRef} onSubmit={publish} noValidate className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="min-w-0 space-y-10">
        <Section title="1. The watch" help="What it is. Every colour shares this.">
          <Field label="Name shoppers see" error={errors.name}>
            <input className={input} value={product.name} placeholder="Field Automatic 38" onChange={(e) => setProduct({ ...product, name: e.target.value })} />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Brand" error={errors.brand}>
              <input className={input} value={product.brand} onChange={(e) => setProduct({ ...product, brand: e.target.value })} />
            </Field>
            <Field label="Category" error={errors.categoryId}>
              <select className={input} value={product.categoryId} onChange={(e) => setProduct({ ...product, categoryId: e.target.value })}>
                <option value="" disabled>Choose one</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </Field>
          </div>
          {categories.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No categories yet. <Link href="/admin/categories/new" className="underline underline-offset-4">Add one first</Link>.
            </p>
          )}
          <Field label="Description" error={errors.description}>
            <textarea className={inputClassName} rows={4} value={product.description} placeholder="Case size, movement, strap, water resistance." onChange={(e) => setProduct({ ...product, description: e.target.value })} />
          </Field>
        </Section>

        <Section title="2. Colours, price and photos" help="One block for each colour you sell. Most watches need just one.">
          {colours.map((c, i) => (
            <fieldset key={c.key} className="space-y-4 border border-border p-4">
              <legend className="px-1.5 text-sm font-medium">{c.color.trim() || `Colour ${i + 1}`}</legend>
              <div className="grid gap-4 sm:grid-cols-[2fr_2fr_1fr]">
                <Field label="Colour" error={errors[`${c.key}.color`]}>
                  <input className={input} value={c.color} placeholder="Black" onChange={(e) => edit(c.key, { color: e.target.value })} />
                </Field>
                <Field label="Price (birr)" error={errors[`${c.key}.price`]}>
                  <input className={input + " tabular-nums"} inputMode="decimal" value={c.price} placeholder="3950" onChange={(e) => edit(c.key, { price: e.target.value })} />
                </Field>
                <Field label="In stock" error={errors[`${c.key}.stockQuantity`]}>
                  <input className={input + " tabular-nums"} inputMode="numeric" value={c.stock} onChange={(e) => edit(c.key, { stock: e.target.value })} />
                </Field>
              </div>
              <Photos files={c.files} onChange={(files) => edit(c.key, { files })} />
              {colours.length > 1 && !savedColours.includes(c.key) && (
                <button type="button" onClick={() => setColours((all) => all.filter((x) => x.key !== c.key))} className="min-h-11 text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">
                  Remove this colour
                </button>
              )}
            </fieldset>
          ))}
          <Button type="button" variant="secondary" onClick={() => setColours((all) => [...all, blank()])}>
            <Plus className="size-4" aria-hidden /> Add another colour
          </Button>
        </Section>
      </div>

      <aside className="space-y-4 self-start lg:sticky lg:top-24">
        <h2 className="text-sm font-medium text-muted-foreground">How shoppers will see it</h2>
        <div className="space-y-1">
          <div className="relative flex aspect-square items-center justify-center bg-muted text-sm text-muted-foreground">
            {firstUrls[0] ? <Image src={firstUrls[0]} alt="" fill unoptimized className="object-cover" /> : "First photo"}
          </div>
          <p className="pt-2 text-xs text-muted-foreground">{product.brand || "Brand"}</p>
          <p className="break-words font-medium">{product.name || "Product name"}</p>
          <p className="tabular-nums">{firstPrice === null ? "Price" : formatPriceWithCurrencyLabel(firstPrice)}</p>
        </div>
        <FormAlert message={failure} />
        <Button type="submit" className="w-full" disabled={step !== null}>
          {step ?? "Publish product"}
        </Button>
        <p aria-live="polite" className="text-xs text-muted-foreground">
          {missing.length > 0 ? `Still needed: ${missing.join(", ")}.` : colours.some((c) => c.files.length === 0) ? "Ready. A photo for each colour sells better." : "Ready to publish."}
        </p>
      </aside>
    </form>
  );
}
