import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ tenantId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return unauthorized();
    }

    const { tenantId } = await params;

    const tenant = await prisma.tenant.findFirst({
      where: { id: tenantId, landlordId: session.user.id },
    });

    if (!tenant) {
      return NextResponse.json({ error: "Tenant not found" }, { status: 404 });
    }

    // Mock SMS reminder
    console.log(`[MOCK SMS - Twilio] Sending rent reminder to ${tenant.name} at ${tenant.phone}`);
    console.log(`Message: "Hi ${tenant.name}, this is a friendly reminder that your rent of INR ${tenant.rentAmount} is due. Please make the payment at your earliest convenience. - PropStack"`);

    // Mock Email reminder
    if (tenant.email) {
      console.log(`[MOCK EMAIL - SendGrid] Sending rent reminder email to ${tenant.email}`);
    }

    return NextResponse.json({
      success: true,
      message: `Reminder sent to ${tenant.name}`,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
