import { createClient } from "@/lib/supabase/server"
import { notFound } from "next/navigation"
import { AnnouncementDetail } from "./announcement-detail"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()
  const { data } = await supabase
    .from("announcements")
    .select("title")
    .eq("id", id)
    .single()

  return { title: data?.title || "Announcement" }
}

export default async function AnnouncementPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: announcement, error } = await supabase
    .from("announcements")
    .select(
      "*, author:profiles!announcements_author_profile_fkey(*), category:categories(*), community:communities(*)"
    )
    .eq("id", id)
    .single()

  if (error || !announcement) {
    notFound()
  }

  // Check if bookmarked
  let isBookmarked = false
  if (user) {
    const { data: bookmark } = await supabase
      .from("bookmarks")
      .select("id")
      .eq("user_id", user.id)
      .eq("announcement_id", id)
      .maybeSingle()
    isBookmarked = !!bookmark

    // Mark as read
    await supabase
      .from("announcement_reads")
      .upsert(
        { user_id: user.id, announcement_id: id },
        { onConflict: "user_id,announcement_id" }
      )

    // Increment view count via RPC (bypasses RLS)
    await supabase.rpc("increment_view_count", { announcement_id: id })
  }

  // Get user profile for role check
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user!.id)
    .single()

  return (
    <AnnouncementDetail
      announcement={{ ...announcement, is_bookmarked: isBookmarked }}
      userRole={profile?.role || "student"}
    />
  )
}
