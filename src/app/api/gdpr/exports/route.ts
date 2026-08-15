import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { gdprService } from "@/services/gdpr.service";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const exports = await gdprService.getExports(user.id);
    return NextResponse.json({ success: true, data: exports });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch data exports";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const exportRequest = await gdprService.requestExport(user.id);
    return NextResponse.json({ success: true, data: exportRequest });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create data export";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}
