import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { userService } from "@/services/user.service";
import { requirePermission } from "@/lib/permissions";

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const perm = await requirePermission(user, "users:write");
    if (!perm.allowed) {
      return NextResponse.json({ success: false, error: perm.error }, { status: 403 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json(
        { success: false, error: "No file provided" },
        { status: 400 }
      );
    }

    if (!file.name.endsWith(".csv")) {
      return NextResponse.json(
        { success: false, error: "File must be a CSV" },
        { status: 400 }
      );
    }

    const text = await file.text();
    const lines = text.split("\n").filter((line) => line.trim());

    if (lines.length < 2) {
      return NextResponse.json(
        { success: false, error: "CSV must have a header row and at least one data row" },
        { status: 400 }
      );
    }

    const header = lines[0].toLowerCase().split(",").map((h) => h.trim());
    const requiredHeaders = ["email", "firstname", "lastname"];
    const missingHeaders = requiredHeaders.filter((h) => !header.includes(h));

    if (missingHeaders.length > 0) {
      return NextResponse.json(
        { success: false, error: `Missing required columns: ${missingHeaders.join(", ")}` },
        { status: 400 }
      );
    }

    const results = {
      total: lines.length - 1,
      success: 0,
      failed: 0,
      errors: [] as { row: number; email: string; error: string }[],
    };

    const defaultRoleId = (await import("@/lib/prisma")).prisma.role.findFirst({
      where: { name: "USER" },
    }).then((r) => r?.id);

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(",").map((v) => v.trim());
      const record: Record<string, string> = {};
      header.forEach((h, idx) => {
        record[h] = values[idx] || "";
      });

      try {
        if (!record.email) {
          throw new Error("Email is required");
        }

        const existing = await userService.getByEmail(record.email);
        if (existing) {
          throw new Error("User already exists");
        }

        const password = record.password || "TempPassword123!";

        await userService.create({
          email: record.email,
          password: password,
          firstName: record.firstname || "",
          lastName: record.lastname || "",
          roleId: (await defaultRoleId) || "",
          phone: record.phone || undefined,
          jobTitle: record.jobtitle || undefined,
          department: record.department || undefined,
          tenantId: user.tenantId,
        });

        results.success++;
      } catch (error) {
        results.failed++;
        results.errors.push({
          row: i + 1,
          email: record.email || "unknown",
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    }

    return NextResponse.json({ success: true, data: results });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to import users";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
