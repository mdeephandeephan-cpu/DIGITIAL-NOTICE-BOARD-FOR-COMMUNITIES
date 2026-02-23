import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

// GET - Fetch reactions for announcements
export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const announcementId = searchParams.get("announcement_id")

  if (!announcementId) {
    return NextResponse.json({ error: "announcement_id required" }, { status: 400 })
  }

  // Get all reactions for this announcement grouped by emoji
  const { data: reactions, error } = await supabase
    .from("reactions")
    .select("emoji, user_id")
    .eq("announcement_id", announcementId)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  // Group by emoji and check if current user reacted
  const grouped: Record<string, { count: number; reacted: boolean }> = {}
  for (const r of reactions || []) {
    if (!grouped[r.emoji]) {
      grouped[r.emoji] = { count: 0, reacted: false }
    }
    grouped[r.emoji].count++
    if (r.user_id === user.id) {
      grouped[r.emoji].reacted = true
    }
  }

  return NextResponse.json(grouped)
}

// POST - Toggle a reaction (add or remove)
export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await request.json()
  const { announcement_id, emoji } = body

  if (!announcement_id || !emoji) {
    return NextResponse.json({ error: "announcement_id and emoji required" }, { status: 400 })
  }

  // Check if user already reacted with this emoji
  const { data: existing } = await supabase
    .from("reactions")
    .select("id")
    .eq("announcement_id", announcement_id)
    .eq("user_id", user.id)
    .eq("emoji", emoji)
    .single()

  if (existing) {
    // Remove reaction
    await supabase.from("reactions").delete().eq("id", existing.id)
    return NextResponse.json({ action: "removed", emoji })
  } else {
    // Add reaction
    const { error } = await supabase.from("reactions").insert({
      announcement_id,
      user_id: user.id,
      emoji,
    })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ action: "added", emoji })
  }
}
