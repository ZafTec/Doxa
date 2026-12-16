import { AdminTableSkeleton } from "@/app/admin/components/skeletons";

export default function Loading() {
  return <AdminTableSkeleton label="orders" columns={6} filters={6} />;
}
