"use client"

import { useState, useCallback } from "react"
import useSWR from "swr"
import { Search, Filter, ChevronLeft, ChevronRight } from "lucide-react"
import { AnnouncementCard } from "@/components/announcement-card"
import { useTranslation } from "@/hooks/use-translation"
import { useRealtimeAnnouncements } from "@/hooks/use-realtime-announcements"
import type { Category, Community, PaginatedResponse, Announcement } from "@/lib/types"

const fetcher = (url: string) => fetch(url).then((r) => r.json())

interface FeedViewProps {
  categories: Category[]
  communities: Community[]
}

export function FeedView({ categories, communities }: FeedViewProps) {
  const { t } = useTranslation()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState("")
  const [searchInput, setSearchInput] = useState("")
  const [category, setCategory] = useState("")
  const [community, setCommunity] = useState("")
  const [priority, setPriority] = useState("")
  const [showFilters, setShowFilters] = useState(false)

  const buildUrl = useCallback(() => {
    const params = new URLSearchParams()
    params.set("page", page.toString())
    params.set("pageSize", "10")
    if (search) params.set("search", search)
    if (category) params.set("category", category)
    if (community) params.set("community", community)
    if (priority) params.set("priority", priority)
    return `/api/announcements?${params.toString()}`
  }, [page, search, category, community, priority])

  const { data, isLoading, mutate } = useSWR<PaginatedResponse<Announcement>>(
    buildUrl(),
    fetcher,
    { keepPreviousData: true }
  )

  // Subscribe to real-time announcements
  useRealtimeAnnouncements({
    onNewAnnouncement: () => {
      // Refresh the feed when a new announcement is published
      mutate()
    },
    enabled: true,
  })

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setSearch(searchInput)
    setPage(1)
  }

  const clearFilters = () => {
    setSearch("")
    setSearchInput("")
    setCategory("")
    setCommunity("")
    setPriority("")
    setPage(1)
  }

  const hasFilters = search || category || community || priority

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          {t("feed.title")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("feed.subtitle")}
        </p>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col gap-3">
        <div className="flex gap-2">
          <form onSubmit={handleSearch} className="flex flex-1 gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={t("feed.searchPlaceholder")}
                className="w-full rounded-lg border border-input bg-background py-2.5 pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              {t("feed.search")}
            </button>
          </form>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors ${
              showFilters || hasFilters
                ? "border-primary bg-primary/5 text-primary"
                : "border-input text-foreground hover:bg-muted"
            }`}
          >
            <Filter className="h-4 w-4" />
            <span className="hidden sm:inline">{t("feed.filters")}</span>
          </button>
        </div>

        {/* Filter Panel */}
        {showFilters && (
          <div className="flex flex-wrap gap-3 rounded-lg border border-border bg-card p-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                {t("feed.category")}
              </label>
              <select
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value)
                  setPage(1)
                }}
                className="rounded-md border border-input bg-background px-3 py-1.5 text-sm text-foreground"
              >
                <option value="">{t("feed.allCategories")}</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                {t("feed.community")}
              </label>
              <select
                value={community}
                onChange={(e) => {
                  setCommunity(e.target.value)
                  setPage(1)
                }}
                className="rounded-md border border-input bg-background px-3 py-1.5 text-sm text-foreground"
              >
                <option value="">{t("feed.allCommunities")}</option>
                {communities.map((com) => (
                  <option key={com.id} value={com.id}>
                    {com.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                {t("feed.priority")}
              </label>
              <select
                value={priority}
                onChange={(e) => {
                  setPriority(e.target.value)
                  setPage(1)
                }}
                className="rounded-md border border-input bg-background px-3 py-1.5 text-sm text-foreground"
              >
                <option value="">{t("feed.allPriorities")}</option>
                <option value="urgent">{t("form.urgent")}</option>
                <option value="high">{t("form.high")}</option>
                <option value="normal">{t("form.normal")}</option>
                <option value="low">{t("form.low")}</option>
              </select>
            </div>
            {hasFilters && (
              <div className="flex items-end">
                <button
                  onClick={clearFilters}
                  className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
                >
                  {t("feed.clearAll")}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Results */}
      {isLoading && !data ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-xl border border-border bg-card"
            />
          ))}
        </div>
      ) : data?.data?.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-16">
          <Search className="mb-3 h-10 w-10 text-muted-foreground/40" />
          <p className="text-sm font-medium text-muted-foreground">
            {t("feed.noResults")}
          </p>
          <p className="mt-1 text-xs text-muted-foreground/70">
            {hasFilters
              ? t("feed.adjustFilters")
              : t("feed.checkBackLater")}
          </p>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-3">
            {data?.data?.map((announcement: Announcement) => (
              <AnnouncementCard
                key={announcement.id}
                announcement={announcement}
              />
            ))}
          </div>

          {/* Pagination */}
          {data && data.totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                {t("feed.page", {
                  current: data.page,
                  total: data.totalPages,
                  count: data.count,
                })}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="flex items-center gap-1 rounded-lg border border-input px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50"
                >
                  <ChevronLeft className="h-4 w-4" />
                  {t("feed.previous")}
                </button>
                <button
                  onClick={() => setPage((p) => p + 1)}
                  disabled={page >= (data?.totalPages ?? 1)}
                  className="flex items-center gap-1 rounded-lg border border-input px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50"
                >
                  {t("feed.next")}
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
