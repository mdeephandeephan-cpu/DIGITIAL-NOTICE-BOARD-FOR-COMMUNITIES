"use client"

import { useEffect, useState, useCallback } from "react"
import { createClient } from "@/lib/supabase/client"
import { useUser } from "@/components/user-provider"
import { useTranslation } from "@/hooks/use-translation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Plus, Pencil, Trash2, Tag } from "lucide-react"
import { toast } from "sonner"
import type { Category } from "@/lib/types"

export default function CategoriesAdminPage() {
  const { user: profile } = useUser()
  const { t } = useTranslation()
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [form, setForm] = useState({ name: "", slug: "", description: "", color: "#3b82f6" })

  const fetchCategories = useCallback(async () => {
    const supabase = createClient()
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .order("name")

    if (error) {
      toast.error(t("common.error"))
    } else {
      setCategories(data || [])
    }
    setLoading(false)
  }, [t])

  useEffect(() => {
    fetchCategories()
  }, [fetchCategories])

  const openCreateDialog = () => {
    setEditingCategory(null)
    setForm({ name: "", slug: "", description: "", color: "#3b82f6" })
    setDialogOpen(true)
  }

  const openEditDialog = (cat: Category) => {
    setEditingCategory(cat)
    setForm({
      name: cat.name,
      slug: cat.slug,
      description: cat.description || "",
      color: cat.color || "#3b82f6",
    })
    setDialogOpen(true)
  }

  const handleSubmit = async () => {
    const supabase = createClient()
    const slug = form.slug || form.name.toLowerCase().replace(/\s+/g, "-")

    if (editingCategory) {
      const { error } = await supabase
        .from("categories")
        .update({ name: form.name, slug, description: form.description, color: form.color })
        .eq("id", editingCategory.id)

      if (error) {
        toast.error(t("common.error"))
        return
      }
      toast.success(t("categories.update"))
    } else {
      const { error } = await supabase
        .from("categories")
        .insert({ name: form.name, slug, description: form.description, color: form.color })

      if (error) {
        toast.error(t("common.error"))
        return
      }
      toast.success(t("categories.create"))
    }

    setDialogOpen(false)
    fetchCategories()
  }

  const deleteCategory = async (id: string) => {
    if (!confirm(t("categories.deleteConfirm"))) return

    const supabase = createClient()
    const { error } = await supabase.from("categories").delete().eq("id", id)

    if (error) {
      toast.error(t("common.error"))
    } else {
      toast.success(t("categories.create"))
      fetchCategories()
    }
  }

  if (profile?.role !== "admin") {
    return (
      <div className="flex items-center justify-center py-20">
        <p className="text-muted-foreground">{t("categories.accessRequired")}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">{t("categories.title")}</h1>
          <p className="text-muted-foreground">{t("categories.subtitle")}</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreateDialog} className="gap-2">
              <Plus className="h-4 w-4" />
              {t("categories.addCategory")}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="text-foreground">
                {editingCategory ? t("categories.editCategory") : t("categories.createCategory")}
              </DialogTitle>
              <DialogDescription>
                {editingCategory ? t("categories.updateCategorySub") : t("categories.createCategorySub")}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">{t("categories.name")}</Label>
                <Input
                  id="name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder={t("categories.name")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="slug">{t("categories.slug")}</Label>
                <Input
                  id="slug"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder="category-slug"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">{t("categories.description")}</Label>
                <Input
                  id="description"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder={t("categories.description")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="color">{t("categories.color")}</Label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    id="color"
                    value={form.color}
                    onChange={(e) => setForm({ ...form, color: e.target.value })}
                    className="h-10 w-10 rounded border cursor-pointer"
                  />
                  <Input
                    value={form.color}
                    onChange={(e) => setForm({ ...form, color: e.target.value })}
                    className="flex-1"
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>{t("categories.cancel")}</Button>
              <Button onClick={handleSubmit}>
                {editingCategory ? t("categories.update") : t("categories.create")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-foreground">{t("categories.allCategories")}</CardTitle>
          <CardDescription>{t("categories.configured", { count: String(categories.length) })}</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-10">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
          ) : categories.length === 0 ? (
            <div className="text-center py-10">
              <Tag className="mx-auto h-10 w-10 text-muted-foreground mb-3" />
              <p className="text-muted-foreground">{t("categories.noCategories")}</p>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("categories.color")}</TableHead>
                    <TableHead>{t("categories.name")}</TableHead>
                    <TableHead>{t("categories.slug")}</TableHead>
                    <TableHead>{t("categories.description")}</TableHead>
                    <TableHead className="text-right">{t("users.actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {categories.map((cat) => (
                    <TableRow key={cat.id}>
                      <TableCell>
                        <div className="h-6 w-6 rounded-full border" style={{ backgroundColor: cat.color || "#3b82f6" }} />
                      </TableCell>
                      <TableCell className="font-medium text-foreground">{cat.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{cat.slug}</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground max-w-[200px] truncate">
                        {cat.description || "-"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button size="sm" variant="ghost" onClick={() => openEditDialog(cat)}>
                            <Pencil className="h-4 w-4" />
                            <span className="sr-only">{t("detail.edit")}</span>
                          </Button>
                          <Button size="sm" variant="ghost" className="text-destructive" onClick={() => deleteCategory(cat.id)}>
                            <Trash2 className="h-4 w-4" />
                            <span className="sr-only">{t("detail.delete")}</span>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
