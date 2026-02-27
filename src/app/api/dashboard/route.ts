import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return unauthorized();
    }

    const landlordId = session.user.id;

    const [properties, tenants, rentLedger, maintenanceRequests, expenses] = await Promise.all([
      prisma.property.findMany({
        where: { landlordId },
        include: { tenants: { where: { status: "active" } } },
      }),
      prisma.tenant.findMany({ where: { landlordId, status: "active" } }),
      prisma.rentLedger.findMany({
        where: { property: { landlordId } },
      }),
      prisma.maintenanceRequest.findMany({
        where: { property: { landlordId }, status: { in: ["open", "in_progress"] } },
      }),
      prisma.expense.findMany({ where: { landlordId } }),
    ]);

    // Current month rent data
    const now = new Date();
    const currentPeriod = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    // Use latest available month from data
    const periods = [...new Set(rentLedger.map((r) => r.period))].sort();
    const latestPeriod = periods[periods.length - 1] || currentPeriod;

    const currentRent = rentLedger.filter((r) => r.period === latestPeriod);
    const totalCollected = currentRent.reduce((sum, r) => sum + r.paidAmount, 0);
    const totalExpected = currentRent.reduce((sum, r) => sum + r.expectedAmount, 0);

    // Property breakdown
    const propertyBreakdown = properties.map((prop) => {
      const propRent = currentRent.filter((r) => r.propertyId === prop.id);
      return {
        id: prop.id,
        name: prop.name,
        collected: propRent.reduce((sum, r) => sum + r.paidAmount, 0),
        expected: propRent.reduce((sum, r) => sum + r.expectedAmount, 0),
        tenantCount: prop.tenants.length,
      };
    });

    // Monthly revenue (last 6 months)
    const monthlyRevenue = periods.slice(-6).map((period) => {
      const monthRent = rentLedger.filter((r) => r.period === period);
      const monthExpenses = expenses.filter((e) => {
        const expPeriod = `${new Date(e.date).getFullYear()}-${String(new Date(e.date).getMonth() + 1).padStart(2, "0")}`;
        return expPeriod === period;
      });

      return {
        month: period,
        income: monthRent.reduce((sum, r) => sum + r.paidAmount, 0),
        expenses: monthExpenses.reduce((sum, e) => sum + e.amount, 0),
      };
    });

    return NextResponse.json({
      stats: {
        totalProperties: properties.length,
        totalTenants: tenants.length,
        totalCollected,
        totalExpected,
        maintenancePending: maintenanceRequests.length,
      },
      propertyBreakdown,
      monthlyRevenue,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
