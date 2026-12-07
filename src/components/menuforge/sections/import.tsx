"use client";

import { useEffect, useState, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Upload, FileSpreadsheet, Loader2, Check, AlertTriangle, FileText, Image as ImageIcon, ArrowRight, File as FileIcon, Sparkles, Link as LinkIcon, Download, FileDown } from "lucide-react";
import { useSideConfirmation } from "../side-confirmation";

interface Restaurant { id: string; }
interface Menu { id: string; name: string; }

interface ParsedRow {
  rowId: number;
  name: string;
  description: string;
  price: number;
  discountedPrice: number | null;
  category: string;
  isVeg: boolean;
  spiceLevel: number;
  allergens: string;
  confidence: "high" | "medium" | "low";
  warnings: string[];
}

export function ImportSection({ restaurant }: { restaurant: Restaurant }) {
  const [menus, setMenus] = useState<Menu[]>([]);
  const [selectedMenuId, setSelectedMenuId] = useState<string>("");
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [columns, setColumns] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [parsing, setParsing] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [aiProcessing, setAiProcessing] = useState(false);
  const [filter, setFilter] = useState<"all" | "low" | "warnings">("all");
  const [menuUrl, setMenuUrl] = useState("");
  const [urlLoading, setUrlLoading] = useState(false);
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch(`/api/restaurants/${restaurant.id}/menus`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setMenus(d.menus || []);
        if (d.menus?.[0]) setSelectedMenuId(d.menus[0].id);
      });
  }, [restaurant.id]);

  const MAX_FILE_SIZE_MB = 5;
  const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

  const handleFile = async (file: File) => {
    if (!selectedMenuId) {
      toast.error("Select a target menu first");
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      toast.error(`File too large. Max ${MAX_FILE_SIZE_MB} MB (yours is ${(file.size / 1024 / 1024).toFixed(1)} MB).`);
      return;
    }
    setParsing(true);
    setRows([]);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`/api/restaurants/${restaurant.id}/import`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Import failed");
      if (!data.rows || data.rows.length === 0) {
        throw new Error("No items could be extracted from this file. For PDFs, make sure the menu text is selectable (not a scanned image). For spreadsheets, use the template below.");
      }
      setRows(data.rows);
      setColumns(data.detectedColumns);
      setCategories(data.categories);
      const src = data.sourceType ? ` from ${data.sourceType.toUpperCase()}` : "";
      toast.success(`Parsed ${data.rowCount} rows${src}`);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setParsing(false);
    }
  };

  const handleUrl = async () => {
    if (!selectedMenuId) { toast.error("Select a target menu first"); return; }
    if (!menuUrl.trim()) { toast.error("Paste a URL first"); return; }
    setUrlLoading(true);
    setRows([]);
    try {
      const res = await fetch(`/api/restaurants/${restaurant.id}/import`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: menuUrl.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "URL import failed");
      if (!data.rows || data.rows.length === 0) {
        throw new Error("No items could be extracted from that URL. Make sure it points to a menu page, PDF, CSV or XLSX file.");
      }
      setRows(data.rows);
      setColumns(data.detectedColumns);
      setCategories(data.categories);
      toast.success(`Fetched ${data.rowCount} items from URL (${data.sourceType})`);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setUrlLoading(false);
    }
  };

  const downloadTemplate = () => {
    // CSV template — opens directly in Excel / Google Sheets / Numbers
    const headers = ["name", "description", "price", "category", "veg", "spice", "allergens", "discountedPrice"];
    const example = [
      ["Paneer Tikka", "Char-grilled cottage cheese marinated in spiced yogurt", 220, "Starters", "veg", "medium", "Dairy", ""],
      ["Chicken 65", "Crispy fried chicken tossed in fiery red chilli & curry leaves", 260, "Starters", "non-veg", "hot", "Gluten", ""],
      ["Veg Biryani", "Fragrant basmati layered with mixed vegetables and herbs", 180, "Main Course", "veg", "mild", "Dairy", ""],
      ["Gulab Jamun", "Soft milk-solid dumplings soaked in rose-scented syrup", 90, "Desserts", "veg", "", "Dairy", ""],
    ];
    const esc = (v: any) => {
      const s = String(v ?? "");
      if (s.includes(",") || s.includes('"') || s.includes("\n")) return '"' + s.replace(/"/g, '""') + '"';
      return s;
    };
    const lines = [headers.map(esc).join(",")];
    for (const row of example) lines.push(row.map(esc).join(","));
    const csv = lines.join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "menuforge-template.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Template downloaded — open it in Excel, fill in your items, then upload.");
  };

  const updateRow = (id: number, patch: Partial<ParsedRow>) => {
    setRows((prev) => prev.map((r) => (r.rowId === id ? { ...r, ...patch } : r)));
  };

  const removeRow = (id: number) => {
    setRows((prev) => prev.filter((r) => r.rowId !== id));
  };

  const publish = async () => {
    if (rows.length === 0) return;
    setPublishing(true);
    try {
      const res = await fetch(`/api/restaurants/${restaurant.id}/import`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          menuId: selectedMenuId,
          items: rows.map((r) => ({
            name: r.name,
            description: r.description,
            price: r.price,
            discountedPrice: r.discountedPrice,
            category: r.category,
            isVeg: r.isVeg,
            spiceLevel: r.spiceLevel,
            allergens: r.allergens,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      useSideConfirmation.getState().show({
        type: "success",
        title: `${data.created} items imported`,
        description: `Published to your menu. A QR code for this menu is ready below.`,
      });
      setRows([]);
      setColumns([]);
      // Fetch the restaurant QR code so the user can immediately download / print it.
      try {
        const qrRes = await fetch(`/api/restaurants/${restaurant.id}/qr`, { cache: "no-store" });
        const qrData = await qrRes.json();
        if (qrData.qr) setQrUrl(qrData.qr);
      } catch { /* non-fatal */ }
    } catch (e: any) {
      useSideConfirmation.getState().show({
        type: "error",
        title: "Import failed",
        description: e.message,
      });
    } finally {
      setPublishing(false);
    }
  };

  const aiCategorize = async () => {
    if (rows.length === 0) return;
    setAiProcessing(true);
    try {
      const res = await fetch(`/api/restaurants/${restaurant.id}/ai-categorize`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rows: rows.map((r) => ({
            name: r.name,
            price: r.price,
            category: r.category,
            description: r.description,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "AI processing failed");
      setRows(data.rows);
      setCategories(data.categories);
      useSideConfirmation.getState().show({
        type: "success",
        title: "AI enrichment complete",
        description: `${data.rowCount} items categorized into ${data.categories.length} categories. Review and publish.`,
      });
    } catch (e: any) {
      useSideConfirmation.getState().show({
        type: "error",
        title: "AI processing failed",
        description: e.message,
      });
    } finally {
      setAiProcessing(false);
    }
  };

  const filteredRows = rows.filter((r) => {
    if (filter === "low") return r.confidence === "low";
    if (filter === "warnings") return r.warnings.length > 0;
    return true;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Menu import</h1>
        <p className="text-sm text-stone-500 mt-1">
          Upload an Excel (.xlsx), CSV or PDF file. Review parsed items and publish to your menu.
        </p>
      </div>

      <Card className="bg-white">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Upload</CardTitle>
            <Button size="sm" variant="outline" onClick={downloadTemplate}>
              <FileDown className="w-3.5 h-3.5 mr-1.5" /> Download CSV template
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2 max-w-md">
            <Label>Target menu</Label>
            <Select value={selectedMenuId} onValueChange={setSelectedMenuId}>
              <SelectTrigger><SelectValue placeholder="Choose menu" /></SelectTrigger>
              <SelectContent>
                {menus.map((m) => <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="border-2 border-dashed border-stone-200 rounded-lg p-8 text-center">
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xls,.csv,.pdf"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
                e.target.value = "";
              }}
            />
            <div className="flex items-center justify-center gap-2 mb-3">
              <FileSpreadsheet className="w-8 h-8 text-stone-400" />
              <FileIcon className="w-8 h-8 text-red-400" />
            </div>
            <p className="text-sm text-stone-700 mb-1">Drop a file or click to upload</p>
            <p className="text-xs text-stone-500 mb-4">
              Excel (.xlsx, .xls), CSV, or PDF · max {MAX_FILE_SIZE_MB} MB · processed server-side
            </p>
            <Button onClick={() => fileRef.current?.click()} disabled={parsing || !selectedMenuId}>
              {parsing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Upload className="w-4 h-4 mr-2" />}
              {parsing ? "Parsing…" : "Choose file"}
            </Button>
          </div>

          <div className="border-t border-stone-100 pt-4">
            <Label className="text-xs text-stone-600">Or import from a URL</Label>
            <p className="text-xs text-stone-500 mb-2">Paste a direct link to a published menu page, PDF, CSV or XLSX file. We&apos;ll fetch &amp; extract the items.</p>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                <Input
                  value={menuUrl}
                  onChange={(e) => setMenuUrl(e.target.value)}
                  placeholder="https://example.com/menu.pdf"
                  className="pl-9"
                  onKeyDown={(e) => { if (e.key === "Enter") handleUrl(); }}
                />
              </div>
              <Button onClick={handleUrl} disabled={urlLoading || !selectedMenuId}>
                {urlLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <LinkIcon className="w-4 h-4 mr-2" />}
                Fetch
              </Button>
            </div>
          </div>

          <div className="flex items-start gap-3 text-xs text-stone-500 bg-stone-50 rounded-md p-3">
            <FileText className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <div>
              <p><strong>Excel/CSV columns:</strong> <code>name</code>, <code>description</code>, <code>price</code>, <code>category</code>, <code>veg</code> (veg/non-veg), <code>spice</code> (mild/medium/hot), <code>allergens</code>, <code>discountedPrice</code>.</p>
              <p className="mt-1"><strong>PDF menus:</strong> we extract text using <code>pdfjs-dist</code>, detect item lines that end with a price (₹, Rs, $, €, £ or plain numbers), and auto-detect section headings. The PDF must have <strong>selectable text</strong> — scanned image-only PDFs will not work. Always review extracted items before publishing — we never invent prices, ingredients or allergens.</p>
              <p className="mt-1"><strong>Tip:</strong> Not sure how to format your file? Click <em>Download CSV template</em> above for a ready-to-edit example.</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {rows.length > 0 && (
        <Card className="bg-white">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">
                Review parsed items ({rows.length})
              </CardTitle>
              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  variant="outline"
                  onClick={aiCategorize}
                  disabled={aiProcessing || publishing || rows.length === 0}
                >
                  {aiProcessing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
                  {aiProcessing ? "AI working…" : "Auto-categorize with AI"}
                </Button>
                {aiProcessing && (
                  <span className="text-xs text-stone-500">Takes 10-15 seconds for free models…</span>
                )}
                <Select value={filter} onValueChange={(v: any) => setFilter(v)}>
                  <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All rows</SelectItem>
                    <SelectItem value="warnings">Only warnings</SelectItem>
                    <SelectItem value="low">Only low confidence</SelectItem>
                  </SelectContent>
                </Select>
                <Button onClick={publish} disabled={publishing}>
                  {publishing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <ArrowRight className="w-4 h-4 mr-2" />}
                  Publish {rows.length} items
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {columns.length > 0 && (
              <div className="text-xs text-stone-500 mb-3">
                Detected columns: {columns.map((c) => <Badge key={c} variant="outline" className="mr-1">{c}</Badge>)}
              </div>
            )}
            <div className="max-h-[500px] overflow-y-auto border border-stone-100 rounded-md">
              <table className="w-full text-sm">
                <thead className="bg-stone-50 sticky top-0">
                  <tr>
                    <th className="text-left p-2 w-10"></th>
                    <th className="text-left p-2">Name</th>
                    <th className="text-left p-2 w-32">Category</th>
                    <th className="text-right p-2 w-24">Price</th>
                    <th className="text-center p-2 w-20">Veg</th>
                    <th className="text-center p-2 w-16">Conf.</th>
                    <th className="p-2 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {filteredRows.map((r) => (
                    <tr key={r.rowId} className="hover:bg-stone-50">
                      <td className="p-2">
                        <button
                          className={`w-4 h-4 border-2 ${r.isVeg ? "border-emerald-600 bg-emerald-600" : "border-red-600 bg-red-600"}`}
                          onClick={() => updateRow(r.rowId, { isVeg: !r.isVeg })}
                          title="Toggle veg/non-veg"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          className="w-full bg-transparent border-0 focus:outline-none focus:bg-white px-1 rounded"
                          value={r.name}
                          onChange={(e) => updateRow(r.rowId, { name: e.target.value })}
                        />
                        {r.warnings.length > 0 && (
                          <div className="flex items-center gap-1 mt-0.5 text-xs text-amber-600">
                            <AlertTriangle className="w-3 h-3" /> {r.warnings.join(", ")}
                          </div>
                        )}
                      </td>
                      <td className="p-2">
                        <input
                          className="w-full bg-transparent border-0 focus:outline-none focus:bg-white px-1 rounded text-xs"
                          value={r.category}
                          onChange={(e) => updateRow(r.rowId, { category: e.target.value })}
                        />
                      </td>
                      <td className="p-2 text-right">
                        <input
                          type="number"
                          step="0.01"
                          className="w-20 text-right bg-transparent border-0 focus:outline-none focus:bg-white px-1 rounded"
                          value={r.price}
                          onChange={(e) => updateRow(r.rowId, { price: parseFloat(e.target.value) || 0 })}
                        />
                      </td>
                      <td className="p-2 text-center text-xs">{r.isVeg ? "Veg" : "Non-veg"}</td>
                      <td className="p-2 text-center">
                        <Badge
                          variant="outline"
                          className={
                            r.confidence === "high" ? "text-emerald-700 border-emerald-300" :
                            r.confidence === "medium" ? "text-amber-700 border-amber-300" :
                            "text-red-700 border-red-300"
                          }
                        >
                          {r.confidence}
                        </Badge>
                      </td>
                      <td className="p-2">
                        <Button size="icon" variant="ghost" onClick={() => removeRow(r.rowId)}>
                          <Upload className="w-3.5 h-3.5 rotate-90" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-stone-500 mt-3 flex items-center gap-1">
              <Check className="w-3 h-3" /> Edit any field before publishing. Prices are stored exactly as shown — never invented.
            </p>
          </CardContent>
        </Card>
      )}

      <Card className="bg-white">
        <CardHeader><CardTitle className="text-base">Image OCR (optional)</CardTitle></CardHeader>
        <CardContent>
          <div className="flex items-start gap-3 text-sm text-stone-600">
            <ImageIcon className="w-5 h-5 mt-0.5 flex-shrink-0 text-stone-400" />
            <div>
              <p>For printed menu photos (JPG/PNG), the production build uses Tesseract OCR (Python) or Tesseract.js (browser). In this MVP sandbox, image OCR is wired through the same review pipeline but kept lightweight — paste your items into a CSV for the most reliable import.</p>
              <p className="mt-2 text-xs text-stone-500">Never invented: prices, ingredients, allergens. The importer only extracts what it can read.</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {qrUrl && (
        <Card className="bg-white">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Your menu QR code is ready</CardTitle>
              <Button size="sm" variant="outline" onClick={() => {
                const a = document.createElement("a");
                a.href = qrUrl;
                a.download = "menuforge-qr.png";
                a.click();
              }}>
                <Upload className="w-3.5 h-3.5 mr-1 rotate-180" /> Download PNG
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <img src={qrUrl} alt="Menu QR code" className="w-44 h-44 bg-white p-2 border border-stone-200 rounded-lg" />
              <div className="flex-1 text-sm text-stone-600 space-y-2">
                <p className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600" /> Your digital menu is live — print this QR and place it on your tables.</p>
                <p className="text-xs text-stone-500">Customers scan to open your branded menu instantly, build a basket and place orders through WhatsApp or your web kitchen.</p>
                <p className="text-xs text-stone-400 mt-2">Source files (PDF / Excel) you uploaded are processed in memory only. They are <strong>not stored</strong> on our servers after parsing — nothing to clean up later.</p>
                <Button variant="outline" size="sm" className="mt-2" onClick={() => setQrUrl(null)}>
                  Dismiss
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
