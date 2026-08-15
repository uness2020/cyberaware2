import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { userService } from "@/services/user.service";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const fullUser = await prisma.user.findUnique({
      where: { id: user.id },
      include: {
        role: true,
        userBadges: { include: { badge: true } },
        certificates: { include: { course: { select: { title: true } } } },
        userXP: true,
      },
    });

    return NextResponse.json({ success: true, data: fullUser });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch profile";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();

    const updatedUser = await userService.updateProfile(user.id, {
      firstName: body.firstName,
      lastName: body.lastName,
      phone: body.phone,
      jobTitle: body.jobTitle,
      department: body.department,
      avatarUrl: body.avatarUrl,
      notifyEmail: body.notifyEmail,
      notifyDeadline: body.notifyDeadline,
      notifyQuizResult: body.notifyQuizResult,
      notifyFrequency: body.notifyFrequency,
      notifyChannel: body.notifyChannel,
      aiProvider: body.aiProvider,
    });

    return NextResponse.json({ success: true, data: updatedUser });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update profile";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}
