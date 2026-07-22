import { NextRequest, NextResponse } from "next/server";
import { teamService } from "@/services/team.service";
import { getCurrentUser } from "@/lib/auth";
import { requirePermission } from "@/lib/permissions";

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const pageSize = parseInt(searchParams.get("pageSize") || "10");
    const search = searchParams.get("search") || undefined;

    let managerId: string | undefined;
    if (user.role.name === "MANAGER") {
      managerId = user.id;
    }

    const result = await teamService.list({ page, pageSize, search, managerId, tenantId: user.tenantId });

    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch teams";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const perm = await requirePermission(user, "teams:write");
    if (!perm.allowed) {
      return NextResponse.json({ success: false, error: perm.error }, { status: 403 });
    }

    const body = await request.json();
    const { name, description, department, managerId, trainingLevel } = body;

    if (!name || !managerId) {
      return NextResponse.json(
        { success: false, error: "Name and manager are required" },
        { status: 400 }
      );
    }

    const team = await teamService.create({
      name,
      description,
      department,
      trainingLevel: trainingLevel || "BEGINNER",
      managerId,
      tenantId: user.tenantId,
    });

    return NextResponse.json({ success: true, data: team }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create team";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}
