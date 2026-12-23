import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { bookings, classes, memberships } from "@/db/schema";
import type { db } from "@/db";
import { creditCostFor } from "@/lib/pricing";

export const UNLIMITED_CREDITS = 999;

export const FREE_CANCELLATION_HOURS = 12;

export function hoursUntil(iso: string, now = new Date()): number {
  return (new Date(iso).getTime() - now.getTime()) / 36e5;
}

export async function activeMembershipFor(
  database: typeof db,
  userId: number,
) {
  const today = new Date().toISOString().slice(0, 10);

  return database
    .select()
    .from(memberships)
    .where(
      and(
        eq(memberships.userId, userId),
        eq(memberships.status, "active"),
        sql`${memberships.endDate} >= ${today}`,
      ),
    )
    .orderBy(desc(memberships.endDate))
    .get();
}

export async function bookClass(
  database: typeof db,
  userId: number,
  classId: number,
) {
  const cls = await database
    .select()
    .from(classes)
    .where(eq(classes.id, classId))
    .get();

  if (!cls) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Class not found.",
    });
  }

  if (cls.cancelled) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "This class has been cancelled.",
    });
  }

  if (hoursUntil(cls.startsAt) <= 0) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "This class has already started.",
    });
  }

  const existing = await database
    .select()
    .from(bookings)
    .where(
      and(
        eq(bookings.classId, cls.id),
        eq(bookings.userId, userId),
        inArray(bookings.status, ["booked", "waitlisted"]),
      ),
    )
    .get();

  if (existing) {
    throw new TRPCError({
      code: "CONFLICT",
      message: "You are already on the list for this class.",
    });
  }

  const membership = await activeMembershipFor(database, userId);

  if (!membership) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "An active membership is required to book classes.",
    });
  }

  const unlimited =
    membership.creditsRemaining >= UNLIMITED_CREDITS;

  const cost = creditCostFor(cls);

  if (!unlimited && membership.creditsRemaining < cost) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Not enough class credits remaining.",
    });
  }

  const [{ count }] = await database
    .select({ count: sql<number>`count(*)` })
    .from(bookings)
    .where(
      and(
        eq(bookings.classId, cls.id),
        eq(bookings.status, "booked"),
      ),
    );

  const isFull = Number(count) >= cls.capacity;

  const created = await database
    .insert(bookings)
    .values({
      classId: cls.id,
      userId,
      membershipId: membership.id,
      status: isFull ? "waitlisted" : "booked",
      creditsUsed: isFull ? 0 : cost,
    })
    .returning()
    .get();

  if (!isFull && !unlimited) {
    await database
      .update(memberships)
      .set({
        creditsRemaining:
          membership.creditsRemaining - cost,
      })
      .where(eq(memberships.id, membership.id));
  }

  return created;
}