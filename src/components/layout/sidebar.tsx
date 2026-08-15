"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n";
import {
  LayoutDashboard,
  Users,
  UserCog,
  Settings,
  Shield,
  BookOpen,
  Brain,
  FolderOpen,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  ClipboardCheck,
  Trophy,
  Route,
  BarChart3,
  Award,
  Search,
  History,
  Lock,
  FileText,
  Bell,
  Clock,
  Store,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { AuthUser } from "@/types";

interface SidebarProps {
  user: AuthUser;
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen?: boolean;
  onMobileToggle?: () => void;
}

interface NavItem {
  titleKey: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: string[];
}

const navItems: NavItem[] = [
  {
    titleKey: "nav.dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    roles: ["USER", "MANAGER", "ADMIN"],
  },
  {
    titleKey: "nav.courses",
    href: "/dashboard/courses",
    icon: BookOpen,
    roles: ["USER", "MANAGER", "ADMIN"],
  },
  {
    titleKey: "nav.quizzes",
    href: "/dashboard/quizzes",
    icon: Brain,
    roles: ["USER", "MANAGER", "ADMIN"],
  },
  {
    titleKey: "nav.myCourses",
    href: "/dashboard/my-courses",
    icon: GraduationCap,
    roles: ["USER"],
  },
  {
    titleKey: "nav.myQuizzes",
    href: "/dashboard/my-quizzes",
    icon: ClipboardCheck,
    roles: ["USER"],
  },
  {
    titleKey: "nav.trainingHistory",
    href: "/dashboard/training-history",
    icon: Clock,
    roles: ["USER", "MANAGER", "ADMIN"],
  },
  {
    titleKey: "nav.leaderboard",
    href: "/dashboard/leaderboard",
    icon: Trophy,
    roles: ["USER", "MANAGER", "ADMIN"],
  },
  {
    titleKey: "nav.learningPaths",
    href: "/dashboard/learning-paths",
    icon: Route,
    roles: ["USER", "MANAGER", "ADMIN"],
  },
  {
    titleKey: "nav.certificates",
    href: "/dashboard/certificates",
    icon: Award,
    roles: ["USER", "MANAGER", "ADMIN"],
  },
  {
    titleKey: "nav.analytics",
    href: "/dashboard/analytics",
    icon: BarChart3,
    roles: ["MANAGER", "ADMIN"],
  },
  {
    titleKey: "nav.reports",
    href: "/dashboard/reports",
    icon: FileText,
    roles: ["MANAGER", "ADMIN"],
  },
  {
    titleKey: "nav.courseVersions",
    href: "/dashboard/course-versions",
    icon: History,
    roles: ["ADMIN"],
  },
  {
    titleKey: "nav.audit",
    href: "/dashboard/audit",
    icon: History,
    roles: ["ADMIN"],
  },
  {
    titleKey: "nav.security",
    href: "/dashboard/security",
    icon: Lock,
    roles: ["ADMIN"],
  },
  {
    titleKey: "nav.scheduledNotifications",
    href: "/dashboard/notifications/scheduled",
    icon: Bell,
    roles: ["ADMIN"],
  },
  {
    titleKey: "nav.categories",
    href: "/dashboard/categories",
    icon: FolderOpen,
    roles: ["MANAGER", "ADMIN"],
  },
  {
    titleKey: "nav.marketplace",
    href: "/dashboard/marketplace",
    icon: Store,
    roles: ["ADMIN"],
  },
  {
    titleKey: "nav.users",
    href: "/dashboard/users",
    icon: Users,
    roles: ["ADMIN"],
  },
  {
    titleKey: "nav.teams",
    href: "/dashboard/teams",
    icon: UserCog,
    roles: ["ADMIN", "MANAGER"],
  },
  {
    titleKey: "nav.profile",
    href: "/dashboard/profile",
    icon: Shield,
    roles: ["USER", "MANAGER", "ADMIN"],
  },
  {
    titleKey: "nav.settings",
    href: "/dashboard/settings",
    icon: Settings,
    roles: ["ADMIN"],
  },
];

function SidebarNav({
  user,
  collapsed,
  onToggle,
  onNavClick,
}: {
  user: AuthUser;
  collapsed: boolean;
  onToggle?: () => void;
  onNavClick?: () => void;
}) {
  const pathname = usePathname();
  const { t } = useTranslation();

  const filteredNavItems = navItems.filter((item) =>
    item.roles.includes(user.role.name)
  );

  return (
    <>
      <div className="flex h-16 items-center border-b border-white/[0.06] px-4">
        <Link href="/dashboard" className="flex items-center gap-2.5" onClick={onNavClick}>
          <div className="w-8 h-8 rounded-lg bg-white/[0.08] flex items-center justify-center flex-shrink-0">
            <span className="text-zinc-100 font-bold text-sm">CA</span>
          </div>
          {!collapsed && (
            <span className="text-lg font-bold tracking-tight">CyberAware</span>
          )}
        </Link>
      </div>

      <ScrollArea className="flex-1 py-3">
        <nav className="space-y-0.5 px-2">
          {filteredNavItems.map((item) => {
            const isActive = pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(item.href));
            const title = t(item.titleKey);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                  isActive
                    ? "bg-white/[0.06] text-zinc-100"
                    : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]"
                )}
                title={collapsed ? title : undefined}
                onClick={onNavClick}
              >
                <item.icon className={cn("h-4 w-4 flex-shrink-0", isActive && "text-zinc-100")} />
                {!collapsed && <span>{title}</span>}
              </Link>
            );
          })}
        </nav>
      </ScrollArea>

      {onToggle && (
        <div className="border-t border-white/[0.06] p-2">
          <Button
            variant="ghost"
            size="icon"
            className="w-full text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]"
            onClick={onToggle}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </Button>
        </div>
      )}
    </>
  );
}

export function Sidebar({ user, collapsed, onToggle, mobileOpen, onMobileToggle }: SidebarProps) {
  return (
    <>
      <aside
        className={cn(
          "relative hidden md:flex flex-col border-r border-white/[0.06] bg-sidebar transition-all duration-300",
          collapsed ? "w-16" : "w-64"
        )}
      >
        <SidebarNav user={user} collapsed={collapsed} onToggle={onToggle} />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={onMobileToggle}>
        <SheetContent side="left" showCloseButton={false} className="w-64 p-0 bg-sidebar border-white/[0.06]">
          <SheetHeader className="sr-only">
            <SheetTitle>Navigation</SheetTitle>
          </SheetHeader>
          <SidebarNav
            user={user}
            collapsed={false}
            onNavClick={onMobileToggle}
          />
        </SheetContent>
      </Sheet>
    </>
  );
}
