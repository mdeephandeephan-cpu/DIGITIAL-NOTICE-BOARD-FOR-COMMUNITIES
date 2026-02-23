import { createClient } from "@/lib/supabase/server"
import { notFound, redirect } from "next/navigation"
import { AnnouncementForm } from "@/components/announcement-form"

export const metadata = {
  title: "Edit Announcement",
}

export default async function EditAnnouncementPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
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

  const { data: announcement } = await supabase
    .from("announcements")
    .select("*")
    .eq("id", id)
    .single()

  if (!announcement) {
    notFound()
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
          Edit Announcement
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Update the details of this announcement.
        </p>
      </div>
      <AnnouncementForm
        categories={categories ?? []}
        communities={communities ?? []}
        initial={announcement}
      />
    </div>
  )
}
