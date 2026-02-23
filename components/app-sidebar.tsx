"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  Megaphone,
  Bookmark,
  Users,
  Bell,
  QrCode,
  Settings,
  Shield,
  LogOut,
  Sun,
  Moon,
  ChevronLeft,
  ChevronRight,
  UserCog,
} from "lucide-react"
import { useTheme } from "next-themes"
import { useUser } from "@/components/user-provider"
import { useTranslation } from "@/hooks/use-translation"
import { signOut } from "@/app/auth/actions"
import { useState } from "react"

const mainNavKeys = [
  { key: "nav.dashboard", href: "/dashboard", icon: LayoutDashboard },
  { key: "nav.feed", href: "/dashboard/feed", icon: Megaphone },
  { key: "nav.bookmarks", href: "/dashboard/bookmarks", icon: Bookmark },
  { key: "nav.communities", href: "/dashboard/communities", icon: Users },
  { key: "nav.notifications", href: "/dashboard/notifications", icon: Bell },
  { key: "nav.qrScanner", href: "/dashboard/qr", icon: QrCode },
]

const adminNavKeys = [
  { key: "nav.adminPanel", href: "/dashboard/admin", icon: Shield },
  { key: "nav.userManagement", href: "/dashboard/admin/users", icon: UserCog, adminOnly: true },
]

export function AppSidebar() {
  const pathname = usePathname()
  const { user } = useUser()
  const { t } = useTranslation()
  const { theme, setTheme } = useTheme()
  const [collapsed, setCollapsed] = useState(false)
  const isAdminOrMod = user.role === "admin" || user.role === "moderator"
  const isAdmin = user.role === "admin"

  return (
    <aside
      className={`${
        collapsed ? "w-16" : "w-64"
      } flex h-screen flex-col border-r border-sidebar-border bg-sidebar transition-all duration-200`}
    >
      {/* Logo */}
      <div className="flex h-14 items-center justify-between border-b border-sidebar-border px-4">
        {!collapsed && (
          <Link href="/dashboard" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sidebar-primary">
              <Megaphone className="h-4 w-4 text-sidebar-primary-foreground" />
            </div>
            <span className="text-sm font-semibold text-sidebar-foreground">
              PrimeBoard
            </span>
          </Link>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="flex h-7 w-7 items-center justify-center rounded-md text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 overflow-y-auto px-2 py-3" aria-label="Main navigation">
        <ul className="flex flex-col gap-0.5">
          {mainNavKeys.map((item) => {
            const label = t(item.key)
            const isActive =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(item.href))
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-sidebar-accent text-sidebar-primary"
                      : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                  } ${collapsed ? "justify-center px-0" : ""}`}
                  title={collapsed ? label : undefined}
                >
                  <item.icon className="h-4.5 w-4.5 shrink-0" />
                  {!collapsed && <span>{label}</span>}
                </Link>
              </li>
            )
          })}
        </ul>

        {isAdminOrMod && (
          <>
            {!collapsed && (
              <div className="mt-6 mb-2 px-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/40">
                  {t("nav.admin")}
                </span>
              </div>
            )}
            {collapsed && <div className="my-3 border-t border-sidebar-border" />}
            <ul className="flex flex-col gap-0.5">
              {adminNavKeys
                .filter((item) => !item.adminOnly || isAdmin)
                .map((item) => {
                const label = t(item.key)
                const isActive =
                  pathname === item.href ||
                  (item.href !== "/dashboard/admin" && pathname.startsWith(item.href))
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-sidebar-accent text-sidebar-primary"
                          : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                      } ${collapsed ? "justify-center px-0" : ""}`}
                      title={collapsed ? label : undefined}
                    >
                      <item.icon className="h-4.5 w-4.5 shrink-0" />
                      {!collapsed && <span>{label}</span>}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </nav>

      {/* Footer */}
      <div className="border-t border-sidebar-border px-2 py-3">
        <div className="flex flex-col gap-0.5">
          {/* Theme toggle */}
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground ${
              collapsed ? "justify-center px-0" : ""
            }`}
            title={collapsed ? t("nav.toggleTheme") : undefined}
          >
            <Sun className="h-4.5 w-4.5 shrink-0 dark:hidden" />
            <Moon className="hidden h-4.5 w-4.5 shrink-0 dark:block" />
            {!collapsed && <span>{t("nav.toggleTheme")}</span>}
          </button>

          {/* Settings */}
          <Link
            href="/dashboard/settings"
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground ${
              collapsed ? "justify-center px-0" : ""
            }`}
            title={collapsed ? t("nav.settings") : undefined}
          >
            <Settings className="h-4.5 w-4.5 shrink-0" />
            {!collapsed && <span>{t("nav.settings")}</span>}
          </Link>

          {/* User & Sign Out */}
          <div
            className={`mt-1 flex items-center gap-3 rounded-lg px-3 py-2 ${
              collapsed ? "justify-center px-0" : ""
            }`}
          >
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sidebar-primary text-xs font-bold text-sidebar-primary-foreground">
              {user.display_name?.charAt(0)?.toUpperCase() || "U"}
            </div>
            {!collapsed && (
              <div className="flex flex-1 flex-col overflow-hidden">
                <span className="truncate text-sm font-medium text-sidebar-foreground">
                  {user.display_name}
                </span>
                <span className="truncate text-xs text-sidebar-foreground/50">
                  {user.role}
                </span>
              </div>
            )}
            {!collapsed && (
              <form action={signOut}>
                <button
                  type="submit"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-sidebar-foreground/50 transition-colors hover:bg-sidebar-accent hover:text-destructive"
                  title={t("nav.signOut")}
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </aside>
  )
}
