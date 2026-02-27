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
    const tenantId = searchParams.get("tenantId");
    const propertyId = searchParams.get("propertyId");
    const period = searchParams.get("period");

    const where: Record<string, unknown> = {
      property: { landlordId: session.user.id },
    };

    if (tenantId) where.tenantId = tenantId;
    if (propertyId) where.propertyId = propertyId;
    if (period) where.period = period;

    const entries = await prisma.rentLedger.findMany({
      where,
      include: {
        tenant: { select: { id: true, name: true, phone: true } },
        property: { select: { id: true, name: true } },
      },
      orderBy: { period: "desc" },
    });

    return NextResponse.json(entries);
  } catch (error) {
    return handleApiError(error);
  }
}
