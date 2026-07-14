import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { courseService } from "@/services/course.service";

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
    const enrollment = await courseService.enroll(user.id, id);

    return NextResponse.json({ success: true, data: enrollment }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to enroll in course";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}
