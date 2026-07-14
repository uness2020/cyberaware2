import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { courseService } from "@/services/course.service";

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const enrollments = await courseService.getEnrollments(user.id);

    return NextResponse.json({ success: true, data: enrollments });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch enrolled courses";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
