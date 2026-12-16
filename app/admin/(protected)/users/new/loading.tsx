import { AdminFormSkeleton } from "@/app/admin/components/skeletons";

export default function Loading() {
  return <AdminFormSkeleton label="new admin" fields={4} />;
}
