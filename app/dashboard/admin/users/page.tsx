"use client"

import { useEffect, useState, useCallback } from "react"
import { createClient } from "@/lib/supabase/client"
import { useUser } from "@/components/user-provider"
import { useTranslation } from "@/hooks/use-translation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Search,
  Shield,
  ShieldCheck,
  User,
  Users,
  Trash2,
  Pencil,
  ShieldAlert,
  Megaphone,
  ChevronLeft,
  ChevronRight,
} from "lucide-react"
import { toast } from "sonner"
import { formatDistanceToNow } from "date-fns"
import type { Profile } from "@/lib/types"

interface UserWithStats extends Profile {
  announcement_count?: number
}

export default function AdminUsersPage() {
  const { user: currentUser } = useUser()
  const { t } = useTranslation()
  const [users, setUsers] = useState<UserWithStats[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [roleFilter, setRoleFilter] = useState<string>("all")
  const [page, setPage] = useState(0)
  const pageSize = 15

  // Edit dialog state
  const [editUser, setEditUser] = useState<UserWithStats | null>(null)
  const [editName, setEditName] = useState("")
  const [editRole, setEditRole] = useState("")
  const [saving, setSaving] = useState(false)

  // Delete dialog state
  const [deleteUser, setDeleteUser] = useState<UserWithStats | null>(null)
  const [deleting, setDeleting] = useState(false)

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    const supabase = createClient()
    let query = supabase.from("profiles").select("*").order("created_at", { ascending: false })

    if (search) {
      query = query.or(`display_name.ilike.%${search}%,email.ilike.%${search}%`)
    }
    if (roleFilter !== "all") {
      query = query.eq("role", roleFilter)
    }

    const { data, error } = await query
    if (error) {
      toast.error(t("common.error"))
      setLoading(false)
      return
    }

    // Fetch announcement counts per user
    const userIds = (data || []).map((u) => u.id)
    if (userIds.length > 0) {
      const { data: announcements } = await supabase
        .from("announcements")
        .select("author_id")
        .in("author_id", userIds)

      const countMap: Record<string, number> = {}
      announcements?.forEach((a) => {
        countMap[a.author_id] = (countMap[a.author_id] || 0) + 1
      })

      setUsers(
        (data || []).map((u) => ({
          ...u,
          announcement_count: countMap[u.id] || 0,
        }))
      )
    } else {
      setUsers([])
    }
    setLoading(false)
  }, [search, roleFilter, t])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  // Reset page when filters change
  useEffect(() => {
    setPage(0)
  }, [search, roleFilter])

  const paginatedUsers = users.slice(page * pageSize, (page + 1) * pageSize)
  const totalPages = Math.ceil(users.length / pageSize)

  const openEditDialog = (user: UserWithStats) => {
    setEditUser(user)
    setEditName(user.display_name || "")
    setEditRole(user.role)
  }

  const handleSaveEdit = async () => {
    if (!editUser) return
    setSaving(true)
    try {
      const res = await fetch(`/api/users/${editUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          display_name: editName,
          role: editRole,
        }),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Failed")
      }
      toast.success("User updated successfully")
      setEditUser(null)
      fetchUsers()
    } catch (err: any) {
      toast.error(err.message || t("common.error"))
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteUser = async () => {
    if (!deleteUser) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/users/${deleteUser.id}`, { method: "DELETE" })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Failed")
      }
      toast.success(t("users.deleteSuccess"))
      setDeleteUser(null)
      fetchUsers()
    } catch (err: any) {
      toast.error(err.message || t("common.error"))
    } finally {
      setDeleting(false)
    }
  }

  // Admin-only gate
  if (currentUser?.role !== "admin") {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-20">
        <ShieldAlert className="h-12 w-12 text-destructive/60" />
        <p className="text-lg font-semibold text-foreground">{t("users.accessRequired")}</p>
        <p className="text-sm text-muted-foreground">Only administrators can manage users.</p>
      </div>
    )
  }

  const roleIcon = (role: string) => {
    switch (role) {
      case "admin": return <ShieldCheck className="h-3.5 w-3.5" />
      case "moderator": return <Shield className="h-3.5 w-3.5" />
      default: return <User className="h-3.5 w-3.5" />
    }
  }

  const roleBadgeClass = (role: string) => {
    switch (role) {
      case "admin": return "bg-primary/10 text-primary border-primary/20"
      case "moderator": return "bg-chart-3/10 text-chart-3 border-chart-3/20"
      default: return "bg-muted text-muted-foreground border-border"
    }
  }

  const adminCount = users.filter((u) => u.role === "admin").length
  const modCount = users.filter((u) => u.role === "moderator").length
  const studentCount = users.filter((u) => u.role === "student").length

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">{t("users.title")}</h1>
        <p className="text-muted-foreground">{t("users.subtitle")}</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-foreground">{t("users.totalUsers")}</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{users.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-foreground">{t("users.admins")}</CardTitle>
            <ShieldCheck className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{adminCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-foreground">{t("users.moderators")}</CardTitle>
            <Shield className="h-4 w-4 text-chart-3" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{modCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-foreground">Students</CardTitle>
            <User className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{studentCount}</div>
          </CardContent>
        </Card>
      </div>

      {/* User Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-foreground">{t("users.allUsers")}</CardTitle>
          <CardDescription>{t("users.allUsersSub")}</CardDescription>
        </CardHeader>
        <CardContent>
          {/* Filters */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={t("users.searchPlaceholder")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-full sm:w-[160px]">
                <SelectValue placeholder={t("users.allRoles")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("users.allRoles")}</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="moderator">Moderator</SelectItem>
                <SelectItem value="student">Student</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
          ) : users.length === 0 ? (
            <div className="flex flex-col items-center py-16">
              <Users className="mb-3 h-10 w-10 text-muted-foreground/40" />
              <p className="text-muted-foreground">{t("users.noUsers")}</p>
            </div>
          ) : (
            <>
              <div className="rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("users.user")}</TableHead>
                      <TableHead className="hidden sm:table-cell">{t("users.email")}</TableHead>
                      <TableHead>{t("users.role")}</TableHead>
                      <TableHead className="hidden md:table-cell">Posts</TableHead>
                      <TableHead className="hidden md:table-cell">{t("users.joined")}</TableHead>
                      <TableHead className="text-right">{t("users.actions")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedUsers.map((user) => {
                      const isSelf = user.id === currentUser?.id
                      return (
                        <TableRow key={user.id} className={isSelf ? "bg-primary/5" : ""}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <Avatar className="h-9 w-9">
                                <AvatarFallback className="bg-primary/10 text-primary text-sm font-semibold">
                                  {user.display_name?.charAt(0)?.toUpperCase() || "U"}
                                </AvatarFallback>
                              </Avatar>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-foreground">
                                  {user.display_name || "Unknown"}
                                  {isSelf && (
                                    <span className="ml-1.5 text-xs text-muted-foreground">(You)</span>
                                  )}
                                </p>
                                <p className="truncate text-xs text-muted-foreground sm:hidden">{user.email}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="hidden text-sm text-muted-foreground sm:table-cell">
                            {user.email}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className={`gap-1 ${roleBadgeClass(user.role)}`}>
                              {roleIcon(user.role)}
                              <span className="capitalize">{user.role}</span>
                            </Badge>
                          </TableCell>
                          <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                            <div className="flex items-center gap-1.5">
                              <Megaphone className="h-3.5 w-3.5" />
                              {user.announcement_count || 0}
                            </div>
                          </TableCell>
                          <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                            {formatDistanceToNow(new Date(user.created_at), { addSuffix: true })}
                          </TableCell>
                          <TableCell className="text-right">
                            {!isSelf && (
                              <div className="flex items-center justify-end gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8"
                                  onClick={() => openEditDialog(user)}
                                  title="Edit user"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                                  onClick={() => setDeleteUser(user)}
                                  title="Delete user"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            )}
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="mt-4 flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">
                    Showing {page * pageSize + 1}-{Math.min((page + 1) * pageSize, users.length)} of {users.length} users
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page === 0}
                      onClick={() => setPage((p) => p - 1)}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <span className="text-sm text-muted-foreground">
                      {page + 1} / {totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page >= totalPages - 1}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Edit User Dialog */}
      <Dialog open={!!editUser} onOpenChange={(open) => !open && setEditUser(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
            <DialogDescription>
              Update {editUser?.display_name || editUser?.email}{"'"}s profile and role.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="edit-name">Display Name</Label>
              <Input
                id="edit-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label>Email</Label>
              <Input value={editUser?.email || ""} disabled className="bg-muted" />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="edit-role">Role</Label>
              <Select value={editRole} onValueChange={setEditRole}>
                <SelectTrigger id="edit-role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="student">Student</SelectItem>
                  <SelectItem value="moderator">Moderator</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {editRole === "admin" && "Full access to all features including user management."}
                {editRole === "moderator" && "Can moderate announcements and manage reports."}
                {editRole === "student" && "Standard user with read and create permissions."}
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditUser(null)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={handleSaveEdit} disabled={saving}>
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteUser} onOpenChange={(open) => !open && setDeleteUser(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("users.deleteConfirm")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("users.deleteDescription", { name: deleteUser?.display_name || deleteUser?.email || "" })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteUser}
              disabled={deleting}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {deleting ? "Deleting..." : "Delete User"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
