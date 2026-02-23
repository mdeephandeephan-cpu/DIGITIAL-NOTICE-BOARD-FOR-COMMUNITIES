"use client"

import { useEffect, useRef } from "react"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import { useUser } from "@/components/user-provider"

const CHANNEL_NAME = "announcements-broadcast"

interface UseRealtimeAnnouncementsOptions {
  onNewAnnouncement?: () => void
  enabled?: boolean
}

/**
 * Simple broadcast-based realtime hook.
 *
 * - Publisher calls `broadcastAnnouncement(data)` after a successful publish.
 * - Every other connected client receives the data, shows a toast, and
 *   calls `onNewAnnouncement` so the parent can refresh the feed.
 */
export function useRealtimeAnnouncements(options: UseRealtimeAnnouncementsOptions = {}) {
  const { onNewAnnouncement, enabled = true } = options
  const { user } = useUser()
  const callbackRef = useRef(onNewAnnouncement)
  const userIdRef = useRef(user.id)

  callbackRef.current = onNewAnnouncement
  userIdRef.current = user.id

  useEffect(() => {
    if (!enabled) return

    const supabase = createClient()

    const channel = supabase.channel(CHANNEL_NAME).on(
      "broadcast",
      { event: "new-announcement" },
      (payload) => {
        const data = payload.payload as {
          id: string
          title: string
          authorId: string
          authorName: string
        }

        // Don't notify the user who published it
        if (data.authorId === userIdRef.current) return

        // Show in-app toast
        toast(`New: ${data.title}`, {
          description: `Posted by ${data.authorName}`,
          duration: 6000,
          action: {
            label: "View",
            onClick: () => {
              window.location.href = `/dashboard/feed/${data.id}`
            },
          },
        })

        // Browser notification
        if (typeof window !== "undefined" && "Notification" in window) {
          if (Notification.permission === "granted") {
            new Notification("PrimeBoard", {
              body: `${data.authorName} posted: ${data.title}`,
            })
          } else if (Notification.permission === "default") {
            Notification.requestPermission()
          }
        }

        // Tell the parent to refresh the list
        callbackRef.current?.()
      }
    ).subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [enabled])
}

/**
 * Call this after a successful announcement publish.
 * It sends the data to every connected client via broadcast.
 */
export async function broadcastAnnouncement(announcement: {
  id: string
  title: string
  authorId: string
  authorName: string
}) {
  const supabase = createClient()

  const channel = supabase.channel(CHANNEL_NAME)

  // Must subscribe before sending
  await new Promise<void>((resolve) => {
    channel.subscribe((status) => {
      if (status === "SUBSCRIBED") resolve()
    })
  })

  await channel.send({
    type: "broadcast",
    event: "new-announcement",
    payload: announcement,
  })

  // Clean up the temporary send-only channel
  supabase.removeChannel(channel)
}
