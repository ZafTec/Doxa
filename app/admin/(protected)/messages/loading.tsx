import { AdminTableSkeleton } from "@/app/admin/components/skeletons";

export default function Loading() {
  return <AdminTableSkeleton label="messages" columns={4} filters={5} />;
}
