import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { nlpService } from "@/services/nlp.service";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q") || "";
    if (!q) return NextResponse.json({ success: true, data: { parsed: null, results: [], answer: null } });

    const result = await nlpService.search(user.tenantId, user.id, q);

    prisma.activity.create({
      data: {
        userId: user.id,
        action: "NLP_SEARCH",
        details: `NLP search: "${q}" → ${result.results.length} result(s)`,
        entityType: "SEARCH",
      },
    }).catch(() => {});

    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "NLP search failed";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
