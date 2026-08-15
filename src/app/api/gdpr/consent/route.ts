import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { gdprService } from "@/services/gdpr.service";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const consent = await gdprService.getConsent(user.id);
    return NextResponse.json({ success: true, data: consent });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch consent status";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const ipAddress = request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || undefined;
    const userAgent = request.headers.get("user-agent") || undefined;

    const result = await gdprService.recordConsent(user.id, {
      granted: body.granted !== false,
      ip: ipAddress,
      userAgent,
    });

    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to record consent";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}
