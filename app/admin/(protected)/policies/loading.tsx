import { AdminTableSkeleton } from "@/app/admin/components/skeletons";

export default function Loading() {
  return <AdminTableSkeleton label="policies" columns={3} rows={4} toolbar={false} />;
}
