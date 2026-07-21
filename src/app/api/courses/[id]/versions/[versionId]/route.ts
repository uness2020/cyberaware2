import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { requireAnyPermission } from "@/lib/permissions";
import { courseVersionService } from "@/services/course-version.service";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; versionId: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    const perm = await requireAnyPermission(user, ["courses:write"]);
    if (!perm.allowed) return NextResponse.json({ success: false, error: perm.error }, { status: 403 });

    const { id, versionId } = await params;
    await courseVersionService.rollbackToVersion(id, versionId);

    return NextResponse.json({ success: true, message: "Rolled back successfully" });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Failed" }, { status: 500 });
  }
}
