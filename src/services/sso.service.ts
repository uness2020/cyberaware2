import { prisma } from "@/lib/prisma";
import { generateAccessToken, generateRefreshToken, hashPassword } from "@/lib/auth";
import type { JWTPayload } from "@/types";
import { randomBytes } from "crypto";

interface OIDCConfig {
  issuer: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  scope: string;
}

export interface OIDCUserInfo {
  sub: string;
  email?: string;
  name?: string;
  given_name?: string;
  family_name?: string;
  preferred_username?: string;
  email_verified?: boolean;
}

function getConfig(): OIDCConfig | null {
  const issuer = process.env.OIDC_ISSUER;
  const clientId = process.env.OIDC_CLIENT_ID;
  const clientSecret = process.env.OIDC_CLIENT_SECRET;
  if (!issuer || !clientId || !clientSecret) return null;

  return {
    issuer: issuer.replace(/\/$/, ""),
    clientId,
    clientSecret,
    redirectUri: process.env.OIDC_REDIRECT_URI || `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/api/auth/sso/callback`,
    scope: process.env.OIDC_SCOPE || "openid email profile",
  };
}

export function isOIDCConfigured(): boolean {
  return !!getConfig();
}

async function discover(issuer: string) {
  const res = await fetch(`${issuer}/.well-known/openid-configuration`);
  if (!res.ok) throw new Error("OIDC discovery failed");
  return res.json();
}

export async function buildAuthorizationUrl(state: string): Promise<string> {
  const config = getConfig();
  if (!config) throw new Error("OIDC is not configured");

  const d = await discover(config.issuer);
  const url = new URL(d.authorization_endpoint);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("redirect_uri", config.redirectUri);
  url.searchParams.set("scope", config.scope);
  url.searchParams.set("state", state);
  url.searchParams.set("nonce", randomBytes(16).toString("hex"));
  return url.toString();
}

export async function exchangeCode(code: string): Promise<{ idToken: string; accessToken: string }> {
  const config = getConfig();
  if (!config) throw new Error("OIDC is not configured");

  const d = await discover(config.issuer);
  const res = await fetch(d.token_endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: config.redirectUri,
      client_id: config.clientId,
      client_secret: config.clientSecret,
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`OIDC token exchange failed: ${res.status} ${body}`);
  }

  const data = await res.json();
  return { idToken: data.id_token, accessToken: data.access_token };
}

export async function fetchUserInfo(accessToken: string): Promise<OIDCUserInfo> {
  const config = getConfig();
  if (!config) throw new Error("OIDC is not configured");

  const d = await discover(config.issuer);
  if (!d.userinfo_endpoint) {
    throw new Error("OIDC provider has no userinfo endpoint");
  }

  const res = await fetch(d.userinfo_endpoint, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error("OIDC userinfo fetch failed");
  return res.json();
}

async function resolveTenant(email: string) {
  const configuredTenantId = process.env.OIDC_TENANT_ID;
  if (configuredTenantId) {
    const tenant = await prisma.tenant.findUnique({ where: { id: configuredTenantId } });
    if (tenant) return tenant;
  }

  if (email) {
    const domain = email.split("@")[1];
    if (domain) {
      const tenant = await prisma.tenant.findFirst({
        where: { OR: [{ name: { contains: domain.split(".")[0] } }, { slug: domain.split(".")[0] }] },
      });
      if (tenant) return tenant;
    }
  }

  const firstTenant = await prisma.tenant.findFirst();
  if (!firstTenant) throw new Error("No tenant available for SSO provisioning");
  return firstTenant;
}

async function resolveRole() {
  const roleName = process.env.OIDC_DEFAULT_ROLE || "USER";
  const role = await prisma.role.findUnique({ where: { name: roleName } });
  if (role) return role;
  return prisma.role.findFirst();
}

export async function provisionOrLogin(userInfo: OIDCUserInfo) {
  const email = (userInfo.email || "").toLowerCase();
  if (!email) throw new Error("OIDC provider did not return an email");

  let user = await prisma.user.findUnique({ where: { email }, include: { role: true } });

  if (!user) {
    const tenant = await resolveTenant(email);
    const role = await resolveRole();
    if (!role) throw new Error("No role available for SSO provisioning");

    const passwordHash = await hashPassword(randomBytes(24).toString("hex"));
    user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        firstName: userInfo.given_name || userInfo.name?.split(" ")[0] || "SSO",
        lastName: userInfo.family_name || userInfo.name?.split(" ").slice(1).join(" ") || "User",
        tenantId: tenant.id,
        roleId: role.id,
        emailVerified: userInfo.email_verified ?? true,
      },
      include: { role: true },
    });

    await prisma.activity.create({
      data: { userId: user.id, action: "SSO_PROVISIONED", details: `User auto-provisioned via SSO (${email})`, entityType: "USER", entityId: user.id },
    }).catch(() => {});
  } else if (user.status === "SUSPENDED" || user.status === "DELETED") {
    throw new Error("Account is not active");
  } else {
    await prisma.activity.create({
      data: { userId: user.id, action: "SSO_LOGIN", details: `Login via SSO (${email})`, entityType: "USER", entityId: user.id },
    }).catch(() => {});
  }

  const payload: JWTPayload = {
    userId: user.id,
    email: user.email,
    role: user.role?.name || "",
    tenantId: user.tenantId,
  };

  const accessToken = await generateAccessToken(payload);
  const refreshToken = await generateRefreshToken(payload);

  const refreshExpiresAt = new Date();
  refreshExpiresAt.setDate(refreshExpiresAt.getDate() + 7);

  await prisma.refreshToken.create({
    data: { token: refreshToken, userId: user.id, expiresAt: refreshExpiresAt },
  }).catch(() => {});

  return { user, accessToken, refreshToken };
}

export function getOIDCStatus() {
  const config = getConfig();
  return {
    enabled: !!config,
    issuer: config?.issuer || null,
    clientId: config?.clientId || null,
    redirectUri: config?.redirectUri || null,
  };
}
