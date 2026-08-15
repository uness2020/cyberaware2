import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { billingService } from "@/services/billing.service";
import { isStripeConfigured } from "@/lib/stripe";

export async function POST() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    if (user.role.name !== "ADMIN") {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }
    if (!isStripeConfigured()) {
      return NextResponse.json({ success: false, error: "Stripe billing is not configured" }, { status: 400 });
    }

    const url = await billingService.createPortalSession(
      user.tenantId,
      process.env.NEXT_PUBLIC_APP_URL + "/dashboard/settings"
    );
    return NextResponse.json({ success: true, data: { url } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to open billing portal";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
