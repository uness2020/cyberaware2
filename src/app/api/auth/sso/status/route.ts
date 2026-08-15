import { NextResponse } from "next/server";
import { getOIDCStatus } from "@/services/sso.service";

export async function GET() {
  const status = getOIDCStatus();
  return NextResponse.json({
    success: true,
    data: {
      enabled: status.enabled,
      issuer: status.enabled ? status.issuer : null,
    },
  });
}
