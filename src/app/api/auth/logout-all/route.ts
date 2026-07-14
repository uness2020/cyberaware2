import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { authService } from "@/services/auth.service";

export async function POST() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    await authService.logoutAllDevices(user.id);

    const response = NextResponse.json({
      success: true,
      message: "Logged out from all devices",
    });

    response.cookies.delete("access_token");
    response.cookies.delete("refresh_token");

    return response;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to logout";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
