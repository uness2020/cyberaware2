"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, KeyRound, Loader2, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { useTranslation } from "@/lib/i18n";

const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
  rememberMe: z.boolean().optional(),
});

type LoginFormData = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [ssoEnabled, setSsoEnabled] = useState(false);
  const [isSsoLoading, setIsSsoLoading] = useState(false);
  const { t } = useTranslation();

  useEffect(() => {
    fetch("/api/auth/sso/status")
      .then((res) => res.json())
      .then((data) => setSsoEnabled(data?.success && data?.data?.enabled))
      .catch(() => {});
  }, []);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  async function onSubmit(data: LoginFormData) {
    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.error || "Login failed");
      }

      toast.success("Welcome back!");
      const user = result.data;
      if (user?.role === "ADMIN" || user?.role === "MANAGER") {
        router.push("/dashboard");
      } else {
        router.push("/dashboard/my-courses");
      }
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Login failed");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0a0a0a] p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-10">
          <Link href="/" className="inline-flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white/[0.08] flex items-center justify-center">
              <Shield className="h-6 w-6 text-zinc-200" />
            </div>
            <span className="text-2xl font-bold tracking-tight text-zinc-100">CyberAware</span>
          </Link>
        </div>

        <Card className="bg-[#141414] border-white/[0.08] shadow-2xl">
          <CardHeader className="space-y-1 text-center pb-6">
            <CardTitle className="text-xl font-semibold text-zinc-100">{t("auth.welcomeBack")}</CardTitle>
            <p className="text-sm text-zinc-400">{t("auth.signInToContinue")}</p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-zinc-300 text-sm">{t("auth.email")}</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="name@company.com"
                  className="bg-white/[0.04] border-white/[0.08] text-zinc-100 placeholder:text-zinc-500 focus:border-primary focus:ring-primary/20"
                  {...register("email")}
                  aria-invalid={!!errors.email}
                />
                {errors.email && (
                  <p className="text-sm text-destructive">{errors.email.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password" className="text-zinc-300 text-sm">{t("auth.password")}</Label>
                  <Link
                    href="/forgot-password"
                    className="text-sm text-zinc-300 hover:text-zinc-100 transition-colors"
                  >
                    {t("auth.forgotPassword")}
                  </Link>
                </div>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    className="bg-white/[0.04] border-white/[0.08] text-zinc-100 placeholder:text-zinc-500 focus:border-primary focus:ring-primary/20"
                    {...register("password")}
                    aria-invalid={!!errors.password}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full px-3 hover:bg-transparent text-zinc-500 hover:text-zinc-300"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                {errors.password && (
                  <p className="text-sm text-destructive">{errors.password.message}</p>
                )}
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="rememberMe"
                  className="border-white/[0.15] data-[state=checked]:bg-zinc-200 data-[state=checked]:border-zinc-200"
                  onCheckedChange={(checked) => {
                    setValue("rememberMe", checked === true);
                  }}
                />
                <Label htmlFor="rememberMe" className="text-sm font-normal text-zinc-400 cursor-pointer">
                  {t("auth.rememberMe")}
                </Label>
              </div>

              <Button
                type="submit"
                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-medium"
                disabled={isLoading}
              >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        {t("auth.signingIn")}
                      </>
                    ) : (
                      t("auth.signIn")
                    )}
              </Button>
            </form>

            {ssoEnabled && (
              <>
                <div className="flex items-center gap-3 my-5">
                  <div className="h-px flex-1 bg-white/[0.06]" />
                  <span className="text-xs text-zinc-500">OR</span>
                  <div className="h-px flex-1 bg-white/[0.06]" />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full border-white/[0.12] text-zinc-200 hover:bg-white/[0.06]"
                  disabled={isSsoLoading}
                  onClick={() => {
                    setIsSsoLoading(true);
                    window.location.href = "/api/auth/sso";
                  }}
                >
                  {isSsoLoading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <KeyRound className="mr-2 h-4 w-4" />
                  )}
                  Sign in with SSO
                </Button>
              </>
            )}

            <div className="mt-8 pt-6 border-t border-white/[0.06] text-center">
              <p className="text-xs text-zinc-500 mb-3">{t("auth.demoAccounts")}</p>
              <div className="space-y-1 text-xs text-zinc-500 font-mono">
                <p>admin@cyberaware.com / Admin123!</p>
                <p>manager@cyberaware.com / Manager123!</p>
                <p>user@cyberaware.com / User123!</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
