import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { aiService } from "@/services/ai.service";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    const conversations = await aiService.getConversations(user.id);
    return NextResponse.json({ success: true, data: conversations });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch conversations";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    const body = await request.json();
    const conversation = await aiService.createConversation(user.id, body.title, body.courseId);
    return NextResponse.json({ success: true, data: conversation }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create conversation";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}
