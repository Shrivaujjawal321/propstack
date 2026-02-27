import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

const updateTenantSchema = z.object({
  name: z.string().min(1).optional(),
  phone: z.string().min(1).optional(),
  email: z.string().email().optional().nullable(),
  rentAmount: z.number().positive().optional(),
  dueDay: z.number().int().min(1).max(28).optional(),
  status: z.enum(["active", "moved_out", "evicted"]).optional(),
  leaseEnd: z.string().optional().nullable(),
});

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return unauthorized();
    }

    const { id } = await params;

    const tenant = await prisma.tenant.findFirst({
      where: { id, landlordId: session.user.id },
      include: {
        property: { select: { id: true, name: true } },
        rentLedger: { orderBy: { period: "desc" } },
        maintenance: { orderBy: { createdAt: "desc" } },
      },
    });

    if (!tenant) {
      return NextResponse.json({ error: "Tenant not found" }, { status: 404 });
    }

    return NextResponse.json(tenant);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return unauthorized();
    }

    const { id } = await params;
    const body = await req.json();
    const parsed = updateTenantSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const existing = await prisma.tenant.findFirst({
      where: { id, landlordId: session.user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: "Tenant not found" }, { status: 404 });
    }

    const updateData: Record<string, unknown> = { ...parsed.data };
    if (parsed.data.leaseEnd) {
      updateData.leaseEnd = new Date(parsed.data.leaseEnd);
    }

    const tenant = await prisma.tenant.update({
      where: { id },
      data: updateData,
      include: { property: { select: { id: true, name: true } } },
    });

    return NextResponse.json(tenant);
  } catch (error) {
    return handleApiError(error);
  }
}
