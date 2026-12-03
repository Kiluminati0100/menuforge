"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "@/lib/client/router";
import { ShoppingCart, BookOpen, Table2, Receipt, ChefHat, ExternalLink, TrendingUp } from "lucide-react";

interface Restaurant { id: string; slug: string; name: string; isOpen: boolean; currencySymbol: string; }

export function OverviewSection({ restaurant }: { restaurant: Restaurant }) {
  const navigate = useNavigate();
  const [stats, setStats] = useState<any>(null);
  const [menuCount, setMenuCount] = useState(0);
  const [tableCount, setTableCount] = useState(0);

  useEffect(() => {
    fetch(`/api/restaurants/${restaurant.id}/analytics?range=7d`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setStats(d))
      .catch(() => {});
    fetch(`/api/restaurants/${restaurant.id}/menus`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setMenuCount(d.menus?.length || 0));
    fetch(`/api/restaurants/${restaurant.id}/tables`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setTableCount(d.tables?.length || 0));
  }, [restaurant.id]);

  const totalOrders = stats?.totals?.totalOrders || 0;
  const totalSales = stats?.totals?.totalSales || 0;

  const cards = [
    { label: "Orders (7d)", value: totalOrders, icon: ShoppingCart, color: "bg-emerald-50 text-emerald-700" },
    { label: "Sales (7d)", value: `${restaurant.currencySymbol}${totalSales.toFixed(2)}`, icon: TrendingUp, color: "bg-amber-50 text-amber-700" },
    { label: "Menus", value: menuCount, icon: BookOpen, color: "bg-stone-100 text-stone-700" },
    { label: "Tables", value: tableCount, icon: Table2, color: "bg-stone-100 text-stone-700" },
  ];

  const quickLinks = [
    { label: "Add menu items", icon: BookOpen, target: "menus" },
    { label: "Import a menu", icon: Receipt, target: "import" },
    { label: "Customise design", icon: ChefHat, target: "design" },
    { label: "Generate QR codes", icon: Table2, target: "qr" },
    { label: "Set up tax rates", icon: Receipt, target: "tax" },
    { label: "WhatsApp setup", icon: ChefHat, target: "whatsapp" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{restaurant.name}</h1>
        <div className="flex items-center gap-3 mt-1">
          <Badge variant={restaurant.isOpen ? "default" : "secondary"}>
            {restaurant.isOpen ? "Open" : "Closed"}
          </Badge>
          <span className="text-sm text-stone-500">Public URL: /#/r/{restaurant.slug}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {cards.map((c, i) => (
          <Card key={i} className="bg-white">
            <CardContent className="p-5">
              <div className={`w-9 h-9 rounded-lg grid place-items-center mb-3 ${c.color}`}>
                <c.icon className="w-4.5 h-4.5" />
              </div>
              <div className="text-2xl font-bold">{c.value}</div>
              <div className="text-xs text-stone-500 mt-0.5">{c.label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card className="bg-white">
          <CardHeader>
            <CardTitle className="text-base">Quick actions</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-2">
            {quickLinks.map((q) => (
              <Button
                key={q.target}
                variant="outline"
                className="justify-start h-auto py-3"
                onClick={() => navigate(`/dashboard/${q.target}`)}
              >
                <q.icon className="w-4 h-4 mr-2" /> {q.label}
              </Button>
            ))}
          </CardContent>
        </Card>

        <Card className="bg-white">
          <CardHeader>
            <CardTitle className="text-base">Customer preview</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-stone-600 mb-4">
              Open the live, customer-facing menu your guests will see when they scan your QR code.
            </p>
            <Button onClick={() => navigate(`/r/${restaurant.slug}`)}>
              <ExternalLink className="w-4 h-4 mr-2" /> Open public menu
            </Button>
          </CardContent>
        </Card>
      </div>

      {stats?.daily && stats.daily.length > 0 && (
        <Card className="bg-white">
          <CardHeader>
            <CardTitle className="text-base">Last 7 days (web orders)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-end gap-2 h-40">
              {stats.daily.map((d: any, i: number) => {
                const max = Math.max(...stats.daily.map((x: any) => x.sales), 1);
                const h = (d.sales / max) * 100;
                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1">
                    <div className="text-xs text-stone-500">{d.orders}</div>
                    <div
                      className="w-full bg-stone-900 rounded-t-sm"
                      style={{ height: `${Math.max(2, h)}%` }}
                    />
                    <div className="text-[10px] text-stone-400">
                      {d.day.slice(5)}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}