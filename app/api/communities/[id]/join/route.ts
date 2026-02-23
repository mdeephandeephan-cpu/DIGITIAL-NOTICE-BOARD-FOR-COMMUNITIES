import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST(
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

  // Check if already a member
  const { data: existing } = await supabase
    .from("community_members")
    .select("id")
    .eq("community_id", id)
    .eq("user_id", user.id)
    .maybeSingle()

  if (existing) {
    // Leave community
    await supabase
      .from("community_members")
      .delete()
      .eq("community_id", id)
      .eq("user_id", user.id)
    return NextResponse.json({ joined: false })
  }

  // Join community
  const { error } = await supabase.from("community_members").insert({
    community_id: id,
    user_id: user.id,
    role: "member",
  })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ joined: true })
}
