import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { quizService } from "@/services/quiz.service";
import { validateRequest, createQuestionSchema } from "@/lib/validation";
import { requireAnyPermission } from "@/lib/permissions";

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

    return NextResponse.json({ success: true, data: quiz.questions });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch questions";
    return NextResponse.json({ success: false, error: message }, { status: 404 });
  }
}

export async function POST(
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
    const validation = validateRequest(createQuestionSchema, body);
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.issues[0].message },
        { status: 400 }
      );
    }

    const question = await quizService.addQuestion(id, validation.data);

    return NextResponse.json({ success: true, data: question }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to add question";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}
