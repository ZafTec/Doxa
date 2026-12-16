import { z } from "zod";
import type { PrismaClient, Prisma } from "@/prisma/generated/client";
import { notFound } from "@/lib/server/errors";
import { MESSAGE_STATUSES, type MessageStatus } from "@/lib/content/messages";

type Db = Pick<PrismaClient, "contactMessage" | "order">;

const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));

export const contactSchema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(320),
  subject: z.string().trim().min(1, "Add a subject").max(200),
  orderNumber: optional(20).transform((v) => v?.toUpperCase()),
  message: z.string().trim().min(10, "Write a little more so we can help").max(5000),
  newsletterOptIn: z.boolean().optional().default(false),
  /** Honeypot. */
  website: z.string().max(0).optional(),
});

export type ContactDto = z.infer<typeof contactSchema>;

export async function saveContactMessage(prisma: Db, input: ContactDto) {
  return prisma.contactMessage.create({
    data: {
      name: input.name,
      email: input.email,
      subject: input.subject,
      orderNumber: input.orderNumber ?? null,
      message: input.message,
      newsletterOptIn: input.newsletterOptIn,
    },
  });
}

export const listMessagesQuerySchema = z.object({
  status: z.enum(MESSAGE_STATUSES).optional(),
  q: z.string().trim().max(100).optional(),
});
export type ListMessagesQuery = z.infer<typeof listMessagesQuerySchema>;

export type MessageListItemDto = {
  id: string;
  name: string;
  email: string;
  subject: string;
  preview: string;
  orderNumber: string | null;
  status: MessageStatus;
  createdAt: string;
};

export type MessageDto = MessageListItemDto & {
  message: string;
  newsletterOptIn: boolean;
  readAt: string | null;
  repliedAt: string | null;
  repliedBy: string | null;
  /** The order the sender referenced, when that number exists. */
  order: { id: string; number: string; status: string } | null;
};

type Row = Prisma.ContactMessageGetPayload<object>;

const toListItem = (m: Row): MessageListItemDto => ({
  id: m.id,
  name: m.name,
  email: m.email,
  subject: m.subject,
  preview: m.message.length > 140 ? m.message.slice(0, 140).trimEnd() + "…" : m.message,
  orderNumber: m.orderNumber,
  status: m.status,
  createdAt: m.createdAt.toISOString(),
});

/** Default view hides archived messages; open ones (new, read) come first. */
export async function listMessages(prisma: Db, query: ListMessagesQuery) {
  const where: Prisma.ContactMessageWhereInput = {
    status: query.status ?? { not: "ARCHIVED" },
    ...(query.q
      ? {
          OR: [
            { name: { contains: query.q, mode: "insensitive" } },
            { email: { contains: query.q, mode: "insensitive" } },
            { subject: { contains: query.q, mode: "insensitive" } },
            { orderNumber: { contains: query.q, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  const [rows, grouped] = await Promise.all([
    prisma.contactMessage.findMany({ where, orderBy: { createdAt: "desc" }, take: 200 }),
    prisma.contactMessage.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);
  const counts: Record<MessageStatus, number> = { NEW: 0, READ: 0, REPLIED: 0, ARCHIVED: 0 };
  for (const g of grouped) counts[g.status] = g._count._all;
  const order: Record<MessageStatus, number> = { NEW: 0, READ: 1, REPLIED: 2, ARCHIVED: 3 };
  const data = rows.map(toListItem).sort((a, b) => order[a.status] - order[b.status]);
  return { data, counts };
}

/** Opening a new message marks it read. */
export async function getMessage(prisma: Db, id: string, { markRead = true } = {}): Promise<MessageDto> {
  let m = await prisma.contactMessage.findUnique({ where: { id } });
  if (!m) throw notFound("Message not found");
  if (markRead && m.status === "NEW") {
    m = await prisma.contactMessage.update({ where: { id }, data: { status: "READ", readAt: new Date() } });
  }
  const order = m.orderNumber
    ? await prisma.order.findUnique({ where: { number: m.orderNumber }, select: { id: true, number: true, status: true } })
    : null;
  return {
    ...toListItem(m),
    message: m.message,
    newsletterOptIn: m.newsletterOptIn,
    readAt: m.readAt?.toISOString() ?? null,
    repliedAt: m.repliedAt?.toISOString() ?? null,
    repliedBy: m.repliedBy,
    order,
  };
}

export async function setMessageStatus(prisma: Db, id: string, status: MessageStatus, actor: string) {
  const found = await prisma.contactMessage.findUnique({ where: { id } });
  if (!found) throw notFound("Message not found");
  const now = new Date();
  await prisma.contactMessage.update({
    where: { id },
    data: {
      status,
      ...(status === "NEW" ? { readAt: null } : found.readAt ? {} : { readAt: now }),
      ...(status === "REPLIED" ? { repliedAt: now, repliedBy: actor } : {}),
    },
  });
}

export async function unreadMessageCount(prisma: Db) {
  return prisma.contactMessage.count({ where: { status: "NEW" } });
}
