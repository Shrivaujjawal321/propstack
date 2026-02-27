import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

export async function POST() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return unauthorized();
    }

    const now = new Date();
    const period = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

    // Get all active tenants for this landlord
    const tenants = await prisma.tenant.findMany({
      where: {
        landlordId: session.user.id,
        status: "active",
      },
    });

    let created = 0;
    let skipped = 0;

    for (const tenant of tenants) {
      // Check if entry already exists
      const existing = await prisma.rentLedger.findFirst({
        where: { tenantId: tenant.id, period },
      });

      if (existing) {
        skipped++;
        continue;
      }

      await prisma.rentLedger.create({
        data: {
          tenantId: tenant.id,
          propertyId: tenant.propertyId,
          period,
          expectedAmount: tenant.rentAmount,
          paidAmount: 0,
          status: "pending",
        },
      });
      created++;
    }

    return NextResponse.json({
      success: true,
      period,
      created,
      skipped,
      message: `Generated ${created} rent entries for ${period}. ${skipped} already existed.`,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
