import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { requireAnyPermission } from "@/lib/permissions";
import { courseVersionService } from "@/services/course-version.service";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    const perm = await requireAnyPermission(user, ["courses:read"]);
    if (!perm.allowed) return NextResponse.json({ success: false, error: perm.error }, { status: 403 });

    const { id } = await params;
    const versions = await courseVersionService.getVersions(id);

    return NextResponse.json({ success: true, data: versions });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Failed" }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    const perm = await requireAnyPermission(user, ["courses:write"]);
    if (!perm.allowed) return NextResponse.json({ success: false, error: perm.error }, { status: 403 });

    const { id } = await params;
    const body = await request.json();
    const { changeLog } = body;

    if (!changeLog) {
      return NextResponse.json({ success: false, error: "changeLog is required" }, { status: 400 });
    }

    const version = await courseVersionService.createVersion(id, user.id, changeLog);

    return NextResponse.json({ success: true, data: version }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Failed" }, { status: 500 });
  }
}
