"use client"

import { useState } from "react"
import useSWR from "swr"
import { Users, Plus, Loader2, UserPlus, UserMinus } from "lucide-react"
import { toast } from "sonner"
import { useTranslation } from "@/hooks/use-translation"
import type { Community } from "@/lib/types"

const fetcher = (url: string) => fetch(url).then((r) => r.json())

export default function CommunitiesPage() {
  const { t } = useTranslation()
  const { data: communities, mutate } = useSWR<
    (Community & { is_member: boolean })[]
  >("/api/communities", fetcher)
  const [showCreate, setShowCreate] = useState(false)
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [creating, setCreating] = useState(false)
  const [joiningId, setJoiningId] = useState<string | null>(null)

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    setCreating(true)
    try {
      const res = await fetch("/api/communities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), description: description.trim() }),
      })
      if (!res.ok) throw new Error("Failed to create community")
      toast.success(t("communities.createCommunity"))
      setName("")
      setDescription("")
      setShowCreate(false)
      mutate()
    } catch {
      toast.error(t("common.error"))
    } finally {
      setCreating(false)
    }
  }

  const handleJoinToggle = async (communityId: string) => {
    setJoiningId(communityId)
    try {
      const res = await fetch(`/api/communities/${communityId}/join`, {
        method: "POST",
      })
      const data = await res.json()
      toast.success(data.joined ? t("communities.join") : t("communities.leave"))
      mutate()
    } catch {
      toast.error(t("common.error"))
    } finally {
      setJoiningId(null)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {t("communities.title")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("communities.subtitle")}
          </p>
        </div>
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" />
          {t("communities.create")}
        </button>
      </div>

      {/* Create form */}
      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="rounded-xl border border-border bg-card p-5 flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">
              {t("communities.communityName")}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("communities.namePlaceholder")}
              required
              className="rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">
              {t("communities.description")}
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t("communities.descPlaceholder")}
              rows={3}
              className="rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 resize-y"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={creating}
              className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
            >
              {creating && <Loader2 className="h-4 w-4 animate-spin" />}
              {t("communities.createCommunity")}
            </button>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-lg border border-input px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
            >
              {t("communities.cancel")}
            </button>
          </div>
        </form>
      )}

      {/* Community list */}
      {!communities ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-xl border border-border bg-card"
            />
          ))}
        </div>
      ) : communities.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-16">
          <Users className="mb-3 h-10 w-10 text-muted-foreground/40" />
          <p className="text-sm font-medium text-muted-foreground">
            {t("communities.empty")}
          </p>
          <p className="mt-1 text-xs text-muted-foreground/70">
            {t("communities.emptyHint")}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {communities.map((community) => (
            <div
              key={community.id}
              className="flex items-start justify-between gap-4 rounded-xl border border-border bg-card p-5"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-chart-2/10">
                    <Users className="h-4.5 w-4.5 text-chart-2" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-foreground truncate">
                      {community.name}
                    </h3>
                    {community.is_official && (
                      <span className="text-xs text-primary font-medium">
                        {t("communities.official")}
                      </span>
                    )}
                  </div>
                </div>
                {community.description && (
                  <p className="mt-2 text-xs text-muted-foreground line-clamp-2">
                    {community.description}
                  </p>
                )}
                <p className="mt-2 text-xs text-muted-foreground">
                  {t("communities.members", { count: community.member_count })}
                </p>
              </div>
              <button
                onClick={() => handleJoinToggle(community.id)}
                disabled={joiningId === community.id}
                className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  community.is_member
                    ? "border border-border text-muted-foreground hover:border-destructive/30 hover:text-destructive"
                    : "bg-primary text-primary-foreground hover:bg-primary/90"
                }`}
              >
                {joiningId === community.id ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : community.is_member ? (
                  <UserMinus className="h-3.5 w-3.5" />
                ) : (
                  <UserPlus className="h-3.5 w-3.5" />
                )}
                {community.is_member ? t("communities.leave") : t("communities.join")}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
