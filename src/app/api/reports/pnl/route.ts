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
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    const landlordId = session.user.id;

    const properties = await prisma.property.findMany({
      where: { landlordId },
      select: { id: true, name: true },
    });

    const rentLedger = await prisma.rentLedger.findMany({
      where: {
        property: { landlordId },
        ...(startDate && endDate
          ? {
              period: {
                gte: startDate.slice(0, 7),
                lte: endDate.slice(0, 7),
              },
            }
          : {}),
      },
    });

    const expenses = await prisma.expense.findMany({
      where: {
        landlordId,
        ...(startDate && endDate
          ? {
              date: {
                gte: new Date(startDate),
                lte: new Date(endDate),
              },
            }
          : {}),
      },
    });

    // Get all unique periods
    const periods = [...new Set(rentLedger.map((r) => r.period))].sort();

    // Build P&L per property per period
    const pnlData = properties.map((property) => {
      const periodData = periods.map((period) => {
        const propRent = rentLedger.filter(
          (r) => r.propertyId === property.id && r.period === period
        );
        const propExpenses = expenses.filter((e) => {
          const expPeriod = `${new Date(e.date).getFullYear()}-${String(
            new Date(e.date).getMonth() + 1
          ).padStart(2, "0")}`;
          return e.propertyId === property.id && expPeriod === period;
        });

        const income = propRent.reduce((s, r) => s + r.paidAmount, 0);
        const expense = propExpenses.reduce((s, e) => s + e.amount, 0);

        return {
          period,
          income,
          expense,
          net: income - expense,
        };
      });

      const totalIncome = periodData.reduce((s, p) => s + p.income, 0);
      const totalExpense = periodData.reduce((s, p) => s + p.expense, 0);

      return {
        propertyId: property.id,
        propertyName: property.name,
        periods: periodData,
        totalIncome,
        totalExpense,
        totalNet: totalIncome - totalExpense,
      };
    });

    return NextResponse.json({ periods, properties: pnlData });
  } catch (error) {
    return handleApiError(error);
  }
}
