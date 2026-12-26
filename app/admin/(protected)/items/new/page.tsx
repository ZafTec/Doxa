import Link from "next/link";
import { categoriesApi } from "@/lib/api";
import { PageHeader } from "@/app/admin/components/page-header";
import { actionLinkClassName } from "@/app/components/ui/text-link";
import { NewProductForm } from "./new-product-form";

export default async function NewProductPage() {
  const categories = await categoriesApi.list({ revalidate: 0 });

  return (
    <div>
      <Link href="/admin/items" className={actionLinkClassName + " mb-4 inline-block"}>
        Back to products
      </Link>
      <PageHeader title="New product" help="Fill this in once and press Publish. It appears in the store straight away." />
      <NewProductForm categories={categories} />
    </div>
  );
}
