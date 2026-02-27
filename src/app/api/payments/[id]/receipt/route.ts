import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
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

    const ledgerEntry = await prisma.rentLedger.findFirst({
    where: {
      id,
      property: { landlordId: session.user.id },
    },
    include: {
      tenant: true,
      property: true,
    },
  });

  if (!ledgerEntry) {
    return NextResponse.json({ error: "Payment not found" }, { status: 404 });
  }

  if (ledgerEntry.paidAmount <= 0) {
    return NextResponse.json({ error: "No payment recorded for this entry" }, { status: 400 });
  }

  const receiptId = `RCP-${ledgerEntry.id.slice(-8).toUpperCase()}`;
  const paymentDate = ledgerEntry.paidAt
    ? new Date(ledgerEntry.paidAt).toLocaleDateString("en-IN", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "N/A";

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Rent Receipt - ${receiptId}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; background: #f5f5f5; padding: 40px; }
    .receipt { max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.1); }
    .header { background: #1a1a2e; color: white; padding: 32px; text-align: center; }
    .header h1 { font-size: 24px; margin-bottom: 4px; }
    .header p { opacity: 0.8; font-size: 14px; }
    .badge { display: inline-block; background: #22c55e; color: white; padding: 6px 20px; border-radius: 20px; font-size: 14px; font-weight: 600; margin-top: 12px; }
    .amount-section { text-align: center; padding: 32px; border-bottom: 1px solid #e5e7eb; }
    .amount { font-size: 40px; font-weight: 700; color: #1a1a2e; }
    .amount-label { font-size: 14px; color: #6b7280; margin-top: 4px; }
    .details { padding: 24px 32px; }
    .details table { width: 100%; border-collapse: collapse; }
    .details td { padding: 12px 0; border-bottom: 1px solid #f3f4f6; font-size: 14px; }
    .details td:first-child { color: #6b7280; }
    .details td:last-child { text-align: right; font-weight: 500; color: #1f2937; }
    .details tr:last-child td { border-bottom: none; }
    .footer { padding: 20px 32px; background: #f9fafb; text-align: center; font-size: 12px; color: #9ca3af; border-top: 1px solid #e5e7eb; }
    .stamp { display: inline-block; border: 3px solid #22c55e; color: #22c55e; padding: 8px 24px; border-radius: 8px; font-weight: 700; font-size: 18px; transform: rotate(-5deg); margin: 16px 0; opacity: 0.8; }
    @media print {
      body { background: white; padding: 0; }
      .receipt { box-shadow: none; border: 1px solid #e5e7eb; }
    }
  </style>
</head>
<body>
  <div class="receipt">
    <div class="header">
      <h1>PropStack</h1>
      <p>Property Management</p>
      <div class="badge">${ledgerEntry.status === "paid" ? "PAID IN FULL" : "PARTIAL PAYMENT"}</div>
    </div>

    <div class="amount-section">
      <div class="amount-label">Amount Received</div>
      <div class="amount">INR ${ledgerEntry.paidAmount.toLocaleString("en-IN")}</div>
      ${ledgerEntry.status !== "paid" ? `<div class="amount-label" style="color:#f59e0b">Balance due: INR ${(ledgerEntry.expectedAmount - ledgerEntry.paidAmount).toLocaleString("en-IN")}</div>` : ""}
    </div>

    <div class="details">
      <table>
        <tr>
          <td>Receipt Number</td>
          <td>${receiptId}</td>
        </tr>
        <tr>
          <td>Tenant Name</td>
          <td>${ledgerEntry.tenant.name}</td>
        </tr>
        <tr>
          <td>Property</td>
          <td>${ledgerEntry.property.name}</td>
        </tr>
        <tr>
          <td>Address</td>
          <td>${ledgerEntry.property.address}</td>
        </tr>
        <tr>
          <td>Rent Period</td>
          <td>${ledgerEntry.period}</td>
        </tr>
        <tr>
          <td>Expected Amount</td>
          <td>INR ${ledgerEntry.expectedAmount.toLocaleString("en-IN")}</td>
        </tr>
        <tr>
          <td>Amount Paid</td>
          <td>INR ${ledgerEntry.paidAmount.toLocaleString("en-IN")}</td>
        </tr>
        <tr>
          <td>Payment Mode</td>
          <td>${(ledgerEntry.paymentMode || "N/A").toUpperCase()}</td>
        </tr>
        <tr>
          <td>Payment Date</td>
          <td>${paymentDate}</td>
        </tr>
        ${ledgerEntry.notes ? `<tr><td>Notes</td><td>${ledgerEntry.notes}</td></tr>` : ""}
      </table>

      <div style="text-align:center;margin-top:24px">
        <div class="stamp">${ledgerEntry.status === "paid" ? "PAID" : "RECEIVED"}</div>
      </div>
    </div>

    <div class="footer">
      <p>This is a computer-generated receipt and is valid without signature.</p>
      <p>Landlord: ${session.user.name} | Generated by PropStack</p>
      <p>Generated on: ${new Date().toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" })}</p>
    </div>
  </div>
</body>
</html>`;

    return new NextResponse(html, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
