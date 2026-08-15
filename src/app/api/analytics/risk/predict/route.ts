import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { riskAnalysisService } from "@/services/risk-analysis.service";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    if (user.role.name !== "ADMIN" && user.role.name !== "MANAGER") {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const prediction = await riskAnalysisService.predictTenantRisk(user.tenantId);
    return NextResponse.json({ success: true, data: prediction });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to predict risk";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
