import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { billingService } from "@/services/billing.service";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const status = await billingService.getStatus(user.tenantId);
    return NextResponse.json({ success: true, data: status });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch billing status";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
