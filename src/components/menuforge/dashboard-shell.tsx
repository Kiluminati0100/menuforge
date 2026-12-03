"use client";

import { useEffect, useState } from "react";
import { useRoute, useNavigate } from "@/lib/client/router";
import { useAuth } from "@/lib/client/auth-context";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Loader2, UtensilsCrossed, LogOut, Plus, ExternalLink, ChevronRight } from "lucide-react";
import {
  LayoutDashboard,
  Store,
  BookOpen,
  Upload,
  Palette,
  QrCode,
  Table2,
  Receipt,
  MessageCircle,
  ChefHat,
  History,
  BarChart3,
  Settings,
} from "lucide-react";
import { toast } from "sonner";
import { useSideConfirmation } from "./side-confirmation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { OverviewSection } from "./sections/overview";
import { RestaurantProfileSection } from "./sections/restaurant-profile";
import { MenusSection } from "./sections/menus";
import { ImportSection } from "./sections/import";
import { DesignStudioSection } from "./sections/design-studio";
import { QrManagerSection } from "./sections/qr-manager";
import { TablesSection } from "./sections/tables";
import { TaxBillingSection } from "./sections/tax-billing";
import { WhatsappSection } from "./sections/whatsapp";
import { KitchenSection } from "./sections/kitchen";
import { OrdersSection } from "./sections/orders";
import { AnalyticsSection } from "./sections/analytics";
import { SettingsSection } from "./sections/settings";

interface Restaurant {
  id: string;
  slug: string;
  name: string;
  description?: string;
  logoUrl?: string;
  isOpen: boolean;
  currency: string;
  currencySymbol: string;
}

const NAV = [
  { group: "Restaurant", items: [
    { path: "overview", label: "Overview", icon: LayoutDashboard },
    { path: "restaurant", label: "Restaurant profile", icon: Store },
    { path: "design", label: "Design studio", icon: Palette },
  ]},
  { group: "Menu", items: [
    { path: "menus", label: "Menu manager", icon: BookOpen },
    { path: "import", label: "Menu import", icon: Upload },
  ]},
  { group: "Orders", items: [
    { path: "kitchen", label: "Kitchen orders", icon: ChefHat },
    { path: "orders", label: "Order history", icon: History },
    { path: "analytics", label: "Analytics", icon: BarChart3 },
  ]},
  { group: "QR & Setup", items: [
    { path: "qr", label: "QR codes", icon: QrCode },
    { path: "tables", label: "Tables", icon: Table2 },
    { path: "tax", label: "Tax & billing", icon: Receipt },
    { path: "whatsapp", label: "WhatsApp", icon: MessageCircle },
    { path: "settings", label: "Account settings", icon: Settings },
  ]},
];

export function DashboardShell() {
  const route = useRoute();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const segments = route.path.split("/").filter(Boolean);
  const section = segments[1] || "overview";

  useEffect(() => {
    fetch("/api/restaurants", { cache: "no-store", credentials: "include" })
      .then((r) => {
        if (r.status === 401) { navigate("/login"); return null; }
        return r.json();
      })
      .then((data) => {
        if (!data) return;
        setRestaurants(data.restaurants || []);
        if (data.restaurants?.length > 0) { setActiveId(data.restaurants[0].id); }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    const r = route.query.get("r");
    if (r && restaurants.some((x) => x.id === r)) { setActiveId(r); }
  }, [route.query, restaurants]);

  const active = restaurants.find((r) => r.id === activeId) || null;

  const switchRestaurant = (id: string) => {
    setActiveId(id);
    navigate("/dashboard/overview");
  };

  const createRestaurant = async (name: string, slug?: string) => {
    const res = await fetch("/api/restaurants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, slug }),
      credentials: "include",
    });
    const data = await res.json();
    if (!res.ok) {
      const isAuthError = res.status === 401;
      useSideConfirmation.getState().show({
        type: "error",
        title: isAuthError ? "Session expired" : "Could not create restaurant",
        description: isAuthError ? "Your session has expired. Please sign in again." : data.error || "Please try again.",
        timeout: 5000,
      });
      toast.error(isAuthError ? "Session expired — please sign in again" : (data.error || "Failed to create restaurant"));
      if (isAuthError) { setTimeout(() => navigate("/login"), 1500); }
      return;
    }
    setRestaurants([data.restaurant, ...restaurants]);
    setActiveId(data.restaurant.id);
    setShowCreate(false);
    useSideConfirmation.getState().show({
      type: "success",
      title: "Restaurant created",
      description: `"${name}" is ready. Add your menu, design and QR codes next.`,
    });
    navigate("/dashboard/restaurant");
  };

  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center bg-stone-50">
        <Loader2 className="w-6 h-6 animate-spin text-stone-500" />
      </div>
    );
  }

  if (restaurants.length === 0) {
    return (
      <div className="min-h-screen grid place-items-center bg-stone-50 p-6">
        <Card className="max-w-md w-full p-8 text-center bg-white">
          <div className="w-12 h-12 mx-auto rounded-lg bg-stone-900 text-white grid place-items-center mb-4">
            <UtensilsCrossed className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold">Welcome to MENUFORGE</h1>
          <p className="text-stone-600 mt-2">Create your first restaurant to get started.</p>
          <Button className="mt-6 w-full" onClick={() => setShowCreate(true)}>
            <Plus className="w-4 h-4 mr-2" /> Create restaurant
          </Button>
        </Card>
        <CreateRestaurantDialog open={showCreate} onClose={() => setShowCreate(false)} onCreate={createRestaurant} />
      </div>
    );
  }

  const renderSection = () => {
    if (!active) return null;
    switch (section) {
      case "overview": return <OverviewSection restaurant={active} />;
      case "restaurant": return <RestaurantProfileSection restaurant={active} />;
      case "menus": return <MenusSection restaurant={active} />;
      case "import": return <ImportSection restaurant={active} />;
      case "design": return <DesignStudioSection restaurant={active} />;
      case "qr": return <QrManagerSection restaurant={active} />;
      case "tables": return <TablesSection restaurant={active} />;
      case "tax": return <TaxBillingSection restaurant={active} />;
      case "whatsapp": return <WhatsappSection restaurant={active} />;
      case "kitchen": return <KitchenSection restaurant={active} />;
      case "orders": return <OrdersSection restaurant={active} />;
      case "analytics": return <AnalyticsSection restaurant={active} />;
      case "settings": return <SettingsSection />;
      default: return <OverviewSection restaurant={active} />;
    }
  };

  return (
    <div className="min-h-screen flex bg-stone-50">
      <aside className="w-64 bg-white border-r border-stone-200 flex flex-col flex-shrink-0">
        <div className="h-16 px-4 flex items-center gap-2 border-b border-stone-200">
          <div className="w-7 h-7 rounded-md bg-stone-900 text-white grid place-items-center">
            <UtensilsCrossed className="w-3.5 h-3.5" />
          </div>
          <span className="font-semibold tracking-tight text-sm">MENUFORGE</span>
        </div>
        <div className="p-3 border-b border-stone-200">
          <select value={activeId || ""} onChange={(e) => switchRestaurant(e.target.value)} className="w-full text-sm px-2 py-2 rounded-md border border-stone-200 bg-stone-50 focus:outline-none focus:ring-2 focus:ring-stone-900">
            {restaurants.map((r) => (<option key={r.id} value={r.id}>{r.name}</option>))}
          </select>
          <Button variant="ghost" size="sm" className="w-full mt-2 justify-start text-stone-600" onClick={() => setShowCreate(true)}>
            <Plus className="w-3.5 h-3.5 mr-2" /> Add restaurant
          </Button>
        </div>
        <nav className="flex-1 overflow-y-auto p-3 space-y-4">
          {NAV.map((group) => (
            <div key={group.group}>
              <div className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-1.5 px-2">{group.group}</div>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const isActive = section === item.path;
                  return (
                    <button key={item.path} onClick={() => navigate(`/dashboard/${item.path}`)} className={`w-full flex items-center gap-2.5 px-2 py-1.5 rounded-md text-sm transition ${isActive ? "bg-stone-900 text-white" : "text-stone-700 hover:bg-stone-100"}`}>
                      <item.icon className="w-4 h-4 flex-shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
        <div className="p-3 border-t border-stone-200">
          <div className="text-xs text-stone-500 truncate">{user?.email}</div>
          <Button variant="ghost" size="sm" className="w-full justify-start mt-1 text-stone-600" onClick={logout}>
            <LogOut className="w-3.5 h-3.5 mr-2" /> Sign out
          </Button>
        </div>
      </aside>
      <main className="flex-1 min-w-0">
        <header className="h-16 bg-white border-b border-stone-200 px-6 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-stone-500">
            <span>Dashboard</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-stone-900 font-medium capitalize">{section}</span>
          </div>
          {active && (
            <Button variant="outline" size="sm" onClick={() => navigate(`/r/${active.slug}`)}>
              <ExternalLink className="w-3.5 h-3.5 mr-2" /> View public menu
            </Button>
          )}
        </header>
        <div className="p-6 max-w-7xl">{renderSection()}</div>
      </main>
      <CreateRestaurantDialog open={showCreate} onClose={() => setShowCreate(false)} onCreate={createRestaurant} />
    </div>
  );
}

function CreateRestaurantDialog({ open, onClose, onCreate }: { open: boolean; onClose: () => void; onCreate: (name: string, slug?: string) => void }) {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Create a restaurant</DialogTitle></DialogHeader>
        <div className="space-y-3 py-2">
          <div className="space-y-2">
            <Label>Restaurant name</Label>
            <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Spice Route" />
          </div>
          <div className="space-y-2">
            <Label>URL slug (optional)</Label>
            <Input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="spice-route" />
            <p className="text-xs text-stone-500">Public menu will be at /#/r/{slug || "your-slug"}</p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button disabled={!name.trim()} onClick={() => onCreate(name.trim(), slug.trim() || undefined)}>Create</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}