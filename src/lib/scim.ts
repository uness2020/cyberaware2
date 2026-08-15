import { NextResponse } from "next/server";
import { apiKeyService } from "@/services/api-key.service";

export interface SCIMContext {
  tenantId: string;
}

export function scimError(status: number, detail: string, code = "invalid_request"): NextResponse {
  return NextResponse.json(
    {
      schemas: ["urn:ietf:params:scim:api:messages:2.0:Error"],
      detail,
      status,
      code,
    },
    { status }
  );
}

export async function authenticateSCIMRequest(request: Request): Promise<SCIMContext | NextResponse> {
  const auth = request.headers.get("authorization");
  if (!auth || !auth.startsWith("Bearer ")) {
    return scimError(401, "Authentication required. Provide an API key as Authorization: Bearer cak_...", "unauthorized");
  }

  const context = await apiKeyService.verify(auth);
  if (!context) {
    return scimError(401, "Invalid or revoked API key", "unauthorized");
  }

  return { tenantId: context.tenantId };
}

export function scimUser(user: {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  active: boolean;
  metaCreated?: Date;
  metaUpdated?: Date;
}) {
  return {
    schemas: ["urn:ietf:params:scim:schemas:core:2.0:User"],
    id: user.id,
    userName: user.email,
    name: {
      givenName: user.firstName,
      familyName: user.lastName,
    },
    displayName: `${user.firstName} ${user.lastName}`,
    emails: [
      {
        value: user.email,
        primary: true,
        type: "work",
      },
    ],
    active: user.active,
    meta: {
      resourceType: "User",
      created: user.metaCreated?.toISOString() || new Date().toISOString(),
      lastModified: user.metaUpdated?.toISOString() || new Date().toISOString(),
      location: `/api/scim/v2/Users/${user.id}`,
    },
  };
}

export function scimGroup(group: {
  id: string;
  name: string;
  members?: Array<{ id: string; displayName: string }>;
  metaCreated?: Date;
  metaUpdated?: Date;
}) {
  return {
    schemas: ["urn:ietf:params:scim:schemas:core:2.0:Group"],
    id: group.id,
    displayName: group.name,
    members: (group.members || []).map((m) => ({
      value: m.id,
      display: m.displayName,
      $ref: `/api/scim/v2/Users/${m.id}`,
    })),
    meta: {
      resourceType: "Group",
      created: group.metaCreated?.toISOString() || new Date().toISOString(),
      lastModified: group.metaUpdated?.toISOString() || new Date().toISOString(),
      location: `/api/scim/v2/Groups/${group.id}`,
    },
  };
}

export function scimListResponse(resources: unknown[], total: number, startIndex: number, count: number) {
  return {
    schemas: ["urn:ietf:params:scim:api:messages:2.0:ListResponse"],
    totalResults: total,
    itemsPerPage: count,
    startIndex,
    Resources: resources,
  };
}

export function isScimResource<T>(body: T | null | undefined): body is T {
  return !!body && typeof body === "object" && "schemas" in (body as object);
}

interface SCIMEmail {
  value?: string;
  primary?: boolean;
}

interface SCIMBody {
  emails?: SCIMEmail[];
  userName?: string;
  displayName?: string;
  name?: { givenName?: string; familyName?: string };
  active?: boolean;
}

export function getSCIMEmail(body: SCIMBody | null | undefined): string | null {
  const emails = Array.isArray(body?.emails) ? body.emails : [];
  const primary = emails.find((e: SCIMEmail) => e.primary === true);
  const first = emails[0];
  const email = (primary || first || {})?.value;
  return typeof email === "string" && email.trim() ? email.toLowerCase() : null;
}

export function getSCIMUserName(body: SCIMBody | null | undefined): string | null {
  return typeof body?.userName === "string" && body.userName.trim() ? body.userName.toLowerCase() : null;
}

export function getSCIMName(body: SCIMBody | null | undefined): { firstName: string; lastName: string } {
  const given = typeof body?.name?.givenName === "string" ? body.name.givenName : "";
  const family = typeof body?.name?.familyName === "string" ? body.name.familyName : "";
  const display = typeof body?.displayName === "string" ? body.displayName : "";
  const fallback = display.split(" ").filter(Boolean);

  return {
    firstName: given || fallback[0] || "SCIM",
    lastName: family || (fallback.length > 1 ? fallback.slice(1).join(" ") : "User"),
  };
}

export function getSCIMActive(body: SCIMBody | null | undefined): boolean {
  if (typeof body?.active === "boolean") return body.active;
  return true;
}

export function parsePagination(request: Request) {
  const url = new URL(request.url);
  const startIndex = Math.max(1, parseInt(url.searchParams.get("startIndex") || "1", 10) || 1);
  const count = Math.min(100, Math.max(1, parseInt(url.searchParams.get("count") || "100", 10) || 100));
  const filter = url.searchParams.get("filter");
  return { startIndex, count, filter };
}
