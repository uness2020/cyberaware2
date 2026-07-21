"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Shield, Smartphone, Key, Monitor, AlertTriangle, CheckCircle, XCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface SecurityOverview { totalUsers: number; usersWith2FA: number; twoFactorRate: number; failedLoginsToday: number; lockedUsers: number; totalSessions: number }
interface TwoFactorStatus { enabled: boolean; verified: boolean }
interface LoginEntry { id: string; ipAddress: string | null; userAgent: string | null; success: boolean; failureReason: string | null; createdAt: string }
interface DeviceEntry { id: string; deviceName: string | null; deviceType: string | null; ipAddress: string | null; lastActiveAt: string }

export default function SecurityPage() {
  const queryClient = useQueryClient();
  const [password, setPassword] = useState("");

  const { data: overview } = useQuery<SecurityOverview>({
    queryKey: ["security-overview"],
    queryFn: async () => { const r = await fetch("/api/security"); if (!r.ok) throw new Error("Failed"); const d = await r.json(); return d.data; },
  });

  const { data: twoFactor } = useQuery<TwoFactorStatus>({
    queryKey: ["two-factor-status"],
    queryFn: async () => { const r = await fetch("/api/security/two-factor"); const d = await r.json(); return d.data; },
  });

  const { data: sessionsData } = useQuery<{ loginHistory: LoginEntry[]; deviceSessions: DeviceEntry[] }>({
    queryKey: ["security-sessions"],
    queryFn: async () => { const r = await fetch("/api/security/sessions"); const d = await r.json(); return d.data; },
  });

  const setup2FAMutation = useMutation({
    mutationFn: async () => { const r = await fetch("/api/security/two-factor", { method: "POST" }); if (!r.ok) throw new Error("Failed"); return r.json(); },
    onSuccess: (data) => { toast.success("2FA secret generated. In production, scan the QR code with an authenticator app."); },
    onError: (e: Error) => toast.error(e.message),
  });

  const disable2FAMutation = useMutation({
    mutationFn: async () => { const r = await fetch("/api/security/two-factor", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "disable", password }) }); if (!r.ok) { const d = await r.json(); throw new Error(d.error); } return r.json(); },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["two-factor-status"] }); setPassword(""); toast.success("2FA disabled"); },
    onError: (e: Error) => toast.error(e.message),
  });

  const revokeDeviceMutation = useMutation({
    mutationFn: async (id: string) => { const r = await fetch(`/api/security/sessions/${id}`, { method: "DELETE" }); if (!r.ok) throw new Error("Failed"); },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["security-sessions"] }); toast.success("Session revoked"); },
  });

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-100">Security Center</h1>
        <p className="text-zinc-400 text-sm">Manage security settings, 2FA, sessions, and monitor activity</p>
      </div>

      {overview && (
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="bg-[#141414] border-white/[0.06]">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-zinc-400 text-sm">2FA Adoption</p>
                  <p className="text-2xl font-bold text-zinc-100">{overview.twoFactorRate}%</p>
                </div>
                <div className="h-12 w-12 rounded-xl bg-emerald-500/10 flex items-center justify-center"><Shield className="h-6 w-6 text-emerald-400" /></div>
              </div>
              <p className="text-xs text-zinc-500 mt-3">{overview.usersWith2FA}/{overview.totalUsers} users</p>
            </CardContent>
          </Card>
          <Card className="bg-[#141414] border-white/[0.06]">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-zinc-400 text-sm">Failed Logins (Today)</p>
                  <p className="text-2xl font-bold text-zinc-100">{overview.failedLoginsToday}</p>
                </div>
                <div className="h-12 w-12 rounded-xl bg-red-500/10 flex items-center justify-center"><AlertTriangle className="h-6 w-6 text-red-400" /></div>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-[#141414] border-white/[0.06]">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-zinc-400 text-sm">Active Sessions</p>
                  <p className="text-2xl font-bold text-zinc-100">{overview.totalSessions}</p>
                </div>
                <div className="h-12 w-12 rounded-xl bg-blue-500/10 flex items-center justify-center"><Monitor className="h-6 w-6 text-blue-400" /></div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Tabs defaultValue="2fa" className="space-y-4">
        <TabsList className="bg-[#141414] border border-white/[0.06]">
          <TabsTrigger value="2fa" className="data-[state=active]:bg-white/[0.06]"><Key className="h-4 w-4 mr-2" />Two-Factor Auth</TabsTrigger>
          <TabsTrigger value="devices" className="data-[state=active]:bg-white/[0.06]"><Smartphone className="h-4 w-4 mr-2" />Devices</TabsTrigger>
          <TabsTrigger value="history" className="data-[state=active]:bg-white/[0.06]"><Monitor className="h-4 w-4 mr-2" />Login History</TabsTrigger>
        </TabsList>

        <TabsContent value="2fa">
          <Card className="bg-[#141414] border-white/[0.06]">
            <CardHeader><CardTitle className="text-zinc-100">Two-Factor Authentication</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-lg bg-white/[0.02] border border-white/[0.04]">
                <div>
                  <p className="text-sm font-medium text-zinc-200">2FA Status</p>
                  <p className="text-xs text-zinc-500">Add an extra layer of security to your account</p>
                </div>
                <Badge className={twoFactor?.enabled ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "bg-zinc-500/10 text-zinc-400 border border-zinc-500/20"}>
                  {twoFactor?.enabled ? "Enabled" : "Disabled"}
                </Badge>
              </div>
              {!twoFactor?.enabled ? (
                <Button onClick={() => setup2FAMutation.mutate()} disabled={setup2FAMutation.isPending} className="bg-white/[0.08] hover:bg-white/[0.1] text-zinc-200 border border-white/[0.08]">
                  {setup2FAMutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Key className="h-4 w-4 mr-2" />}
                  Enable 2FA
                </Button>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm text-zinc-400">Enter your password to disable 2FA:</p>
                  <div className="flex gap-2">
                    <Input type="password" placeholder="Current password" value={password} onChange={(e) => setPassword(e.target.value)} className="bg-white/[0.04] border-white/[0.08] text-zinc-200" />
                    <Button variant="destructive" onClick={() => disable2FAMutation.mutate()} disabled={!password || disable2FAMutation.isPending} className="bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20">
                      Disable
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="devices">
          <Card className="bg-[#141414] border-white/[0.06]">
            <CardHeader><CardTitle className="text-zinc-100">Device Sessions</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {sessionsData?.deviceSessions.map((d) => (
                <div key={d.id} className="flex items-center gap-4 p-3 rounded-lg bg-white/[0.02] border border-white/[0.04]">
                  <Smartphone className="h-5 w-5 text-zinc-400" />
                  <div className="flex-1">
                    <p className="text-sm text-zinc-200">{d.deviceName || "Unknown Device"}</p>
                    <p className="text-xs text-zinc-500">{d.ipAddress || "Unknown IP"} - Last active: {new Date(d.lastActiveAt).toLocaleString()}</p>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => revokeDeviceMutation.mutate(d.id)} className="text-red-400 hover:text-red-300 hover:bg-red-500/10">Revoke</Button>
                </div>
              ))}
              {sessionsData?.deviceSessions.length === 0 && <p className="text-zinc-500 text-sm">No device sessions.</p>}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card className="bg-[#141414] border-white/[0.06]">
            <CardHeader><CardTitle className="text-zinc-100">Login History</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {sessionsData?.loginHistory.map((l) => (
                <div key={l.id} className="flex items-center gap-4 p-3 rounded-lg bg-white/[0.02] border border-white/[0.04]">
                  {l.success ? <CheckCircle className="h-5 w-5 text-emerald-400" /> : <XCircle className="h-5 w-5 text-red-400" />}
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className={`text-xs ${l.success ? "border-emerald-500/20 text-emerald-400" : "border-red-500/20 text-red-400"}`}>{l.success ? "Success" : "Failed"}</Badge>
                      {l.failureReason && <span className="text-xs text-zinc-500">{l.failureReason}</span>}
                    </div>
                    <p className="text-xs text-zinc-500 mt-1">{l.ipAddress || "Unknown"} - {l.userAgent?.slice(0, 60) || "Unknown"}...</p>
                  </div>
                  <span className="text-xs text-zinc-500">{new Date(l.createdAt).toLocaleString()}</span>
                </div>
              ))}
              {sessionsData?.loginHistory.length === 0 && <p className="text-zinc-500 text-sm">No login history.</p>}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
