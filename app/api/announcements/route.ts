import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { getCached, setCache, invalidateCache } from "@/lib/redis"

export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const page = parseInt(searchParams.get("page") || "1")
  const pageSize = parseInt(searchParams.get("pageSize") || "10")
  const category = searchParams.get("category")
  const community = searchParams.get("community")
  const priority = searchParams.get("priority")
  const search = searchParams.get("search")
  const status = searchParams.get("status") || "published"

  // Build cache key
  const cacheKey = `announcements:${status}:${page}:${pageSize}:${category || ""}:${community || ""}:${priority || ""}:${search || ""}`

  // Try cache first
  if (!search) {
    const cached = await getCached(cacheKey)
    if (cached) {
      return NextResponse.json(cached)
    }
  }

  const from = (page - 1) * pageSize
  const to = from + pageSize - 1

  let query = supabase
    .from("announcements")
    .select(
      "*, author:profiles!announcements_author_profile_fkey(*), category:categories(*), community:communities(*)",
      { count: "exact" }
    )
    .eq("status", status)
    .order("is_pinned", { ascending: false })
    .order("published_at", { ascending: false })
    .range(from, to)

  if (category) {
    query = query.eq("category_id", category)
  }
  if (community) {
    query = query.eq("community_id", community)
  }
  if (priority) {
    query = query.eq("priority", priority)
  }
  if (search) {
    query = query.textSearch("fts", search, { type: "websearch" })
  }

  const { data, count, error } = await query

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const result = {
    data: data ?? [],
    count: count ?? 0,
    page,
    pageSize,
    totalPages: Math.ceil((count ?? 0) / pageSize),
  }

  // Cache result for 5 minutes
  if (!search) {
    await setCache(cacheKey, result, 300)
  }

  return NextResponse.json(result)
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  // Check user role
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single()

  if (!profile || !["admin", "moderator"].includes(profile.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const body = await request.json()

  const { data, error } = await supabase
    .from("announcements")
    .insert({
      title: body.title,
      content: body.content,
      summary: body.summary || null,
      author_id: user.id,
      category_id: body.category_id || null,
      community_id: body.community_id || null,
      priority: body.priority || "normal",
      status: body.status || "draft",
      is_pinned: body.is_pinned || false,
      tags: body.tags || [],
      attachments: body.attachments || [],
      image_url: body.image_url || null,
      expires_at: body.expires_at || null,
      published_at: body.status === "published" ? new Date().toISOString() : null,
    })
    .select("*, author:profiles!announcements_author_profile_fkey(*), category:categories(*)")
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  // Invalidate feed cache
  await invalidateCache("announcements:*")

  return NextResponse.json(data, { status: 201 })
}
