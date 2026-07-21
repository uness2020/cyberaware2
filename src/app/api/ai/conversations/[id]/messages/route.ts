import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { aiService } from "@/services/ai.service";
import { validateRequest } from "@/lib/validation";
import { z } from "zod";

const sendMessageSchema = z.object({
  content: z.string().min(1, "Message is required").max(5000),
});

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
    const body = await request.json();
    const validation = validateRequest(sendMessageSchema, body);
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.issues[0].message },
        { status: 400 }
      );
    }
    const message = await aiService.sendMessage(id, user.id, validation.data.content);
    return NextResponse.json({ success: true, data: message }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to send message";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}
