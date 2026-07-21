import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { securityService } from "@/services/security.service";
import { requireAnyPermission } from "@/lib/permissions";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    const perm = await requireAnyPermission(user, ["settings:read"]);
    if (!perm.allowed) return NextResponse.json({ success: false, error: perm.error }, { status: 403 });
    const overview = await securityService.getSecurityOverview(user.tenantId);
    return NextResponse.json({ success: true, data: overview });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Failed" }, { status: 500 });
  }
}
