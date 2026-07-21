import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { adaptiveService } from "@/services/adaptive.service";
import { requireAnyPermission } from "@/lib/permissions";

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    const { searchParams } = new URL(request.url);
    const difficulty = searchParams.get("difficulty") || undefined;
    const paths = await adaptiveService.getLearningPaths(user.tenantId, difficulty);
    return NextResponse.json({ success: true, data: paths });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Failed" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    const perm = await requireAnyPermission(user, ["courses:write"]);
    if (!perm.allowed) return NextResponse.json({ success: false, error: perm.error }, { status: 403 });
    const body = await request.json();
    const path = await adaptiveService.createPath(user.tenantId, body);
    return NextResponse.json({ success: true, data: path }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Failed" }, { status: 400 });
  }
}
