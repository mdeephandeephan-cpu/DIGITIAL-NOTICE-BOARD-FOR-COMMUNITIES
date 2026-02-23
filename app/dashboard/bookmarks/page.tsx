"use client"

import useSWR from "swr"
import { Bookmark } from "lucide-react"
import { AnnouncementCard } from "@/components/announcement-card"
import { useTranslation } from "@/hooks/use-translation"
import type { Bookmark as BookmarkType } from "@/lib/types"

const fetcher = (url: string) => fetch(url).then((r) => r.json())

export default function BookmarksPage() {
  const { t } = useTranslation()
  const { data: bookmarks, isLoading } = useSWR<BookmarkType[]>(
    "/api/bookmarks",
    fetcher
  )

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          {t("bookmarks.title")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("bookmarks.subtitle")}
        </p>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-xl border border-border bg-card"
            />
          ))}
        </div>
      ) : !bookmarks || bookmarks.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-16">
          <Bookmark className="mb-3 h-10 w-10 text-muted-foreground/40" />
          <p className="text-sm font-medium text-muted-foreground">
            {t("bookmarks.empty")}
          </p>
          <p className="mt-1 text-xs text-muted-foreground/70">
            {t("bookmarks.emptyHint")}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {bookmarks.map((bookmark) =>
            bookmark.announcement ? (
              <AnnouncementCard
                key={bookmark.id}
                announcement={{ ...bookmark.announcement, is_bookmarked: true }}
              />
            ) : null
          )}
        </div>
      )}
    </div>
  )
}
