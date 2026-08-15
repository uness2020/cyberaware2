import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { authenticatePublicRequest, requireScope } from "@/lib/public-api";

export async function GET(request: NextRequest) {
  const ctx = await authenticatePublicRequest(request);
  if (ctx instanceof NextResponse) return ctx;

  const scopeError = requireScope(ctx, "courses:read");
  if (scopeError) return scopeError;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status") || "PUBLISHED";
  const search = searchParams.get("search");
  const take = Math.min(parseInt(searchParams.get("limit") || "50"), 100);
  const page = Math.max(parseInt(searchParams.get("page") || "1"), 1);

  const where = {
    tenantId: ctx.tenantId,
    status,
    ...(search ? { title: { contains: search } } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.course.findMany({
      where,
      select: {
        id: true,
        title: true,
        description: true,
        contentType: true,
        difficulty: true,
        estimatedMinutes: true,
        required: true,
        createdAt: true,
        category: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * take,
      take,
    }),
    prisma.course.count({ where }),
  ]);

  return NextResponse.json({ success: true, data: { items, total, page, pageSize: take } });
}
