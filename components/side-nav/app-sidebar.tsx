"use client"

import * as React from "react"
import {
  BarChart3,
  CalendarClock,
  CalendarDays,
  LayoutDashboard,
  Trees,
  Wallet,
} from "lucide-react"
import { NavMain } from "@/components/side-nav/nav-main"
import { NavUser } from "@/components/side-nav/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@/components/ui/sidebar"

const navMain = [
  {
    title: "Dashboard",
    url: "/ui/admin",
    icon: LayoutDashboard,
  },
  {
    title: "Booking Slots",
    url: "/ui/admin/slots",
    icon: CalendarClock,
  },
  {
    title: "Reports",
    url: "/ui/admin/reports",
    icon: BarChart3,
  },
  {
    title: "Expenses",
    url: "/ui/admin/expenses",
    icon: Wallet,
  },
   {
    title: "Staff",
    url: "/ui/admin/staff",
    icon: CalendarDays,
  },
]

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const [user, setUser] = React.useState({
    userName: "User",
    email: "",
    avatar: "",
  });

  React.useEffect(() => {
    const syncUser = () => {
      try {
        const stored = localStorage.getItem("tms_user");
        if (stored) {
          const parsed = JSON.parse(stored);
          setUser({
            userName: parsed.name || parsed.email || "User",
            email: parsed.email || "",
            avatar: "",
          });
        }
      } catch {
        // ignore invalid stored user
      }
    };

    syncUser();
    window.addEventListener("tms_user_updated", syncUser);
    window.addEventListener("storage", syncUser);

    return () => {
      window.removeEventListener("tms_user_updated", syncUser);
      window.removeEventListener("storage", syncUser);
    };
  }, []);

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader className="h-16 justify-center border-b border-slate-200 px-3 pr-12 group-data-[collapsible=icon]:px-0 md:pr-3">
        <div className="flex min-w-0 items-center gap-2.5 group-data-[collapsible=icon]:justify-center">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <img src="/images/logo.png" alt="Game On logo" className="rounded-md" />
          </div>
          <div className="min-w-0 group-data-[collapsible=icon]:hidden">
            <p className="truncate text-sm font-semibold text-slate-900">TMS</p>
            <p className="truncate text-xs text-slate-500">Admin workspace</p>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={navMain} />
      </SidebarContent>
      <SidebarFooter className="border-t border-slate-200 p-3 group-data-[collapsible=icon]:px-0">
        <NavUser user={user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
