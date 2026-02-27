import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return unauthorized();
    }

    const { searchParams } = new URL(req.url);
    const days = parseInt(searchParams.get("days") || "90");

  const landlordId = session.user.id;
  const now = new Date();
  const futureDate = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

  // Get active tenants with leases expiring within the timeframe
  const tenants = await prisma.tenant.findMany({
    where: {
      landlordId,
      status: "active",
      leaseEnd: {
        not: null,
        lte: futureDate,
      },
    },
    include: {
      property: {
        select: { id: true, name: true, address: true },
      },
    },
    orderBy: { leaseEnd: "asc" },
  });

  // Categorize by urgency
  const thirtyDays = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const sixtyDays = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);

  const expired = tenants.filter((t) => t.leaseEnd && new Date(t.leaseEnd) < now);
  const expiringIn30 = tenants.filter(
    (t) => t.leaseEnd && new Date(t.leaseEnd) >= now && new Date(t.leaseEnd) <= thirtyDays
  );
  const expiringIn60 = tenants.filter(
    (t) => t.leaseEnd && new Date(t.leaseEnd) > thirtyDays && new Date(t.leaseEnd) <= sixtyDays
  );
  const expiringIn90 = tenants.filter(
    (t) => t.leaseEnd && new Date(t.leaseEnd) > sixtyDays && new Date(t.leaseEnd) <= futureDate
  );

  const formatTenant = (tenant: typeof tenants[0]) => {
    const leaseEnd = tenant.leaseEnd ? new Date(tenant.leaseEnd) : null;
    const daysUntilExpiry = leaseEnd
      ? Math.ceil((leaseEnd.getTime() - now.getTime()) / (24 * 60 * 60 * 1000))
      : null;

    return {
      id: tenant.id,
      name: tenant.name,
      phone: tenant.phone,
      email: tenant.email,
      rentAmount: tenant.rentAmount,
      leaseStart: tenant.leaseStart,
      leaseEnd: tenant.leaseEnd,
      daysUntilExpiry,
      property: tenant.property,
      urgency: daysUntilExpiry === null
        ? "unknown"
        : daysUntilExpiry < 0
        ? "expired"
        : daysUntilExpiry <= 30
        ? "critical"
        : daysUntilExpiry <= 60
        ? "warning"
        : "upcoming",
    };
  };

    return NextResponse.json({
      summary: {
        expired: expired.length,
        expiringIn30Days: expiringIn30.length,
        expiringIn60Days: expiringIn60.length,
        expiringIn90Days: expiringIn90.length,
        total: tenants.length,
      },
      categories: {
        expired: expired.map(formatTenant),
        within30Days: expiringIn30.map(formatTenant),
        within60Days: expiringIn60.map(formatTenant),
        within90Days: expiringIn90.map(formatTenant),
      },
      all: tenants.map(formatTenant),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
