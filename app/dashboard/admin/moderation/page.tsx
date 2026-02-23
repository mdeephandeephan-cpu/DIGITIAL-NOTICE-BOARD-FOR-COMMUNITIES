"use client"

import { useEffect, useState, useCallback } from "react"
import { createClient } from "@/lib/supabase/client"
import { useUser } from "@/components/user-provider"
import { useTranslation } from "@/hooks/use-translation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { AlertTriangle, CheckCircle, Clock, Eye, XCircle } from "lucide-react"
import { toast } from "sonner"
import Link from "next/link"

interface Report {
  id: string
  reason: string
  details: string | null
  status: string
  created_at: string
  reviewed_at: string | null
  reporter: { display_name: string; email: string } | null
  announcement: { id: string; title: string } | null
}

export default function ModerationPage() {
  const { user: profile } = useUser()
  const { t } = useTranslation()
  const [reports, setReports] = useState<Report[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<string>("all")

  const fetchReports = useCallback(async () => {
    const supabase = createClient()
    let query = supabase
      .from("reports")
      .select(`
        *,
        reporter:profiles!reports_reporter_profile_fkey(display_name, email),
        announcement:announcements!announcement_id(id, title)
      `)
      .order("created_at", { ascending: false })

    if (statusFilter !== "all") {
      query = query.eq("status", statusFilter)
    }

    const { data, error } = await query
    if (error) {
      toast.error(t("common.error"))
    } else {
      setReports((data as unknown as Report[]) || [])
    }
    setLoading(false)
  }, [statusFilter, t])

  useEffect(() => {
    fetchReports()
  }, [fetchReports])

  const updateReportStatus = async (reportId: string, status: string) => {
    const supabase = createClient()
    const { error } = await supabase
      .from("reports")
      .update({
        status,
        reviewed_by: profile?.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", reportId)

    if (error) {
      toast.error(t("common.error"))
    } else {
      toast.success(t("moderation.reviewed"))
      fetchReports()
    }
  }

  const flagAnnouncement = async (announcementId: string) => {
    const supabase = createClient()
    const { error } = await supabase
      .from("announcements")
      .update({ status: "flagged" })
      .eq("id", announcementId)

    if (error) {
      toast.error(t("common.error"))
    } else {
      toast.success(t("moderation.flagContent"))
    }
  }

  if (profile?.role !== "admin" && profile?.role !== "moderator") {
    return (
      <div className="flex items-center justify-center py-20">
        <p className="text-muted-foreground">{t("moderation.accessRequired")}</p>
      </div>
    )
  }

  const statusIcon = (status: string) => {
    switch (status) {
      case "pending": return <Clock className="h-4 w-4 text-amber-500" />
      case "reviewed": return <Eye className="h-4 w-4 text-blue-500" />
      case "dismissed": return <XCircle className="h-4 w-4 text-muted-foreground" />
      case "action_taken": return <CheckCircle className="h-4 w-4 text-green-500" />
      default: return null
    }
  }

  const statusVariant = (status: string) => {
    switch (status) {
      case "pending": return "outline" as const
      case "reviewed": return "secondary" as const
      case "dismissed": return "outline" as const
      case "action_taken": return "default" as const
      default: return "outline" as const
    }
  }

  const pendingCount = reports.filter(r => r.status === "pending").length

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">{t("moderation.title")}</h1>
        <p className="text-muted-foreground">{t("moderation.subtitle")}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-foreground">{t("moderation.totalReports")}</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{reports.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-foreground">{t("moderation.pending")}</CardTitle>
            <Clock className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{pendingCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-foreground">{t("moderation.reviewed")}</CardTitle>
            <Eye className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {reports.filter(r => r.status === "reviewed").length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-foreground">{t("moderation.actionTaken")}</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {reports.filter(r => r.status === "action_taken").length}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-foreground">{t("moderation.reports")}</CardTitle>
          <CardDescription>{t("moderation.reportsSub")}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-6">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder={t("moderation.filterByStatus")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("moderation.allStatuses")}</SelectItem>
                <SelectItem value="pending">{t("moderation.pending")}</SelectItem>
                <SelectItem value="reviewed">{t("moderation.reviewed")}</SelectItem>
                <SelectItem value="dismissed">{t("moderation.dismissed")}</SelectItem>
                <SelectItem value="action_taken">{t("moderation.actionTaken")}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-10">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
          ) : reports.length === 0 ? (
            <div className="text-center py-10">
              <AlertTriangle className="mx-auto h-10 w-10 text-muted-foreground mb-3" />
              <p className="text-muted-foreground">{t("moderation.noReports")}</p>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("moderation.announcement")}</TableHead>
                    <TableHead>{t("moderation.reporter")}</TableHead>
                    <TableHead>{t("moderation.reason")}</TableHead>
                    <TableHead>{t("moderation.status")}</TableHead>
                    <TableHead>{t("moderation.date")}</TableHead>
                    <TableHead className="text-right">{t("moderation.actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reports.map((report) => (
                    <TableRow key={report.id}>
                      <TableCell>
                        {report.announcement ? (
                          <Link
                            href={`/dashboard/feed/${report.announcement.id}`}
                            className="font-medium text-primary hover:underline"
                          >
                            {report.announcement.title}
                          </Link>
                        ) : (
                          <span className="text-muted-foreground">{t("moderation.deleted")}</span>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {report.reporter?.display_name || t("moderation.unknown")}
                      </TableCell>
                      <TableCell>
                        <span className="text-foreground">{report.reason}</span>
                        {report.details && (
                          <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{report.details}</p>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusVariant(report.status)} className="gap-1">
                          {statusIcon(report.status)}
                          {report.status.replace("_", " ")}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {new Date(report.created_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-right">
                        {report.status === "pending" && (
                          <div className="flex items-center justify-end gap-2">
                            <Button size="sm" variant="outline" onClick={() => updateReportStatus(report.id, "dismissed")}>
                              {t("admin.dismiss")}
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => {
                                if (report.announcement) flagAnnouncement(report.announcement.id)
                                updateReportStatus(report.id, "action_taken")
                              }}
                            >
                              {t("moderation.flagContent")}
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
