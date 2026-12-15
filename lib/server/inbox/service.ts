import { z } from "zod";
import type { PrismaClient } from "@/prisma/generated/client";
import { badRequest, notFound } from "@/lib/server/errors";

type Db = Pick<PrismaClient, "contactMessage" | "newsletterSubscriber">;

export const contactSchema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(320),
  subject: z.string().trim().min(1, "Add a subject").max(200),
  message: z.string().trim().min(1, "Write a message").max(5000),
  /** Honeypot. */
  website: z.string().max(0).optional(),
});

export const newsletterSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(320),
  website: z.string().max(0).optional(),
});

export async function saveContactMessage(prisma: Db, input: z.infer<typeof contactSchema>) {
  if (input.website) throw badRequest("Message could not be sent");
  const { website: _honeypot, ...data } = input;
  void _honeypot;
  await prisma.contactMessage.create({ data });
}

/** Idempotent: signing up twice is fine and reveals nothing. */
export async function subscribeToNewsletter(prisma: Db, input: z.infer<typeof newsletterSchema>) {
  if (input.website) throw badRequest("Sign-up failed");
  await prisma.newsletterSubscriber.upsert({
    where: { email: input.email },
    update: {},
    create: { email: input.email },
  });
}

export async function listInbox(prisma: Db) {
  const [messages, subscribers, subscriberCount] = await Promise.all([
    prisma.contactMessage.findMany({ orderBy: [{ handled: "asc" }, { createdAt: "desc" }], take: 100 }),
    prisma.newsletterSubscriber.findMany({ orderBy: { createdAt: "desc" }, take: 200 }),
    prisma.newsletterSubscriber.count(),
  ]);
  return {
    messages: messages.map((m) => ({ ...m, createdAt: m.createdAt.toISOString() })),
    subscribers: subscribers.map((s) => ({ email: s.email, createdAt: s.createdAt.toISOString() })),
    subscriberCount,
  };
}

export async function setMessageHandled(prisma: Db, id: string, handled: boolean) {
  const found = await prisma.contactMessage.findUnique({ where: { id } });
  if (!found) throw notFound("Message not found");
  await prisma.contactMessage.update({ where: { id }, data: { handled } });
}
