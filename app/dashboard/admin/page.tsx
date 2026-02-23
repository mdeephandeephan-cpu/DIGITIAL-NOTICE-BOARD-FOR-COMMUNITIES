import { createClient } from "@/lib/supabase/server"
import { AdminDashboard } from "./admin-dashboard"

export const metadata = {
  title: "Admin Dashboard",
}

export default async function AdminPage() {
  const supabase = await createClient()

  const [
    usersRes,
    announcementsRes,
    publishedRes,
    draftRes,
    communitiesRes,
    reportsRes,
  ] = await Promise.all([
    supabase.from("profiles").select("*", { count: "exact", head: true }),
    supabase.from("announcements").select("*", { count: "exact", head: true }),
    supabase
      .from("announcements")
      .select("*", { count: "exact", head: true })
      .eq("status", "published"),
    supabase
      .from("announcements")
      .select("*", { count: "exact", head: true })
      .eq("status", "draft"),
    supabase.from("communities").select("*", { count: "exact", head: true }),
    supabase
      .from("reports")
      .select("*", { count: "exact", head: true })
      .eq("status", "pending"),
  ])

  // Get recent users
  const { data: recentUsers } = await supabase
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(10)

  // Get pending reports
  const { data: pendingReports } = await supabase
    .from("reports")
    .select(
      "*, reporter:profiles!reports_reporter_profile_fkey(display_name), announcement:announcements(id, title)"
    )
    .eq("status", "pending")
    .order("created_at", { ascending: false })
    .limit(10)

  const stats = {
    totalUsers: usersRes.count ?? 0,
    totalAnnouncements: announcementsRes.count ?? 0,
    published: publishedRes.count ?? 0,
    drafts: draftRes.count ?? 0,
    communities: communitiesRes.count ?? 0,
    pendingReports: reportsRes.count ?? 0,
  }

  return (
    <AdminDashboard
      stats={stats}
      recentUsers={recentUsers ?? []}
      pendingReports={pendingReports ?? []}
    />
  )
}
