import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

const recordPaymentSchema = z.object({
  tenantId: z.string().min(1),
  period: z.string().min(1),
  amount: z.number().positive(),
  paymentMode: z.enum(["cash", "upi", "bank", "razorpay"]),
  notes: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return unauthorized();
    }

    const body = await req.json();
    const parsed = recordPaymentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const { tenantId, period, amount, paymentMode, notes } = parsed.data;

    // Verify tenant belongs to landlord
    const tenant = await prisma.tenant.findFirst({
      where: { id: tenantId, landlordId: session.user.id },
    });

    if (!tenant) {
      return NextResponse.json({ error: "Tenant not found" }, { status: 404 });
    }

    // Find or create ledger entry
    let ledgerEntry = await prisma.rentLedger.findFirst({
      where: { tenantId, period },
    });

    if (!ledgerEntry) {
      ledgerEntry = await prisma.rentLedger.create({
        data: {
          tenantId,
          propertyId: tenant.propertyId,
          period,
          expectedAmount: tenant.rentAmount,
          paidAmount: 0,
          status: "pending",
        },
      });
    }

    const newPaidAmount = ledgerEntry.paidAmount + amount;
    let status: string;

    if (newPaidAmount >= ledgerEntry.expectedAmount) {
      status = "paid";
    } else if (newPaidAmount > 0) {
      status = "partial";
    } else {
      status = "pending";
    }

    const updated = await prisma.rentLedger.update({
      where: { id: ledgerEntry.id },
      data: {
        paidAmount: newPaidAmount,
        status,
        paymentMode,
        paidAt: new Date(),
        notes: notes || ledgerEntry.notes,
      },
    });

    // Mock Razorpay log
    if (paymentMode === "razorpay") {
      console.log(`[MOCK RAZORPAY] Payment of ${amount} recorded for tenant ${tenant.name} (${tenantId})`);
    }

    return NextResponse.json(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
