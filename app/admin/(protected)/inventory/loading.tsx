import { AdminTableSkeleton } from "@/app/admin/components/skeletons";

export default function Loading() {
  return <AdminTableSkeleton label="inventory" columns={5} filters={3} />;
}
