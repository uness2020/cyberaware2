import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { requireAnyPermission } from "@/lib/permissions";
import { scheduledNotificationService } from "@/services/scheduled-notification.service";

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    const perm = await requireAnyPermission(user, ["settings:write"]);
    if (!perm.allowed) return NextResponse.json({ success: false, error: perm.error }, { status: 403 });

    const url = new URL(request.url);
    const page = parseInt(url.searchParams.get("page") || "1");
    const data = await scheduledNotificationService.getAll(user.tenantId, page);

    return NextResponse.json({ success: true, data });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Failed" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    const perm = await requireAnyPermission(user, ["settings:write"]);
    if (!perm.allowed) return NextResponse.json({ success: false, error: perm.error }, { status: 403 });

    const body = await request.json();
    const { title, message, type, channel, scheduledAt, recurring, cronExpr, metadata } = body;

    if (!title || !message || !scheduledAt) {
      return NextResponse.json({ success: false, error: "title, message, and scheduledAt are required" }, { status: 400 });
    }

    const notif = await scheduledNotificationService.create({
      title,
      message,
      type,
      channel,
      scheduledAt: new Date(scheduledAt),
      recurring,
      cronExpr,
      metadata,
      tenantId: user.tenantId,
    });

    return NextResponse.json({ success: true, data: notif }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Failed" }, { status: 500 });
  }
}
