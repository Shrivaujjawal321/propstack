import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

const renewLeaseSchema = z.object({
  newLeaseEnd: z.string().min(1, "New lease end date is required"),
  newRentAmount: z.number().positive().optional(),
  notes: z.string().optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return unauthorized();
    }

    const { id: tenantId } = await params;

  const body = await req.json();
  const parsed = renewLeaseSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const tenant = await prisma.tenant.findFirst({
    where: { id: tenantId, landlordId: session.user.id },
    include: {
      property: { select: { id: true, name: true } },
    },
  });

  if (!tenant) {
    return NextResponse.json({ error: "Tenant not found" }, { status: 404 });
  }

  const newLeaseEnd = new Date(parsed.data.newLeaseEnd);

  // Validate new lease end is in the future
  if (newLeaseEnd <= new Date()) {
    return NextResponse.json({ error: "New lease end date must be in the future" }, { status: 400 });
  }

  // Validate new lease end is after current lease end (if it exists)
  if (tenant.leaseEnd && newLeaseEnd <= new Date(tenant.leaseEnd)) {
    return NextResponse.json(
      { error: "New lease end date must be after current lease end date" },
      { status: 400 }
    );
  }

  // Update tenant with new lease terms
  const updateData: Record<string, unknown> = {
    leaseEnd: newLeaseEnd,
    // Set new lease start to old lease end (or today if expired)
    leaseStart: tenant.leaseEnd && new Date(tenant.leaseEnd) > new Date()
      ? new Date(tenant.leaseEnd)
      : new Date(),
  };

  if (parsed.data.newRentAmount) {
    updateData.rentAmount = parsed.data.newRentAmount;
  }

  const updated = await prisma.tenant.update({
    where: { id: tenantId },
    data: updateData,
    include: {
      property: { select: { id: true, name: true } },
    },
  });

  const rentChange = parsed.data.newRentAmount
    ? {
        oldRent: tenant.rentAmount,
        newRent: parsed.data.newRentAmount,
        changePct: (((parsed.data.newRentAmount - tenant.rentAmount) / tenant.rentAmount) * 100).toFixed(1),
      }
    : null;

  console.log(
    `[LEASE RENEWAL] Tenant ${tenant.name} lease renewed. ` +
    `New end: ${newLeaseEnd.toISOString().split("T")[0]}` +
    (rentChange ? `. Rent: ${tenant.rentAmount} -> ${parsed.data.newRentAmount}` : "")
  );

    return NextResponse.json({
      success: true,
      tenant: updated,
      renewal: {
        previousLeaseEnd: tenant.leaseEnd,
        newLeaseStart: updateData.leaseStart,
        newLeaseEnd,
        rentChange,
        notes: parsed.data.notes || null,
        renewedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
