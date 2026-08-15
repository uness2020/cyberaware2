"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Link from "next/link";
import { Loader2, Save, Shield, Clock, Bell, TrendingUp, Zap, Flame, Award, FileText, Download, Trash2, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { useTranslation } from "@/lib/i18n";

const profileSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  phone: z.string().optional(),
  jobTitle: z.string().optional(),
  department: z.string().optional(),
  notifyFrequency: z.string().optional(),
  notifyChannel: z.string().optional(),
  aiProvider: z.string().optional(),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type ProfileFormData = z.infer<typeof profileSchema>;
type PasswordFormData = z.infer<typeof passwordSchema>;

interface UserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  phone: string | null;
  jobTitle: string | null;
  department: string | null;
  status: string;
  trainingLevel: string;
  createdAt: string;
  lastLoginAt: string | null;
  notifyEmail: boolean;
  notifyDeadline: boolean;
  notifyQuizResult: boolean;
  notifyFrequency: string;
  notifyChannel: string;
  aiProvider: string | null;
  role: {
    id: string;
    name: string;
  };
  userBadges: Array<{
    id: string;
    earnedAt: string;
    badge: {
      id: string;
      name: string;
      description: string | null;
      icon: string;
      color: string;
      xpReward: number;
    };
  }>;
  certificates: Array<{
    id: string;
    certificateId: string;
    issuedAt: string;
    course: { title: string };
  }>;
  userXP: {
    totalXP: number;
    level: number;
    streak: number;
  } | null;
}

export default function ProfilePage() {
  const queryClient = useQueryClient();
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isErasing, setIsErasing] = useState(false);
  const { t } = useTranslation();

  const { data: profile, isLoading } = useQuery<UserProfile>({
    queryKey: ["profile"],
    queryFn: async () => {
      const res = await fetch("/api/profile");
      if (!res.ok) throw new Error("Failed to fetch profile");
      const data = await res.json();
      return data.data;
    },
  });

  const { data: consentStatus } = useQuery<{ consented: boolean; consentAt: string | null }>({
    queryKey: ["gdpr-consent"],
    queryFn: async () => {
      const res = await fetch("/api/gdpr/consent");
      if (!res.ok) throw new Error("Failed to fetch consent");
      const data = await res.json();
      return data.data;
    },
  });

  async function handleConsent(granted: boolean) {
    const res = await fetch("/api/gdpr/consent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ granted }),
    });
    if (!res.ok) {
      toast.error("Failed to update consent");
      return;
    }
    queryClient.invalidateQueries({ queryKey: ["gdpr-consent"] });
    toast.success(granted ? "Consent recorded" : "Consent withdrawn");
  }

  async function handleExport() {
    setIsExporting(true);
    try {
      const res = await fetch("/api/gdpr/exports", { method: "POST" });
      if (!res.ok) {
        const result = await res.json();
        throw new Error(result.error || "Failed to export data");
      }
      const data = await res.json();
      window.open(`/api/gdpr/exports/${data.data.id}`, "_blank");
      toast.success("Data export ready — check your downloads");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to export data");
    } finally {
      setIsExporting(false);
    }
  }

  async function handleErase() {
    if (!window.confirm("This permanently erases your account and all associated data (GDPR right to erasure). This cannot be undone. Continue?")) return;
    setIsErasing(true);
    try {
      const res = await fetch("/api/gdpr/erase", { method: "POST" });
      if (!res.ok) {
        const result = await res.json();
        throw new Error(result.error || "Failed to erase account");
      }
      window.location.href = "/login";
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to erase account");
      setIsErasing(false);
    }
  }

  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    formState: { errors: profileErrors },
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    values: profile
      ? {
          firstName: profile.firstName,
          lastName: profile.lastName,
          phone: profile.phone || "",
          jobTitle: profile.jobTitle || "",
          department: profile.department || "",
          aiProvider: profile.aiProvider || "DEFAULT",
        }
      : undefined,
  });

  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    reset: resetPassword,
    formState: { errors: passwordErrors },
  } = useForm<PasswordFormData>({
    resolver: zodResolver(passwordSchema),
  });

  async function onProfileSubmit(data: ProfileFormData) {
    setIsUpdatingProfile(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const result = await res.json();
        throw new Error(result.error || "Failed to update profile");
      }

      queryClient.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Profile updated successfully");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update profile");
    } finally {
      setIsUpdatingProfile(false);
    }
  }

  async function onPasswordSubmit(data: PasswordFormData) {
    setIsChangingPassword(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: data.currentPassword,
          newPassword: data.newPassword,
        }),
      });

      if (!res.ok) {
        const result = await res.json();
        throw new Error(result.error || "Failed to change password");
      }

      resetPassword();
      toast.success("Password changed successfully");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to change password");
    } finally {
      setIsChangingPassword(false);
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

  if (!profile) return null;

  const initials = `${profile.firstName[0]}${profile.lastName[0]}`.toUpperCase();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">{t("profile.title")}</h2>
        <p className="text-muted-foreground">
          {t("profile.description")}
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t("profile.personalInfo")}</CardTitle>
            <CardDescription>{t("profile.personalInfoDescription")}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleProfileSubmit(onProfileSubmit)} className="space-y-4">
              <div className="flex items-center gap-4 mb-6">
                <Avatar className="h-20 w-20">
                  <AvatarImage src={profile.avatarUrl || undefined} />
                  <AvatarFallback className="text-lg">{initials}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium">
                    {profile.firstName} {profile.lastName}
                  </p>
                  <p className="text-sm text-muted-foreground">{profile.email}</p>
                  <div className="flex gap-2 mt-1">
                    <Badge variant="outline">{profile.role.name}</Badge>
                    <Badge variant={profile.status === "ACTIVE" ? "default" : "secondary"}>
                      {profile.status}
                    </Badge>
                  </div>
                </div>
              </div>

              <Separator />

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName">{t("profile.firstName")}</Label>
                  <Input id="firstName" {...registerProfile("firstName")} />
                  {profileErrors.firstName && (
                    <p className="text-sm text-destructive">{profileErrors.firstName.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">{t("profile.lastName")}</Label>
                  <Input id="lastName" {...registerProfile("lastName")} />
                  {profileErrors.lastName && (
                    <p className="text-sm text-destructive">{profileErrors.lastName.message}</p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">{t("profile.phone")}</Label>
                <Input id="phone" {...registerProfile("phone")} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="jobTitle">{t("profile.jobTitle")}</Label>
                <Input id="jobTitle" {...registerProfile("jobTitle")} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="department">{t("profile.department")}</Label>
                <Input id="department" {...registerProfile("department")} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="aiProvider">AI Assistant Provider</Label>
                <select
                  id="aiProvider"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  {...registerProfile("aiProvider")}
                >
                  <option value="DEFAULT">Organization default</option>
                  <option value="LOCAL">CyberAware Local AI</option>
                  <option value="OPENAI">OpenAI (GPT)</option>
                  <option value="ANTHROPIC">Anthropic Claude</option>
                  <option value="GOOGLE">Google Gemini</option>
                </select>
              </div>

              <Button type="submit" disabled={isUpdatingProfile}>
                {isUpdatingProfile ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    {t("profile.saveChanges")}
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                {t("profile.security")}
              </CardTitle>
              <CardDescription>{t("profile.securityDescription")}</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handlePasswordSubmit(onPasswordSubmit)} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="currentPassword">{t("profile.currentPassword")}</Label>
                  <Input id="currentPassword" type="password" {...registerPassword("currentPassword")} />
                  {passwordErrors.currentPassword && (
                    <p className="text-sm text-destructive">{passwordErrors.currentPassword.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="newPassword">{t("profile.newPassword")}</Label>
                  <Input id="newPassword" type="password" {...registerPassword("newPassword")} />
                  {passwordErrors.newPassword && (
                    <p className="text-sm text-destructive">{passwordErrors.newPassword.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">{t("profile.confirmNewPassword")}</Label>
                  <Input id="confirmPassword" type="password" {...registerPassword("confirmPassword")} />
                  {passwordErrors.confirmPassword && (
                    <p className="text-sm text-destructive">{passwordErrors.confirmPassword.message}</p>
                  )}
                </div>

                <Button type="submit" disabled={isChangingPassword}>
                  {isChangingPassword ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Changing...
                    </>
                   ) : (
                    t("profile.changePassword")
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t("profile.trainingLevel")}</CardTitle>
              <CardDescription>{t("profile.trainingLevelDescription")}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-lg px-4 py-1">
                  {profile.trainingLevel}
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                {t("profile.globalScore")}
              </CardTitle>
              <CardDescription>{t("profile.globalScoreDescription")}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-4">
                <div className="flex flex-col items-center gap-1 rounded-lg border border-white/[0.06] bg-[#141414] p-4">
                  <Zap className="h-5 w-5 text-yellow-500" />
                  <span className="text-2xl font-bold">{profile.userXP?.level ?? 1}</span>
                  <span className="text-xs text-muted-foreground">{t("profile.level")}</span>
                </div>
                <div className="flex flex-col items-center gap-1 rounded-lg border border-white/[0.06] bg-[#141414] p-4">
                  <TrendingUp className="h-5 w-5 text-blue-500" />
                  <span className="text-2xl font-bold">{profile.userXP?.totalXP ?? 0}</span>
                  <span className="text-xs text-muted-foreground">{t("profile.totalXP")}</span>
                </div>
                <div className="flex flex-col items-center gap-1 rounded-lg border border-white/[0.06] bg-[#141414] p-4">
                  <Flame className="h-5 w-5 text-orange-500" />
                  <span className="text-2xl font-bold">{profile.userXP?.streak ?? 0}</span>
                  <span className="text-xs text-muted-foreground">{t("profile.streak")}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="h-5 w-5" />
                {t("profile.badgesEarned")}
              </CardTitle>
              <CardDescription>{t("profile.badgesDescription")}</CardDescription>
            </CardHeader>
            <CardContent>
              {profile.userBadges.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {t("profile.noBadges")}
                </p>
              ) : (
                <>
                  <div className="grid grid-cols-4 gap-3">
                    {profile.userBadges.slice(0, 8).map((ub) => (
                      <div
                        key={ub.id}
                        className="flex flex-col items-center gap-1 rounded-lg border border-white/[0.06] bg-[#141414] p-3"
                      >
                        <div
                          className="flex h-10 w-10 items-center justify-center rounded-full"
                          style={{ backgroundColor: ub.badge.color + "20" }}
                        >
                          <Award className="h-5 w-5" style={{ color: ub.badge.color }} />
                        </div>
                        <span className="text-xs font-medium text-center leading-tight">
                          {ub.badge.name}
                        </span>
                      </div>
                    ))}
                  </div>
                  {profile.userBadges.length > 8 && (
                    <div className="mt-3 text-center">
                      <Link
                        href="/dashboard/leaderboard"
                        className="text-sm text-primary hover:underline"
                      >
                        View all {profile.userBadges.length} badges
                      </Link>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                {t("profile.certifications")}
              </CardTitle>
              <CardDescription>{t("profile.certificationsDescription")}</CardDescription>
            </CardHeader>
            <CardContent>
              {profile.certificates.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {t("profile.noCertifications")}
                </p>
              ) : (
                <div className="space-y-3">
                  {profile.certificates.map((cert) => (
                    <div
                      key={cert.id}
                      className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-[#141414] p-3"
                    >
                      <div className="space-y-0.5">
                        <p className="text-sm font-medium">{cert.course.title}</p>
                        <p className="text-xs text-muted-foreground">
                          Issued {new Date(cert.issuedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <Badge variant="outline" className="text-xs">
                        {cert.certificateId}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                {t("profile.lastLogin")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                {profile.lastLoginAt
                  ? `Last login was ${new Date(profile.lastLoginAt).toLocaleString()}`
                  : t("profile.noPreviousLogin")}
              </p>
              <Link href="/dashboard/training-history">
                <Button variant="outline" className="mt-3 w-full">
                  <Clock className="mr-2 h-4 w-4" />
                  {t("profile.viewTrainingHistory")}
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                {t("profile.notificationPreferences")}
              </CardTitle>
              <CardDescription>{t("profile.notificationPreferencesDescription")}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">{t("profile.emailNotifications")}</p>
                    <p className="text-xs text-muted-foreground">{t("profile.emailNotificationsHint")}</p>
                  </div>
                  <Switch
                    checked={profile.notifyEmail}
                    onCheckedChange={async (checked) => {
                      const res = await fetch("/api/profile", {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ notifyEmail: checked }),
                      });
                      if (res.ok) {
                        queryClient.invalidateQueries({ queryKey: ["profile"] });
                        toast.success("Notification preference updated");
                      }
                    }}
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">{t("profile.deadlineReminders")}</p>
                    <p className="text-xs text-muted-foreground">{t("profile.deadlineRemindersHint")}</p>
                  </div>
                  <Switch
                    checked={profile.notifyDeadline}
                    onCheckedChange={async (checked) => {
                      const res = await fetch("/api/profile", {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ notifyDeadline: checked }),
                      });
                      if (res.ok) {
                        queryClient.invalidateQueries({ queryKey: ["profile"] });
                        toast.success("Notification preference updated");
                      }
                    }}
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">{t("profile.quizResults")}</p>
                    <p className="text-xs text-muted-foreground">{t("profile.quizResultsHint")}</p>
                  </div>
                  <Switch
                    checked={profile.notifyQuizResult}
                    onCheckedChange={async (checked) => {
                      const res = await fetch("/api/profile", {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ notifyQuizResult: checked }),
                      });
                      if (res.ok) {
                        queryClient.invalidateQueries({ queryKey: ["profile"] });
                        toast.success("Notification preference updated");
                      }
                    }}
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">{t("profile.frequency")}</p>
                    <p className="text-xs text-muted-foreground">{t("profile.frequencyHint")}</p>
                  </div>
                  <Select
                    value={profile.notifyFrequency || "INSTANT"}
                    onValueChange={async (v) => {
                      if (!v) return;
                      const res = await fetch("/api/profile", {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ notifyFrequency: v }),
                      });
                      if (res.ok) {
                        queryClient.invalidateQueries({ queryKey: ["profile"] });
                        toast.success("Notification frequency updated");
                      }
                    }}
                  >
                    <SelectTrigger className="w-[160px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="INSTANT">{t("profile.instant")}</SelectItem>
                      <SelectItem value="DAILY_DIGEST">{t("profile.dailyDigest")}</SelectItem>
                      <SelectItem value="WEEKLY_DIGEST">{t("profile.weeklyDigest")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">{t("profile.channel")}</p>
                    <p className="text-xs text-muted-foreground">{t("profile.channelHint")}</p>
                  </div>
                  <Select
                    value={profile.notifyChannel || "IN_APP"}
                    onValueChange={async (v) => {
                      if (!v) return;
                      const res = await fetch("/api/profile", {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ notifyChannel: v }),
                      });
                      if (res.ok) {
                        queryClient.invalidateQueries({ queryKey: ["profile"] });
                        toast.success("Notification channel updated");
                      }
                    }}
                  >
                    <SelectTrigger className="w-[160px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="IN_APP">{t("profile.inApp")}</SelectItem>
                      <SelectItem value="EMAIL">{t("profile.email")}</SelectItem>
                      <SelectItem value="BOTH">{t("profile.both")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Data & Privacy (GDPR)
              </CardTitle>
              <CardDescription>
                Manage your personal data: consent, export (right of access), and erasure (right to be forgotten).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-[#141414] p-4">
                <div>
                  <p className="text-sm font-medium">Consent for data processing</p>
                  <p className="text-xs text-muted-foreground">
                    {consentStatus?.consented
                      ? `Consented on ${new Date(consentStatus.consentAt!).toLocaleDateString()} (v${"1.0"})`
                      : "You have not yet given your consent"}
                  </p>
                </div>
                {consentStatus?.consented ? (
                  <Button variant="outline" size="sm" onClick={() => handleConsent(false)}>
                    Withdraw
                  </Button>
                ) : (
                  <Button size="sm" onClick={() => handleConsent(true)}>
                    <CheckCircle2 className="mr-2 h-4 w-4" />
                    Give consent
                  </Button>
                )}
              </div>

              <Separator />

              <Button variant="outline" className="w-full" disabled={isExporting} onClick={handleExport}>
                {isExporting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Download className="mr-2 h-4 w-4" />
                )}
                Export my data (JSON)
              </Button>
              <p className="text-xs text-muted-foreground">
                Download a machine-readable copy of everything we store about you.
              </p>

              <Separator />

              <Button variant="destructive" className="w-full" disabled={isErasing} onClick={handleErase}>
                {isErasing ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="mr-2 h-4 w-4" />
                )}
                Erase my account and data
              </Button>
              <p className="text-xs text-muted-foreground">
                Permanently deletes your profile, progress, certificates, and chat history.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
