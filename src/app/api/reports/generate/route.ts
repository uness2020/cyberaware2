import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { requireAnyPermission } from "@/lib/permissions";
import { reportService } from "@/services/report.service";

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    const perm = await requireAnyPermission(user, ["reports:read"]);
    if (!perm.allowed) return NextResponse.json({ success: false, error: perm.error }, { status: 403 });

    const body = await request.json();
    const { type, format } = body;

    let data: Record<string, unknown>[] = [];
    let title = "";

    switch (type) {
      case "user-progress":
        data = await reportService.generateUserProgress(user.tenantId);
        title = "User Progress Report";
        break;
      case "team-performance":
        data = await reportService.generateTeamPerformance(user.tenantId);
        title = "Team Performance Report";
        break;
      case "course-analytics":
        data = await reportService.generateCourseAnalytics(user.tenantId);
        title = "Course Analytics Report";
        break;
      case "compliance":
        data = await reportService.generateCompliance(user.tenantId);
        title = "Compliance Report";
        break;
      case "security-overview": {
        const overview = await reportService.generateSecurityOverview(user.tenantId);
        data = [overview];
        title = "Security Overview Report";
        break;
      }
      case "department-summary":
        data = await reportService.generateDepartmentSummary(user.tenantId);
        title = "Department Summary Report";
        break;
      default:
        return NextResponse.json({ success: false, error: `Unknown report type: ${type}` }, { status: 400 });
    }

    if (format === "CSV") {
      const csv = reportService.toCSV(data);
      return new NextResponse(csv, {
        headers: {
          "Content-Type": "text/csv",
          "Content-Disposition": `attachment; filename="${type}-report.csv"`,
        },
      });
    }

    if (format === "PDF") {
      const html = reportService.toHTMLTable(data, title);
      return new NextResponse(html, {
        headers: {
          "Content-Type": "text/html",
          "Content-Disposition": `inline; filename="${type}-report.html"`,
        },
      });
    }

    return NextResponse.json({ success: false, error: "Unsupported format" }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Failed" }, { status: 500 });
  }
}
