import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"
import { redis } from "@/lib/redis"

export async function GET() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single()

  if (!profile || !["admin", "moderator"].includes(profile.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  // Try Redis cache first
  const cacheKey = "admin:stats"
  try {
    const cached = await redis.get(cacheKey)
    if (cached) {
      return NextResponse.json(cached)
    }
  } catch {
    // Redis unavailable, continue without cache
  }

  // Fetch all stats in parallel
  const [
    { count: totalUsers },
    { count: totalAnnouncements },
    { count: publishedAnnouncements },
    { count: pendingReports },
    { count: totalCommunities },
  ] = await Promise.all([
    supabase.from("profiles").select("*", { count: "exact", head: true }),
    supabase.from("announcements").select("*", { count: "exact", head: true }),
    supabase.from("announcements").select("*", { count: "exact", head: true }).eq("status", "published"),
    supabase.from("reports").select("*", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("communities").select("*", { count: "exact", head: true }),
  ])

  const stats = {
    totalUsers: totalUsers || 0,
    totalAnnouncements: totalAnnouncements || 0,
    publishedAnnouncements: publishedAnnouncements || 0,
    pendingReports: pendingReports || 0,
    totalCommunities: totalCommunities || 0,
  }

  // Cache for 5 minutes
  try {
    await redis.set(cacheKey, JSON.stringify(stats), { ex: 300 })
  } catch {
    // Redis unavailable, continue without cache
  }

  return NextResponse.json(stats)
}
