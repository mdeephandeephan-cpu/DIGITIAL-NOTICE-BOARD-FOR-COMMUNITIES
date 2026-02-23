export type UserRole = "admin" | "moderator" | "student"

export interface Profile {
  id: string
  display_name: string
  email: string
  role: UserRole
  avatar_url: string | null
  language_preference: string
  created_at: string
  updated_at: string
}

export interface Category {
  id: string
  name: string
  slug: string
  description: string | null
  color: string
  icon: string
  created_at: string
}

export interface Community {
  id: string
  name: string
  slug: string
  description: string | null
  avatar_url: string | null
  created_by: string | null
  is_official: boolean
  member_count: number
  created_at: string
  updated_at: string
}

export interface CommunityMember {
  id: string
  community_id: string
  user_id: string
  role: "admin" | "moderator" | "member"
  joined_at: string
}

export type AnnouncementPriority = "low" | "normal" | "high" | "urgent"
export type AnnouncementStatus = "draft" | "published" | "archived" | "flagged"

export interface Announcement {
  id: string
  title: string
  content: string
  summary: string | null
  author_id: string
  category_id: string | null
  community_id: string | null
  priority: AnnouncementPriority
  status: AnnouncementStatus
  is_pinned: boolean
  tags: string[]
  attachments: Attachment[]
  view_count: number
  image_url: string | null
  expires_at: string | null
  published_at: string | null
  created_at: string
  updated_at: string
  // Joined fields
  author?: Profile
  category?: Category
  community?: Community
  is_bookmarked?: boolean
  is_read?: boolean
}

export interface Attachment {
  name: string
  url: string
  type: string
  size: number
}

export interface Bookmark {
  id: string
  user_id: string
  announcement_id: string
  created_at: string
  announcement?: Announcement
}

export type NotificationType = "announcement" | "community" | "system" | "moderation"

export interface Notification {
  id: string
  user_id: string
  title: string
  body: string | null
  type: NotificationType
  reference_id: string | null
  is_read: boolean
  created_at: string
}

export type ReportStatus = "pending" | "reviewed" | "dismissed" | "action_taken"

export interface Report {
  id: string
  reporter_id: string
  announcement_id: string
  reason: string
  details: string | null
  status: ReportStatus
  reviewed_by: string | null
  created_at: string
  reviewed_at: string | null
  reporter?: Profile
  announcement?: Announcement
}

export interface PaginatedResponse<T> {
  data: T[]
  count: number
  page: number
  pageSize: number
  totalPages: number
}

export interface FeedFilters {
  category?: string
  community?: string
  priority?: AnnouncementPriority
  search?: string
  page?: number
  pageSize?: number
}
