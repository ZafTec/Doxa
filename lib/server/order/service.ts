import type { PrismaClient } from "@/prisma/generated/client";
import type { Prisma } from "@/prisma/generated/client";
import type { OrderStatus } from "@/lib/content/commerce";
import { ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/content/commerce";
import { ApiError, badRequest, conflict, notFound } from "@/lib/server/errors";
import { getStoreSettings } from "@/lib/server/settings/service";
import { safeEqual } from "@/lib/server/auth/password";
import type { AdminOrderDto, AdminOrderListItemDto, GuestOrderDto } from "./dto";
import { recordStockMovement } from "@/lib/server/inventory/service";
import { generateAccessToken, generateOrderNumber } from "./number";
import { priceLines, type Quote } from "./pricing";
import type { CreateOrderDto, ListOrdersQuery, OrderLineInput, UpdateOrderDto } from "./schema";

const variantPricingSelect = {
  id: true,
  itemId: true,
  name: true,
  color: true,
  price: true,
  stockQuantity: true,
  item: { select: { brand: true } },
  assets: { orderBy: { position: "asc" }, take: 1, select: { url: true } },
} satisfies Prisma.ItemVariantSelect;

const orderInclude = {
  items: true,
  events: { orderBy: { createdAt: "asc" } },
} satisfies Prisma.OrderInclude;

type OrderWithRelations = Prisma.OrderGetPayload<{ include: typeof orderInclude }>;

export const ADMIN_ORDERS_PAGE_SIZE = 25;

/** Which status can follow which. Delivered and cancelled are final. */
export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["OUT_FOR_DELIVERY", "CANCELLED"],
  OUT_FOR_DELIVERY: ["DELIVERED", "CANCELLED"],
  DELIVERED: [],
  CANCELLED: [],
};

export async function quoteOrder(prisma: PrismaClient, lines: OrderLineInput[]): Promise<Quote> {
  const [settings, variants] = await Promise.all([
    getStoreSettings(prisma),
    prisma.itemVariant.findMany({
      where: { id: { in: lines.map((l) => l.variantId) } },
      select: variantPricingSelect,
    }),
  ]);
  return priceLines(lines, variants, settings);
}

/**
 * Places a guest order. Prices come from the database, and stock is taken in
 * the same transaction with a conditional decrement, so two shoppers can't
 * both buy the last watch.
 */
export async function createOrder(prisma: PrismaClient, input: CreateOrderDto): Promise<{
  number: string;
  accessToken: string;
}> {
  if (input.website) throw badRequest("Order could not be placed");

  const settings = await getStoreSettings(prisma);
  const methodEnabled =
    input.paymentMethod === "CASH_ON_DELIVERY" ? settings.cashOnDeliveryEnabled : settings.bankTransferEnabled;
  if (!methodEnabled) throw badRequest("That payment method isn't available right now");

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await prisma.$transaction(async (tx) => {
        const variants = await tx.itemVariant.findMany({
          where: { id: { in: input.lines.map((l) => l.variantId) } },
          select: variantPricingSelect,
        });
        const quote = priceLines(input.lines, variants, settings);
        const problem = quote.lines.find((l) => l.problem !== null);
        if (problem) {
          throw conflict(
            problem.problem === "missing"
              ? "An item in your bag is no longer available"
              : problem.problem === "out_of_stock"
                ? `${problem.name} (${problem.color}) is sold out`
                : `Only ${problem.available} of ${problem.name} (${problem.color}) left`,
          );
        }

        for (const line of quote.lines) {
          const { count } = await tx.itemVariant.updateMany({
            where: { id: line.variantId, stockQuantity: { gte: line.quantity } },
            data: { stockQuantity: { decrement: line.quantity } },
          });
          if (count === 0) throw conflict(`${line.name} (${line.color}) just sold out`);
        }

        const order = await tx.order.create({
          data: {
            number: generateOrderNumber(),
            accessToken: generateAccessToken(),
            paymentMethod: input.paymentMethod,
            customerName: input.customerName,
            phone: input.phone,
            email: input.email ?? null,
            subcity: input.subcity,
            addressLine: input.addressLine,
            notes: input.notes ?? null,
            subtotal: quote.subtotal,
            deliveryFee: quote.deliveryFee,
            total: quote.total,
            items: {
              create: quote.lines.map((l) => ({
                variantId: l.variantId,
                itemId: l.itemId,
                brand: l.brand,
                name: l.name,
                color: l.color,
                image: l.image,
                unitPrice: l.unitPrice,
                quantity: l.quantity,
              })),
            },
            events: {
              create: {
                type: "created",
                message: `Order placed, ${PAYMENT_METHOD_LABELS[input.paymentMethod].toLowerCase()}`,
              },
            },
          },
        });
        for (const line of quote.lines) {
          await recordStockMovement(tx, {
            variantId: line.variantId,
            change: -line.quantity,
            reason: "ORDER",
            orderId: order.id,
            orderNumber: order.number,
          });
        }
        return { number: order.number, accessToken: order.accessToken };
      });
    } catch (err) {
      // Order number collision (P2002 on `number`): try again with a new one.
      if (isUniqueViolation(err) && attempt < 2) continue;
      throw err;
    }
  }
  throw new ApiError("Could not place the order", 500);
}

function isUniqueViolation(err: unknown): boolean {
  return typeof err === "object" && err !== null && (err as { code?: string }).code === "P2002";
}

function toLines(order: OrderWithRelations) {
  return order.items.map((i) => ({
    id: i.id,
    variantId: i.variantId,
    itemId: i.itemId,
    brand: i.brand,
    name: i.name,
    color: i.color,
    image: i.image,
    unitPrice: i.unitPrice,
    quantity: i.quantity,
    lineTotal: i.unitPrice * i.quantity,
  }));
}

export function toGuestOrderDto(order: OrderWithRelations): GuestOrderDto {
  return {
    number: order.number,
    status: order.status,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    currency: order.currency,
    customerName: order.customerName,
    phone: order.phone,
    city: order.city,
    subcity: order.subcity,
    addressLine: order.addressLine,
    subtotal: order.subtotal,
    deliveryFee: order.deliveryFee,
    total: order.total,
    lines: toLines(order),
    createdAt: order.createdAt.toISOString(),
  };
}

export function toAdminOrderDto(order: OrderWithRelations): AdminOrderDto {
  return {
    ...toGuestOrderDto(order),
    id: order.id,
    email: order.email,
    notes: order.notes,
    events: order.events.map((e) => ({
      id: e.id,
      type: e.type,
      message: e.message,
      actor: e.actor,
      createdAt: e.createdAt.toISOString(),
    })),
    updatedAt: order.updatedAt.toISOString(),
  };
}

/** Guest view via the private link: number + secret token. */
export async function findOrderByToken(
  prisma: PrismaClient,
  number: string,
  token: string,
): Promise<GuestOrderDto | null> {
  const order = await prisma.order.findUnique({ where: { number }, include: orderInclude });
  if (!order || !safeEqual(order.accessToken, token)) return null;
  return toGuestOrderDto(order);
}

/** Guest lookup with number + the phone used at checkout. Returns the private link token. */
export async function trackOrder(
  prisma: PrismaClient,
  number: string,
  phone: string,
): Promise<{ number: string; accessToken: string } | null> {
  const order = await prisma.order.findUnique({ where: { number } });
  if (!order || !safeEqual(order.phone, phone)) return null;
  return { number: order.number, accessToken: order.accessToken };
}

export async function listOrders(
  prisma: PrismaClient,
  query: ListOrdersQuery,
): Promise<{ data: AdminOrderListItemDto[]; totalCount: number; page: number; pageSize: number }> {
  const page = query.page ?? 1;
  const where: Prisma.OrderWhereInput = {};
  if (query.status) where.status = query.status;
  if (query.q) {
    const q = query.q;
    where.OR = [
      { number: { contains: q.toUpperCase() } },
      { customerName: { contains: q, mode: "insensitive" } },
      { phone: { contains: q.replace(/\D/g, "") || q } },
    ];
  }
  const [totalCount, rows] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: ADMIN_ORDERS_PAGE_SIZE,
      skip: (page - 1) * ADMIN_ORDERS_PAGE_SIZE,
      include: { items: { select: { quantity: true } } },
    }),
  ]);
  return {
    totalCount,
    page,
    pageSize: ADMIN_ORDERS_PAGE_SIZE,
    data: rows.map((o) => ({
      id: o.id,
      number: o.number,
      status: o.status,
      paymentMethod: o.paymentMethod,
      paymentStatus: o.paymentStatus,
      customerName: o.customerName,
      phone: o.phone,
      subcity: o.subcity,
      total: o.total,
      itemCount: o.items.reduce((sum, i) => sum + i.quantity, 0),
      createdAt: o.createdAt.toISOString(),
    })),
  };
}

export async function getAdminOrder(prisma: PrismaClient, id: string): Promise<AdminOrderDto> {
  const order = await prisma.order.findUnique({ where: { id }, include: orderInclude });
  if (!order) throw notFound("Order not found");
  return toAdminOrderDto(order);
}

/**
 * Staff update: status (following ORDER_TRANSITIONS), payment status and/or
 * a note. Every change is written to the order history with who made it.
 * Cancelling puts the stock back.
 */
export async function updateOrder(
  prisma: PrismaClient,
  id: string,
  actor: string,
  input: UpdateOrderDto,
): Promise<AdminOrderDto> {
  await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id }, include: { items: true } });
    if (!order) throw notFound("Order not found");

    const events: Array<{ type: string; message: string }> = [];
    const data: Prisma.OrderUpdateInput = {};

    if (input.status && input.status !== order.status) {
      if (!ORDER_TRANSITIONS[order.status].includes(input.status)) {
        throw badRequest(
          `Can't move an order from ${ORDER_STATUS_LABELS[order.status]} to ${ORDER_STATUS_LABELS[input.status]}`,
        );
      }
      data.status = input.status;
      events.push({ type: "status", message: `Status: ${ORDER_STATUS_LABELS[input.status]}` });

      if (input.status === "CANCELLED") {
        for (const item of order.items) {
          if (!item.variantId) continue;
          const { count } = await tx.itemVariant.updateMany({
            where: { id: item.variantId },
            data: { stockQuantity: { increment: item.quantity } },
          });
          if (count === 0) continue;
          await recordStockMovement(tx, {
            variantId: item.variantId,
            change: item.quantity,
            reason: "ORDER_CANCELLED",
            orderId: order.id,
            orderNumber: order.number,
            actor,
          });
        }
        events.push({ type: "stock", message: "Stock returned to inventory" });
      }
    }

    if (input.paymentStatus && input.paymentStatus !== order.paymentStatus) {
      data.paymentStatus = input.paymentStatus;
      events.push({ type: "payment", message: `Payment: ${PAYMENT_STATUS_LABELS[input.paymentStatus]}` });
    }

    if (input.note) events.push({ type: "note", message: input.note });

    if (events.length === 0) return;
    await tx.order.update({
      where: { id },
      data: { ...data, events: { create: events.map((e) => ({ ...e, actor })) } },
    });
  });
  return getAdminOrder(prisma, id);
}

export type OrderStats = {
  pending: number;
  inProgress: number;
  deliveredRevenue: number;
  lowStock: Array<{ variantId: string; itemId: string; brand: string; name: string; color: string; stock: number }>;
};

export async function getOrderStats(prisma: PrismaClient): Promise<OrderStats> {
  const { lowStockThreshold } = await getStoreSettings(prisma);
  const [pending, inProgress, revenue, lowStock] = await Promise.all([
    prisma.order.count({ where: { status: "PENDING" } }),
    prisma.order.count({ where: { status: { in: ["CONFIRMED", "OUT_FOR_DELIVERY"] } } }),
    prisma.order.aggregate({ where: { status: "DELIVERED" }, _sum: { total: true } }),
    prisma.itemVariant.findMany({
      where: { stockQuantity: { lte: lowStockThreshold } },
      orderBy: { stockQuantity: "asc" },
      take: 10,
      select: { id: true, itemId: true, name: true, color: true, stockQuantity: true, item: { select: { brand: true } } },
    }),
  ]);
  return {
    pending,
    inProgress,
    deliveredRevenue: revenue._sum.total ?? 0,
    lowStock: lowStock.map((v) => ({
      variantId: v.id,
      itemId: v.itemId,
      brand: v.item.brand,
      name: v.name,
      color: v.color,
      stock: v.stockQuantity,
    })),
  };
}
