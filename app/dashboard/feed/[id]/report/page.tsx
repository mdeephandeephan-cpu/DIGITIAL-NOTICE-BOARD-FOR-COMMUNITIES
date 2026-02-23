"use client"

import { useState } from "react"
import { useRouter, useParams } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, Flag, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { useTranslation } from "@/hooks/use-translation"

const reasonKeys = [
  "report.inappropriate",
  "report.spam",
  "report.outdated",
  "report.incorrect",
  "report.harassment",
  "report.other",
]

export default function ReportPage() {
  const router = useRouter()
  const params = useParams()
  const { t } = useTranslation()
  const [reason, setReason] = useState("")
  const [details, setDetails] = useState("")
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!reason) {
      toast.error(t("report.reason"))
      return
    }

    setLoading(true)
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          announcement_id: params.id,
          reason,
          details: details.trim() || null,
        }),
      })

      if (!res.ok) throw new Error("Failed to submit report")

      toast.success(t("report.submit"))
      router.push(`/dashboard/feed/${params.id}`)
    } catch {
      toast.error(t("common.error"))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Link
        href={`/dashboard/feed/${params.id}`}
        className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors w-fit"
      >
        <ArrowLeft className="h-4 w-4" />
        {t("report.backToAnnouncement")}
      </Link>

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          {t("report.title")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("report.subtitle")}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-border bg-card p-6 flex flex-col gap-5"
      >
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-foreground">
            {t("report.reason")} <span className="text-destructive">{t("common.required")}</span>
          </label>
          <div className="flex flex-col gap-2">
            {reasonKeys.map((key) => {
              const label = t(key)
              return (
                <label
                  key={key}
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <input
                    type="radio"
                    name="reason"
                    value={label}
                    checked={reason === label}
                    onChange={(e) => setReason(e.target.value)}
                    className="h-4 w-4 border-input text-primary focus:ring-primary/20"
                  />
                  <span className="text-sm text-foreground">{label}</span>
                </label>
              )
            })}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-foreground">
            {t("report.additionalDetails")}{" "}
            <span className="text-xs text-muted-foreground">{t("report.detailsOptional")}</span>
          </label>
          <textarea
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder={t("report.detailsPlaceholder")}
            rows={4}
            className="rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 resize-y"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="flex w-fit items-center gap-2 rounded-lg bg-destructive px-4 py-2.5 text-sm font-medium text-destructive-foreground transition-colors hover:bg-destructive/90 disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Flag className="h-4 w-4" />
          )}
          {t("report.submit")}
        </button>
      </form>
    </div>
  )
}
