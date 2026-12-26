import type { PrismaClient } from "@/prisma/generated/client";
import type { AdminRole } from "@/prisma/generated/enums";
import { getMessage } from "@/lib/server/inbox/service";
import { listStockMovements } from "@/lib/server/inventory/service";
import { getAdminOrder } from "@/lib/server/order/service";
import { actorMask } from "./service";

/** Admin reads that carry a "who", with super admins removed for everyone below them. */
export async function orderFor(prisma: PrismaClient, role: AdminRole, id: string) {
  const [order, mask] = await Promise.all([getAdminOrder(prisma, id), actorMask(prisma, role)]);
  return { ...order, events: order.events.map((e) => ({ ...e, actor: mask(e.actor) })) };
}

export async function movementsFor(prisma: PrismaClient, role: AdminRole, query: Parameters<typeof listStockMovements>[1]) {
  const [rows, mask] = await Promise.all([listStockMovements(prisma, query), actorMask(prisma, role)]);
  return rows.map((m) => ({ ...m, actor: mask(m.actor) }));
}

export async function messageFor(prisma: PrismaClient, role: AdminRole, id: string) {
  const [message, mask] = await Promise.all([getMessage(prisma, id), actorMask(prisma, role)]);
  return message && { ...message, repliedBy: mask(message.repliedBy) };
}
