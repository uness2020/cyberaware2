"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Save, Building2, Palette, Globe, Clock, Server } from "lucide-react";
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
}

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const [isSaving, setIsSaving] = useState(false);
  const { t } = useTranslation();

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
