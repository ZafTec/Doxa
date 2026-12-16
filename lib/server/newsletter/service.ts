import { randomBytes } from "node:crypto";
import type { PrismaClient, Prisma } from "@/prisma/generated/client";
import { consentTextFor, type NewsletterSource, type SubscriberStatus } from "@/lib/content/newsletter";
import { notFound } from "@/lib/server/errors";
import type { ListSubscribersQuery } from "./schema";

type Db = Pick<PrismaClient, "newsletterSubscriber">;

/** A confirmation link stops working after this long; signing up again sends a new one. */
export const CONFIRM_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const SUBSCRIBERS_PAGE_SIZE = 50;

export const newToken = () => randomBytes(24).toString("base64url");

export type SubscribeResult = {
  /** What the shopper should be told: check their inbox, or they're in. */
  outcome: "confirm_email" | "subscribed";
  /** Set when a confirmation email needs to go out. */
  confirmToken: string | null;
  unsubscribeToken: string;
  email: string;
};

/**
 * Records a sign-up with its consent (wording, source, time). With double
 * opt-in the row waits as PENDING until the emailed link is opened.
 * Signing up again is safe and never reveals whether the address was known.
 */
export async function subscribe(
  prisma: Db,
  input: { email: string; source: NewsletterSource },
  { doubleOptIn, now = new Date() }: { doubleOptIn: boolean; now?: Date },
): Promise<SubscribeResult> {
  const existing = await prisma.newsletterSubscriber.findUnique({ where: { email: input.email } });

  if (existing?.status === "SUBSCRIBED") {
    return { outcome: "subscribed", confirmToken: null, unsubscribeToken: existing.unsubscribeToken, email: existing.email };
  }

  const consent = {
    source: input.source,
    consentText: consentTextFor(input.source),
    consentAt: now,
    unsubscribedAt: null,
  };
  const data = doubleOptIn
    ? { ...consent, status: "PENDING" as const, confirmToken: newToken(), confirmedAt: null }
    : { ...consent, status: "SUBSCRIBED" as const, confirmToken: null, confirmedAt: now };

  const row = await prisma.newsletterSubscriber.upsert({
    where: { email: input.email },
    update: data,
    create: { email: input.email, unsubscribeToken: newToken(), ...data },
  });
  return {
    outcome: doubleOptIn ? "confirm_email" : "subscribed",
    confirmToken: row.confirmToken,
    unsubscribeToken: row.unsubscribeToken,
    email: row.email,
  };
}

export type ConfirmResult = "confirmed" | "already" | "expired" | "invalid";

export async function confirmSubscription(prisma: Db, token: string, now = new Date()): Promise<ConfirmResult> {
  const row = await prisma.newsletterSubscriber.findUnique({ where: { confirmToken: token } });
  if (!row) return "invalid";
  if (row.status === "SUBSCRIBED") return "already";
  if (now.getTime() - row.consentAt.getTime() > CONFIRM_TOKEN_TTL_MS) return "expired";
  await prisma.newsletterSubscriber.update({
    where: { id: row.id },
    data: { status: "SUBSCRIBED", confirmedAt: now, confirmToken: null, unsubscribedAt: null },
  });
  return "confirmed";
}

/** j***@gmail.com, so a link-only page can show whose subscription it is. */
export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return "***";
  return `${local.slice(0, 1)}***@${domain}`;
}

/** One-click unsubscribe from the emailed link. Idempotent. */
export async function unsubscribeByToken(prisma: Db, token: string, now = new Date()): Promise<{ email: string }> {
  const row = await prisma.newsletterSubscriber.findUnique({ where: { unsubscribeToken: token } });
  if (!row) throw notFound("This unsubscribe link isn't valid. Enter your email instead.");
  if (row.status !== "UNSUBSCRIBED") {
    await prisma.newsletterSubscriber.update({
      where: { id: row.id },
      data: { status: "UNSUBSCRIBED", unsubscribedAt: now, confirmToken: null },
    });
  }
  return { email: maskEmail(row.email) };
}

/** The email-form fallback. Same answer whether or not the address was on the list. */
export async function unsubscribeByEmail(prisma: Db, email: string, now = new Date()): Promise<void> {
  await prisma.newsletterSubscriber.updateMany({
    where: { email, status: { not: "UNSUBSCRIBED" } },
    data: { status: "UNSUBSCRIBED", unsubscribedAt: now, confirmToken: null },
  });
}

export type SubscriberDto = {
  id: string;
  email: string;
  status: SubscriberStatus;
  source: NewsletterSource;
  consentText: string;
  consentAt: string;
  confirmedAt: string | null;
  unsubscribedAt: string | null;
};

const toDto = (r: Prisma.NewsletterSubscriberGetPayload<object>): SubscriberDto => ({
  id: r.id,
  email: r.email,
  status: r.status,
  source: r.source,
  consentText: r.consentText,
  consentAt: r.consentAt.toISOString(),
  confirmedAt: r.confirmedAt?.toISOString() ?? null,
  unsubscribedAt: r.unsubscribedAt?.toISOString() ?? null,
});

function subscriberWhere(query: Pick<ListSubscribersQuery, "status" | "source" | "q">): Prisma.NewsletterSubscriberWhereInput {
  return {
    ...(query.status ? { status: query.status } : {}),
    ...(query.source ? { source: query.source } : {}),
    ...(query.q ? { email: { contains: query.q.toLowerCase() } } : {}),
  };
}

export async function listSubscribers(prisma: Db, query: ListSubscribersQuery) {
  const page = query.page ?? 1;
  const where = subscriberWhere(query);
  const [rows, total, grouped] = await Promise.all([
    prisma.newsletterSubscriber.findMany({
      where,
      orderBy: { consentAt: "desc" },
      skip: (page - 1) * SUBSCRIBERS_PAGE_SIZE,
      take: SUBSCRIBERS_PAGE_SIZE,
    }),
    prisma.newsletterSubscriber.count({ where }),
    prisma.newsletterSubscriber.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);
  const counts: Record<SubscriberStatus, number> = { PENDING: 0, SUBSCRIBED: 0, UNSUBSCRIBED: 0 };
  for (const g of grouped) counts[g.status] = g._count._all;
  return { data: rows.map(toDto), total, page, pageSize: SUBSCRIBERS_PAGE_SIZE, counts };
}

/** Everything matching the filters, for the CSV export. Tokens never leave the server. */
export async function exportSubscribers(prisma: Db, query: Pick<ListSubscribersQuery, "status" | "source" | "q">) {
  const rows = await prisma.newsletterSubscriber.findMany({ where: subscriberWhere(query), orderBy: { consentAt: "asc" } });
  return rows.map(toDto);
}

export async function deleteSubscriber(prisma: Db, id: string): Promise<void> {
  const { count } = await prisma.newsletterSubscriber.deleteMany({ where: { id } });
  if (count === 0) throw notFound("Subscriber not found");
}
