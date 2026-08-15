import { NextResponse } from "next/server";
import { apiKeyService } from "@/services/api-key.service";

export interface PublicAPIContext {
  tenantId: string;
  scopes: string[];
}

export async function authenticatePublicRequest(request: Request): Promise<PublicAPIContext | NextResponse> {
  const auth = request.headers.get("authorization");
  if (!auth || !auth.startsWith("Bearer ")) {
    return NextResponse.json({ success: false, error: "Missing API key. Provide it as: Authorization: Bearer cak_..." }, { status: 401 });
  }

  const context = await apiKeyService.verify(auth);
  if (!context) {
    return NextResponse.json({ success: false, error: "Invalid or revoked API key" }, { status: 401 });
  }

  return context;
}

export function requireScope(context: PublicAPIContext, scope: string): NextResponse | null {
  if (!context.scopes.includes(scope)) {
    return NextResponse.json({ success: false, error: `Missing scope: ${scope}` }, { status: 403 });
  }
  return null;
}
