import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { authenticatePublicRequest, requireScope } from "@/lib/public-api";

export async function GET(request: NextRequest) {
  const ctx = await authenticatePublicRequest(request);
  if (ctx instanceof NextResponse) return ctx;

  const scopeError = requireScope(ctx, "certificates:read");
  if (scopeError) return scopeError;

  const { searchParams } = new URL(request.url);
  const verificationCode = searchParams.get("verificationCode");

  const where = verificationCode
    ? { verificationCode }
    : { course: { tenantId: ctx.tenantId } };

  const certificates = await prisma.certificate.findMany({
    where,
    select: {
      certificateId: true,
      verificationCode: true,
      issuedAt: true,
      user: { select: { firstName: true, lastName: true, email: true } },
      course: { select: { id: true, title: true } },
    },
    orderBy: { issuedAt: "desc" },
    take: 100,
  });

  return NextResponse.json({ success: true, data: certificates });
}
