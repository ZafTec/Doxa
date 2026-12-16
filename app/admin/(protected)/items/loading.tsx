import { AdminTableSkeleton } from "@/app/admin/components/skeletons";

export default function Loading() {
  return <AdminTableSkeleton label="items" columns={5} />;
}
