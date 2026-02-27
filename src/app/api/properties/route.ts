import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

const createPropertySchema = z.object({
  name: z.string().min(1, "Name is required"),
  address: z.string().min(1, "Address is required"),
  type: z.enum(["apartment", "house", "commercial", "other"]).default("apartment"),
  units: z.number().int().min(1).default(1),
});

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return unauthorized();
    }

    const properties = await prisma.property.findMany({
      where: { landlordId: session.user.id },
      include: {
        tenants: { where: { status: "active" } },
        rentLedger: true,
      },
      orderBy: { createdAt: "desc" },
    });

    // Calculate rent collection % for each property
    const periods = [...new Set(properties.flatMap(p => p.rentLedger.map(r => r.period)))].sort();
    const latestPeriod = periods[periods.length - 1];

    const result = properties.map((p) => {
      const currentRent = p.rentLedger.filter(r => r.period === latestPeriod);
      const collected = currentRent.reduce((s, r) => s + r.paidAmount, 0);
      const expected = currentRent.reduce((s, r) => s + r.expectedAmount, 0);

      return {
        id: p.id,
        name: p.name,
        address: p.address,
        type: p.type,
        units: p.units,
        tenantCount: p.tenants.length,
        rentCollected: collected,
        rentExpected: expected,
        collectionPct: expected > 0 ? Math.round((collected / expected) * 100) : 0,
        createdAt: p.createdAt,
      };
    });

    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return unauthorized();
    }

    const body = await req.json();
    const parsed = createPropertySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const property = await prisma.property.create({
      data: {
        ...parsed.data,
        landlordId: session.user.id,
      },
    });

    return NextResponse.json(property, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
