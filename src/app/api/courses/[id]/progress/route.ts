import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { courseService } from "@/services/course.service";
import { certificateService } from "@/services/certificate.service";
import { prisma } from "@/lib/prisma";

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

    if (body.progress !== undefined && (typeof body.progress !== "number" || body.progress < 0 || body.progress > 100)) {
      return NextResponse.json(
        { success: false, error: "Progress must be a number between 0 and 100" },
        { status: 400 }
      );
    }

    let enrollment;
    if (body.progress !== undefined) {
      enrollment = await courseService.updateProgress(user.id, id, body.progress);
      if (body.progress >= 100) {
        try {
          await certificateService.generateForCompletion(user.id, id);
        } catch {
          // non-blocking
        }
      }

      import("@/services/gamification.service").then(({ gamificationService }) =>
        gamificationService.awardXP(user.id, Math.min(Math.round(body.progress / 10), 50), "Course progress update").then(() =>
          gamificationService.checkAndAwardBadges(user.id)
        ).catch(() => {})
      ).catch(() => {});
    }

    if (typeof body.videoPosition === "number") {
      enrollment = await prisma.courseEnrollment.update({
        where: { userId_courseId: { userId: user.id, courseId: id } },
        data: { videoPosition: body.videoPosition },
      });
    }

    return NextResponse.json({ success: true, data: enrollment });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update progress";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}
