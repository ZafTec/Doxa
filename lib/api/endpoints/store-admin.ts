import "server-only";
import { requireEditor, requireSuperAdmin } from "@/lib/server/auth/session";
import { db } from "@/lib/server/db";
import { getAdminOrder, getOrderStats, listOrders } from "@/lib/server/order/service";
import type { ListOrdersQuery } from "@/lib/server/order/schema";
import { getStoreSettingsForAdmin } from "@/lib/server/settings/service";
import { listInbox } from "@/lib/server/inbox/service";

/** Server-side admin reads for orders and settings, session-checked. */
export const storeAdminApi = {
  orders: async (query: ListOrdersQuery) => {
    await requireEditor();
    return listOrders(db(), query);
  },
  order: async (id: string) => {
    await requireEditor();
    return getAdminOrder(db(), id);
  },
  stats: async () => {
    await requireEditor();
    return getOrderStats(db());
  },
  settings: async () => {
    await requireSuperAdmin();
    return getStoreSettingsForAdmin(db());
  },
  inbox: async () => {
    await requireEditor();
    return listInbox(db());
  },
  demoItemCount: async () => {
    await requireSuperAdmin();
    return db().item.count({ where: { isDemo: true } });
  },
};
