import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { quizService } from "@/services/quiz.service";
import { validateRequest, updateQuizSchema } from "@/lib/validation";
import { requirePermission, requireAnyPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const quiz = await quizService.getById(id);

    return NextResponse.json({ success: true, data: quiz });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch quiz";
    return NextResponse.json({ success: false, error: message }, { status: 404 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const perm = await requireAnyPermission(user, ["quizzes:write"]);
    if (!perm.allowed) {
      return NextResponse.json({ success: false, error: perm.error }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    const validation = validateRequest(updateQuizSchema, body);
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.issues[0].message },
        { status: 400 }
      );
    }

    const quiz = await quizService.update(id, validation.data as Record<string, unknown>);

    prisma.activity.create({
      data: { userId: user.id, action: "QUIZ_UPDATED", details: `Updated quiz "${quiz.title || id}"`, entityType: "QUIZ", entityId: id },
    }).catch(() => {});

    return NextResponse.json({ success: true, data: quiz });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update quiz";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const perm = await requirePermission(user, "quizzes:delete");
    if (!perm.allowed) {
      return NextResponse.json({ success: false, error: perm.error }, { status: 403 });
    }

    const { id } = await params;
    await quizService.delete(id);

    prisma.activity.create({
      data: { userId: user.id, action: "QUIZ_DELETED", details: `Deleted quiz ${id}`, entityType: "QUIZ", entityId: id },
    }).catch(() => {});

    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to delete quiz";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
