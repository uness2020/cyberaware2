import { createHash, randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";

export interface ApiKeyResult {
  id: string;
  name: string;
  last4: string;
  scopes: string;
  status: string;
  createdAt: Date;
  plainKey: string;
}

export class ApiKeyService {
  async create(tenantId: string, name: string, scopes?: string): Promise<ApiKeyResult> {
    const plainKey = `cak_${randomBytes(24).toString("hex")}`;
    const keyHash = this.hash(plainKey);

    const record = await prisma.apiKey.create({
      data: {
        tenantId,
        name,
        keyHash,
        last4: plainKey.slice(-4),
        scopes: scopes || "courses:read,quizzes:read,certificates:read,teams:read,users:read",
      },
    });

    return { ...record, plainKey };
  }

  async list(tenantId: string) {
    return prisma.apiKey.findMany({
      where: { tenantId },
      select: { id: true, name: true, last4: true, scopes: true, status: true, createdAt: true, lastUsedAt: true },
      orderBy: { createdAt: "desc" },
    });
  }

  async revoke(id: string, tenantId: string) {
    return prisma.apiKey.updateMany({
      where: { id, tenantId },
      data: { status: "REVOKED" },
    });
  }

  async verify(bearerToken: string): Promise<{ tenantId: string; scopes: string[] } | null> {
    const key = bearerToken.replace(/^Bearer\s+/i, "").trim();
    if (!key) return null;

    const keyHash = this.hash(key);
    const record = await prisma.apiKey.findUnique({ where: { keyHash } });
    if (!record || record.status !== "ACTIVE") return null;

    prisma.apiKey.update({
      where: { id: record.id },
      data: { lastUsedAt: new Date() },
    }).catch(() => {});

    return { tenantId: record.tenantId, scopes: record.scopes.split(",").map((s) => s.trim()) };
  }

  private hash(key: string): string {
    return createHash("sha256").update(key).digest("hex");
  }
}

export const apiKeyService = new ApiKeyService();
