import { NextRequest, NextResponse } from "next/server";
import { authService } from "@/services/auth.service";
import { cookies } from "next/headers";
import { checkRateLimit, getRateLimitHeaders, resetRateLimit } from "@/lib/rate-limit";
import { securityService } from "@/services/security.service";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password, rememberMe } = body;

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: "Email and password are required" },
        { status: 400 }
      );
    }

    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const rateLimitKey = `login:${ip}`;
    const rateLimit = checkRateLimit(rateLimitKey, 10, 15 * 60 * 1000);

    if (!rateLimit.allowed) {
      return NextResponse.json(
        { success: false, error: "Too many login attempts. Please try again later." },
        { status: 429, headers: getRateLimitHeaders(rateLimit) }
      );
    }

    const ipAddress =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      undefined;
    const userAgent = request.headers.get("user-agent") || undefined;

    const result = await authService.login(
      email,
      password,
      ipAddress,
      userAgent,
      rememberMe
    );

    resetRateLimit(rateLimitKey);

    try {
      await securityService.logLogin({ userId: result.user.id, ipAddress, userAgent, success: true });
    } catch {
      // non-blocking
    }

    const cookieStore = await cookies();
    const accessMaxAge = 60 * 15;
    const refreshMaxAge = rememberMe
      ? 60 * 60 * 24 * 30
      : 60 * 60 * 24 * 7;

    cookieStore.set("access_token", result.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: accessMaxAge,
      path: "/",
    });
    cookieStore.set("refresh_token", result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: refreshMaxAge,
      path: "/",
    });

    return NextResponse.json({
      success: true,
      data: result.user,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Login failed";
    const status =
      message.includes("locked") ? 423 : 401;
    return NextResponse.json(
      { success: false, error: message },
      { status }
    );
  }
}
