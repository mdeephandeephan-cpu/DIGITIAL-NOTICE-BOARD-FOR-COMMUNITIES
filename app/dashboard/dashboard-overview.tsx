"use client"

import Link from "next/link"
import { Megaphone, Users, Bookmark, Bell, ArrowRight, Clock } from "lucide-react"
import { useUser } from "@/components/user-provider"
import { useTranslation } from "@/hooks/use-translation"
import { useRealtimeAnnouncements } from "@/hooks/use-realtime-announcements"
import type { Announcement } from "@/lib/types"
import { formatDistanceToNow } from "date-fns"

interface DashboardOverviewProps {
  stats: {
    announcements: number
    communities: number
    bookmarks: number
    unreadNotifications: number
  }
  recentAnnouncements: Announcement[]
}

function getPriorityStyles(priority: string) {
  switch (priority) {
    case "urgent":
      return "bg-destructive/10 text-destructive"
    case "high":
      return "bg-chart-5/10 text-chart-5"
    case "normal":
      return "bg-chart-1/10 text-chart-1"
    default:
      return "bg-muted text-muted-foreground"
  }
}

export function DashboardOverview({
  stats,
  recentAnnouncements,
}: DashboardOverviewProps) {
  const { user } = useUser()
  const { t } = useTranslation()

  // Subscribe to real-time announcements
  useRealtimeAnnouncements({
    enabled: true,
  })

  const statCards = [
    {
      label: t("dashboard.announcements"),
      key: "announcements" as const,
      icon: Megaphone,
      href: "/dashboard/feed",
      color: "text-chart-1",
      bgColor: "bg-chart-1/10",
    },
    {
      label: t("dashboard.communities"),
      key: "communities" as const,
      icon: Users,
      href: "/dashboard/communities",
      color: "text-chart-2",
      bgColor: "bg-chart-2/10",
    },
    {
      label: t("dashboard.bookmarks"),
      key: "bookmarks" as const,
      icon: Bookmark,
      href: "/dashboard/bookmarks",
      color: "text-chart-3",
      bgColor: "bg-chart-3/10",
    },
    {
      label: t("dashboard.unreadAlerts"),
      key: "unreadNotifications" as const,
      icon: Bell,
      href: "/dashboard/notifications",
      color: "text-chart-5",
      bgColor: "bg-chart-5/10",
    },
  ]

  return (
    <div className="flex flex-col gap-8">
      {/* Greeting */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          {t("dashboard.welcome", { name: user.display_name })}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("dashboard.subtitle")}
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {statCards.map((card) => (
          <Link
            key={card.key}
            href={card.href}
            className="group flex flex-col gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/20 hover:bg-card/80"
          >
            <div className="flex items-center justify-between">
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-lg ${card.bgColor}`}
              >
                <card.icon className={`h-4.5 w-4.5 ${card.color}`} />
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">
                {stats[card.key]}
              </p>
              <p className="text-xs text-muted-foreground">{card.label}</p>
            </div>
          </Link>
        ))}
      </div>

      {/* Recent Announcements */}
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">
            {t("dashboard.recentAnnouncements")}
          </h2>
          <Link
            href="/dashboard/feed"
            className="flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            {t("dashboard.viewAll")}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recentAnnouncements.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-12">
            <Megaphone className="mb-3 h-10 w-10 text-muted-foreground/40" />
            <p className="text-sm font-medium text-muted-foreground">
              {t("dashboard.noAnnouncements")}
            </p>
            <p className="mt-1 text-xs text-muted-foreground/70">
              {t("dashboard.checkBackLater")}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {recentAnnouncements.map((announcement) => (
              <Link
                key={announcement.id}
                href={`/dashboard/feed/${announcement.id}`}
                className="group flex items-start gap-4 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/20"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    {announcement.is_pinned && (
                      <span className="text-xs font-medium text-primary">
                        {t("feed.pinned")}
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${getPriorityStyles(
                        announcement.priority
                      )}`}
                    >
                      {announcement.priority}
                    </span>
                    {announcement.category && (
                      <span
                        className="rounded-full px-2 py-0.5 text-xs font-medium"
                        style={{
                          backgroundColor: `${announcement.category.color}15`,
                          color: announcement.category.color,
                        }}
                      >
                        {announcement.category.name}
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-semibold text-foreground group-hover:text-primary truncate">
                    {announcement.title}
                  </h3>
                  {announcement.summary && (
                    <p className="mt-1 text-xs text-muted-foreground line-clamp-1">
                      {announcement.summary}
                    </p>
                  )}
                  <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
                    <span>{announcement.author?.display_name}</span>
                    {announcement.published_at && (
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatDistanceToNow(
                          new Date(announcement.published_at),
                          { addSuffix: true }
                        )}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
