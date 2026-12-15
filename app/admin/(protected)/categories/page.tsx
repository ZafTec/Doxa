import Link from "next/link";
import { categoriesApi } from "@/lib/api";
import { buttonVariants } from "@/app/components/ui/button";
import { AdminEmptyState } from "@/app/admin/components/empty-state";
import { CategoryRow } from "./category-row";

export default async function AdminCategoriesPage() {
  const categories = await categoriesApi.list({ revalidate: 0 });

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Categories</h1>
        <Link href="/admin/categories/new" className={buttonVariants({ size: "xs" })}>
          New category
        </Link>
      </div>

      {categories.length === 0 ? (
        <AdminEmptyState
          title="No categories yet."
          body={'Use "New category" above to start organizing the catalog.'}
        />
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {categories.map((category) => (
            <CategoryRow key={category.id} category={category} />
          ))}
        </ul>
      )}
    </div>
  );
}
