import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { quizService } from "@/services/quiz.service";
import { validateRequest, submitQuizSchema } from "@/lib/validation";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const validation = validateRequest(submitQuizSchema, body);
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.issues[0].message },
        { status: 400 }
      );
    }

    if (validation.data.startedAt) {
      const quiz = await prisma.quiz.findUnique({ where: { id }, select: { timeLimitMinutes: true } });
      if (quiz?.timeLimitMinutes) {
        const elapsedMs = Date.now() - validation.data.startedAt;
        const limitMs = quiz.timeLimitMinutes * 60 * 1000;
        if (elapsedMs > limitMs + 30000) {
          return NextResponse.json(
            { success: false, error: "Time limit exceeded" },
            { status: 400 }
          );
        }
      }
    }

    const answers: Record<string, string> = validation.data.answers;
    const attempt = await quizService.submitAttempt(user.id, id, answers);

    return NextResponse.json({ success: true, data: attempt }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to submit quiz";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}
