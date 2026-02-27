import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

// Late fee configuration
const LATE_FEE_PERCENTAGE = 2; // 2% of rent amount per month
const LATE_FEE_GRACE_DAYS = 5; // Grace period after due day

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return unauthorized();
    }

    const { searchParams } = new URL(req.url);
    const includeLateFees = searchParams.get("includeLateFees") !== "false";

    const landlordId = session.user.id;
  const now = new Date();
  const currentDay = now.getDate();
  const currentPeriod = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  // Get all rent ledger entries that are pending or partial
  const overdueEntries = await prisma.rentLedger.findMany({
    where: {
      property: { landlordId },
      status: { in: ["pending", "partial"] },
      period: { lte: currentPeriod },
    },
    include: {
      tenant: {
        select: {
          id: true,
          name: true,
          phone: true,
          email: true,
          dueDay: true,
          rentAmount: true,
          status: true,
        },
      },
      property: {
        select: {
          id: true,
          name: true,
          address: true,
        },
      },
    },
    orderBy: { period: "asc" },
  });

  // Filter to only truly overdue entries (past their due day)
  const overdueWithFees = overdueEntries
    .filter((entry) => {
      // Past months are always overdue
      if (entry.period < currentPeriod) return true;
      // Current month: overdue only if past due day + grace
      return currentDay > entry.tenant.dueDay + LATE_FEE_GRACE_DAYS;
    })
    .map((entry) => {
      const balanceDue = entry.expectedAmount - entry.paidAmount;

      // Calculate late fee
      let lateFee = 0;
      let daysOverdue = 0;

      if (includeLateFees) {
        const [year, month] = entry.period.split("-").map(Number);
        const dueDate = new Date(year, month - 1, entry.tenant.dueDay + LATE_FEE_GRACE_DAYS);
        daysOverdue = Math.max(0, Math.floor((now.getTime() - dueDate.getTime()) / (24 * 60 * 60 * 1000)));

        // Calculate months overdue for fee calculation
        const monthsOverdue = Math.max(1, Math.ceil(daysOverdue / 30));
        lateFee = Math.round(balanceDue * (LATE_FEE_PERCENTAGE / 100) * monthsOverdue);
      }

      return {
        id: entry.id,
        period: entry.period,
        expectedAmount: entry.expectedAmount,
        paidAmount: entry.paidAmount,
        balanceDue,
        lateFee,
        totalDue: balanceDue + lateFee,
        daysOverdue,
        status: entry.status,
        tenant: entry.tenant,
        property: entry.property,
      };
    });

  // Summary stats
  const totalOverdue = overdueWithFees.reduce((sum, e) => sum + e.balanceDue, 0);
  const totalLateFees = overdueWithFees.reduce((sum, e) => sum + e.lateFee, 0);
  const totalDue = totalOverdue + totalLateFees;
  const tenantCount = new Set(overdueWithFees.map((e) => e.tenant.id)).size;

    return NextResponse.json({
      summary: {
        totalOverdue,
        totalLateFees,
        totalDue,
        overdueCount: overdueWithFees.length,
        tenantCount,
        lateFeeRate: `${LATE_FEE_PERCENTAGE}% per month`,
        gracePeriod: `${LATE_FEE_GRACE_DAYS} days`,
      },
      entries: overdueWithFees,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
