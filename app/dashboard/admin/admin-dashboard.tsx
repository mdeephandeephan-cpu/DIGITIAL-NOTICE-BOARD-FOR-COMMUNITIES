"use client"

import { useState } from "react"
import Link from "next/link"
import {
  Users,
  Megaphone,
  FileText,
  Flag,
  Plus,
  Shield,
  CheckCircle2,
  XCircle,
  AlertTriangle,
} from "lucide-react"
import { formatDistanceToNow } from "date-fns"
import { toast } from "sonner"
import { useTranslation } from "@/hooks/use-translation"
import type { Profile, Report } from "@/lib/types"

interface AdminDashboardProps {
  stats: {
    totalUsers: number
    totalAnnouncements: number
    published: number
    drafts: number
    communities: number
    pendingReports: number
  }
  recentUsers: Profile[]
  pendingReports: (Report & {
    reporter?: { display_name: string }
    announcement?: { id: string; title: string }
  })[]
}

export function AdminDashboard({
  stats,
  recentUsers,
  pendingReports,
}: AdminDashboardProps) {
  const [reports, setReports] = useState(pendingReports)
  const { t } = useTranslation()

  const statCards = [
    { label: t("admin.totalUsers"), key: "totalUsers" as const, icon: Users, color: "text-chart-1", bgColor: "bg-chart-1/10" },
    { label: t("admin.announcements"), key: "totalAnnouncements" as const, icon: Megaphone, color: "text-chart-2", bgColor: "bg-chart-2/10" },
    { label: t("admin.published"), key: "published" as const, icon: CheckCircle2, color: "text-chart-2", bgColor: "bg-chart-2/10" },
    { label: t("admin.drafts"), key: "drafts" as const, icon: FileText, color: "text-chart-3", bgColor: "bg-chart-3/10" },
    { label: t("admin.communities"), key: "communities" as const, icon: Shield, color: "text-chart-4", bgColor: "bg-chart-4/10" },
    { label: t("admin.pendingReports"), key: "pendingReports" as const, icon: Flag, color: "text-destructive", bgColor: "bg-destructive/10" },
  ]

  const handleReport = async (reportId: string, action: "dismissed" | "action_taken") => {
    try {
      const res = await fetch(`/api/admin/reports/${reportId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: action }),
      })
      if (!res.ok) throw new Error()
      setReports((prev) => prev.filter((r) => r.id !== reportId))
      toast.success(action === "dismissed" ? t("admin.dismiss") : t("admin.takeAction"))
    } catch {
      toast.error(t("common.error"))
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">{t("admin.title")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t("admin.subtitle")}</p>
        </div>
        <Link
          href="/dashboard/feed/new"
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" />
          {t("admin.newAnnouncement")}
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {statCards.map((card) => (
          <div key={card.key} className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${card.bgColor}`}>
              <card.icon className={`h-5 w-5 ${card.color}`} />
            </div>
            <div>
              <p className="text-xl font-bold text-foreground">{stats[card.key]}</p>
              <p className="text-xs text-muted-foreground">{card.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Flag className="h-4 w-4 text-destructive" />
              {t("admin.pendingReports")} ({reports.length})
            </h2>
          </div>
          <div className="max-h-96 overflow-y-auto">
            {reports.length === 0 ? (
              <div className="flex flex-col items-center py-10">
                <CheckCircle2 className="mb-2 h-8 w-8 text-chart-2" />
                <p className="text-sm text-muted-foreground">{t("admin.noPendingReports")}</p>
              </div>
            ) : (
              <div className="flex flex-col">
                {reports.map((report) => (
                  <div key={report.id} className="flex flex-col gap-2 border-b border-border px-5 py-4 last:border-b-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">
                          {report.announcement?.title || t("moderation.unknown")}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {t("admin.reportedBy", { name: report.reporter?.display_name || t("moderation.unknown") })} -{" "}
                          {formatDistanceToNow(new Date(report.created_at), { addSuffix: true })}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">
                        {report.reason}
                      </span>
                    </div>
                    {report.details && (
                      <p className="text-xs text-muted-foreground line-clamp-2">{report.details}</p>
                    )}
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleReport(report.id, "action_taken")}
                        className="flex items-center gap-1 rounded-md bg-destructive/10 px-2.5 py-1 text-xs font-medium text-destructive hover:bg-destructive/20"
                      >
                        <AlertTriangle className="h-3 w-3" />
                        {t("admin.takeAction")}
                      </button>
                      <button
                        onClick={() => handleReport(report.id, "dismissed")}
                        className="flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-xs font-medium text-muted-foreground hover:bg-muted"
                      >
                        <XCircle className="h-3 w-3" />
                        {t("admin.dismiss")}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Users className="h-4 w-4 text-chart-1" />
              {t("admin.recentUsers")}
            </h2>
          </div>
          <div className="max-h-96 overflow-y-auto">
            {recentUsers.map((profile) => (
              <div key={profile.id} className="flex items-center justify-between border-b border-border px-5 py-3 last:border-b-0">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                    {profile.display_name?.charAt(0)?.toUpperCase() || "U"}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">{profile.display_name}</p>
                    <p className="text-xs text-muted-foreground">{profile.email}</p>
                  </div>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
                  profile.role === "admin" ? "bg-chart-1/10 text-chart-1" : profile.role === "moderator" ? "bg-chart-3/10 text-chart-3" : "bg-muted text-muted-foreground"
                }`}>
                  {profile.role}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
