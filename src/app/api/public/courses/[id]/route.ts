import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { authenticatePublicRequest, requireScope } from "@/lib/public-api";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await authenticatePublicRequest(_request);
  if (ctx instanceof NextResponse) return ctx;

  const scopeError = requireScope(ctx, "courses:read");
  if (scopeError) return scopeError;

  const { id } = await params;
  const course = await prisma.course.findFirst({
    where: { id, tenantId: ctx.tenantId },
    select: {
      id: true,
      title: true,
      description: true,
      content: true,
      contentType: true,
      difficulty: true,
      estimatedMinutes: true,
      required: true,
      status: true,
      createdAt: true,
      category: { select: { name: true } },
      quizzes: {
        where: { status: "PUBLISHED" },
        select: { id: true, title: true, passingScore: true, timeLimitMinutes: true },
      },
    },
  });

  if (!course) {
    return NextResponse.json({ success: false, error: "Course not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true, data: course });
}
