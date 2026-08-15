import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { authenticatePublicRequest, requireScope } from "@/lib/public-api";

export async function GET(request: NextRequest) {
  const ctx = await authenticatePublicRequest(request);
  if (ctx instanceof NextResponse) return ctx;

  const { searchParams } = new URL(request.url);
  const scope = searchParams.get("resource") || "teams";

  if (scope === "users") {
    const scopeError = requireScope(ctx, "users:read");
    if (scopeError) return scopeError;

    const users = await prisma.user.findMany({
      where: { tenantId: ctx.tenantId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        department: true,
        jobTitle: true,
        trainingLevel: true,
        status: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
    return NextResponse.json({ success: true, data: users });
  }

  const scopeError = requireScope(ctx, "teams:read");
  if (scopeError) return scopeError;

  const teams = await prisma.team.findMany({
    where: { tenantId: ctx.tenantId },
    select: {
      id: true,
      name: true,
      description: true,
      department: true,
      trainingLevel: true,
      _count: { select: { members: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return NextResponse.json({ success: true, data: teams });
}
