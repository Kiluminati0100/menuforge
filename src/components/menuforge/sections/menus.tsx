"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  Plus, Trash2, Pencil, Copy, Search, Loader2, ChevronDown, ChevronRight, Leaf, Flame, X,
} from "lucide-react";
import { useSideConfirmation } from "../side-confirmation";

interface Restaurant { id: string; }

interface Variant { name: string; price: number; }
interface Addon { name: string; price: number; }
interface Item {
  id: string;
  name: string;
  description?: string;
  basePrice: number;
  discountedPrice?: number | null;
  imageUrl?: string;
  isVeg: boolean;
  isVegan: boolean;
  spiceLevel: number;
  allergens?: string;
  available: boolean;
  featured: boolean;
  displayOrder: number;
  customLabels?: string;
  variants: Variant[];
  addons: Addon[];
  categoryId: string;
}
interface Category { id: string; name: string; displayOrder: number; items: Item[]; }
interface Menu { id: string; name: string; active: boolean; displayOrder: number; categories: Category[]; }

export function MenusSection({ restaurant }: { restaurant: Restaurant }) {
  const [menus, setMenus] = useState<Menu[]>([]);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [expandedCats, setExpandedCats] = useState<Record<string, boolean>>({});
  const [showItemEditor, setShowItemEditor] = useState(false);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [showCategoryDialog, setShowCategoryDialog] = useState(false);
  const [showMenuDialog, setShowMenuDialog] = useState(false);

  const load = () => {
    fetch(`/api/restaurants/${restaurant.id}/menus`, { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        setMenus(data.menus || []);
        if (data.menus?.length > 0 && !activeMenuId) {
          setActiveMenuId(data.menus[0].id);
        }
        setLoading(false);
      });
  };

  useEffect(() => { load(); }, [restaurant.id]);

  const activeMenu = menus.find((m) => m.id === activeMenuId);

  const refreshItem = (categoryId: string, item: Item) => {
    setMenus((prev) => prev.map((m) => {
      if (m.id !== activeMenuId) return m;
      return {
        ...m,
        categories: m.categories.map((c) => {
          if (c.id !== categoryId) return c;
          const exists = c.items.find((i) => i.id === item.id);
          return {
            ...c,
            items: exists
              ? c.items.map((i) => (i.id === item.id ? item : i))
              : [...c.items, item],
          };
        }),
      };
    }));
  };

  const deleteItem = async (item: Item) => {
    if (!confirm(`Delete "${item.name}"?`)) return;
    const res = await fetch(`/api/restaurants/${restaurant.id}/items/${item.id}`, { method: "DELETE" });
    if (res.ok) {
      useSideConfirmation.getState().show({
        type: "success",
        title: "Item deleted",
        description: `"${item.name}" was removed.`,
      });
      load();
    }
  };

  const duplicateItem = async (item: Item) => {
    const res = await fetch(`/api/restaurants/${restaurant.id}/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        categoryId: item.categoryId,
        name: `${item.name} (copy)`,
        description: item.description,
        basePrice: item.basePrice,
        discountedPrice: item.discountedPrice,
        isVeg: item.isVeg,
        spiceLevel: item.spiceLevel,
        allergens: item.allergens,
        variants: item.variants,
        addons: item.addons,
      }),
    });
    if (res.ok) {
      useSideConfirmation.getState().show({
        type: "success",
        title: "Item duplicated",
        description: `"${item.name} (copy)" added.`,
      });
      load();
    }
  };

  const createCategory = async (name: string, menuId: string) => {
    const res = await fetch(`/api/restaurants/${restaurant.id}/categories`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ menuId, name }),
    });
    if (res.ok) {
      useSideConfirmation.getState().show({
        type: "success",
        title: "Category created",
        description: `"${name}" added to menu.`,
      });
      setShowCategoryDialog(false);
      load();
    }
  };

  const createMenu = async (name: string) => {
    const res = await fetch(`/api/restaurants/${restaurant.id}/menus`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (res.ok) {
      useSideConfirmation.getState().show({
        type: "success",
        title: "Menu created",
        description: `"${name}" menu is ready. Add categories and items next.`,
      });
      setShowMenuDialog(false);
      load();
    }
  };

  const toggleMenuActive = async (menu: Menu) => {
    await fetch(`/api/restaurants/${restaurant.id}/menus/${menu.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !menu.active }),
    });
    load();
  };

  if (loading) return <div className="text-stone-500">Loading…</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Menu manager</h1>
          <p className="text-sm text-stone-500 mt-1">
            Build categories and items with variants, add-ons and labels.
          </p>
        </div>
        <Button variant="outline" onClick={() => setShowMenuDialog(true)}>
          <Plus className="w-4 h-4 mr-2" /> New menu
        </Button>
      </div>

      {/* menu tabs */}
      <div className="flex items-center gap-2 flex-wrap">
        {menus.map((m) => (
          <button
            key={m.id}
            onClick={() => setActiveMenuId(m.id)}
            className={`px-3 py-1.5 rounded-md text-sm border ${
              m.id === activeMenuId
                ? "bg-stone-900 text-white border-stone-900"
                : "bg-white border-stone-200 hover:bg-stone-50"
            }`}
          >
            {m.name}
            {!m.active && <span className="ml-2 text-xs opacity-60">(hidden)</span>}
          </button>
        ))}
      </div>

      {activeMenu && (
        <div className="flex items-center gap-3">
          <Switch
            checked={activeMenu.active}
            onCheckedChange={() => toggleMenuActive(activeMenu)}
          />
          <Label className="text-sm">{activeMenu.active ? "Visible to customers" : "Hidden from customers"}</Label>
        </div>
      )}

      {/* search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search items…"
          className="pl-9"
        />
      </div>

      {/* categories */}
      {activeMenu?.categories.length === 0 && (
        <Card className="bg-white">
          <CardContent className="p-8 text-center text-stone-500">
            No categories yet. Create your first category to start adding items.
            <div className="mt-4">
              <Button onClick={() => setShowCategoryDialog(true)}>
                <Plus className="w-4 h-4 mr-2" /> Create category
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="space-y-3">
        {activeMenu?.categories.map((cat) => {
          const expanded = expandedCats[cat.id] ?? true;
          const filtered = cat.items.filter((i) =>
            i.name.toLowerCase().includes(search.toLowerCase())
          );
          return (
            <Card key={cat.id} className="bg-white">
              <CardHeader className="py-3">
                <div className="flex items-center justify-between">
                  <button
                    className="flex items-center gap-2 flex-1 text-left"
                    onClick={() => setExpandedCats({ ...expandedCats, [cat.id]: !expanded })}
                  >
                    {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                    <CardTitle className="text-base">{cat.name}</CardTitle>
                    <Badge variant="secondary">{cat.items.length}</Badge>
                  </button>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setEditingItem({
                          id: "", name: "", description: "", basePrice: 0, discountedPrice: null,
                          imageUrl: "", isVeg: true, isVegan: false, spiceLevel: 0, allergens: "",
                          available: true, featured: false, displayOrder: 0, customLabels: "",
                          variants: [], addons: [], categoryId: cat.id,
                        });
                        setShowItemEditor(true);
                      }}
                    >
                      <Plus className="w-3.5 h-3.5 mr-1" /> Item
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={async () => {
                        if (confirm(`Delete category "${cat.name}" and all its items?`)) {
                          await fetch(`/api/restaurants/${restaurant.id}/categories/${cat.id}`, { method: "DELETE" });
                          load();
                        }
                      }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              {expanded && (
                <CardContent className="pt-0">
                  {filtered.length === 0 ? (
                    <div className="text-sm text-stone-400 py-2">No items in this category.</div>
                  ) : (
                    <div className="divide-y divide-stone-100">
                      {filtered.map((it) => (
                        <div key={it.id} className="py-3 flex items-start gap-3">
                          <div className={`mt-1 w-3 h-3 border-2 flex-shrink-0 ${
                            it.isVeg ? "border-emerald-600" : "border-red-600"
                          }`}>
                            <div className={`w-full h-full m-0.5 ${it.isVeg ? "bg-emerald-600" : "bg-red-600"}`} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-medium">{it.name}</span>
                              {it.featured && <Badge variant="default" className="text-xs">Featured</Badge>}
                              {it.isVegan && <Badge variant="outline" className="text-xs"><Leaf className="w-2.5 h-2.5 mr-1" />Vegan</Badge>}
                              {it.spiceLevel > 0 && (
                                <span className="text-xs text-orange-600 flex items-center">
                                  {Array.from({ length: it.spiceLevel }).map((_, i) => <Flame key={i} className="w-3 h-3" />)}
                                </span>
                              )}
                              {!it.available && <Badge variant="secondary" className="text-xs">Unavailable</Badge>}
                            </div>
                            {it.description && (
                              <p className="text-xs text-stone-500 mt-0.5 line-clamp-1">{it.description}</p>
                            )}
                            <div className="text-sm mt-1 flex items-center gap-2 flex-wrap">
                              <span className="font-medium">₹{it.basePrice.toFixed(2)}</span>
                              {it.discountedPrice != null && (
                                <span className="text-xs text-emerald-600">→ ₹{it.discountedPrice.toFixed(2)}</span>
                              )}
                              {it.variants.length > 0 && (
                                <span className="text-xs text-stone-500">{it.variants.length} variants</span>
                              )}
                              {it.addons.length > 0 && (
                                <span className="text-xs text-stone-500">{it.addons.length} add-ons</span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <Button size="icon" variant="ghost" onClick={() => duplicateItem(it)} title="Duplicate">
                              <Copy className="w-3.5 h-3.5" />
                            </Button>
                            <Button size="icon" variant="ghost" onClick={() => { setEditingItem(it); setShowItemEditor(true); }} title="Edit">
                              <Pencil className="w-3.5 h-3.5" />
                            </Button>
                            <Button size="icon" variant="ghost" onClick={() => deleteItem(it)} title="Delete">
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              )}
            </Card>
          );
        })}
      </div>

      {activeMenu && activeMenu.categories.length > 0 && (
        <Button variant="outline" onClick={() => setShowCategoryDialog(true)}>
          <Plus className="w-4 h-4 mr-2" /> Add category
        </Button>
      )}

      {showItemEditor && editingItem && (
        <ItemEditor
          restaurant={restaurant}
          item={editingItem}
          onClose={() => setShowItemEditor(false)}
          onSaved={(updated) => {
            refreshItem(editingItem.categoryId, updated);
            setShowItemEditor(false);
            if (!editingItem.id) load();
          }}
        />
      )}

      <SimplePromptDialog
        open={showCategoryDialog}
        title="Create category"
        label="Category name"
        placeholder="e.g. Starters"
        onClose={() => setShowCategoryDialog(false)}
        onSubmit={(name) => activeMenuId && createCategory(name, activeMenuId)}
      />
      <SimplePromptDialog
        open={showMenuDialog}
        title="Create menu"
        label="Menu name"
        placeholder="e.g. Lunch"
        onClose={() => setShowMenuDialog(false)}
        onSubmit={(name) => createMenu(name)}
      />
    </div>
  );
}

function ItemEditor({
  restaurant, item, onClose, onSaved,
}: {
  restaurant: Restaurant;
  item: Item;
  onClose: () => void;
  onSaved: (item: Item) => void;
}) {
  const [form, setForm] = useState<Item>({ ...item });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!form.name.trim()) {
      toast.error("Name is required");
      return;
    }
    setSaving(true);
    try {
      const url = form.id
        ? `/api/restaurants/${restaurant.id}/items/${form.id}`
        : `/api/restaurants/${restaurant.id}/items`;
      const method = form.id ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      useSideConfirmation.getState().show({
        type: "success",
        title: form.id ? "Item updated" : "Item created",
        description: `"${form.name}" saved successfully.`,
      });
      onSaved(data.item);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{form.id ? "Edit item" : "New item"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="grid md:grid-cols-2 gap-3">
            <div className="space-y-2 md:col-span-2">
              <Label>Item name</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>Description</Label>
              <Textarea rows={2} value={form.description || ""} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Base price (₹)</Label>
              <Input type="number" step="0.01" value={form.basePrice} onChange={(e) => setForm({ ...form, basePrice: parseFloat(e.target.value) || 0 })} />
            </div>
            <div className="space-y-2">
              <Label>Discounted price (optional)</Label>
              <Input type="number" step="0.01" value={form.discountedPrice ?? ""} onChange={(e) => setForm({ ...form, discountedPrice: e.target.value ? parseFloat(e.target.value) : null })} />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>Image URL</Label>
              <Input value={form.imageUrl || ""} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Spice level</Label>
              <Select value={String(form.spiceLevel)} onValueChange={(v) => setForm({ ...form, spiceLevel: parseInt(v) })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">None</SelectItem>
                  <SelectItem value="1">Mild</SelectItem>
                  <SelectItem value="2">Medium</SelectItem>
                  <SelectItem value="3">Hot</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Allergens</Label>
              <Input value={form.allergens || ""} onChange={(e) => setForm({ ...form, allergens: e.target.value })} placeholder="Dairy, Gluten" />
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="flex items-center gap-2">
              <Switch checked={form.isVeg} onCheckedChange={(v) => setForm({ ...form, isVeg: v })} />
              <Label className="text-sm">Veg</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={form.isVegan} onCheckedChange={(v) => setForm({ ...form, isVegan: v })} />
              <Label className="text-sm">Vegan</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={form.available} onCheckedChange={(v) => setForm({ ...form, available: v })} />
              <Label className="text-sm">Available</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={form.featured} onCheckedChange={(v) => setForm({ ...form, featured: v })} />
              <Label className="text-sm">Featured</Label>
            </div>
          </div>

          {/* variants */}
          <div className="space-y-2 border-t border-stone-100 pt-4">
            <div className="flex items-center justify-between">
              <Label>Variants</Label>
              <Button size="sm" variant="outline" onClick={() => setForm({ ...form, variants: [...form.variants, { name: "", price: 0 }] })}>
                <Plus className="w-3.5 h-3.5 mr-1" /> Add variant
              </Button>
            </div>
            <p className="text-xs text-stone-500">e.g. Regular ₹199, Medium ₹299, Large ₹399</p>
            {form.variants.map((v, i) => (
              <div key={i} className="flex gap-2">
                <Input placeholder="Name" value={v.name} onChange={(e) => {
                  const vs = [...form.variants]; vs[i] = { ...v, name: e.target.value }; setForm({ ...form, variants: vs });
                }} />
                <Input type="number" step="0.01" placeholder="Price" value={v.price} onChange={(e) => {
                  const vs = [...form.variants]; vs[i] = { ...v, price: parseFloat(e.target.value) || 0 }; setForm({ ...form, variants: vs });
                }} className="w-32" />
                <Button size="icon" variant="ghost" onClick={() => setForm({ ...form, variants: form.variants.filter((_, j) => j !== i) })}>
                  <X className="w-3.5 h-3.5" />
                </Button>
              </div>
            ))}
          </div>

          {/* addons */}
          <div className="space-y-2 border-t border-stone-100 pt-4">
            <div className="flex items-center justify-between">
              <Label>Add-ons</Label>
              <Button size="sm" variant="outline" onClick={() => setForm({ ...form, addons: [...form.addons, { name: "", price: 0 }] })}>
                <Plus className="w-3.5 h-3.5 mr-1" /> Add add-on
              </Button>
            </div>
            <p className="text-xs text-stone-500">e.g. Extra Cheese ₹30, Extra Sauce ₹15</p>
            {form.addons.map((a, i) => (
              <div key={i} className="flex gap-2">
                <Input placeholder="Name" value={a.name} onChange={(e) => {
                  const as = [...form.addons]; as[i] = { ...a, name: e.target.value }; setForm({ ...form, addons: as });
                }} />
                <Input type="number" step="0.01" placeholder="Price" value={a.price} onChange={(e) => {
                  const as = [...form.addons]; as[i] = { ...a, price: parseFloat(e.target.value) || 0 }; setForm({ ...form, addons: as });
                }} className="w-32" />
                <Button size="icon" variant="ghost" onClick={() => setForm({ ...form, addons: form.addons.filter((_, j) => j !== i) })}>
                  <X className="w-3.5 h-3.5" />
                </Button>
              </div>
            ))}
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={save} disabled={saving}>
            {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            {form.id ? "Save changes" : "Create item"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function SimplePromptDialog({
  open, title, label, placeholder, onClose, onSubmit,
}: {
  open: boolean; title: string; label: string; placeholder?: string;
  onClose: () => void; onSubmit: (value: string) => void;
}) {
  const [value, setValue] = useState("");
  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); setValue(""); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
        <div className="space-y-2 py-2">
          <Label>{label}</Label>
          <Input
            autoFocus
            value={value}
            placeholder={placeholder}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && value.trim()) { onSubmit(value.trim()); setValue(""); }
            }}
          />
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button
            disabled={!value.trim()}
            onClick={() => { onSubmit(value.trim()); setValue(""); }}
          >Create</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
