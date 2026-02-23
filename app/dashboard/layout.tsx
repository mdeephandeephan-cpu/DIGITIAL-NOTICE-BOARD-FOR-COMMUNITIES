import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { UserProvider } from "@/components/user-provider"
import { AppSidebar } from "@/components/app-sidebar"
import { MobileHeader } from "@/components/mobile-header"
import DotGrid from "@/components/dot-grid"
import type { Profile } from "@/lib/types"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login")
  }

  // Fetch profile - if it doesn't exist yet (race condition with trigger), create it
  let { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single()

  if (!profile) {
    // Profile trigger may not have fired yet - create it manually
    const { data: newProfile, error: upsertError } = await supabase
      .from("profiles")
      .upsert({
        id: user.id,
        display_name: user.user_metadata?.display_name || user.email?.split("@")[0] || "User",
        email: user.email || "",
        role: user.user_metadata?.role || "student",
      })
      .select()
      .single()

    profile = newProfile
  }

  if (!profile) {
    redirect("/auth/login")
  }

  const userProfile: Profile = profile

  return (
    <UserProvider user={userProfile}>
      <div className="relative flex h-screen overflow-hidden bg-background">
        <div className="absolute inset-0 z-0 opacity-40">
          <DotGrid
            dotSize={2}
            gap={30}
            baseColor="hsl(var(--muted-foreground) / 0.08)"
            activeColor="hsl(var(--primary) / 0.5)"
            proximity={80}
            shockRadius={150}
            shockStrength={2}
            resistance={1000}
            returnDuration={2}
          />
        </div>
        {/* Desktop sidebar */}
        <div className="relative z-10 hidden lg:flex">
          <AppSidebar />
        </div>

        {/* Main content area */}
        <div className="relative z-10 flex flex-1 flex-col overflow-hidden">
          {/* Mobile header */}
          <MobileHeader />

          {/* Page content */}
          <main className="flex-1 overflow-y-auto">
            <div className="mx-auto max-w-6xl px-4 py-6 lg:px-8">
              {children}
            </div>
          </main>
        </div>
      </div>
    </UserProvider>
  )
}
