import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { requirePermission } from "@/lib/permissions";
import { apiKeyService } from "@/services/api-key.service";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

    const keys = await apiKeyService.list(user.tenantId);
    return NextResponse.json({ success: true, data: keys });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Failed to list keys" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

    const perm = await requirePermission(user, "settings:write");
    if (!perm.allowed) return NextResponse.json({ success: false, error: perm.error }, { status: 403 });

    const body = await request.json();
    if (!body.name) return NextResponse.json({ success: false, error: "Name is required" }, { status: 400 });

    const result = await apiKeyService.create(user.tenantId, body.name, body.scopes);
    return NextResponse.json({ success: true, data: result }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Failed to create key" }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

    const perm = await requirePermission(user, "settings:write");
    if (!perm.allowed) return NextResponse.json({ success: false, error: perm.error }, { status: 403 });

    const body = await request.json();
    if (!body.id) return NextResponse.json({ success: false, error: "Key id required" }, { status: 400 });

    await apiKeyService.revoke(body.id, user.tenantId);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Failed to revoke key" }, { status: 400 });
  }
}
