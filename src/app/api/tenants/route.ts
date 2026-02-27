import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

const createTenantSchema = z.object({
  propertyId: z.string().min(1),
  name: z.string().min(1),
  phone: z.string().min(1),
  email: z.string().email().optional().or(z.literal("")),
  rentAmount: z.number().positive(),
  dueDay: z.number().int().min(1).max(28).default(1),
  leaseStart: z.string().min(1),
  leaseEnd: z.string().optional().or(z.literal("")),
  securityDeposit: z.number().optional(),
});

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return unauthorized();
    }

    const tenants = await prisma.tenant.findMany({
      where: { landlordId: session.user.id },
      include: {
        property: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(tenants);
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
    const parsed = createTenantSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    // Verify property belongs to landlord
    const property = await prisma.property.findFirst({
      where: { id: parsed.data.propertyId, landlordId: session.user.id },
    });

    if (!property) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    const tenant = await prisma.tenant.create({
      data: {
        propertyId: parsed.data.propertyId,
        landlordId: session.user.id,
        name: parsed.data.name,
        phone: parsed.data.phone,
        email: parsed.data.email || null,
        rentAmount: parsed.data.rentAmount,
        dueDay: parsed.data.dueDay,
        leaseStart: new Date(parsed.data.leaseStart),
        leaseEnd: parsed.data.leaseEnd ? new Date(parsed.data.leaseEnd) : null,
        securityDeposit: parsed.data.securityDeposit || null,
      },
      include: { property: { select: { id: true, name: true } } },
    });

    return NextResponse.json(tenant, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
