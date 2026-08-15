import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { authenticatePublicRequest, requireScope } from "@/lib/public-api";

export async function GET(request: NextRequest) {
  const ctx = await authenticatePublicRequest(request);
  if (ctx instanceof NextResponse) return ctx;

  const scopeError = requireScope(ctx, "quizzes:read");
  if (scopeError) return scopeError;

  const { searchParams } = new URL(request.url);
  const courseId = searchParams.get("courseId");

  const quizzes = await prisma.quiz.findMany({
    where: {
      status: "PUBLISHED",
      ...(courseId ? { courseId } : { course: { tenantId: ctx.tenantId } }),
    },
    select: {
      id: true,
      title: true,
      description: true,
      passingScore: true,
      timeLimitMinutes: true,
      maxAttempts: true,
      course: { select: { id: true, title: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return NextResponse.json({ success: true, data: quizzes });
}
