import { createClient } from "@/lib/supabase/server"
import { FeedView } from "./feed-view"

export const metadata = {
  title: "Feed",
}

export default async function FeedPage() {
  const supabase = await createClient()

  const { data: categories } = await supabase
    .from("categories")
    .select("*")
    .order("name")

  const { data: communities } = await supabase
    .from("communities")
    .select("*")
    .order("name")

  return (
    <FeedView categories={categories ?? []} communities={communities ?? []} />
  )
}
