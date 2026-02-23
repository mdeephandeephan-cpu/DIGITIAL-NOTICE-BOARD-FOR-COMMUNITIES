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

  const { data: communities, error } = await supabase
    .from("communities")
    .select("*")
    .order("name")

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  // Get user memberships
  const { data: memberships } = await supabase
    .from("community_members")
    .select("community_id")
    .eq("user_id", user.id)

  const memberOf = new Set(memberships?.map((m) => m.community_id) || [])

  const enriched = (communities ?? []).map((c) => ({
    ...c,
    is_member: memberOf.has(c.id),
  }))

  return NextResponse.json(enriched)
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await request.json()

  const slug = body.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")

  const { data, error } = await supabase
    .from("communities")
    .insert({
      name: body.name,
      slug,
      description: body.description || null,
      created_by: user.id,
    })
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  // Auto-join creator
  await supabase.from("community_members").insert({
    community_id: data.id,
    user_id: user.id,
    role: "admin",
  })

  return NextResponse.json(data, { status: 201 })
}
