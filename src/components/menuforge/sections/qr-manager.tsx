"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Download, Loader2, Printer } from "lucide-react";

interface Restaurant { id: string; slug: string; name: string; }
interface Table { id: string; name: string; publicId: string; active: boolean; }

export function QrManagerSection({ restaurant }: { restaurant: Restaurant }) {
  const [restaurantQr, setRestaurantQr] = useState<string>("");
  const [loadingRest, setLoadingRest] = useState(true);
  const [tables, setTables] = useState<Table[]>([]);
  const [tableQrs, setTableQrs] = useState<Record<string, string>>({});
  const [printMode, setPrintMode] = useState(false);

  useEffect(() => {
    fetch(`/api/restaurants/${restaurant.id}/qr`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => { setRestaurantQr(d.qr); setLoadingRest(false); });
    fetch(`/api/restaurants/${restaurant.id}/tables`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setTables(d.tables || []));
  }, [restaurant.id]);

  const loadTableQr = async (tableId: string) => {
    const res = await fetch(`/api/restaurants/${restaurant.id}/qr?type=table&tableId=${tableId}`, { cache: "no-store" });
    const data = await res.json();
    setTableQrs((p) => ({ ...p, [tableId]: data.qr }));
  };

  useEffect(() => {
    tables.forEach((t) => loadTableQr(t.id));
  }, [tables]);

  const downloadPng = (url: string, filename: string) => {
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
  };

  const downloadSvg = async (type: "restaurant" | "table", tableId?: string) => {
    const params = type === "restaurant" ? "" : `?type=table&tableId=${tableId}`;
    const res = await fetch(`/api/restaurants/${restaurant.id}/qr${params}&format=svg`);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${restaurant.slug}-${type}${tableId ? "-" + tableId.slice(0, 6) : ""}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">QR codes</h1>
        <p className="text-sm text-stone-500 mt-1">Download your restaurant and table QR codes.</p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card className="bg-white">
          <CardHeader><CardTitle className="text-base">Restaurant QR</CardTitle></CardHeader>
          <CardContent>
            <p className="text-xs text-stone-500 mb-3">Scans open your public menu at <code>/#/r/{restaurant.slug}</code></p>
            {loadingRest ? (
              <div className="h-48 grid place-items-center"><Loader2 className="w-5 h-5 animate-spin text-stone-400" /></div>
            ) : (
              <div className="flex flex-col items-center gap-4">
                <img src={restaurantQr} alt="Restaurant QR" className="w-48 h-48 bg-white p-2 border border-stone-200 rounded-lg" />
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => downloadPng(restaurantQr, `${restaurant.slug}-qr.png`)}>
                    <Download className="w-3.5 h-3.5 mr-1" /> PNG
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => downloadSvg("restaurant")}>
                    <Download className="w-3.5 h-3.5 mr-1" /> SVG
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-white">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Print table QR sheet</CardTitle>
              <Button size="sm" variant="outline" onClick={() => setPrintMode(!printMode)}>
                <Printer className="w-3.5 h-3.5 mr-1" /> {printMode ? "Exit print view" : "Print all"}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-stone-500">Prints all {tables.length} table QR codes on one page for easy cutting and laminating.</p>
            {printMode && (
              <div className="mt-3 grid grid-cols-3 gap-3 print:grid-cols-3" id="print-area">
                {tables.map((t) => (
                  <div key={t.id} className="border border-stone-300 rounded p-2 text-center">
                    {tableQrs[t.id] && <img src={tableQrs[t.id]} alt={t.name} className="w-full" />}
                    <div className="font-semibold text-sm mt-1">{restaurant.name}</div>
                    <div className="text-xs">{t.name}</div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="bg-white">
        <CardHeader><CardTitle className="text-base">Table QR codes</CardTitle></CardHeader>
        <CardContent>
          {tables.length === 0 ? (
            <p className="text-sm text-stone-500">No tables yet. Create tables in the Tables section first.</p>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {tables.map((t) => (
                <div key={t.id} className="text-center border border-stone-200 rounded-lg p-3">
                  {tableQrs[t.id] ? (
                    <img src={tableQrs[t.id]} alt={t.name} className="w-full aspect-square object-contain bg-white" />
                  ) : (
                    <div className="aspect-square grid place-items-center"><Loader2 className="w-4 h-4 animate-spin" /></div>
                  )}
                  <div className="mt-2 font-medium text-sm">{t.name}</div>
                  <div className="flex gap-1 mt-2 justify-center">
                    <Button size="sm" variant="ghost" onClick={() => downloadPng(tableQrs[t.id], `${restaurant.slug}-${t.name}.png`)}>
                      <Download className="w-3 h-3" />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => downloadSvg("table", t.id)}>
                      <Download className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}