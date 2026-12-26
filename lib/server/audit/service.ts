import type { PrismaClient, Prisma } from "@/prisma/generated/client";
import type { AdminRole } from "@/prisma/generated/enums";

export type AuditActor = { id: string; email: string; name: string | null; role: AdminRole };
export type AuditEntry = { id: string; actorName: string; action: string; summary: string; createdAt: string };

export const AUDIT_PAGE_SIZE = 50;

/** Writes one entry. A logging failure never undoes or fails the change that already happened. */
export async function recordAudit(
  prisma: Pick<PrismaClient, "auditLog">,
  actor: AuditActor,
  action: string,
  summary: string,
) {
  try {
    await prisma.auditLog.create({
      data: { actorId: actor.id, actorName: actor.name ?? actor.email, actorRole: actor.role, action, summary },
    });
  } catch (err) {
    console.error("audit write failed", err);
  }
}

/**
 * What `viewerRole` may see. Super admins see everything. Everyone else sees
 * nothing a super admin did, including what they did before being promoted.
 */
export function auditVisibility(viewerRole: AdminRole, superAdminIds: string[]): Prisma.AuditLogWhereInput {
  if (viewerRole === "SUPER_ADMIN") return {};
  return { actorRole: { not: "SUPER_ADMIN" }, actorId: { notIn: superAdminIds } };
}

async function superAdmins(prisma: Pick<PrismaClient, "adminUser">) {
  return prisma.adminUser.findMany({ where: { role: "SUPER_ADMIN" }, select: { id: true, email: true, name: true } });
}

export async function listAudit(
  prisma: Pick<PrismaClient, "auditLog" | "adminUser">,
  viewerRole: AdminRole,
  query: { q?: string; page?: number },
) {
  const page = query.page ?? 1;
  const hidden = viewerRole === "SUPER_ADMIN" ? [] : (await superAdmins(prisma)).map((a) => a.id);
  const contains = query.q ? { contains: query.q, mode: "insensitive" as const } : undefined;
  const where: Prisma.AuditLogWhereInput = {
    AND: [auditVisibility(viewerRole, hidden), contains ? { OR: [{ summary: contains }, { actorName: contains }] } : {}],
  };
  const [totalCount, rows] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, take: AUDIT_PAGE_SIZE, skip: (page - 1) * AUDIT_PAGE_SIZE }),
  ]);
  const data: AuditEntry[] = rows.map((r) => ({
    id: r.id,
    actorName: r.actorName,
    action: r.action,
    summary: r.summary,
    createdAt: r.createdAt.toISOString(),
  }));
  return { data, totalCount, page, pageSize: AUDIT_PAGE_SIZE };
}

/**
 * Names that order history, stock history and messages must not show to
 * `viewerRole`: those records keep a plain "who" string.
 */
export async function actorMask(prisma: Pick<PrismaClient, "adminUser">, viewerRole: AdminRole) {
  if (viewerRole === "SUPER_ADMIN") return <T extends string | null>(actor: T): T | null => actor;
  const hidden = new Set((await superAdmins(prisma)).flatMap((a) => [a.email, a.name ?? a.email]));
  return <T extends string | null>(actor: T): T | null => (actor && hidden.has(actor) ? null : actor);
}
