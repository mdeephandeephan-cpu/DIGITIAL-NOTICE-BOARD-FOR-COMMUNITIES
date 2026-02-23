"use client"

import useSWR from "swr"
import {
  Bell,
  CheckCheck,
  Megaphone,
  Users,
  AlertTriangle,
  Shield,
} from "lucide-react"
import { formatDistanceToNow } from "date-fns"
import { toast } from "sonner"
import { useTranslation } from "@/hooks/use-translation"
import type { Notification } from "@/lib/types"

const fetcher = (url: string) => fetch(url).then((r) => r.json())

function getNotificationIcon(type: string) {
  switch (type) {
    case "announcement":
      return Megaphone
    case "community":
      return Users
    case "system":
      return AlertTriangle
    case "moderation":
      return Shield
    default:
      return Bell
  }
}

export default function NotificationsPage() {
  const { t } = useTranslation()
  const {
    data: notifications,
    isLoading,
    mutate,
  } = useSWR<Notification[]>("/api/notifications", fetcher)

  const unreadCount =
    notifications?.filter((n) => !n.is_read).length ?? 0

  const markAllRead = async () => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mark_all_read: true }),
    })
    toast.success(t("notifications.markAllRead"))
    mutate()
  }

  const markRead = async (id: string) => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    })
    mutate()
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {t("notifications.title")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {unreadCount > 0
              ? t("notifications.unread", { count: unreadCount })
              : t("notifications.allCaughtUp")}
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            onClick={markAllRead}
            className="flex items-center gap-2 rounded-lg border border-input px-3 py-2 text-sm font-medium text-foreground hover:bg-muted"
          >
            <CheckCheck className="h-4 w-4" />
            {t("notifications.markAllRead")}
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-16 animate-pulse rounded-xl border border-border bg-card"
            />
          ))}
        </div>
      ) : !notifications || notifications.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-16">
          <Bell className="mb-3 h-10 w-10 text-muted-foreground/40" />
          <p className="text-sm font-medium text-muted-foreground">
            {t("notifications.empty")}
          </p>
          <p className="mt-1 text-xs text-muted-foreground/70">
            {t("notifications.emptyHint")}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-1">
          {notifications.map((notification) => {
            const Icon = getNotificationIcon(notification.type)
            return (
              <button
                key={notification.id}
                onClick={() => !notification.is_read && markRead(notification.id)}
                className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-colors ${
                  notification.is_read
                    ? "border-transparent bg-transparent"
                    : "border-primary/10 bg-primary/5 hover:bg-primary/10"
                }`}
              >
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    notification.is_read
                      ? "bg-muted"
                      : "bg-primary/10"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${
                      notification.is_read
                        ? "text-muted-foreground"
                        : "text-primary"
                    }`}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p
                    className={`text-sm ${
                      notification.is_read
                        ? "text-muted-foreground"
                        : "font-medium text-foreground"
                    }`}
                  >
                    {notification.title}
                  </p>
                  {notification.body && (
                    <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">
                      {notification.body}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-muted-foreground/60">
                    {formatDistanceToNow(new Date(notification.created_at), {
                      addSuffix: true,
                    })}
                  </p>
                </div>
                {!notification.is_read && (
                  <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary" />
                )}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
