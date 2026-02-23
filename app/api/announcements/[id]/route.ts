import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { invalidateCache } from "@/lib/redis"

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { data, error } = await supabase
    .from("announcements")
    .select(
      "*, author:profiles!announcements_author_profile_fkey(*), category:categories(*), community:communities(*)"
    )
    .eq("id", id)
    .single()

  if (error || !data) {
    return NextResponse.json(
      { error: "Announcement not found" },
      { status: 404 }
    )
  }

  // Track view - use RPC to bypass RLS
  await supabase.rpc("increment_view_count", { announcement_id: id })

  // Mark as read
  await supabase
    .from("announcement_reads")
    .upsert({ user_id: user.id, announcement_id: id }, { onConflict: "user_id,announcement_id" })

  // Check if bookmarked
  const { data: bookmark } = await supabase
    .from("bookmarks")
    .select("id")
    .eq("user_id", user.id)
    .eq("announcement_id", id)
    .maybeSingle()

  return NextResponse.json({
    ...data,
    is_bookmarked: !!bookmark,
  })
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await request.json()

  const updateData: Record<string, unknown> = {
    ...body,
    updated_at: new Date().toISOString(),
  }

  // If publishing, set published_at
  if (body.status === "published" && !body.published_at) {
    updateData.published_at = new Date().toISOString()
  }

  const { data, error } = await supabase
    .from("announcements")
    .update(updateData)
    .eq("id", id)
    .select("*, author:profiles!announcements_author_profile_fkey(*), category:categories(*)")
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  await invalidateCache("announcements:*")

  return NextResponse.json(data)
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { error } = await supabase
    .from("announcements")
    .delete()
    .eq("id", id)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  await invalidateCache("announcements:*")

  return NextResponse.json({ success: true })
}
