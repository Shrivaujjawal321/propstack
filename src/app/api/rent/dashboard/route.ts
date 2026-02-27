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
    const period = searchParams.get("period");

    const landlordId = session.user.id;

    // Get all properties with tenants and rent ledger
    const properties = await prisma.property.findMany({
      where: { landlordId },
      include: {
        tenants: {
          where: { status: "active" },
          include: {
            rentLedger: period
              ? { where: { period }, orderBy: { createdAt: "desc" } }
              : { orderBy: { period: "desc" } },
          },
        },
      },
    });

    // Auto-overdue logic: mark entries past due day as overdue
    const now = new Date();
    const currentDay = now.getDate();
    const currentPeriod = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const selectedPeriod = period || currentPeriod;

    const result = properties.map((property) => ({
      id: property.id,
      name: property.name,
      tenants: property.tenants.map((tenant) => {
        const ledgerEntry = tenant.rentLedger.find(
          (r) => r.period === selectedPeriod
        );

        let status = ledgerEntry?.status || "no_entry";

        // Auto-overdue logic
        if (
          ledgerEntry &&
          selectedPeriod <= currentPeriod &&
          (status === "pending") &&
          currentDay > tenant.dueDay
        ) {
          status = "overdue";
        }

        return {
          id: tenant.id,
          name: tenant.name,
          phone: tenant.phone,
          rentAmount: tenant.rentAmount,
          dueDay: tenant.dueDay,
          ledgerId: ledgerEntry?.id || null,
          expectedAmount: ledgerEntry?.expectedAmount || tenant.rentAmount,
          paidAmount: ledgerEntry?.paidAmount || 0,
          status,
          paymentMode: ledgerEntry?.paymentMode || null,
          paidAt: ledgerEntry?.paidAt || null,
        };
      }),
    }));

    return NextResponse.json({ period: selectedPeriod, properties: result });
  } catch (error) {
    return handleApiError(error);
  }
}
