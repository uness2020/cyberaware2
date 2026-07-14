import { NextRequest, NextResponse } from "next/server";
import { authService } from "@/services/auth.service";
import { checkRateLimit, getRateLimitHeaders } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email } = body;

    if (!email) {
      return NextResponse.json(
        { success: false, error: "Email is required" },
        { status: 400 }
      );
    }

    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const rateLimitKey = `forgot-password:${ip}`;
    const rateLimit = checkRateLimit(rateLimitKey, 3, 15 * 60 * 1000);

    if (!rateLimit.allowed) {
      return NextResponse.json(
        { success: false, error: "Too many requests. Please try again later." },
        { status: 429, headers: getRateLimitHeaders(rateLimit) }
      );
    }

    const { resetToken } = await authService.forgotPassword(email);

    if (resetToken) {
      try {
        const baseUrl = request.nextUrl.origin;
        const { emailService } = await import("@/services/email.service");
        await emailService.sendPasswordResetEmail(email, resetToken, baseUrl);
      } catch (emailError) {
        console.warn("Failed to send password reset email:", emailError);
      }
    }

    return NextResponse.json({
      success: true,
      message: "If an account exists with this email, you will receive a password reset link.",
      resetToken,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to process request";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
