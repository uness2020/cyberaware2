import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { billingService } from "@/services/billing.service";
import { isStripeConfigured, getPriceId } from "@/lib/stripe";

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    if (user.role.name !== "ADMIN") {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }
    if (!isStripeConfigured() || !getPriceId()) {
      return NextResponse.json({ success: false, error: "Stripe billing is not configured" }, { status: 400 });
    }

    const url = await billingService.createCheckoutSession(
      user.tenantId,
      process.env.NEXT_PUBLIC_APP_URL + "/dashboard/settings?billing=success"
    );
    return NextResponse.json({ success: true, data: { url } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to start checkout";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
