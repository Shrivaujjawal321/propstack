// Email templates for PropStack notifications
// In production, these would be sent via SendGrid/Resend/AWS SES

interface RentReminderData {
  tenantName: string;
  propertyName: string;
  rentAmount: number;
  dueDay: number;
  period: string;
  landlordName: string;
}

interface MaintenanceUpdateData {
  tenantName: string;
  propertyName: string;
  requestTitle: string;
  oldStatus: string;
  newStatus: string;
  landlordName: string;
}

interface LeaseRenewalData {
  tenantName: string;
  propertyName: string;
  currentLeaseEnd: string;
  proposedNewEnd: string;
  currentRent: number;
  proposedRent: number;
  landlordName: string;
}

interface PaymentReceiptData {
  tenantName: string;
  propertyName: string;
  amount: number;
  period: string;
  paymentMode: string;
  paymentDate: string;
  receiptId: string;
  landlordName: string;
}

export function rentReminderTemplate(data: RentReminderData): {
  subject: string;
  html: string;
  text: string;
} {
  return {
    subject: `Rent Reminder - ${data.period} | ${data.propertyName}`,
    html: `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
  .header { background: #1a1a2e; color: white; padding: 24px; border-radius: 8px 8px 0 0; text-align: center; }
  .content { background: #f8f9fa; padding: 24px; border: 1px solid #e0e0e0; }
  .amount { font-size: 28px; font-weight: bold; color: #1a1a2e; text-align: center; margin: 16px 0; }
  .details { background: white; border-radius: 8px; padding: 16px; margin: 16px 0; }
  .details table { width: 100%; border-collapse: collapse; }
  .details td { padding: 8px 0; border-bottom: 1px solid #f0f0f0; }
  .details td:last-child { text-align: right; font-weight: 500; }
  .footer { text-align: center; padding: 16px; font-size: 12px; color: #888; }
  .cta { display: inline-block; background: #1a1a2e; color: white; padding: 12px 32px; border-radius: 6px; text-decoration: none; margin: 16px 0; }
</style></head>
<body>
  <div class="header">
    <h2 style="margin:0">PropStack</h2>
    <p style="margin:4px 0 0 0;opacity:0.8">Rent Reminder</p>
  </div>
  <div class="content">
    <p>Dear ${data.tenantName},</p>
    <p>This is a friendly reminder that your rent payment for <strong>${data.period}</strong> is due.</p>
    <div class="amount">INR ${data.rentAmount.toLocaleString("en-IN")}</div>
    <div class="details">
      <table>
        <tr><td>Property</td><td>${data.propertyName}</td></tr>
        <tr><td>Period</td><td>${data.period}</td></tr>
        <tr><td>Due Date</td><td>${data.dueDay}th of the month</td></tr>
        <tr><td>Amount</td><td>INR ${data.rentAmount.toLocaleString("en-IN")}</td></tr>
      </table>
    </div>
    <p>Please ensure timely payment to avoid any late fees. If you have already made the payment, please disregard this reminder.</p>
    <p>Thank you,<br><strong>${data.landlordName}</strong></p>
  </div>
  <div class="footer">
    <p>This is an automated notification from PropStack Property Management.</p>
  </div>
</body>
</html>`,
    text: `Rent Reminder - ${data.period}

Dear ${data.tenantName},

This is a friendly reminder that your rent payment for ${data.period} is due.

Property: ${data.propertyName}
Amount: INR ${data.rentAmount.toLocaleString("en-IN")}
Due Date: ${data.dueDay}th of the month

Please ensure timely payment to avoid any late fees.

Thank you,
${data.landlordName}

--
PropStack Property Management`,
  };
}

export function maintenanceUpdateTemplate(data: MaintenanceUpdateData): {
  subject: string;
  html: string;
  text: string;
} {
  const statusLabel: Record<string, string> = {
    open: "Open",
    in_progress: "In Progress",
    resolved: "Resolved",
    closed: "Closed",
  };

  const statusColor: Record<string, string> = {
    open: "#ef4444",
    in_progress: "#f59e0b",
    resolved: "#22c55e",
    closed: "#6b7280",
  };

  return {
    subject: `Maintenance Update: ${data.requestTitle} - ${statusLabel[data.newStatus] || data.newStatus}`,
    html: `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
  .header { background: #1a1a2e; color: white; padding: 24px; border-radius: 8px 8px 0 0; text-align: center; }
  .content { background: #f8f9fa; padding: 24px; border: 1px solid #e0e0e0; }
  .status-badge { display: inline-block; padding: 4px 12px; border-radius: 16px; font-size: 14px; font-weight: 600; color: white; }
  .details { background: white; border-radius: 8px; padding: 16px; margin: 16px 0; }
  .footer { text-align: center; padding: 16px; font-size: 12px; color: #888; }
</style></head>
<body>
  <div class="header">
    <h2 style="margin:0">PropStack</h2>
    <p style="margin:4px 0 0 0;opacity:0.8">Maintenance Update</p>
  </div>
  <div class="content">
    <p>Dear ${data.tenantName},</p>
    <p>There is an update on your maintenance request:</p>
    <div class="details">
      <h3 style="margin-top:0">${data.requestTitle}</h3>
      <p><strong>Property:</strong> ${data.propertyName}</p>
      <p><strong>Previous Status:</strong> ${statusLabel[data.oldStatus] || data.oldStatus}</p>
      <p><strong>New Status:</strong> <span class="status-badge" style="background:${statusColor[data.newStatus] || '#6b7280'}">${statusLabel[data.newStatus] || data.newStatus}</span></p>
    </div>
    ${data.newStatus === "resolved" ? "<p>Your maintenance request has been resolved. If the issue persists, please submit a new request.</p>" : ""}
    ${data.newStatus === "in_progress" ? "<p>Our team is working on your request. We will update you once it is resolved.</p>" : ""}
    <p>Thank you,<br><strong>${data.landlordName}</strong></p>
  </div>
  <div class="footer">
    <p>This is an automated notification from PropStack Property Management.</p>
  </div>
</body>
</html>`,
    text: `Maintenance Update: ${data.requestTitle}

Dear ${data.tenantName},

There is an update on your maintenance request.

Request: ${data.requestTitle}
Property: ${data.propertyName}
Previous Status: ${statusLabel[data.oldStatus] || data.oldStatus}
New Status: ${statusLabel[data.newStatus] || data.newStatus}

Thank you,
${data.landlordName}

--
PropStack Property Management`,
  };
}

export function leaseRenewalTemplate(data: LeaseRenewalData): {
  subject: string;
  html: string;
  text: string;
} {
  const rentChange = data.proposedRent - data.currentRent;
  const rentChangePct = ((rentChange / data.currentRent) * 100).toFixed(1);

  return {
    subject: `Lease Renewal Proposal - ${data.propertyName}`,
    html: `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
  .header { background: #1a1a2e; color: white; padding: 24px; border-radius: 8px 8px 0 0; text-align: center; }
  .content { background: #f8f9fa; padding: 24px; border: 1px solid #e0e0e0; }
  .details { background: white; border-radius: 8px; padding: 16px; margin: 16px 0; }
  .details table { width: 100%; border-collapse: collapse; }
  .details td { padding: 8px 0; border-bottom: 1px solid #f0f0f0; }
  .details td:last-child { text-align: right; font-weight: 500; }
  .highlight { background: #e0f2fe; padding: 12px; border-radius: 6px; border-left: 4px solid #0284c7; margin: 16px 0; }
  .footer { text-align: center; padding: 16px; font-size: 12px; color: #888; }
</style></head>
<body>
  <div class="header">
    <h2 style="margin:0">PropStack</h2>
    <p style="margin:4px 0 0 0;opacity:0.8">Lease Renewal</p>
  </div>
  <div class="content">
    <p>Dear ${data.tenantName},</p>
    <p>Your current lease for <strong>${data.propertyName}</strong> is approaching its end date. We would like to offer you a lease renewal with the following terms:</p>
    <div class="details">
      <table>
        <tr><td>Property</td><td>${data.propertyName}</td></tr>
        <tr><td>Current Lease End</td><td>${data.currentLeaseEnd}</td></tr>
        <tr><td>Proposed New End</td><td>${data.proposedNewEnd}</td></tr>
        <tr><td>Current Rent</td><td>INR ${data.currentRent.toLocaleString("en-IN")}/month</td></tr>
        <tr><td>Proposed Rent</td><td>INR ${data.proposedRent.toLocaleString("en-IN")}/month</td></tr>
      </table>
    </div>
    ${rentChange > 0
      ? `<div class="highlight"><strong>Note:</strong> The proposed rent reflects a ${rentChangePct}% increase (INR ${rentChange.toLocaleString("en-IN")}/month) based on market conditions.</div>`
      : `<div class="highlight"><strong>Note:</strong> The rent remains unchanged for the renewal period.</div>`
    }
    <p>Please respond within 15 days to confirm your acceptance or discuss alternate terms.</p>
    <p>Thank you for being a valued tenant,<br><strong>${data.landlordName}</strong></p>
  </div>
  <div class="footer">
    <p>This is an automated notification from PropStack Property Management.</p>
  </div>
</body>
</html>`,
    text: `Lease Renewal Proposal - ${data.propertyName}

Dear ${data.tenantName},

Your current lease is approaching its end date. Here is our renewal proposal:

Property: ${data.propertyName}
Current Lease End: ${data.currentLeaseEnd}
Proposed New End: ${data.proposedNewEnd}
Current Rent: INR ${data.currentRent.toLocaleString("en-IN")}/month
Proposed Rent: INR ${data.proposedRent.toLocaleString("en-IN")}/month

${rentChange > 0 ? `The proposed rent reflects a ${rentChangePct}% increase.` : "The rent remains unchanged."}

Please respond within 15 days.

Thank you,
${data.landlordName}

--
PropStack Property Management`,
  };
}

export function paymentReceiptTemplate(data: PaymentReceiptData): {
  subject: string;
  html: string;
  text: string;
} {
  return {
    subject: `Payment Receipt #${data.receiptId} - ${data.period} | ${data.propertyName}`,
    html: `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
  .header { background: #1a1a2e; color: white; padding: 24px; border-radius: 8px 8px 0 0; text-align: center; }
  .content { background: #f8f9fa; padding: 24px; border: 1px solid #e0e0e0; }
  .amount { font-size: 32px; font-weight: bold; color: #22c55e; text-align: center; margin: 16px 0; }
  .receipt-box { background: white; border-radius: 8px; padding: 20px; margin: 16px 0; border: 2px dashed #e0e0e0; }
  .receipt-box table { width: 100%; border-collapse: collapse; }
  .receipt-box td { padding: 10px 0; border-bottom: 1px solid #f0f0f0; }
  .receipt-box td:last-child { text-align: right; font-weight: 500; }
  .success-badge { display: inline-block; background: #dcfce7; color: #16a34a; padding: 4px 16px; border-radius: 16px; font-weight: 600; }
  .footer { text-align: center; padding: 16px; font-size: 12px; color: #888; }
</style></head>
<body>
  <div class="header">
    <h2 style="margin:0">PropStack</h2>
    <p style="margin:4px 0 0 0;opacity:0.8">Payment Receipt</p>
  </div>
  <div class="content">
    <p style="text-align:center"><span class="success-badge">Payment Received</span></p>
    <div class="amount">INR ${data.amount.toLocaleString("en-IN")}</div>
    <div class="receipt-box">
      <table>
        <tr><td>Receipt No.</td><td>#${data.receiptId}</td></tr>
        <tr><td>Tenant</td><td>${data.tenantName}</td></tr>
        <tr><td>Property</td><td>${data.propertyName}</td></tr>
        <tr><td>Period</td><td>${data.period}</td></tr>
        <tr><td>Amount</td><td>INR ${data.amount.toLocaleString("en-IN")}</td></tr>
        <tr><td>Payment Mode</td><td>${data.paymentMode.toUpperCase()}</td></tr>
        <tr><td>Payment Date</td><td>${data.paymentDate}</td></tr>
      </table>
    </div>
    <p style="font-size:13px;color:#666">This receipt is auto-generated and is valid without a signature. Please retain it for your records.</p>
    <p>Thank you,<br><strong>${data.landlordName}</strong></p>
  </div>
  <div class="footer">
    <p>This is an automated receipt from PropStack Property Management.</p>
  </div>
</body>
</html>`,
    text: `Payment Receipt #${data.receiptId}

Payment Received: INR ${data.amount.toLocaleString("en-IN")}

Receipt No: #${data.receiptId}
Tenant: ${data.tenantName}
Property: ${data.propertyName}
Period: ${data.period}
Amount: INR ${data.amount.toLocaleString("en-IN")}
Payment Mode: ${data.paymentMode.toUpperCase()}
Payment Date: ${data.paymentDate}

This receipt is auto-generated.

Thank you,
${data.landlordName}

--
PropStack Property Management`,
  };
}
