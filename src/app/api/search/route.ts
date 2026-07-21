import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { searchService } from "@/services/search.service";

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q") || "";
    const types = searchParams.get("types")?.split(",") || undefined;
    if (!q) return NextResponse.json({ success: true, data: [] });
    const results = await searchService.globalSearch(user.tenantId, q, { types });
    return NextResponse.json({ success: true, data: results });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Failed" }, { status: 500 });
  }
}
