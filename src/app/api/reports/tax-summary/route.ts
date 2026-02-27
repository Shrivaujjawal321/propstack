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
    const year = searchParams.get("year") || String(new Date().getFullYear());

    const landlordId = session.user.id;

    // Rent income for the year
    const rentLedger = await prisma.rentLedger.findMany({
      where: {
        property: { landlordId },
        period: { startsWith: year },
      },
    });

    // Expenses for the year
    const expenses = await prisma.expense.findMany({
      where: {
        landlordId,
        date: {
          gte: new Date(`${year}-01-01`),
          lte: new Date(`${year}-12-31`),
        },
      },
    });

    const totalIncome = rentLedger.reduce((s, r) => s + r.paidAmount, 0);
    const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);

    // Deductible categories
    const deductibleCategories = ["maintenance", "tax", "insurance", "mortgage", "utility"];
    const deductibleExpenses = expenses
      .filter((e) => deductibleCategories.includes(e.category))
      .reduce((s, e) => s + e.amount, 0);

    // Expense breakdown by category
    const expenseByCategory: Record<string, number> = {};
    expenses.forEach((e) => {
      expenseByCategory[e.category] = (expenseByCategory[e.category] || 0) + e.amount;
    });

    return NextResponse.json({
      year,
      totalIncome,
      totalExpenses,
      deductibleExpenses,
      netTaxable: totalIncome - deductibleExpenses,
      expenseByCategory,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
