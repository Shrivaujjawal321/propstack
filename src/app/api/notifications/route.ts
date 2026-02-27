import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { z } from "zod";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

// In-memory notification store (in production, use a database table)
interface Notification {
  id: string;
  landlordId: string;
  tenantId: string | null;
  tenantName: string | null;
  type: "rent_reminder" | "maintenance_update" | "lease_renewal" | "payment_receipt" | "general";
  title: string;
  message: string;
  channel: "email" | "sms" | "in_app" | "all";
  status: "sent" | "pending" | "failed";
  createdAt: string;
}

// Global in-memory store for notifications
const notifications: Notification[] = [];

const createNotificationSchema = z.object({
  tenantId: z.string().optional(),
  tenantName: z.string().optional(),
  type: z.enum(["rent_reminder", "maintenance_update", "lease_renewal", "payment_receipt", "general"]),
  title: z.string().min(1, "Title is required"),
  message: z.string().min(1, "Message is required"),
  channel: z.enum(["email", "sms", "in_app", "all"]).default("all"),
});

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return unauthorized();
    }

    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type");
    const limit = parseInt(searchParams.get("limit") || "50");

    let filtered = notifications.filter((n) => n.landlordId === session.user.id);

    if (type) {
      filtered = filtered.filter((n) => n.type === type);
    }

    // Sort by newest first and limit
    filtered = filtered
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, limit);

    return NextResponse.json({
      notifications: filtered,
      total: filtered.length,
    });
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
    const parsed = createNotificationSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const notification: Notification = {
      id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      landlordId: session.user.id,
      tenantId: parsed.data.tenantId || null,
      tenantName: parsed.data.tenantName || null,
      type: parsed.data.type,
      title: parsed.data.title,
      message: parsed.data.message,
      channel: parsed.data.channel,
      status: "sent",
      createdAt: new Date().toISOString(),
    };

    // Mock sending
    if (parsed.data.channel === "email" || parsed.data.channel === "all") {
      console.log(`[MOCK EMAIL] Notification "${notification.title}" sent to ${notification.tenantName || "all tenants"}`);
    }
    if (parsed.data.channel === "sms" || parsed.data.channel === "all") {
      console.log(`[MOCK SMS] Notification "${notification.title}" sent to ${notification.tenantName || "all tenants"}`);
    }

    notifications.push(notification);

    return NextResponse.json(notification, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
