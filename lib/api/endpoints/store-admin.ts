import "server-only";
import { requireEditor, requireSuperAdmin } from "@/lib/server/auth/session";
import { db } from "@/lib/server/db";
import { getAdminOrder, getOrderStats, listOrders } from "@/lib/server/order/service";
import type { ListOrdersQuery } from "@/lib/server/order/schema";
import { getStoreSettingsForAdmin } from "@/lib/server/settings/service";
import { listInbox } from "@/lib/server/inbox/service";
import { listInventory, listStockMovements } from "@/lib/server/inventory/service";
import type { ListInventoryQuery } from "@/lib/server/inventory/schema";
import { getPolicy, listPolicies } from "@/lib/server/policy/service";
import type { PolicySlug } from "@/lib/content/policies";
import { getStoreSettings } from "@/lib/server/settings/service";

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
  inventory: async (query: ListInventoryQuery) => {
    await requireEditor();
    const { lowStockThreshold } = await getStoreSettings(db());
    return { ...(await listInventory(db(), query, lowStockThreshold)), threshold: lowStockThreshold };
  },
  stockMovements: async (limit = 30) => {
    await requireEditor();
    return listStockMovements(db(), { limit });
  },
  policies: async () => {
    await requireSuperAdmin();
    return listPolicies(db());
  },
  policy: async (slug: PolicySlug) => {
    await requireSuperAdmin();
    return getPolicy(db(), slug);
  },
  demoItemCount: async () => {
    await requireSuperAdmin();
    return db().item.count({ where: { isDemo: true } });
  },
};
