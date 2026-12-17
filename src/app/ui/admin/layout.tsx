import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { SidebarProvider } from "@/components/ui/sidebar"
import { AppSidebar } from "@/components/side-nav/app-sidebar"
import { SessionGuard } from "@/components/auth/session-guard"
import { AUTH_COOKIE_NAME, verifyAuthToken } from "@/lib/auth"

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies()
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value
  const session = await verifyAuthToken(token)

  if (!session) {
    redirect(token ? "/ui/login?expired=1" : "/ui/login")
  }

  return (
    <SidebarProvider className="h-svh overflow-hidden bg-slate-100">
      <SessionGuard />
      <AppSidebar />
      <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </main>
    </SidebarProvider>
  )
}
