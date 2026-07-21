import { NextRequest, NextResponse } from "next/server";
import { certificateService } from "@/services/certificate.service";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const certificate = await certificateService.verify(id);
    return NextResponse.json({ success: true, data: certificate });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Certificate not found" }, { status: 404 });
  }
}
