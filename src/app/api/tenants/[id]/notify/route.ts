import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  rentReminderTemplate,
  maintenanceUpdateTemplate,
  leaseRenewalTemplate,
  paymentReceiptTemplate,
} from "@/lib/email-templates";
import { z } from "zod";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

const notifyTenantSchema = z.object({
  type: z.enum(["rent_reminder", "maintenance_update", "lease_renewal", "payment_receipt", "custom"]),
  // For maintenance updates
  maintenanceRequestId: z.string().optional(),
  oldStatus: z.string().optional(),
  newStatus: z.string().optional(),
  // For lease renewal
  proposedNewEnd: z.string().optional(),
  proposedRent: z.number().optional(),
  // For payment receipt
  ledgerId: z.string().optional(),
  // For custom
  subject: z.string().optional(),
  message: z.string().optional(),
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

  const tenant = await prisma.tenant.findFirst({
    where: { id: tenantId, landlordId: session.user.id },
    include: {
      property: true,
    },
  });

  if (!tenant) {
    return NextResponse.json({ error: "Tenant not found" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = notifyTenantSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const landlordName = session.user.name;
  let emailContent: { subject: string; html: string; text: string } | null = null;
  let smsText = "";

  switch (parsed.data.type) {
    case "rent_reminder": {
      const now = new Date();
      const period = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
      emailContent = rentReminderTemplate({
        tenantName: tenant.name,
        propertyName: tenant.property.name,
        rentAmount: tenant.rentAmount,
        dueDay: tenant.dueDay,
        period,
        landlordName,
      });
      smsText = `Hi ${tenant.name}, your rent of INR ${tenant.rentAmount.toLocaleString("en-IN")} for ${period} is due by the ${tenant.dueDay}th. Please make timely payment. - ${landlordName} via PropStack`;
      break;
    }

    case "maintenance_update": {
      if (!parsed.data.maintenanceRequestId || !parsed.data.newStatus) {
        return NextResponse.json({ error: "maintenanceRequestId and newStatus required" }, { status: 400 });
      }
      const maintenanceReq = await prisma.maintenanceRequest.findFirst({
        where: { id: parsed.data.maintenanceRequestId, tenantId },
      });
      if (!maintenanceReq) {
        return NextResponse.json({ error: "Maintenance request not found" }, { status: 404 });
      }
      emailContent = maintenanceUpdateTemplate({
        tenantName: tenant.name,
        propertyName: tenant.property.name,
        requestTitle: maintenanceReq.title,
        oldStatus: parsed.data.oldStatus || maintenanceReq.status,
        newStatus: parsed.data.newStatus,
        landlordName,
      });
      smsText = `Hi ${tenant.name}, your maintenance request "${maintenanceReq.title}" has been updated to: ${parsed.data.newStatus.replace("_", " ")}. - ${landlordName} via PropStack`;
      break;
    }

    case "lease_renewal": {
      if (!parsed.data.proposedNewEnd || !parsed.data.proposedRent) {
        return NextResponse.json({ error: "proposedNewEnd and proposedRent required for lease renewal" }, { status: 400 });
      }
      emailContent = leaseRenewalTemplate({
        tenantName: tenant.name,
        propertyName: tenant.property.name,
        currentLeaseEnd: tenant.leaseEnd
          ? new Date(tenant.leaseEnd).toLocaleDateString("en-IN")
          : "N/A",
        proposedNewEnd: new Date(parsed.data.proposedNewEnd).toLocaleDateString("en-IN"),
        currentRent: tenant.rentAmount,
        proposedRent: parsed.data.proposedRent,
        landlordName,
      });
      smsText = `Hi ${tenant.name}, your lease renewal proposal for ${tenant.property.name} is ready. New rent: INR ${parsed.data.proposedRent.toLocaleString("en-IN")}/month. Please check your email for details. - ${landlordName} via PropStack`;
      break;
    }

    case "payment_receipt": {
      if (!parsed.data.ledgerId) {
        return NextResponse.json({ error: "ledgerId required for payment receipt" }, { status: 400 });
      }
      const ledger = await prisma.rentLedger.findFirst({
        where: { id: parsed.data.ledgerId, tenantId },
      });
      if (!ledger) {
        return NextResponse.json({ error: "Ledger entry not found" }, { status: 404 });
      }
      const receiptId = `RCP-${ledger.id.slice(-8).toUpperCase()}`;
      emailContent = paymentReceiptTemplate({
        tenantName: tenant.name,
        propertyName: tenant.property.name,
        amount: ledger.paidAmount,
        period: ledger.period,
        paymentMode: ledger.paymentMode || "N/A",
        paymentDate: ledger.paidAt
          ? new Date(ledger.paidAt).toLocaleDateString("en-IN")
          : "N/A",
        receiptId,
        landlordName,
      });
      smsText = `Hi ${tenant.name}, payment receipt #${receiptId} for INR ${ledger.paidAmount.toLocaleString("en-IN")} (${ledger.period}) has been generated. Check your email. - ${landlordName} via PropStack`;
      break;
    }

    case "custom": {
      if (!parsed.data.subject || !parsed.data.message) {
        return NextResponse.json({ error: "subject and message required for custom notification" }, { status: 400 });
      }
      emailContent = {
        subject: parsed.data.subject,
        html: `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
  .header { background: #1a1a2e; color: white; padding: 24px; border-radius: 8px 8px 0 0; text-align: center; }
  .content { background: #f8f9fa; padding: 24px; border: 1px solid #e0e0e0; }
  .footer { text-align: center; padding: 16px; font-size: 12px; color: #888; }
</style></head>
<body>
  <div class="header"><h2 style="margin:0">PropStack</h2></div>
  <div class="content">
    <p>Dear ${tenant.name},</p>
    <p>${parsed.data.message}</p>
    <p>Thank you,<br><strong>${landlordName}</strong></p>
  </div>
  <div class="footer"><p>PropStack Property Management</p></div>
</body></html>`,
        text: `Dear ${tenant.name},\n\n${parsed.data.message}\n\nThank you,\n${landlordName}\n\n--\nPropStack Property Management`,
      };
      smsText = `Hi ${tenant.name}, ${parsed.data.message.slice(0, 120)}${parsed.data.message.length > 120 ? "..." : ""} - ${landlordName} via PropStack`;
      break;
    }
  }

  // Mock send email
  if (tenant.email && emailContent) {
    console.log(`[MOCK EMAIL - SendGrid] To: ${tenant.email}`);
    console.log(`[MOCK EMAIL - SendGrid] Subject: ${emailContent.subject}`);
    console.log(`[MOCK EMAIL - SendGrid] Content length: ${emailContent.html.length} chars`);
  }

  // Mock send SMS
  if (tenant.phone) {
    console.log(`[MOCK SMS - Twilio] To: ${tenant.phone}`);
    console.log(`[MOCK SMS - Twilio] Message: ${smsText}`);
  }

    return NextResponse.json({
      success: true,
      notification: {
        type: parsed.data.type,
        tenantId: tenant.id,
        tenantName: tenant.name,
        emailSent: !!tenant.email,
        smsSent: !!tenant.phone,
        subject: emailContent?.subject || parsed.data.subject || "",
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
