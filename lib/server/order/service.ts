import type { PrismaClient } from "@/prisma/generated/client";
import type { Prisma } from "@/prisma/generated/client";
import type { OrderStatus } from "@/lib/content/commerce";
import { ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/content/commerce";
import { ApiError, badRequest, conflict, notFound } from "@/lib/server/errors";
import { getStoreSettings } from "@/lib/server/settings/service";
import { safeEqual } from "@/lib/server/auth/password";
import type { AdminOrderDto, AdminOrderListItemDto, GuestOrderDto, NotificationLogDto } from "./dto";
import { recordStockMovement } from "@/lib/server/inventory/service";
import { generateAccessToken, generateOrderNumber } from "./number";
import { priceLines, type Quote } from "./pricing";
import { formatDeliveryWindow } from "@/lib/util/order-number";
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

const adminOrderInclude = {
  ...orderInclude,
  notifications: { orderBy: { createdAt: "desc" } },
} satisfies Prisma.OrderInclude;

type OrderWithRelations = Prisma.OrderGetPayload<{ include: typeof orderInclude }>;
type AdminOrderWithRelations = Prisma.OrderGetPayload<{ include: typeof adminOrderInclude }>;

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
            marketingOptIn: input.newsletterOptIn,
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
                status: "PENDING",
                customerVisible: true,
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
    deliveryWindowStart: order.deliveryWindowStart?.toISOString() ?? null,
    deliveryWindowEnd: order.deliveryWindowEnd?.toISOString() ?? null,
    timeline: order.events
      .filter((e) => e.customerVisible)
      .map((e) => ({
        id: e.id,
        type: e.type,
        status: e.status,
        message: e.message,
        createdAt: e.createdAt.toISOString(),
      })),
    createdAt: order.createdAt.toISOString(),
  };
}

export function toNotificationLogDto(
  n: Prisma.NotificationLogGetPayload<object>,
  orderNumber: string | null,
): NotificationLogDto {
  return {
    id: n.id,
    orderId: n.orderId,
    orderNumber,
    template: n.template,
    channel: n.channel,
    recipient: n.recipient,
    subject: n.subject,
    body: n.body,
    status: n.status,
    provider: n.provider,
    error: n.error,
    createdAt: n.createdAt.toISOString(),
  };
}

export function toAdminOrderDto(order: AdminOrderWithRelations): AdminOrderDto {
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
      status: e.status,
      customerVisible: e.customerVisible,
      createdAt: e.createdAt.toISOString(),
    })),
    notifications: order.notifications.map((n) => toNotificationLogDto(n, order.number)),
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
  const order = await prisma.order.findUnique({ where: { id }, include: adminOrderInclude });
  if (!order) throw notFound("Order not found");
  return toAdminOrderDto(order);
}

/** "2026-12-18" -> the stored calendar day (UTC midnight). */
function calendarDay(day: string): Date {
  return new Date(`${day}T00:00:00.000Z`);
}

export type OrderUpdateResult = {
  order: AdminOrderDto;
  /** The status the order moved to, when it moved. Drives notifications. */
  statusChangedTo: OrderStatus | null;
};

/**
 * Staff update: status (following ORDER_TRANSITIONS), payment status, delivery
 * window, a message for the customer and/or an internal note. Every change is
 * written to the order history with who made it; status, payment, window and
 * customer messages also show on the customer's timeline. Cancelling puts the
 * stock back.
 */
export async function updateOrder(
  prisma: PrismaClient,
  id: string,
  actor: string,
  input: UpdateOrderDto,
): Promise<OrderUpdateResult> {
  let statusChangedTo: OrderStatus | null = null;
  await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id }, include: { items: true } });
    if (!order) throw notFound("Order not found");

    type NewEvent = { type: string; message: string; status?: OrderStatus; customerVisible?: boolean };
    const events: NewEvent[] = [];
    const data: Prisma.OrderUpdateInput = {};

    if (input.status && input.status !== order.status) {
      if (!ORDER_TRANSITIONS[order.status].includes(input.status)) {
        throw badRequest(
          `Can't move an order from ${ORDER_STATUS_LABELS[order.status]} to ${ORDER_STATUS_LABELS[input.status]}`,
        );
      }
      data.status = input.status;
      statusChangedTo = input.status;
      events.push({
        type: "status",
        status: input.status,
        customerVisible: true,
        message: `Status: ${ORDER_STATUS_LABELS[input.status]}`,
      });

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
      events.push({
        type: "payment",
        customerVisible: true,
        message: `Payment: ${PAYMENT_STATUS_LABELS[input.paymentStatus]}`,
      });
    }

    if (input.deliveryWindow !== undefined) {
      const start = input.deliveryWindow ? calendarDay(input.deliveryWindow.start) : null;
      const end = input.deliveryWindow ? calendarDay(input.deliveryWindow.end ?? input.deliveryWindow.start) : null;
      const changed =
        (start?.getTime() ?? null) !== (order.deliveryWindowStart?.getTime() ?? null) ||
        (end?.getTime() ?? null) !== (order.deliveryWindowEnd?.getTime() ?? null);
      if (changed) {
        data.deliveryWindowStart = start;
        data.deliveryWindowEnd = end;
        const window = formatDeliveryWindow(start?.toISOString() ?? null, end?.toISOString() ?? null);
        events.push(
          window
            ? { type: "delivery_window", customerVisible: true, message: `Expected delivery: ${window}` }
            : { type: "delivery_window", message: "Delivery window cleared" },
        );
      }
    }

    if (input.customerMessage) events.push({ type: "message", customerVisible: true, message: input.customerMessage });
    if (input.note) events.push({ type: "note", message: input.note });

    if (events.length === 0) return;
    const now = new Date();
    await tx.order.update({
      where: { id },
      data: {
        ...data,
        events: {
          // One change can write several events; a millisecond apart keeps their order stable.
          create: events.map((e, i) => ({
            type: e.type,
            message: e.message,
            status: e.status ?? null,
            customerVisible: e.customerVisible ?? false,
            actor,
            createdAt: new Date(now.getTime() + i),
          })),
        },
      },
    });
  });
  return { order: await getAdminOrder(prisma, id), statusChangedTo };
}

export const NOTIFICATIONS_PAGE_SIZE = 50;

/** The notification log across all orders, newest first. */
export async function listNotifications(
  prisma: PrismaClient,
  query: { channel?: "SMS" | "EMAIL"; page?: number },
): Promise<{ data: NotificationLogDto[]; totalCount: number; page: number; pageSize: number }> {
  const page = query.page ?? 1;
  const where: Prisma.NotificationLogWhereInput = query.channel ? { channel: query.channel } : {};
  const [totalCount, rows] = await Promise.all([
    prisma.notificationLog.count({ where }),
    prisma.notificationLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: NOTIFICATIONS_PAGE_SIZE,
      skip: (page - 1) * NOTIFICATIONS_PAGE_SIZE,
      include: { order: { select: { number: true } } },
    }),
  ]);
  return {
    totalCount,
    page,
    pageSize: NOTIFICATIONS_PAGE_SIZE,
    data: rows.map((n) => toNotificationLogDto(n, n.order?.number ?? null)),
  };
}
