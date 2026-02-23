"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft, Loader2, Send, Save, Upload, X } from "lucide-react"
import Link from "next/link"
import { toast } from "sonner"
import { useTranslation } from "@/hooks/use-translation"
import { useUser } from "@/components/user-provider"
import { broadcastAnnouncement } from "@/hooks/use-realtime-announcements"
import type { Announcement, Category, Community } from "@/lib/types"
import Image from "next/image"

interface AnnouncementFormProps {
  categories: Category[]
  communities: Community[]
  initial?: Announcement
}

export function AnnouncementForm({
  categories,
  communities,
  initial,
}: AnnouncementFormProps) {
  const router = useRouter()
  const { t } = useTranslation()
  const { user } = useUser()
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)

  const [title, setTitle] = useState(initial?.title || "")
  const [content, setContent] = useState(initial?.content || "")
  const [summary, setSummary] = useState(initial?.summary || "")
  const [categoryId, setCategoryId] = useState(initial?.category_id || "")
  const [communityId, setCommunityId] = useState(initial?.community_id || "")
  const [priority, setPriority] = useState(initial?.priority || "normal")
  const [isPinned, setIsPinned] = useState(initial?.is_pinned || false)
  const [tags, setTags] = useState(initial?.tags?.join(", ") || "")
  const [imageUrl, setImageUrl] = useState(initial?.image_url || "")
  const [expiresAt, setExpiresAt] = useState(
    initial?.expires_at
      ? new Date(initial.expires_at).toISOString().slice(0, 16)
      : ""
  )

  const isEdit = !!initial

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file type
    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image file")
      return
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be less than 5MB")
      return
    }

    setUploading(true)
    try {
      const formData = new FormData()
      formData.append("file", file)

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || "Upload failed")
      }

      const data = await res.json()
      setImageUrl(data.url)
      toast.success("Image uploaded successfully")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed")
    } finally {
      setUploading(false)
    }
  }

  const handleSubmit = async (publishStatus: "draft" | "published") => {
    if (!title.trim() || !content.trim()) {
      toast.error(t("form.title") + " & " + t("form.content") + " required")
      return
    }

    setLoading(true)
    try {
      const body = {
        title: title.trim(),
        content: content.trim(),
        summary: summary.trim() || null,
        category_id: categoryId || null,
        community_id: communityId || null,
        priority,
        status: publishStatus,
        is_pinned: isPinned,
        image_url: imageUrl || null,
        tags: tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
      }

      const url = isEdit
        ? `/api/announcements/${initial.id}`
        : "/api/announcements"

      const res = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || "Failed to save")
      }

      const data = await res.json()

      // Broadcast to all connected users when published
      if (publishStatus === "published") {
        broadcastAnnouncement({
          id: data.id,
          title: data.title,
          authorId: user.id,
          authorName: user.display_name || user.email,
        })
      }

      toast.success(
        publishStatus === "published"
          ? t("form.publish")
          : t("form.saveDraft")
      )
      router.push(`/dashboard/feed/${data.id}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("common.error"))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/dashboard/feed"
        className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors w-fit"
      >
        <ArrowLeft className="h-4 w-4" />
        {t("form.backToFeed")}
      </Link>

      <div className="rounded-xl border border-border bg-card">
        <div className="flex flex-col gap-5 p-6">
          {/* Title */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="title"
              className="text-sm font-medium text-foreground"
            >
              {t("form.title")} <span className="text-destructive">{t("common.required")}</span>
            </label>
            <input
              id="title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t("form.titlePlaceholder")}
              className="rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          {/* Summary */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="summary"
              className="text-sm font-medium text-foreground"
            >
              {t("form.summary")}{" "}
              <span className="text-xs text-muted-foreground">{t("form.summaryOptional")}</span>
            </label>
            <input
              id="summary"
              type="text"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder={t("form.summaryPlaceholder")}
              className="rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          {/* Content */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="content"
              className="text-sm font-medium text-foreground"
            >
              {t("form.content")} <span className="text-destructive">{t("common.required")}</span>
            </label>
            <textarea
              id="content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={t("form.contentPlaceholder")}
              rows={10}
              className="rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 resize-y"
            />
          </div>

          {/* Image Upload */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">
              Image{" "}
              <span className="text-xs text-muted-foreground">
                (Optional, max 5MB)
              </span>
            </label>
            {imageUrl ? (
              <div className="relative rounded-lg border border-border overflow-hidden">
                <Image
                  src={imageUrl}
                  alt="Preview"
                  width={800}
                  height={400}
                  className="w-full h-auto max-h-80 object-cover"
                />
                <button
                  type="button"
                  onClick={() => setImageUrl("")}
                  className="absolute top-2 right-2 rounded-full bg-background/80 p-1.5 text-foreground hover:bg-background transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center gap-2 rounded-lg border-2 border-dashed border-input bg-background/50 px-6 py-8 cursor-pointer hover:border-primary transition-colors">
                <Upload className="h-8 w-8 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">
                  {uploading ? "Uploading..." : "Click to upload image"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  disabled={uploading}
                  className="hidden"
                />
              </label>
            )}
          </div>

          {/* Row: Category, Priority */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground">
                {t("form.category")}
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground"
              >
                <option value="">{t("form.noCategory")}</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground">
                {t("form.priority")}
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground"
              >
                <option value="low">{t("form.low")}</option>
                <option value="normal">{t("form.normal")}</option>
                <option value="high">{t("form.high")}</option>
                <option value="urgent">{t("form.urgent")}</option>
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground">
                {t("form.community")}
              </label>
              <select
                value={communityId}
                onChange={(e) => setCommunityId(e.target.value)}
                className="rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground"
              >
                <option value="">{t("form.noCommunity")}</option>
                {communities.map((com) => (
                  <option key={com.id} value={com.id}>
                    {com.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Tags */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">
              {t("form.tags")}{" "}
              <span className="text-xs text-muted-foreground">
                {t("form.tagsHint")}
              </span>
            </label>
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder={t("form.tagsPlaceholder")}
              className="rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          {/* Expires & Pinned */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground">
                {t("form.expiresAt")}{" "}
                <span className="text-xs text-muted-foreground">
                  {t("form.summaryOptional")}
                </span>
              </label>
              <input
                type="datetime-local"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="flex items-end gap-3 pb-0.5">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPinned}
                  onChange={(e) => setIsPinned(e.target.checked)}
                  className="h-4 w-4 rounded border-input text-primary focus:ring-primary/20"
                />
                <span className="text-sm font-medium text-foreground">
                  {t("form.pinToTop")}
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 border-t border-border px-6 py-4">
          <button
            onClick={() => handleSubmit("draft")}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border border-input px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {t("form.saveDraft")}
          </button>
          <button
            onClick={() => handleSubmit("published")}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            {t("form.publish")}
          </button>
        </div>
      </div>
    </div>
  )
}
