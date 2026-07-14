import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { quizService } from "@/services/quiz.service";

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
    const attempt = await quizService.getAttemptById(id);

    if (!attempt) {
      return NextResponse.json({ success: false, error: "Attempt not found" }, { status: 404 });
    }

    if (attempt.userId !== user.id && user.role.name !== "ADMIN") {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json({ success: true, data: attempt });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch attempt";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
