import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { data, error } = await supabase
    .from("bookmarks")
    .select(
      "*, announcement:announcements(*, author:profiles!announcements_author_profile_fkey(*), category:categories(*))"
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json(data ?? [])
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { announcement_id } = await request.json()

  const { data, error } = await supabase
    .from("bookmarks")
    .insert({ user_id: user.id, announcement_id })
    .select()
    .single()

  if (error) {
    // If already bookmarked, remove it (toggle)
    if (error.code === "23505") {
      await supabase
        .from("bookmarks")
        .delete()
        .eq("user_id", user.id)
        .eq("announcement_id", announcement_id)
      return NextResponse.json({ bookmarked: false })
    }
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ bookmarked: true, data })
}
