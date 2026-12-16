import "server-only";
import { requireEditor, requireSuperAdmin } from "@/lib/server/auth/session";
import { db } from "@/lib/server/db";
import { getAdminOrder, listNotifications, listOrders } from "@/lib/server/order/service";
import type { ListOrdersQuery } from "@/lib/server/order/schema";
import { getStoreSettingsForAdmin } from "@/lib/server/settings/service";
import { getMessage, listMessages, unreadMessageCount, type ListMessagesQuery } from "@/lib/server/inbox/service";
import { listSubscribers } from "@/lib/server/newsletter/service";
import type { ListSubscribersQuery } from "@/lib/server/newsletter/schema";
import { getDashboard } from "@/lib/server/dashboard/service";
import type { DashboardRange } from "@/lib/server/dashboard/range";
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
  notifications: async (query: { channel?: "SMS" | "EMAIL"; page?: number }) => {
    await requireEditor();
    return listNotifications(db(), query);
  },
  settings: async () => {
    await requireSuperAdmin();
    return getStoreSettingsForAdmin(db());
  },
  messages: async (query: ListMessagesQuery) => {
    await requireEditor();
    return listMessages(db(), query);
  },
  unreadMessages: async () => {
    await requireEditor();
    return unreadMessageCount(db());
  },
  message: async (id: string) => {
    await requireEditor();
    return getMessage(db(), id);
  },
  subscribers: async (query: ListSubscribersQuery) => {
    await requireEditor();
    return listSubscribers(db(), query);
  },
  dashboard: async (range: DashboardRange) => {
    await requireEditor();
    return getDashboard(db(), range);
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
