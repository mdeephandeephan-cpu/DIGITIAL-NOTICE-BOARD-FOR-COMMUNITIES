"use client"

import Link from "next/link"
import Image from "next/image"
import {
  Clock,
  Pin,
  Eye,
  Bookmark,
  BookmarkCheck,
} from "lucide-react"
import { formatDistanceToNow } from "date-fns"
import { useTranslation } from "@/hooks/use-translation"
import { ReactionBar } from "@/components/reaction-bar"
import type { Announcement } from "@/lib/types"
import { useState } from "react"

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

export function AnnouncementCard({
  announcement,
}: {
  announcement: Announcement
}) {
  const { t } = useTranslation()
  const [bookmarked, setBookmarked] = useState(announcement.is_bookmarked ?? false)
  const [bookmarkLoading, setBookmarkLoading] = useState(false)

  const toggleBookmark = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setBookmarkLoading(true)
    try {
      const res = await fetch("/api/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ announcement_id: announcement.id }),
      })
      const data = await res.json()
      setBookmarked(data.bookmarked)
    } finally {
      setBookmarkLoading(false)
    }
  }

  return (
    <Link
      href={`/dashboard/feed/${announcement.id}`}
      className={`group relative flex flex-col gap-3 rounded-xl border bg-card p-5 transition-all hover:border-primary/20 hover:shadow-sm ${
        announcement.priority === "urgent"
          ? "border-destructive/30"
          : "border-border"
      }`}
    >
      {/* Priority stripe for urgent */}
      {announcement.priority === "urgent" && (
        <div className="absolute left-0 top-0 h-full w-1 rounded-l-xl bg-destructive" />
      )}

      {/* Top row: badges */}
      <div className="flex flex-wrap items-center gap-2">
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
        {announcement.tags?.map((tag) => (
          <span
            key={tag}
            className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"
          >
            {tag}
          </span>
        ))}
      </div>

      {/* Image if present */}
      {announcement.image_url && (
        <div className="relative w-full h-48 rounded-lg overflow-hidden bg-muted">
          <Image
            src={announcement.image_url}
            alt={announcement.title}
            fill
            className="object-cover"
          />
        </div>
      )}

      {/* Title & Summary */}
      <div>
        <h3 className="text-base font-semibold text-foreground group-hover:text-primary transition-colors">
          {announcement.title}
        </h3>
        {announcement.summary && (
          <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
            {announcement.summary}
          </p>
        )}
      </div>

      {/* Reactions */}
      <ReactionBar announcementId={announcement.id} />

      {/* Bottom row: meta */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          {announcement.author && (
            <div className="flex items-center gap-1.5">
              <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">
                {announcement.author.display_name?.charAt(0)?.toUpperCase()}
              </div>
              <span>{announcement.author.display_name}</span>
            </div>
          )}
          {announcement.published_at && (
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {formatDistanceToNow(new Date(announcement.published_at), {
                addSuffix: true,
              })}
            </span>
          )}
          <span className="flex items-center gap-1">
            <Eye className="h-3 w-3" />
            {announcement.view_count}
          </span>
        </div>

        {/* Bookmark button */}
        <button
          onClick={toggleBookmark}
          disabled={bookmarkLoading}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
          aria-label={bookmarked ? t("detail.saved") : t("detail.save")}
        >
          {bookmarked ? (
            <BookmarkCheck className="h-4 w-4 text-primary" />
          ) : (
            <Bookmark className="h-4 w-4" />
          )}
        </button>
      </div>
    </Link>
  )
}
