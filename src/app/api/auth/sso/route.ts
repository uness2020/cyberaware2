import { NextRequest, NextResponse } from "next/server";
import { buildAuthorizationUrl, isOIDCConfigured } from "@/services/sso.service";
import { cookies } from "next/headers";
import { randomBytes } from "crypto";

export async function GET(request: NextRequest) {
  try {
    if (!isOIDCConfigured()) {
      return NextResponse.redirect(
        new URL("/login?error=" + encodeURIComponent("SSO is not configured"), request.url)
      );
    }

    const state = randomBytes(24).toString("hex");
    const cookieStore = await cookies();
    cookieStore.set("sso_state", state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 600,
      path: "/",
    });

    const url = await buildAuthorizationUrl(state);
    return NextResponse.redirect(url);
  } catch (error) {
    const message = error instanceof Error ? error.message : "SSO initialization failed";
    return NextResponse.redirect(
      new URL("/login?error=" + encodeURIComponent(message), request.url)
    );
  }
}
