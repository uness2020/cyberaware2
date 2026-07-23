"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, CheckCircle2, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useTranslation } from "@/lib/i18n";

const forgotPasswordSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
});

type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPasswordPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const { t } = useTranslation();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  async function onSubmit(data: ForgotPasswordFormData) {
    setIsLoading(true);
    try {
      await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      setIsSuccess(true);
    } catch {
      setIsSuccess(true);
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
            <CardTitle className="text-xl font-semibold text-zinc-100">{t("auth.forgotPassword")}</CardTitle>
            <p className="text-sm text-zinc-400">{t("auth.enterEmailForReset")}</p>
          </CardHeader>
          <CardContent>
            {isSuccess ? (
              <div className="text-center space-y-4">
                <CheckCircle2 className="h-12 w-12 text-zinc-200 mx-auto" />
                <p className="text-zinc-400 text-sm">
                  {t("auth.resetSuccessMessage")}
                </p>
                <Link href="/login" className="inline-flex items-center justify-center h-10 w-full rounded-lg border border-white/[0.08] bg-white/[0.04] text-sm font-medium text-zinc-300 hover:bg-white/[0.08] transition-colors">
                  {t("auth.backToLogin")}
                </Link>
              </div>
            ) : (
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

                <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-medium" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {t("auth.sending")}
                    </>
                  ) : (
                    t("auth.sendResetLink")
                  )}
                </Button>

                <Link href="/login" className="inline-flex items-center justify-center h-10 w-full text-sm font-medium text-zinc-400 hover:text-zinc-200 transition-colors">
                  {t("auth.backToLogin")}
                </Link>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
