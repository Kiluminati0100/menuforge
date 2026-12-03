"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, Trash2, Pencil, Loader2 } from "lucide-react";
import { useSideConfirmation } from "../side-confirmation";

interface Restaurant { id: string; }
interface Table { id: string; name: string; publicId: string; active: boolean; }

export function TablesSection({ restaurant }: { restaurant: Restaurant }) {
  const [tables, setTables] = useState<Table[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [editName, setEditName] = useState<string>("");
  const [editId, setEditId] = useState<string | null>(null);
  const [bulkCount, setBulkCount] = useState(5);

  const load = () => {
    fetch(`/api/restaurants/${restaurant.id}/tables`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => { setTables(d.tables || []); setLoading(false); });
  };

  useEffect(() => { load(); }, [restaurant.id]);

  const create = async (name: string) => {
    const res = await fetch(`/api/restaurants/${restaurant.id}/tables`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (res.ok) {
      useSideConfirmation.getState().show({
        type: "success",
        title: "Table created",
        description: `"${name}" added with a unique QR code.`,
      });
      load();
    }
  };

  const createBulk = async () => {
    const res = await fetch(`/api/restaurants/${restaurant.id}/tables`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ count: bulkCount }),
    });
    if (res.ok) {
      useSideConfirmation.getState().show({
        type: "success",
        title: `${bulkCount} tables created`,
        description: "Each has its own non-guessable QR code. Download them from the QR section.",
      });
      load();
    }
  };

  const update = async (id: string, patch: Partial<Table>) => {
    await fetch(`/api/restaurants/${restaurant.id}/tables/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    load();
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this table?")) return;
    await fetch(`/api/restaurants/${restaurant.id}/tables/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">Tables</h1>
          <p className="text-sm text-stone-500 mt-1">Each table gets a unique, non-guessable QR code.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={createBulk}><Plus className="w-4 h-4 mr-2" /> Add {bulkCount} tables</Button>
          <Button onClick={() => { setEditId(null); setEditName(""); setShowAdd(true); }}>
            <Plus className="w-4 h-4 mr-2" /> New table
          </Button>
        </div>
      </div>

      <Card className="bg-white">
        <CardContent className="p-4 flex items-center gap-3">
          <Label className="text-sm whitespace-nowrap">Bulk add count:</Label>
          <Input
            type="number" min={1} max={50}
            value={bulkCount}
            onChange={(e) => setBulkCount(Math.max(1, Math.min(50, parseInt(e.target.value) || 1)))}
            className="w-20"
          />
          <span className="text-xs text-stone-500">Click &quot;Add {bulkCount} tables&quot; above to create.</span>
        </CardContent>
      </Card>

      {loading ? (
        <div className="text-stone-500">Loading…</div>
      ) : tables.length === 0 ? (
        <Card className="bg-white">
          <CardContent className="p-8 text-center text-stone-500">No tables yet. Create your first table or bulk-add several.</CardContent>
        </Card>
      ) : (
        <Card className="bg-white">
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead className="bg-stone-50 border-b border-stone-200">
                <tr>
                  <th className="text-left p-3">Name</th>
                  <th className="text-left p-3">Public ID</th>
                  <th className="text-center p-3">Active</th>
                  <th className="p-3 w-20"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {tables.map((t) => (
                  <tr key={t.id}>
                    <td className="p-3 font-medium">{t.name}</td>
                    <td className="p-3 font-mono text-xs text-stone-500">{t.publicId}</td>
                    <td className="p-3 text-center">
                      <Switch checked={t.active} onCheckedChange={(v) => update(t.id, { active: v })} />
                    </td>
                    <td className="p-3">
                      <div className="flex gap-1 justify-end">
                        <Button size="icon" variant="ghost" onClick={() => { setEditId(t.id); setEditName(t.name); setShowAdd(true); }}>
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <Button size="icon" variant="ghost" onClick={() => remove(t.id)}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      <Dialog open={showAdd} onOpenChange={(v) => !v && setShowAdd(false)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editId ? "Rename table" : "New table"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label>Table name</Label>
            <Input autoFocus value={editName} onChange={(e) => setEditName(e.target.value)} placeholder="Table 07" />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button
              disabled={!editName.trim()}
              onClick={async () => {
                if (editId) { await update(editId, { name: editName.trim() }); }
                else { await create(editName.trim()); }
                setShowAdd(false);
              }}
            >
              {editId ? "Save" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}