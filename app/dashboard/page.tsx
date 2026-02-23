import { createClient } from "@/lib/supabase/server"
import { DashboardOverview } from "./dashboard-overview"

export const metadata = {
  title: "Dashboard",
}

export default async function DashboardPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Fetch stats
  const [announcementsRes, communitiesRes, bookmarksRes, notificationsRes] =
    await Promise.all([
      supabase
        .from("announcements")
        .select("*", { count: "exact", head: true })
        .eq("status", "published"),
      supabase.from("communities").select("*", { count: "exact", head: true }),
      supabase
        .from("bookmarks")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user!.id),
      supabase
        .from("notifications")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user!.id)
        .eq("is_read", false),
    ])

  // Fetch recent announcements
  const { data: recentAnnouncements } = await supabase
    .from("announcements")
    .select("*, author:profiles!announcements_author_profile_fkey(*), category:categories(*)")
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(5)

  const stats = {
    announcements: announcementsRes.count ?? 0,
    communities: communitiesRes.count ?? 0,
    bookmarks: bookmarksRes.count ?? 0,
    unreadNotifications: notificationsRes.count ?? 0,
  }

  return (
    <DashboardOverview
      stats={stats}
      recentAnnouncements={recentAnnouncements ?? []}
    />
  )
}
