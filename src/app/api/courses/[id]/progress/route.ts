import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { courseService } from "@/services/course.service";

export async function PUT(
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

    if (typeof body.progress !== "number" || body.progress < 0 || body.progress > 100) {
      return NextResponse.json(
        { success: false, error: "Progress must be a number between 0 and 100" },
        { status: 400 }
      );
    }

    const enrollment = await courseService.updateProgress(user.id, id, body.progress);

    return NextResponse.json({ success: true, data: enrollment });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update progress";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}
