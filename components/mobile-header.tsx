"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Menu,
  X,
  LayoutDashboard,
  Megaphone,
  Bookmark,
  Users,
  Bell,
  QrCode,
  Settings,
  Shield,
  LogOut,
} from "lucide-react"
import { useUser } from "@/components/user-provider"
import { useTranslation } from "@/hooks/use-translation"
import { signOut } from "@/app/auth/actions"

const navKeys = [
  { key: "nav.dashboard", href: "/dashboard", icon: LayoutDashboard },
  { key: "nav.feed", href: "/dashboard/feed", icon: Megaphone },
  { key: "nav.bookmarks", href: "/dashboard/bookmarks", icon: Bookmark },
  { key: "nav.communities", href: "/dashboard/communities", icon: Users },
  { key: "nav.notifications", href: "/dashboard/notifications", icon: Bell },
  { key: "nav.qrScanner", href: "/dashboard/qr", icon: QrCode },
  { key: "nav.settings", href: "/dashboard/settings", icon: Settings },
]

export function MobileHeader() {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  const { user } = useUser()
  const { t } = useTranslation()
  const isAdmin = user.role === "admin" || user.role === "moderator"

  return (
    <header className="flex h-14 items-center justify-between border-b border-border bg-card px-4 lg:hidden">
      <Link href="/dashboard" className="flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
          <Megaphone className="h-4 w-4 text-primary-foreground" />
        </div>
        <span className="text-sm font-semibold text-foreground">
          PrimeBoard
        </span>
      </Link>

      <button
        onClick={() => setOpen(!open)}
        className="flex h-9 w-9 items-center justify-center rounded-lg text-foreground hover:bg-muted"
        aria-label="Toggle navigation"
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {open && (
        <div className="fixed inset-0 top-14 z-50 bg-background/95 backdrop-blur-sm">
          <nav className="flex flex-col p-4" aria-label="Mobile navigation">
            {navKeys.map((item) => {
              const label = t(item.key)
              const isActive =
                pathname === item.href ||
                (item.href !== "/dashboard" && pathname.startsWith(item.href))
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-accent/10 text-primary"
                      : "text-foreground/70 hover:bg-muted"
                  }`}
                >
                  <item.icon className="h-5 w-5" />
                  <span>{label}</span>
                </Link>
              )
            })}
            {isAdmin && (
              <>
                <div className="my-2 border-t border-border" />
                <Link
                  href="/dashboard/admin"
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-colors ${
                    pathname.startsWith("/dashboard/admin")
                      ? "bg-accent/10 text-primary"
                      : "text-foreground/70 hover:bg-muted"
                  }`}
                >
                  <Shield className="h-5 w-5" />
                  <span>{t("nav.adminPanel")}</span>
                </Link>
              </>
            )}
            <div className="my-2 border-t border-border" />
            <div className="flex items-center gap-3 px-3 py-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                {user.display_name?.charAt(0)?.toUpperCase() || "U"}
              </div>
              <div className="flex flex-1 flex-col">
                <span className="text-sm font-medium text-foreground">
                  {user.display_name}
                </span>
                <span className="text-xs text-muted-foreground">
                  {user.email}
                </span>
              </div>
              <form action={signOut}>
                <button
                  type="submit"
                  className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:text-destructive"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </form>
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}
