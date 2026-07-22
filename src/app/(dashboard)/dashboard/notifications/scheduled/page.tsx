"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Bell, Plus, Trash2, Clock, CheckCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface ScheduledNotification {
  id: string;
  title: string;
  message: string;
  type: string | null;
  channel: string | null;
  scheduledAt: string;
  sentAt: string | null;
  recurring: boolean;
  cronExpr: string | null;
}

export default function ScheduledNotificationsPage() {
  const queryClient = useQueryClient();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [type, setType] = useState("INFO");
  const [channel, setChannel] = useState("IN_APP");
  const [scheduledAt, setScheduledAt] = useState("");
  const [recurring, setRecurring] = useState(false);
  const [cronExpr, setCronExpr] = useState("");

  const { data, isLoading } = useQuery<{
    items: ScheduledNotification[];
    total: number;
    page: number;
    totalPages: number;
  }>({
    queryKey: ["scheduled-notifications"],
    queryFn: async () => {
      const r = await fetch("/api/notifications/scheduled");
      if (!r.ok) throw new Error("Failed");
      const d = await r.json();
      return d.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const r = await fetch("/api/notifications/scheduled", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          message,
          type,
          channel,
          scheduledAt,
          recurring,
          cronExpr: recurring ? cronExpr : undefined,
        }),
      });
      if (!r.ok) {
        const d = await r.json();
        throw new Error(d.error);
      }
      return r.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["scheduled-notifications"] });
      setIsCreateOpen(false);
      setTitle("");
      setMessage("");
      setType("INFO");
      setChannel("IN_APP");
      setScheduledAt("");
      setRecurring(false);
      setCronExpr("");
      toast.success("Scheduled notification created");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const r = await fetch(`/api/notifications/scheduled/${id}`, { method: "DELETE" });
      if (!r.ok) throw new Error("Failed");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["scheduled-notifications"] });
      toast.success("Deleted");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const items = data?.items || [];
  const pending = items.filter((n) => !n.sentAt).length;
  const sent = items.filter((n) => !!n.sentAt).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Scheduled Notifications</h2>
          <p className="text-muted-foreground">Manage automated notifications and reminders</p>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Schedule Notification
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Schedule Notification</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Title</label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Notification title" />
              </div>
              <div>
                <label className="text-sm font-medium">Message</label>
                <Input value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Notification message" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Type</label>
                  <Select value={type} onValueChange={(v) => v && setType(v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="INFO">Info</SelectItem>
                      <SelectItem value="WARNING">Warning</SelectItem>
                      <SelectItem value="DEADLINE">Deadline</SelectItem>
                      <SelectItem value="REMINDER">Reminder</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium">Channel</label>
                  <Select value={channel} onValueChange={(v) => v && setChannel(v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="IN_APP">In-App</SelectItem>
                      <SelectItem value="EMAIL">Email</SelectItem>
                      <SelectItem value="BOTH">Both</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium">Scheduled At</label>
                <Input
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="recurring"
                  checked={recurring}
                  onChange={(e) => setRecurring(e.target.checked)}
                  className="h-4 w-4"
                />
                <label htmlFor="recurring" className="text-sm font-medium">Recurring</label>
              </div>
              {recurring && (
                <div>
                  <label className="text-sm font-medium">Cron Expression</label>
                  <Input
                    value={cronExpr}
                    onChange={(e) => setCronExpr(e.target.value)}
                    placeholder="e.g. 0 9 * * 1 (every Monday at 9am)"
                  />
                </div>
              )}
              <Button
                onClick={() => createMutation.mutate()}
                disabled={!title || !message || !scheduledAt || createMutation.isPending}
                className="w-full"
              >
                {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Schedule
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total</CardTitle>
            <Bell className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data?.total || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
            <Clock className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pending}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Sent</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{sent}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="pt-6">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : items.length === 0 ? (
            <div className="text-center py-8">
              <Bell className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-lg font-medium">No scheduled notifications</p>
              <p className="text-sm text-muted-foreground mt-1">Create one to get started</p>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((notif) => (
                <div
                  key={notif.id}
                  className="flex items-center justify-between p-4 rounded-lg border border-white/[0.06] bg-white/[0.02]"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium truncate">{notif.title}</p>
                      <Badge variant="outline">{notif.type || "INFO"}</Badge>
                      {notif.recurring && <Badge variant="secondary">Recurring</Badge>}
                      {notif.sentAt ? (
                        <Badge className="bg-green-500/20 text-green-400">Sent</Badge>
                      ) : (
                        <Badge className="bg-yellow-500/20 text-yellow-400">Pending</Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground truncate mt-1">{notif.message}</p>
                    <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                      <span>Scheduled: {new Date(notif.scheduledAt).toLocaleString()}</span>
                      {notif.channel && <span>Channel: {notif.channel}</span>}
                      {notif.cronExpr && <span>Cron: {notif.cronExpr}</span>}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteMutation.mutate(notif.id)}
                    disabled={deleteMutation.isPending}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
