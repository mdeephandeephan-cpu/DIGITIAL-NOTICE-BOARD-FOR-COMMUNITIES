"use client"

import { useUser } from "@/components/user-provider"
import { getTranslation, type Locale } from "@/lib/translations"
import { useCallback } from "react"

export function useTranslation() {
  const { user } = useUser()
  const locale = (user.language_preference || "en") as Locale

  const t = useCallback(
    (key: string, params?: Record<string, string | number>) => {
      return getTranslation(locale, key, params)
    },
    [locale]
  )

  return { t, locale }
}
