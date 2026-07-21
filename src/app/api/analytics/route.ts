import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { analyticsService } from "@/services/analytics.service";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    const isAdmin = user.role.name === "ADMIN";
    const isManager = user.role.name === "MANAGER";
    let data;
    if (isAdmin) {
      data = await analyticsService.getAdminStats(user.tenantId);
    } else if (isManager) {
      data = await analyticsService.getManagerStats(user.id, user.tenantId);
    } else {
      return NextResponse.json({ success: false, error: "Insufficient permissions" }, { status: 403 });
    }
    return NextResponse.json({ success: true, data });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Failed" }, { status: 500 });
  }
}
