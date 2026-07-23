import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { quizService } from "@/services/quiz.service";
import { validateRequest, createQuizSchema } from "@/lib/validation";
import { requireAnyPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const pageSize = parseInt(searchParams.get("pageSize") || "10");
    const search = searchParams.get("search") || undefined;
    const status = searchParams.get("status") || undefined;
    const courseId = searchParams.get("courseId") || undefined;

    const result = await quizService.list({ page, pageSize, search, status, courseId });

    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch quizzes";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const perm = await requireAnyPermission(user, ["quizzes:write"]);
    if (!perm.allowed) {
      return NextResponse.json({ success: false, error: perm.error }, { status: 403 });
    }

    const body = await request.json();
    const validation = validateRequest(createQuizSchema, body);
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.issues[0].message },
        { status: 400 }
      );
    }

    const quiz = await quizService.create(validation.data);

    prisma.activity.create({
      data: { userId: user.id, action: "QUIZ_CREATED", details: `Created quiz "${validation.data.title}"`, entityType: "QUIZ", entityId: quiz.id },
    }).catch(() => {});

    return NextResponse.json({ success: true, data: quiz }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create quiz";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}
