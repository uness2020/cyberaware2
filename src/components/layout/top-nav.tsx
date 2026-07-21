"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, LogOutIcon, User, Settings, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { NotificationDropdown } from "@/components/notifications/notification-dropdown";
import { GlobalSearch } from "@/components/layout/global-search";
import type { AuthUser } from "@/types";

interface TopNavProps {
  user: AuthUser;
  onMobileToggle?: () => void;
}

export function TopNav({ user, onMobileToggle }: TopNavProps) {
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isLoggingOutAll, setIsLoggingOutAll] = useState(false);

  const initials = `${user.firstName[0]}${user.lastName[0]}`.toUpperCase();

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } catch {
      // Handle error
    } finally {
      setIsLoggingOut(false);
    }
  }

  async function handleLogoutAll() {
    setIsLoggingOutAll(true);
    try {
      await fetch("/api/auth/logout-all", { method: "POST" });
      router.push("/login");
      router.refresh();
    } catch {
      // Handle error
    } finally {
      setIsLoggingOutAll(false);
    }
  }

  return (
    <header className="h-16 border-b border-white/[0.06] bg-[#0a0a0a] flex items-center justify-between px-6">
      <div className="flex items-center gap-4">
        {onMobileToggle && (
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden text-zinc-400 hover:text-zinc-200"
            onClick={onMobileToggle}
          >
            <Menu className="h-5 w-5" />
            <span className="sr-only">Toggle menu</span>
          </Button>
        )}
        <h1 className="text-lg font-semibold text-zinc-100">Dashboard</h1>
      </div>

      <div className="flex items-center gap-2">
        <GlobalSearch />
        <NotificationDropdown />

        <DropdownMenu>
          <DropdownMenuTrigger>
            <Button variant="ghost" className="relative h-9 w-9 rounded-full hover:bg-white/[0.06]">
              <Avatar className="h-9 w-9">
                <AvatarImage src={user.avatarUrl || undefined} alt={user.firstName} />
                <AvatarFallback className="bg-white/[0.06] text-zinc-300 text-sm font-medium">{initials}</AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56 bg-[#141414] border-white/[0.08]" align="end">
            <div className="flex items-center justify-start gap-2 p-2">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium text-zinc-100">{user.firstName} {user.lastName}</p>
                <p className="text-xs text-zinc-400">{user.email}</p>
              </div>
            </div>
            <DropdownMenuSeparator className="bg-white/[0.06]" />
            <DropdownMenuItem className="text-zinc-300 focus:bg-white/[0.06] focus:text-zinc-100" onClick={() => router.push("/dashboard/profile")}>
              <User className="mr-2 h-4 w-4" />
              Profile
            </DropdownMenuItem>
            {user.role.name === "ADMIN" && (
              <DropdownMenuItem className="text-zinc-300 focus:bg-white/[0.06] focus:text-zinc-100" onClick={() => router.push("/dashboard/settings")}>
                <Settings className="mr-2 h-4 w-4" />
                Settings
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator className="bg-white/[0.06]" />
            <DropdownMenuItem className="text-zinc-300 focus:bg-white/[0.06] focus:text-zinc-100" onClick={handleLogout} disabled={isLoggingOut}>
              <LogOut className="mr-2 h-4 w-4" />
              {isLoggingOut ? "Logging out..." : "Log out"}
            </DropdownMenuItem>
            <DropdownMenuItem className="text-zinc-300 focus:bg-white/[0.06] focus:text-zinc-100" onClick={handleLogoutAll} disabled={isLoggingOutAll}>
              <LogOutIcon className="mr-2 h-4 w-4" />
              {isLoggingOutAll ? "Logging out..." : "Logout from all devices"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
