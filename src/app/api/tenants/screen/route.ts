import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { screenTenant } from "@/lib/mock-ai";
import { z } from "zod";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

const screenTenantSchema = z.object({
  name: z.string().min(1, "Name is required"),
  phone: z.string().min(1, "Phone is required"),
  email: z.string().email().optional().or(z.literal("")),
  monthlyIncome: z.number().positive().optional(),
  employmentType: z.string().optional(),
  previousLandlordReference: z.string().optional(),
  creditScore: z.number().int().min(300).max(900).optional(),
  requestedRent: z.number().positive("Requested rent is required"),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return unauthorized();
    }

    const body = await req.json();
    const parsed = screenTenantSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const result = screenTenant({
      name: parsed.data.name,
      phone: parsed.data.phone,
      email: parsed.data.email || undefined,
      monthlyIncome: parsed.data.monthlyIncome,
      employmentType: parsed.data.employmentType,
      previousLandlordReference: parsed.data.previousLandlordReference,
      creditScore: parsed.data.creditScore,
      requestedRent: parsed.data.requestedRent,
    });

    console.log(`[MOCK AI] Tenant screening completed for ${parsed.data.name}: Score ${result.score}/100 - ${result.rating}`);

    return NextResponse.json({
      applicant: parsed.data.name,
      ...result,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
