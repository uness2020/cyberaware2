import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const exportRecord = await prisma.dataExport.findFirst({
      where: { id, userId: user.id },
    });
    if (!exportRecord || !exportRecord.data) {
      return NextResponse.json({ success: false, error: "Export not found" }, { status: 404 });
    }

    return new NextResponse(exportRecord.data, {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="cyberaware-data-export-${exportRecord.id.slice(0, 8)}.json"`,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to download export";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
