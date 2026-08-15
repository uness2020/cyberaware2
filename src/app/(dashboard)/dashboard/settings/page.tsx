"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Save, Building2, Palette, Globe, Clock, Server, Bot, Webhook, Shield, Send, CircleCheck, CircleX, KeyRound, Plus, Copy, CreditCard, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { useTranslation } from "@/lib/i18n";

const settingsSchema = z.object({
  companyName: z.string().min(1, "Company name is required"),
  brandName: z.string().optional(),
  brandColor: z.string().optional(),
  supportEmail: z.string().email("Invalid email").optional().or(z.literal("")),
  timezone: z.string().min(1, "Timezone is required"),
  language: z.string().min(1, "Language is required"),
  sessionDuration: z.number().min(5).max(1440),
  minPassingScore: z.number().min(0).max(100),
  logoUploadUrl: z.string().optional(),
  aiProvider: z.string().optional(),
  slackWebhookUrl: z.string().optional().or(z.literal("")),
  teamsWebhookUrl: z.string().optional().or(z.literal("")),
  webhookEnabled: z.boolean().optional(),
  dataRetentionDays: z.number().min(30).max(3650),
});

type SettingsFormData = z.infer<typeof settingsSchema>;

interface CompanySettings {
  id: string;
  companyName: string;
  logoUrl: string | null;
  primaryColor: string;
  timezone: string;
  language: string;
  sessionDuration: number;
  brandName: string | null;
  brandColor: string | null;
  supportEmail: string | null;
  minPassingScore: number;
  logoUploadUrl: string | null;
  aiProvider: string | null;
  slackWebhookUrl: string | null;
  teamsWebhookUrl: string | null;
  webhookEnabled: boolean;
  dataRetentionDays: number;
}

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const [isSaving, setIsSaving] = useState(false);
  const [isTestingWebhook, setIsTestingWebhook] = useState(false);
  const [webhookTestResult, setWebhookTestResult] = useState<Array<{ channel: string; ok: boolean; error?: string }> | null>(null);
  const [isCreatingKey, setIsCreatingKey] = useState(false);
  const [newKeyName, setNewKeyName] = useState("");
  const [newKeyPlain, setNewKeyPlain] = useState("");
  const { t } = useTranslation();

  const { data: apiKeys } = useQuery<Array<{ id: string; name: string; last4: string; scopes: string; status: string; createdAt: string }>>({
    queryKey: ["api-keys"],
    queryFn: async () => {
      const res = await fetch("/api/api-keys");
      if (!res.ok) return [];
      const data = await res.json();
      return data.data;
    },
  });

  const { data: billing } = useQuery<{
    configured: boolean;
    status: string;
    currentPeriodEnd: string | null;
    mau: number;
    seatsLimit: number;
    overLimit: boolean;
    customerId: string | null;
  }>({
    queryKey: ["billing-status"],
    queryFn: async () => {
      const res = await fetch("/api/billing/status");
      if (!res.ok) return { configured: false, status: "UNAVAILABLE", currentPeriodEnd: null, mau: 0, seatsLimit: 0, overLimit: false, customerId: null };
      const data = await res.json();
      return data.data;
    },
  });

  const [isBillingLoading, setIsBillingLoading] = useState(false);

  async function handleCheckout() {
    setIsBillingLoading(true);
    try {
      const res = await fetch("/api/billing/checkout", { method: "POST" });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Failed to start checkout");
      if (result.data?.url) window.location.href = result.data.url;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to start checkout");
    } finally {
      setIsBillingLoading(false);
    }
  }

  async function handleBillingPortal() {
    setIsBillingLoading(true);
    try {
      const res = await fetch("/api/billing/portal", { method: "POST" });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Failed to open billing portal");
      if (result.data?.url) window.location.href = result.data.url;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to open billing portal");
    } finally {
      setIsBillingLoading(false);
    }
  }

  async function handleCreateKey() {
    if (!newKeyName.trim()) {
      toast.error("Enter a name for the API key");
      return;
    }
    setIsCreatingKey(true);
    try {
      const res = await fetch("/api/api-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newKeyName }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Failed to create key");
      setNewKeyPlain(result.data.plainKey);
      setNewKeyName("");
      queryClient.invalidateQueries({ queryKey: ["api-keys"] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create key");
    } finally {
      setIsCreatingKey(false);
    }
  }

  async function handleRevokeKey(id: string) {
    if (!window.confirm("Revoke this API key? Existing integrations will stop working.")) return;
    const res = await fetch("/api/api-keys", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      queryClient.invalidateQueries({ queryKey: ["api-keys"] });
      toast.success("API key revoked");
    } else {
      toast.error("Failed to revoke key");
    }
  }

  const { data: webhookDeliveries } = useQuery<Array<{ id: string; channel: string; event: string; status: string; statusCode: number | null; createdAt: string; error: string | null }>>({
    queryKey: ["webhook-deliveries"],
    queryFn: async () => {
      const res = await fetch("/api/webhooks/deliveries");
      if (!res.ok) return [];
      const data = await res.json();
      return data.data;
    },
  });

  async function handleTestWebhook() {
    setIsTestingWebhook(true);
    setWebhookTestResult(null);
    try {
      const res = await fetch("/api/webhooks/test", { method: "POST" });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Webhook test failed");
      setWebhookTestResult(result.data);
      queryClient.invalidateQueries({ queryKey: ["webhook-deliveries"] });
      toast.success("Webhook test sent");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Webhook test failed");
    } finally {
      setIsTestingWebhook(false);
    }
  }

  const { data: settings, isLoading } = useQuery<CompanySettings>({
    queryKey: ["settings"],
    queryFn: async () => {
      const res = await fetch("/api/settings");
      if (!res.ok) throw new Error("Failed to fetch settings");
      const data = await res.json();
      return data.data;
    },
  });

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<SettingsFormData>({
    resolver: zodResolver(settingsSchema),
    values: settings
      ? {
          companyName: settings.companyName,
          brandName: settings.brandName || "",
          brandColor: settings.brandColor || "",
          supportEmail: settings.supportEmail || "",
          timezone: settings.timezone,
          language: settings.language,
          sessionDuration: settings.sessionDuration,
          minPassingScore: settings.minPassingScore ?? 70,
          logoUploadUrl: settings.logoUploadUrl || "",
          aiProvider: settings.aiProvider || "LOCAL",
          slackWebhookUrl: settings.slackWebhookUrl || "",
          teamsWebhookUrl: settings.teamsWebhookUrl || "",
          webhookEnabled: settings.webhookEnabled ?? false,
          dataRetentionDays: settings.dataRetentionDays ?? 365,
        }
      : undefined,
  });

  async function onSubmit(data: SettingsFormData) {
    setIsSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const result = await res.json();
        throw new Error(result.error || "Failed to update settings");
      }

      queryClient.invalidateQueries({ queryKey: ["settings"] });
      toast.success("Settings saved successfully");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save settings");
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-muted animate-pulse rounded" />
        <div className="grid gap-6 md:grid-cols-2">
          <div className="h-96 bg-muted animate-pulse rounded-xl" />
          <div className="h-96 bg-muted animate-pulse rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">{t("settings.title")}</h2>
        <p className="text-muted-foreground">
          {t("settings.description")}
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                {t("settings.companyInfo")}
              </CardTitle>
              <CardDescription>{t("settings.companyDescription")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="companyName">{t("settings.companyName")}</Label>
                <Input id="companyName" {...register("companyName")} />
                {errors.companyName && (
                  <p className="text-sm text-destructive">{errors.companyName.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="brandName">{t("settings.brandName")}</Label>
                <Input id="brandName" {...register("brandName")} placeholder="Optional" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="supportEmail">{t("settings.supportEmail")}</Label>
                <Input id="supportEmail" type="email" {...register("supportEmail")} placeholder="support@company.com" />
                {errors.supportEmail && (
                  <p className="text-sm text-destructive">{errors.supportEmail.message}</p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="h-5 w-5" />
                {t("settings.branding")}
              </CardTitle>
              <CardDescription>{t("settings.brandingDescription")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="brandColor">{t("settings.brandColor")}</Label>
                <div className="flex gap-2">
                  <Input id="brandColor" {...register("brandColor")} placeholder="#4F46E5" />
                  <div className="w-10 h-10 rounded border bg-primary" />
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <Label htmlFor="logoUploadUrl">{t("settings.logoUrl")}</Label>
                <Input id="logoUploadUrl" {...register("logoUploadUrl")} placeholder="Paste a URL to your logo image" />
                {watch("logoUploadUrl") ? (
                  <div className="mt-2 rounded-lg border border-white/[0.06] bg-white/[0.02] p-4 flex justify-center">
                    <img
                      src={watch("logoUploadUrl")}
                      alt="Logo preview"
                      className="max-h-16 object-contain"
                      onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                    />
                  </div>
                ) : null}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="h-5 w-5" />
                {t("settings.localization")}
              </CardTitle>
              <CardDescription>{t("settings.localizationDescription")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="language">{t("settings.language")}</Label>
                <select
                  id="language"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  {...register("language")}
                >
                  <option value="en">English</option>
                  <option value="fr">Fran&ccedil;ais</option>
                  <option value="es">Espa&ntilde;ol</option>
                  <option value="de">Deutsch</option>
                  <option value="ar">Arabic</option>
                </select>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                {t("settings.sessionSecurity")}
              </CardTitle>
              <CardDescription>{t("settings.sessionSecurityDescription")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="timezone">{t("settings.timezone")}</Label>
                <select
                  id="timezone"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  {...register("timezone")}
                >
                  <option value="UTC">UTC</option>
                  <option value="America/New_York">Eastern Time (ET)</option>
                  <option value="America/Chicago">Central Time (CT)</option>
                  <option value="America/Denver">Mountain Time (MT)</option>
                  <option value="America/Los_Angeles">Pacific Time (PT)</option>
                  <option value="Europe/London">London (GMT)</option>
                  <option value="Europe/Paris">Paris (CET)</option>
                  <option value="Asia/Tokyo">Tokyo (JST)</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="sessionDuration">{t("settings.sessionDuration")}</Label>
                <Input
                  id="sessionDuration"
                  type="number"
                  min={5}
                  max={1440}
                  {...register("sessionDuration", { valueAsNumber: true })}
                />
                <p className="text-xs text-muted-foreground">
                  {t("settings.sessionDurationHint")}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bot className="h-5 w-5" />
              {t("settings.aiProvider") || "AI Provider"}
            </CardTitle>
            <CardDescription>
              Choose which AI engine powers the assistant chat and content generation.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 max-w-md">
            <div className="space-y-2">
              <Label htmlFor="aiProvider">Provider</Label>
              <select
                id="aiProvider"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                {...register("aiProvider")}
              >
                <option value="LOCAL">CyberAware Local AI</option>
                <option value="OPENAI">OpenAI (GPT) — needs OPENAI_API_KEY</option>
                <option value="ANTHROPIC">Anthropic Claude — needs ANTHROPIC_API_KEY</option>
                <option value="GOOGLE">Google Gemini — needs GEMINI_API_KEY</option>
              </select>
              <p className="text-xs text-muted-foreground">
                Keys are configured via environment variables (OPENAI_API_KEY, ANTHROPIC_API_KEY, GEMINI_API_KEY).
                Users can override their personal provider in their profile.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Webhook className="h-5 w-5" />
              {t("settings.webhooks") || "Webhooks (Slack / Teams)"}
            </CardTitle>
            <CardDescription>
              Forward notifications (new users, quiz results, deadlines) to your chat platforms.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-2">
              <input
                id="webhookEnabled"
                type="checkbox"
                className="h-4 w-4 rounded border-input"
                {...register("webhookEnabled")}
              />
              <Label htmlFor="webhookEnabled">Enable webhook notifications</Label>
            </div>

            <div className="space-y-2">
              <Label htmlFor="slackWebhookUrl">Slack Incoming Webhook URL</Label>
              <Input
                id="slackWebhookUrl"
                placeholder="https://hooks.slack.com/services/T0000/B0000/XXXX"
                {...register("slackWebhookUrl")}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="teamsWebhookUrl">Microsoft Teams Incoming Webhook URL</Label>
              <Input
                id="teamsWebhookUrl"
                placeholder="https://outlook.office.com/webhook/..."
                {...register("teamsWebhookUrl")}
              />
            </div>

            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" disabled={isTestingWebhook} onClick={handleTestWebhook}>
                {isTestingWebhook ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Send className="mr-2 h-4 w-4" />
                )}
                Send test notification
              </Button>
              {webhookTestResult?.map((r) => (
                <span key={r.channel} className="text-xs flex items-center gap-1">
                  {r.ok ? (
                    <CircleCheck className="h-4 w-4 text-green-500" />
                  ) : (
                    <CircleX className="h-4 w-4 text-destructive" />
                  )}
                  {r.channel}: {r.ok ? "OK" : r.error}
                </span>
              ))}
            </div>

            {(webhookDeliveries?.length ?? 0) > 0 && (
              <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3 max-h-48 overflow-auto">
                <p className="text-xs font-medium mb-2 text-muted-foreground">Recent deliveries</p>
                <div className="space-y-1.5">
                  {webhookDeliveries!.slice(0, 8).map((d) => (
                    <div key={d.id} className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">
                        {d.channel} · {d.event}
                      </span>
                      <span className="flex items-center gap-1">
                        <span className={`h-2 w-2 rounded-full ${d.status === "SUCCESS" ? "bg-green-500" : d.status === "FAILED" ? "bg-destructive" : "bg-yellow-500"}`} />
                        {d.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              {t("settings.dataRetention") || "Data retention (GDPR)"}
            </CardTitle>
            <CardDescription>
              After this many days, inactive user data is anonymized automatically.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 max-w-md">
            <div className="space-y-2">
              <Label htmlFor="dataRetentionDays">Retention period (days)</Label>
              <Input
                id="dataRetentionDays"
                type="number"
                min={30}
                max={3650}
                {...register("dataRetentionDays", { valueAsNumber: true })}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Server className="h-5 w-5" />
              {t("settings.platform")}
            </CardTitle>
            <CardDescription>{t("settings.platformDescription")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 max-w-md">
            <div className="space-y-2">
              <Label htmlFor="minPassingScore">{t("settings.minPassingScore")}</Label>
              <Input
                id="minPassingScore"
                type="number"
                min={0}
                max={100}
                {...register("minPassingScore", { valueAsNumber: true })}
              />
              <p className="text-xs text-muted-foreground">
                {t("settings.minPassingHint")}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="h-5 w-5" />
              Public API keys
            </CardTitle>
            <CardDescription>
              Authenticate third-party integrations with Bearer keys. Access under /api/public/*.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="Key name (e.g. SIEM integration)"
                value={newKeyName}
                onChange={(e) => setNewKeyName(e.target.value)}
              />
              <Button type="button" size="sm" disabled={isCreatingKey} onClick={handleCreateKey}>
                {isCreatingKey ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
                Create
              </Button>
            </div>

            {newKeyPlain && (
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 space-y-2">
                <p className="text-xs font-medium text-emerald-400">Your key &mdash; copy it now, it won&apos;t be shown again</p>
                <div className="flex items-center gap-2">
                  <code className="text-xs break-all bg-white/[0.06] px-2 py-1 rounded flex-1">{newKeyPlain}</code>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => { navigator.clipboard.writeText(newKeyPlain); toast.success("Key copied"); }}
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">Example: <code className="text-[10px]">Authorization: Bearer {newKeyPlain.slice(0, 12)}...</code></p>
              </div>
            )}

            {(apiKeys?.length ?? 0) > 0 && (
              <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] divide-y divide-white/[0.04]">
                {apiKeys!.map((key) => (
                  <div key={key.id} className="flex items-center justify-between px-3 py-2.5">
                    <div>
                      <p className="text-sm font-medium">{key.name}</p>
                      <p className="text-xs text-muted-foreground">
                        cak_...{key.last4} · {key.status}
                      </p>
                    </div>
                    {key.status === "ACTIVE" && (
                      <Button type="button" variant="ghost" size="sm" className="text-destructive" onClick={() => handleRevokeKey(key.id)}>
                        Revoke
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Server className="h-5 w-5" />
              Billing (Stripe)
            </CardTitle>
            <CardDescription>
              Subscription billed on monthly active users (MAU). Configure STRIPE_SECRET_KEY, STRIPE_PRICE_ID and STRIPE_WEBHOOK_SECRET.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {billing && !billing.configured ? (
              <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-4">
                <p className="text-sm text-zinc-300">Stripe is not configured on this instance.</p>
                <p className="text-xs text-zinc-500 mt-1">
                  Set <code className="text-[11px]">STRIPE_SECRET_KEY</code>, <code className="text-[11px]">STRIPE_PRICE_ID</code> and <code className="text-[11px]">STRIPE_WEBHOOK_SECRET</code> in your environment to enable self-serve billing.
                </p>
              </div>
            ) : billing ? (
              <>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="p-3 rounded-lg bg-white/[0.02] border border-white/[0.04]">
                    <p className="text-xs text-zinc-500">Status</p>
                    <p className={`text-lg font-bold ${billing.status === "ACTIVE" ? "text-emerald-400" : "text-zinc-300"}`}>
                      {billing.status}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-white/[0.02] border border-white/[0.04]">
                    <p className="text-xs text-zinc-500">Active users (MAU)</p>
                    <p className={`text-lg font-bold ${billing.overLimit ? "text-red-400" : "text-zinc-100"}`}>
                      {billing.mau} / {billing.seatsLimit}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-white/[0.02] border border-white/[0.04]">
                    <p className="text-xs text-zinc-500">Period ends</p>
                    <p className="text-lg font-bold text-zinc-100">
                      {billing.currentPeriodEnd ? new Date(billing.currentPeriodEnd).toLocaleDateString() : "—"}
                    </p>
                  </div>
                </div>

                {billing.overLimit && (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
                    MAU exceeds your current seat limit. Upgrade to avoid service interruption.
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  {billing.status !== "ACTIVE" && (
                    <Button type="button" disabled={isBillingLoading} onClick={handleCheckout}>
                      {isBillingLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CreditCard className="mr-2 h-4 w-4" />}
                      Subscribe
                    </Button>
                  )}
                  {billing.customerId && (
                    <Button type="button" variant="outline" disabled={isBillingLoading} onClick={handleBillingPortal}>
                      {isBillingLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Settings2 className="mr-2 h-4 w-4" />}
                      Manage billing
                    </Button>
                  )}
                </div>
              </>
            ) : (
              <div className="h-4 bg-white/[0.04] rounded animate-pulse w-1/2" />
            )}
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" disabled={isSaving}>
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {t("settings.saving")}
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                {t("settings.title")}
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
