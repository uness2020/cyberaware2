import { prisma } from "@/lib/prisma";

interface WebhookPayload {
  event: string;
  title: string;
  message: string;
  details?: Record<string, unknown>;
}

const EVENT_LABELS: Record<string, string> = {
  USER_REGISTERED: "New user registered",
  COURSE_ASSIGNED: "Course assigned",
  QUIZ_RESULT: "Quiz result",
  QUIZ_PUBLISHED: "Quiz published",
  DEADLINE_APPROACHING: "Deadline approaching",
  CERTIFICATE_EARNED: "Certificate earned",
  SETTINGS_UPDATED: "Settings updated",
};

export class WebhookService {
  async dispatch(tenantId: string, event: string, payload: WebhookPayload) {
    try {
      const settings = await prisma.companySettings.findFirst({
        where: { tenantId, webhookEnabled: true },
      });
      if (!settings) return;

      const label = EVENT_LABELS[event] ?? event;
      const targets: { channel: string; url: string }[] = [];
      if (settings.slackWebhookUrl) targets.push({ channel: "SLACK", url: settings.slackWebhookUrl });
      if (settings.teamsWebhookUrl) targets.push({ channel: "TEAMS", url: settings.teamsWebhookUrl });

      for (const target of targets) {
        await this.send(target.channel, target.url, tenantId, {
          event,
          title: payload.title,
          message: payload.message,
          details: payload.details,
          label,
          timestamp: new Date().toISOString(),
        });
      }
    } catch (error) {
      console.error("[webhook] dispatch failed:", error);
    }
  }

  private async send(channel: string, url: string, tenantId: string, payload: WebhookPayload & { label: string; timestamp: string }) {
    const record = await prisma.webhookDelivery.create({
      data: {
        tenantId,
        channel,
        url,
        event: payload.event,
        payload: JSON.stringify(payload),
        status: "SENDING",
      },
    });

    try {
      const body = channel === "SLACK" ? this.slackPayload(payload) : this.teamsPayload(payload);
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(10000),
      });

      await prisma.webhookDelivery.update({
        where: { id: record.id },
        data: {
          status: response.ok ? "SUCCESS" : "FAILED",
          statusCode: response.status,
          response: await response.text().catch(() => ""),
          sentAt: new Date(),
        },
      });
    } catch (error) {
      await prisma.webhookDelivery.update({
        where: { id: record.id },
        data: {
          status: "FAILED",
          error: error instanceof Error ? error.message : "Unknown error",
          sentAt: new Date(),
        },
      });
    }
  }

  private slackPayload(p: WebhookPayload & { label: string; timestamp: string }) {
    const fields = Object.entries(p.details ?? {}).map(([k, v]) => ({
      type: "mrkdwn",
      text: `*${k}:* ${typeof v === "string" ? v : JSON.stringify(v)}`,
    }));
    return {
      blocks: [
        { type: "header", text: { type: "plain_text", text: `:shield: ${p.label}` } },
        { type: "section", text: { type: "mrkdwn", text: `*${p.title}*\n${p.message}` } },
        ...(fields.length ? [{ type: "section", fields }] : []),
        { type: "context", elements: [{ type: "mrkdwn", text: p.timestamp }] },
      ],
    };
  }

  private teamsPayload(p: WebhookPayload & { label: string; timestamp: string }) {
    const facts = Object.entries(p.details ?? {}).map(([k, v]) => ({
      name: k,
      value: typeof v === "string" ? v : JSON.stringify(v),
    }));
    return {
      "@type": "MessageCard",
      "@context": "http://schema.org/extensions",
      summary: p.label,
      title: p.label,
      text: `${p.title}\n\n${p.message}`,
      sections: facts.length ? [{ facts }] : [],
      potentialAction: [],
    };
  }

  async getDeliveries(tenantId: string) {
    return prisma.webhookDelivery.findMany({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
  }

  async test(tenantId: string) {
    const settings = await prisma.companySettings.findFirst({ where: { tenantId } });
    if (!settings) throw new Error("Settings not found");

    const results: { channel: string; ok: boolean; error?: string }[] = [];
    if (settings.slackWebhookUrl) {
      try {
        await this.send("SLACK", settings.slackWebhookUrl, tenantId, {
          event: "WEBHOOK_TEST",
          title: "CyberAware webhook test",
          message: "This is a test message from CyberAware. If you see this, your webhook is configured correctly.",
          label: "Webhook test",
          timestamp: new Date().toISOString(),
        });
        results.push({ channel: "SLACK", ok: true });
      } catch (error) {
        results.push({ channel: "SLACK", ok: false, error: error instanceof Error ? error.message : "Unknown error" });
      }
    }
    if (settings.teamsWebhookUrl) {
      try {
        await this.send("TEAMS", settings.teamsWebhookUrl, tenantId, {
          event: "WEBHOOK_TEST",
          title: "CyberAware webhook test",
          message: "This is a test message from CyberAware. If you see this, your webhook is configured correctly.",
          label: "Webhook test",
          timestamp: new Date().toISOString(),
        });
        results.push({ channel: "TEAMS", ok: true });
      } catch (error) {
        results.push({ channel: "TEAMS", ok: false, error: error instanceof Error ? error.message : "Unknown error" });
      }
    }
    if (results.length === 0) throw new Error("No webhook URLs configured. Save Slack or Teams webhook URLs first.");
    return results;
  }
}

export const webhookService = new WebhookService();
