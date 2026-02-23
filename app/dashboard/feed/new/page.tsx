import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import { AnnouncementForm } from "@/components/announcement-form"

export const metadata = {
  title: "Create Announcement",
}

export default async function NewAnnouncementPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Check role
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user!.id)
    .single()

  if (!profile || !["admin", "moderator"].includes(profile.role)) {
    redirect("/dashboard/feed")
  }

  const { data: categories } = await supabase
    .from("categories")
    .select("*")
    .order("name")

  const { data: communities } = await supabase
    .from("communities")
    .select("*")
    .order("name")

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Create Announcement
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Compose a new announcement for your institution.
        </p>
      </div>
      <AnnouncementForm
        categories={categories ?? []}
        communities={communities ?? []}
      />
    </div>
  )
}
