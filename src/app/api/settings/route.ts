import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/permissions";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    let settings = await prisma.companySettings.findFirst({ where: { tenantId: user.tenantId } });
    if (!settings) {
      settings = await prisma.companySettings.create({
        data: {
          companyName: "CyberAware",
          primaryColor: "#4F46E5",
          timezone: "UTC",
          language: "en",
          sessionDuration: 30,
          tenant: { connect: { id: user.tenantId } },
        },
      });
    }

    return NextResponse.json({ success: true, data: settings });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch settings";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const perm = await requirePermission(user, "settings:write");
    if (!perm.allowed) {
      return NextResponse.json({ success: false, error: perm.error }, { status: 403 });
    }

    const body = await request.json();

    let settings = await prisma.companySettings.findFirst({ where: { tenantId: user.tenantId } });
    if (!settings) {
      settings = await prisma.companySettings.create({
        data: {
          companyName: "CyberAware",
          primaryColor: "#4F46E5",
          timezone: "UTC",
          language: "en",
          sessionDuration: 30,
          tenant: { connect: { id: user.tenantId } },
        },
      });
    }

    const updatedSettings = await prisma.companySettings.update({
      where: { id: settings.id },
      data: {
        companyName: body.companyName,
        logoUrl: body.logoUrl,
        primaryColor: body.primaryColor,
        timezone: body.timezone,
        language: body.language,
        sessionDuration: body.sessionDuration,
        brandName: body.brandName,
        brandColor: body.brandColor,
        supportEmail: body.supportEmail,
        minPassingScore: body.minPassingScore,
        logoUploadUrl: body.logoUploadUrl,
        aiProvider: body.aiProvider ?? undefined,
        slackWebhookUrl: body.slackWebhookUrl ?? undefined,
        teamsWebhookUrl: body.teamsWebhookUrl ?? undefined,
        webhookEnabled: body.webhookEnabled ?? undefined,
        dataRetentionDays: body.dataRetentionDays ?? undefined,
      },
    });

    prisma.activity.create({
      data: { userId: user.id, action: "SETTINGS_UPDATED", details: "Updated company settings", entityType: "SETTINGS", entityId: settings.id },
    }).catch(() => {});

    return NextResponse.json({ success: true, data: updatedSettings });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update settings";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}
