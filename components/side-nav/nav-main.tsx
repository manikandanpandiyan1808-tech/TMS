"use client"

import { usePathname } from "next/navigation"
import Link from "next/link"

import {
  SidebarGroup,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"

export function NavMain({
  items,
}: {
  items: {
    title: string
    url: string
    icon?: React.ElementType
    items?: {
      icon?: React.ElementType
      title: string
      url: string
    }[]
  }[]
}) {
  const pathname = usePathname()
  const { isMobile, setOpenMobile } = useSidebar()

  return (
    <SidebarGroup className="group-data-[collapsible=icon]:px-0">
      <SidebarMenu>
        {items.map((item) => {
          // The dashboard lives at the admin root, so it must only match
          // exactly — otherwise every nested module keeps it active too.
          const isActive =
            item.url === "/ui/admin"
              ? pathname === item.url || pathname === `${item.url}/`
              : pathname === item.url || pathname.startsWith(`${item.url}/`)

          return (
            <SidebarMenuItem key={item.title} className="group-data-[collapsible=icon]:mx-auto">
              <SidebarMenuButton
                render={<Link href={item.url} />}
                tooltip={item.title}
                isActive={isActive}
                onClick={() => {
                  if (isMobile) setOpenMobile(false)
                }}
                className="h-10 md:h-8"
              >
                {item.icon && <item.icon />}
                <span>{item.title}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )
        })}
      </SidebarMenu>
    </SidebarGroup>
  )
}
