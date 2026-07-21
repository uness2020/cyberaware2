"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Providers } from "@/components/providers";
import { Sidebar } from "@/components/layout/sidebar";
import { TopNav } from "@/components/layout/top-nav";
import { Skeleton } from "@/components/ui/skeleton";
import { AIBubble } from "@/components/ai/ai-bubble";
import type { AuthUser } from "@/types";

function DashboardSkeleton() {
  return (
    <div className="flex h-screen bg-[#0a0a0a]">
      <div className="w-64 border-r border-white/[0.06] p-4">
        <div className="flex items-center gap-2 mb-8">
          <Skeleton className="h-8 w-8 rounded-lg bg-white/[0.04]" />
          <Skeleton className="h-6 w-24 bg-white/[0.04]" />
        </div>
        <div className="space-y-1">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-10 w-full rounded-lg bg-white/[0.04]" />
          ))}
        </div>
      </div>
      <div className="flex-1 flex flex-col">
        <div className="h-16 border-b border-white/[0.06] flex items-center justify-between px-6">
          <Skeleton className="h-6 w-32 bg-white/[0.04]" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-9 rounded-full bg-white/[0.04]" />
          </div>
        </div>
        <main className="flex-1 p-6">
          <Skeleton className="h-8 w-48 mb-6 bg-white/[0.04]" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-32 rounded-xl bg-white/[0.04]" />
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}

function DashboardContent({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    async function fetchUser() {
      try {
        const res = await fetch("/api/auth/me");
        if (!res.ok) {
          router.push("/login");
          return;
        }
        const data = await res.json();
        if (!data.success) {
          router.push("/login");
          return;
        }
        setUser(data.data);
      } catch {
        router.push("/login");
      } finally {
        setLoading(false);
      }
    }

    fetchUser();
  }, [router]);

  if (loading) {
    return <DashboardSkeleton />;
  }

  if (!user) {
    return null;
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar
        user={user}
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
        mobileOpen={mobileSidebarOpen}
        onMobileToggle={() => setMobileSidebarOpen(!mobileSidebarOpen)}
      />
      <div className="flex-1 flex flex-col overflow-hidden">
        <TopNav user={user} onMobileToggle={() => setMobileSidebarOpen(!mobileSidebarOpen)} />
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
      <AIBubble />
    </div>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Providers>
      <DashboardContent>{children}</DashboardContent>
    </Providers>
  );
}
