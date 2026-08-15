import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { gdprService } from "@/services/gdpr.service";

export async function POST() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await gdprService.eraseAccount(user.id);

    const response = NextResponse.json({
      success: true,
      data: { message: "Account erased. You will be logged out." },
    });
    response.cookies.delete("access_token");
    response.cookies.delete("refresh_token");

    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to erase account";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}
