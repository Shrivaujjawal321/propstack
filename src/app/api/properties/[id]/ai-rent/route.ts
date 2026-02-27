import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { suggestRentPrice, predictMaintenanceCost } from "@/lib/mock-ai";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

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

    const property = await prisma.property.findFirst({
      where: { id, landlordId: session.user.id },
      include: {
        tenants: { where: { status: "active" } },
        expenses: {
          where: { category: "maintenance" },
          orderBy: { date: "desc" },
        },
      },
    });

    if (!property) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    // Calculate current average rent from active tenants
    const currentAvgRent = property.tenants.length > 0
      ? property.tenants.reduce((sum, t) => sum + t.rentAmount, 0) / property.tenants.length
      : undefined;

    // Get rent suggestion
    const rentSuggestion = suggestRentPrice(
      {
        type: property.type,
        units: property.units,
        address: property.address,
        name: property.name,
      },
      {
        averageRent: currentAvgRent,
        demandLevel: property.tenants.length >= property.units ? "high" : "medium",
      }
    );

    // Get maintenance prediction
    const maintenanceHistory = property.expenses.map((e) => ({
      category: e.category,
      amount: e.amount,
      date: e.date.toISOString(),
    }));

    const maintenancePrediction = predictMaintenanceCost(
      {
        type: property.type,
        units: property.units,
        address: property.address,
        name: property.name,
      },
      maintenanceHistory
    );

    return NextResponse.json({
      property: {
        id: property.id,
        name: property.name,
        type: property.type,
        units: property.units,
        address: property.address,
        currentTenants: property.tenants.length,
        currentAvgRent,
      },
      rentSuggestion,
      maintenancePrediction,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
