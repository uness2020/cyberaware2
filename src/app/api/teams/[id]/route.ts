import { NextRequest, NextResponse } from "next/server";
import { teamService } from "@/services/team.service";
import { getCurrentUser } from "@/lib/auth";
import { requirePermission } from "@/lib/permissions";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const team = await teamService.getById(id);

    return NextResponse.json({ success: true, data: team });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch team";
    return NextResponse.json({ success: false, error: message }, { status: 404 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const perm = await requirePermission(user, "teams:write");
    if (!perm.allowed) {
      return NextResponse.json({ success: false, error: perm.error }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();

    const team = await teamService.update(id, body);

    return NextResponse.json({ success: true, data: team });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update team";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const perm = await requirePermission(user, "teams:delete");
    if (!perm.allowed) {
      return NextResponse.json({ success: false, error: perm.error }, { status: 403 });
    }

    const { id } = await params;
    await teamService.delete(id);

    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to delete team";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
