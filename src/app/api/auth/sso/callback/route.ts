import { NextRequest, NextResponse } from "next/server";
import {
  exchangeCode,
  fetchUserInfo,
  isOIDCConfigured,
  provisionOrLogin,
} from "@/services/sso.service";
import { cookies } from "next/headers";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const error = searchParams.get("error");

  const cookieStore = await cookies();
  const expectedState = cookieStore.get("sso_state")?.value;

  if (error) {
    return NextResponse.redirect(
      new URL("/login?error=" + encodeURIComponent("SSO login was cancelled or denied"), request.url)
    );
  }

  if (!code || !state) {
    return NextResponse.redirect(
      new URL("/login?error=" + encodeURIComponent("SSO callback missing parameters"), request.url)
    );
  }

  if (!isOIDCConfigured()) {
    return NextResponse.redirect(
      new URL("/login?error=" + encodeURIComponent("SSO is not configured"), request.url)
    );
  }

  if (!expectedState || expectedState !== state) {
    return NextResponse.redirect(
      new URL("/login?error=" + encodeURIComponent("SSO state mismatch — possible CSRF attack"), request.url)
    );
  }

  try {
    const { accessToken: oidcAccessToken } = await exchangeCode(code);
    const userInfo = await fetchUserInfo(oidcAccessToken);
    const { accessToken, refreshToken } = await provisionOrLogin(userInfo);

    cookieStore.delete("sso_state");

    cookieStore.set("access_token", accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 15,
      path: "/",
    });
    cookieStore.set("refresh_token", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });

    return NextResponse.redirect(new URL("/dashboard", request.url));
  } catch (err) {
    const message = err instanceof Error ? err.message : "SSO login failed";
    return NextResponse.redirect(
      new URL("/login?error=" + encodeURIComponent(message), request.url)
    );
  }
}
