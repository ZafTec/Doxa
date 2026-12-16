import type { PrismaClient } from "@/prisma/generated/client";
import { getStoreSettings } from "@/lib/server/settings/service";
import {
  bucketLabels,
  bucketize,
  percentChange,
  rangeWindow,
  type BucketUnit,
  type DashboardRange,
} from "./range";

export type SeriesPoint = { label: string; longLabel: string; value: number };

export type Kpi = { value: number; previous: number; change: number | null };

export type DashboardDto = {
  range: DashboardRange;
  unit: BucketUnit;
  kpis: { sales: Kpi; orders: Kpi; averageOrder: Kpi; newSubscribers: Kpi };
  attention: { newOrders: number; unreadMessages: number; lowStock: number; soldOut: number; subscribers: number };
  salesSeries: SeriesPoint[];
  ordersSeries: SeriesPoint[];
  topProducts: Array<{ key: string; itemId: string | null; brand: string; name: string; units: number; revenue: number }>;
  lowStock: Array<{ variantId: string; itemId: string; brand: string; name: string; color: string; stock: number }>;
  latestMessages: Array<{ id: string; name: string; subject: string; createdAt: string }>;
};

const kpi = (value: number, previous: number): Kpi => ({ value, previous, change: percentChange(value, previous) });

/**
 * Everything the admin overview shows. Sales and orders count every order
 * that wasn't cancelled (pay on delivery means "placed" is the honest sales
 * signal before delivery). Order rows are bucketed in memory, which is fine
 * at this store's size; move to SQL date_trunc if it ever gets slow.
 */
export async function getDashboard(prisma: PrismaClient, range: DashboardRange, now = new Date()): Promise<DashboardDto> {
  const w = rangeWindow(range, now);
  const { lowStockThreshold } = await getStoreSettings(prisma);
  const live = { status: { not: "CANCELLED" as const } };

  const [orders, previous, items, subsNow, subsBefore, newOrders, unread, lowStockCount, soldOut, lowStock, latest, subscribers] =
    await Promise.all([
      prisma.order.findMany({
        where: { ...live, createdAt: { gte: w.start, lt: w.end } },
        select: { createdAt: true, total: true },
      }),
      prisma.order.aggregate({
        where: { ...live, createdAt: { gte: w.previousStart, lt: w.start } },
        _sum: { total: true },
        _count: { _all: true },
      }),
      prisma.orderItem.findMany({
        where: { order: { ...live, createdAt: { gte: w.start, lt: w.end } } },
        select: { itemId: true, brand: true, name: true, unitPrice: true, quantity: true },
      }),
      prisma.newsletterSubscriber.count({ where: { status: "SUBSCRIBED", confirmedAt: { gte: w.start, lt: w.end } } }),
      prisma.newsletterSubscriber.count({ where: { confirmedAt: { gte: w.previousStart, lt: w.start } } }),
      prisma.order.count({ where: { status: "PENDING" } }),
      prisma.contactMessage.count({ where: { status: "NEW" } }),
      prisma.itemVariant.count({ where: { stockQuantity: { lte: lowStockThreshold } } }),
      prisma.itemVariant.count({ where: { stockQuantity: { lte: 0 } } }),
      prisma.itemVariant.findMany({
        where: { stockQuantity: { lte: lowStockThreshold } },
        orderBy: { stockQuantity: "asc" },
        take: 5,
        select: { id: true, itemId: true, name: true, color: true, stockQuantity: true, item: { select: { brand: true } } },
      }),
      prisma.contactMessage.findMany({
        where: { status: "NEW" },
        orderBy: { createdAt: "desc" },
        take: 4,
        select: { id: true, name: true, subject: true, createdAt: true },
      }),
      prisma.newsletterSubscriber.count({ where: { status: "SUBSCRIBED" } }),
    ]);

  const sales = orders.reduce((sum, o) => sum + o.total, 0);
  const prevSales = previous._sum.total ?? 0;
  const prevCount = previous._count._all;
  const avg = orders.length ? Math.round(sales / orders.length) : 0;
  const prevAvg = prevCount ? Math.round(prevSales / prevCount) : 0;

  const labels = w.buckets.map((b) => bucketLabels(b, w.unit));
  const salesBuckets = bucketize(w, orders, (o) => o.createdAt, (o) => o.total);
  const orderBuckets = bucketize(w, orders, (o) => o.createdAt, () => 1);

  const products = new Map<string, DashboardDto["topProducts"][number]>();
  for (const line of items) {
    const key = line.itemId ?? `${line.brand}|${line.name}`;
    const p = products.get(key) ?? { key, itemId: line.itemId, brand: line.brand, name: line.name, units: 0, revenue: 0 };
    p.units += line.quantity;
    p.revenue += line.unitPrice * line.quantity;
    products.set(key, p);
  }

  return {
    range,
    unit: w.unit,
    kpis: {
      sales: kpi(sales, prevSales),
      orders: kpi(orders.length, prevCount),
      averageOrder: kpi(avg, prevAvg),
      newSubscribers: kpi(subsNow, subsBefore),
    },
    attention: { newOrders, unreadMessages: unread, lowStock: lowStockCount, soldOut, subscribers },
    salesSeries: labels.map((l, i) => ({ label: l.short, longLabel: l.long, value: salesBuckets[i] })),
    ordersSeries: labels.map((l, i) => ({ label: l.short, longLabel: l.long, value: orderBuckets[i] })),
    topProducts: [...products.values()].sort((a, b) => b.revenue - a.revenue || b.units - a.units).slice(0, 5),
    lowStock: lowStock.map((v) => ({
      variantId: v.id,
      itemId: v.itemId,
      brand: v.item.brand,
      name: v.name,
      color: v.color,
      stock: v.stockQuantity,
    })),
    latestMessages: latest.map((m) => ({ ...m, createdAt: m.createdAt.toISOString() })),
  };
}
