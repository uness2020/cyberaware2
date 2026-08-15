import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { webhookService } from "@/services/webhook.service";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const deliveries = await webhookService.getDeliveries(user.tenantId);
    return NextResponse.json({ success: true, data: deliveries });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch webhook deliveries";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
