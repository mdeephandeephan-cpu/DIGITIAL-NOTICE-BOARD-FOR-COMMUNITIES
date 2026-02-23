"use client"

import { useState, useEffect, useCallback } from "react"
import { SmilePlus } from "lucide-react"

const EMOJI_OPTIONS = [
  { emoji: "\u{1F44D}", label: "Like" },
  { emoji: "\u{2764}\u{FE0F}", label: "Love" },
  { emoji: "\u{1F389}", label: "Celebrate" },
  { emoji: "\u{1F4A1}", label: "Insightful" },
  { emoji: "\u{1F44F}", label: "Clap" },
  { emoji: "\u{1F525}", label: "Fire" },
]

interface ReactionData {
  count: number
  reacted: boolean
}

export function ReactionBar({ announcementId }: { announcementId: string }) {
  const [reactions, setReactions] = useState<Record<string, ReactionData>>({})
  const [showPicker, setShowPicker] = useState(false)
  const [toggling, setToggling] = useState<string | null>(null)

  const fetchReactions = useCallback(async () => {
    try {
      const res = await fetch(`/api/reactions?announcement_id=${announcementId}`)
      if (res.ok) {
        const data = await res.json()
        setReactions(data)
      }
    } catch {
      // silently fail
    }
  }, [announcementId])

  useEffect(() => {
    fetchReactions()
  }, [fetchReactions])

  const toggleReaction = async (emoji: string) => {
    if (toggling) return
    setToggling(emoji)

    // Optimistic update
    setReactions((prev) => {
      const existing = prev[emoji]
      if (existing?.reacted) {
        const newCount = existing.count - 1
        if (newCount <= 0) {
          const next = { ...prev }
          delete next[emoji]
          return next
        }
        return { ...prev, [emoji]: { count: newCount, reacted: false } }
      } else {
        return {
          ...prev,
          [emoji]: { count: (existing?.count || 0) + 1, reacted: true },
        }
      }
    })

    try {
      await fetch("/api/reactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ announcement_id: announcementId, emoji }),
      })
    } catch {
      // Revert on error
      fetchReactions()
    } finally {
      setToggling(null)
      setShowPicker(false)
    }
  }

  const activeReactions = Object.entries(reactions).filter(
    ([, data]) => data.count > 0
  )

  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      {/* Existing reactions */}
      {activeReactions.map(([emoji, data]) => (
        <button
          key={emoji}
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            toggleReaction(emoji)
          }}
          disabled={toggling !== null}
          className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs transition-all ${
            data.reacted
              ? "bg-primary/15 border border-primary/30 text-primary"
              : "bg-muted border border-transparent text-muted-foreground hover:bg-muted/80"
          }`}
        >
          <span className="text-sm">{emoji}</span>
          <span className="font-medium tabular-nums">{data.count}</span>
        </button>
      ))}

      {/* Add reaction button */}
      <div className="relative">
        <button
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            setShowPicker(!showPicker)
          }}
          className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          aria-label="Add reaction"
        >
          <SmilePlus className="h-3.5 w-3.5" />
        </button>

        {/* Emoji picker popover */}
        {showPicker && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                setShowPicker(false)
              }}
            />
            <div className="absolute bottom-full left-0 z-50 mb-1 flex items-center gap-0.5 rounded-lg border border-border bg-card p-1 shadow-lg">
              {EMOJI_OPTIONS.map((option) => {
                const isActive = reactions[option.emoji]?.reacted
                return (
                  <button
                    key={option.emoji}
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      toggleReaction(option.emoji)
                    }}
                    title={option.label}
                    className={`flex h-8 w-8 items-center justify-center rounded-md text-lg transition-all hover:scale-110 hover:bg-muted ${
                      isActive ? "bg-primary/10" : ""
                    }`}
                  >
                    {option.emoji}
                  </button>
                )
              })}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
