import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { quizService } from "@/services/quiz.service";
import { validateRequest, updateQuestionSchema } from "@/lib/validation";
import { requirePermission, requireAnyPermission } from "@/lib/permissions";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; questionId: string }> }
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

    const { questionId } = await params;
    const body = await request.json();
    const validation = validateRequest(updateQuestionSchema, body);
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.issues[0].message },
        { status: 400 }
      );
    }

    const question = await quizService.updateQuestion(questionId, validation.data);

    return NextResponse.json({ success: true, data: question });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update question";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; questionId: string }> }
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

    const { questionId } = await params;
    await quizService.deleteQuestion(questionId);

    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to delete question";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
