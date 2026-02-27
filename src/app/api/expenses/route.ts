import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

const createExpenseSchema = z.object({
  propertyId: z.string().min(1),
  category: z.enum(["maintenance", "tax", "insurance", "mortgage", "utility", "other"]),
  description: z.string().min(1),
  amount: z.number().positive(),
  date: z.string().min(1),
});

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return unauthorized();
    }

    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category");
    const propertyId = searchParams.get("propertyId");

    const where: Record<string, unknown> = {
      landlordId: session.user.id,
    };

    if (category) where.category = category;
    if (propertyId) where.propertyId = propertyId;

    const expenses = await prisma.expense.findMany({
      where,
      include: {
        property: { select: { id: true, name: true } },
      },
      orderBy: { date: "desc" },
    });

    return NextResponse.json(expenses);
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
    const parsed = createExpenseSchema.safeParse(body);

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

    const expense = await prisma.expense.create({
      data: {
        propertyId: parsed.data.propertyId,
        landlordId: session.user.id,
        category: parsed.data.category,
        description: parsed.data.description,
        amount: parsed.data.amount,
        date: new Date(parsed.data.date),
      },
      include: {
        property: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json(expense, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
