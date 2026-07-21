import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { securityService } from "@/services/security.service";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    const [loginHistory, deviceSessions] = await Promise.all([
      securityService.getLoginHistory(user.id, 30),
      securityService.getDeviceSessions(user.id),
    ]);
    return NextResponse.json({ success: true, data: { loginHistory, deviceSessions } });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Failed" }, { status: 500 });
  }
}
