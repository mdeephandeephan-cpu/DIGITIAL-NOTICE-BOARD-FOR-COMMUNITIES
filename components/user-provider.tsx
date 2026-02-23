"use client"

import { createContext, useContext, useState, useCallback } from "react"
import type { Profile } from "@/lib/types"

interface UserContextValue {
  user: Profile
  updateUser: (updates: Partial<Profile>) => void
}

const UserContext = createContext<UserContextValue | null>(null)

export function UserProvider({
  user: initialUser,
  children,
}: {
  user: Profile
  children: React.ReactNode
}) {
  const [user, setUser] = useState(initialUser)

  const updateUser = useCallback((updates: Partial<Profile>) => {
    setUser((prev) => ({ ...prev, ...updates }))
  }, [])

  return (
    <UserContext.Provider value={{ user, updateUser }}>
      {children}
    </UserContext.Provider>
  )
}

export function useUser() {
  const context = useContext(UserContext)
  if (!context) {
    throw new Error("useUser must be used within a UserProvider")
  }
  return context
}
