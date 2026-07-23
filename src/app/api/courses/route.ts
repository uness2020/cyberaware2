import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { courseService } from "@/services/course.service";
import { validateRequest, createCourseSchema } from "@/lib/validation";
import { requireAnyPermission } from "@/lib/permissions";

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const pageSize = parseInt(searchParams.get("pageSize") || "10");
    const search = searchParams.get("search") || undefined;
    const status = searchParams.get("status") || undefined;
    const categoryId = searchParams.get("categoryId") || undefined;

    const isAdminOrManager = user.role.name === "ADMIN" || user.role.name === "MANAGER";
    const difficulty = isAdminOrManager ? undefined : user.trainingLevel || "BEGINNER";

    const result = await courseService.list({ page, pageSize, search, status, categoryId, difficulty, tenantId: user.tenantId });

    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch courses";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const perm = await requireAnyPermission(user, ["courses:write"]);
    if (!perm.allowed) {
      return NextResponse.json({ success: false, error: perm.error }, { status: 403 });
    }

    const body = await request.json();
    const validation = validateRequest(createCourseSchema, body);
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.issues[0].message },
        { status: 400 }
      );
    }

    const course = await courseService.create({ ...validation.data, tenantId: user.tenantId, createdById: user.id });

    return NextResponse.json({ success: true, data: course }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create course";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}
