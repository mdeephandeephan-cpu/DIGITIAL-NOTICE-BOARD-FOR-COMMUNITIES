"use client"

import { useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"
import {
  ArrowLeft,
  Clock,
  Eye,
  Pin,
  Bookmark,
  BookmarkCheck,
  Flag,
  Share2,
  Pencil,
  Trash2,
  Calendar,
} from "lucide-react"
import { formatDistanceToNow, format } from "date-fns"
import { toast } from "sonner"
import { useTranslation } from "@/hooks/use-translation"
import { ReactionBar } from "@/components/reaction-bar"
import type { Announcement, UserRole } from "@/lib/types"

function getPriorityStyles(priority: string) {
  switch (priority) {
    case "urgent":
      return "bg-destructive/10 text-destructive border-destructive/20"
    case "high":
      return "bg-chart-5/10 text-chart-5 border-chart-5/20"
    case "normal":
      return "bg-chart-1/10 text-chart-1 border-chart-1/20"
    default:
      return "bg-muted text-muted-foreground border-border"
  }
}

export function AnnouncementDetail({
  announcement,
  userRole,
}: {
  announcement: Announcement
  userRole: UserRole
}) {
  const router = useRouter()
  const { t } = useTranslation()
  const [bookmarked, setBookmarked] = useState(announcement.is_bookmarked ?? false)
  const canEdit = userRole === "admin" || userRole === "moderator"

  const toggleBookmark = async () => {
    const res = await fetch("/api/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ announcement_id: announcement.id }),
    })
    const data = await res.json()
    setBookmarked(data.bookmarked)
    toast.success(data.bookmarked ? t("detail.saved") : t("detail.save"))
  }

  const handleDelete = async () => {
    if (!confirm(t("detail.deleteConfirm"))) return
    const res = await fetch(`/api/announcements/${announcement.id}`, {
      method: "DELETE",
    })
    if (res.ok) {
      toast.success(t("detail.delete"))
      router.push("/dashboard/feed")
    } else {
      toast.error(t("common.error"))
    }
  }

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href)
    toast.success(t("detail.share"))
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Back button */}
      <Link
        href="/dashboard/feed"
        className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors w-fit"
      >
        <ArrowLeft className="h-4 w-4" />
        {t("detail.backToFeed")}
      </Link>

      {/* Article */}
      <article className="rounded-xl border border-border bg-card">
        {/* Header */}
        <div className="border-b border-border p-6">
          {/* Badges */}
          <div className="flex flex-wrap items-center gap-2 mb-3">
            {announcement.is_pinned && (
              <span className="flex items-center gap-1 text-xs font-semibold text-primary">
                <Pin className="h-3 w-3" />
                {t("feed.pinned")}
              </span>
            )}
            <span
              className={`rounded-full border px-2 py-0.5 text-xs font-medium ${getPriorityStyles(
                announcement.priority
              )}`}
            >
              {announcement.priority}
            </span>
            {announcement.category && (
              <span
                className="rounded-full px-2 py-0.5 text-xs font-medium"
                style={{
                  backgroundColor: `${announcement.category.color}12`,
                  color: announcement.category.color,
                  border: `1px solid ${announcement.category.color}25`,
                }}
              >
                {announcement.category.name}
              </span>
            )}
            {announcement.community && (
              <span className="rounded-full border border-border bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
                {announcement.community.name}
              </span>
            )}
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-foreground text-balance">
            {announcement.title}
          </h1>

          {/* Meta row */}
          <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            {announcement.author && (
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                  {announcement.author.display_name?.charAt(0)?.toUpperCase()}
                </div>
                <div>
                  <span className="font-medium text-foreground">
                    {announcement.author.display_name}
                  </span>
                  <span className="ml-1 text-xs capitalize text-muted-foreground">
                    ({announcement.author.role})
                  </span>
                </div>
              </div>
            )}
            {announcement.published_at && (
              <span className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {format(new Date(announcement.published_at), "MMM d, yyyy")}
              </span>
            )}
            {announcement.published_at && (
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {formatDistanceToNow(new Date(announcement.published_at), {
                  addSuffix: true,
                })}
              </span>
            )}
            <span className="flex items-center gap-1">
              <Eye className="h-3.5 w-3.5" />
              {t("detail.views", { count: announcement.view_count })}
            </span>
          </div>

          {/* Tags */}
          {announcement.tags && announcement.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {announcement.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Image */}
        {announcement.image_url && (
          <div className="relative w-full h-96 bg-muted">
            <Image
              src={announcement.image_url}
              alt={announcement.title}
              fill
              className="object-contain"
            />
          </div>
        )}

        {/* Content */}
        <div className="p-6">
          <div className="prose prose-sm max-w-none text-foreground leading-relaxed whitespace-pre-wrap">
            {announcement.content}
          </div>
        </div>

        {/* Reactions */}
        <div className="border-t border-border px-6 py-3">
          <ReactionBar announcementId={announcement.id} />
        </div>

        {/* Expiry info */}
        {announcement.expires_at && (
          <div className="border-t border-border px-6 py-3">
            <p className="text-xs text-muted-foreground">
              {t("detail.expires", {
                date: format(new Date(announcement.expires_at), "MMM d, yyyy 'at' h:mm a"),
              })}
            </p>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-between border-t border-border px-6 py-3">
          <div className="flex items-center gap-1">
            <button
              onClick={toggleBookmark}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {bookmarked ? (
                <BookmarkCheck className="h-4 w-4 text-primary" />
              ) : (
                <Bookmark className="h-4 w-4" />
              )}
              {bookmarked ? t("detail.saved") : t("detail.save")}
            </button>
            <button
              onClick={handleShare}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Share2 className="h-4 w-4" />
              {t("detail.share")}
            </button>
            <Link
              href={`/dashboard/feed/${announcement.id}/report`}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Flag className="h-4 w-4" />
              {t("detail.report")}
            </Link>
          </div>

          {canEdit && (
            <div className="flex items-center gap-1">
              <Link
                href={`/dashboard/feed/${announcement.id}/edit`}
                className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <Pencil className="h-4 w-4" />
                {t("detail.edit")}
              </Link>
              <button
                onClick={handleDelete}
                className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-destructive transition-colors hover:bg-destructive/5"
              >
                <Trash2 className="h-4 w-4" />
                {t("detail.delete")}
              </button>
            </div>
          )}
        </div>
      </article>
    </div>
  )
}
