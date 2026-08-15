import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { marketplaceService } from "@/services/marketplace.service";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    if (user.role.name !== "ADMIN" && user.role.name !== "MANAGER") {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const catalog = await marketplaceService.getCatalog();
    return NextResponse.json({ success: true, data: catalog });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch marketplace catalog";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
