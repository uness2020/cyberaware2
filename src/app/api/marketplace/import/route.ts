import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { marketplaceService } from "@/services/marketplace.service";

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    if (user.role.name !== "ADMIN") {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const packageId = typeof body?.packageId === "string" ? body.packageId.trim() : "";
    if (!packageId) {
      return NextResponse.json({ success: false, error: "packageId is required" }, { status: 400 });
    }

    const result = await marketplaceService.importPackage(user.tenantId, packageId);
    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to import package";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
