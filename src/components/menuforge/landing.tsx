"use client";

import { useNavigate } from "@/lib/client/router";
import { useAuth } from "@/lib/client/auth-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  UtensilsCrossed,
  QrCode,
  MessageCircle,
  Palette,
  ShoppingCart,
  ChefHat,
  ScanLine,
  Receipt,
  BarChart3,
  Sparkles,
} from "lucide-react";

const FEATURES = [
  { icon: ScanLine, title: "Import any menu", desc: "From Excel, CSV or printed images. Review and publish in minutes." },
  { icon: Palette, title: "Design Studio", desc: "11 professional templates, fully customisable colours, fonts and layouts." },
  { icon: QrCode, title: "Restaurant & table QR", desc: "Branded QR codes for your restaurant and every individual table." },
  { icon: ShoppingCart, title: "Basket & variants", desc: "Variants, add-ons, quantities and special instructions, persisted on the device." },
  { icon: Receipt, title: "Decimal billing engine", desc: "GST / CGST / SGST / IGST, service, packaging, delivery, rounding — server-verified." },
  { icon: MessageCircle, title: "WhatsApp click-to-chat", desc: "Orders land in your restaurant WhatsApp. No API, no paid integrations." },
  { icon: ChefHat, title: "Live kitchen dashboard", desc: "Optional web ordering with real-time order board and status workflow." },
  { icon: BarChart3, title: "Analytics", desc: "Sales, popular items, order status — for orders through your web kitchen." },
];

export function LandingPage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col">
      <header className="border-b border-stone-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-md bg-stone-900 text-white grid place-items-center">
              <UtensilsCrossed className="w-4 h-4" />
            </div>
            <span className="font-semibold tracking-tight text-stone-900">MENUFORGE</span>
          </div>
          <div className="flex items-center gap-2">
            {user ? (
              <Button onClick={() => navigate("/dashboard")} size="sm">Open dashboard</Button>
            ) : (
              <>
                <Button variant="ghost" size="sm" onClick={() => navigate("/login")}>Sign in</Button>
                <Button size="sm" onClick={() => navigate("/register")}>Start free</Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="max-w-6xl mx-auto px-4 py-16 md:py-24 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-medium mb-6">
            <Sparkles className="w-3.5 h-3.5" /> Multi-restaurant · No paid APIs · WhatsApp-ready
          </div>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-stone-900 max-w-3xl mx-auto">
            Turn your paper menu into a beautiful QR ordering experience.
          </h1>
          <p className="mt-6 text-lg text-stone-600 max-w-2xl mx-auto">
            MENUFORGE is a complete restaurant menu, QR ordering and kitchen management platform.
            Import your existing menu, design a branded digital experience, generate table QR codes,
            and receive orders on WhatsApp — without any paid API.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button size="lg" onClick={() => navigate("/register")}>
              Create your restaurant
            </Button>
            <Button size="lg" variant="outline" onClick={() => navigate("/r/spice-route")}>
              View demo menu
            </Button>
          </div>
          <p className="mt-3 text-xs text-stone-500">
            Demo login: owner@menuforge.demo / demo1234
          </p>
        </section>

        <section className="max-w-6xl mx-auto px-4 pb-16">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {FEATURES.map((f, i) => (
              <Card key={i} className="bg-white">
                <CardContent className="p-5">
                  <div className="w-10 h-10 rounded-lg bg-stone-900 text-white grid place-items-center mb-3">
                    <f.icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-semibold text-stone-900">{f.title}</h3>
                  <p className="text-sm text-stone-600 mt-1">{f.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-4 pb-24">
          <Card className="bg-stone-900 text-white border-stone-900">
            <CardContent className="p-8 md:p-12">
              <div className="grid md:grid-cols-3 gap-6">
                <div>
                  <div className="text-3xl font-bold">11</div>
                  <div className="text-stone-400 text-sm">Design templates</div>
                </div>
                <div>
                  <div className="text-3xl font-bold">∞</div>
                  <div className="text-stone-400 text-sm">Menus & categories per restaurant</div>
                </div>
                <div>
                  <div className="text-3xl font-bold">₹0</div>
                  <div className="text-stone-400 text-sm">Mandatory paid APIs</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>
      </main>

      <footer className="border-t border-stone-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 py-6 text-sm text-stone-500 flex items-center justify-between">
          <span>MENUFORGE · Restaurant Menu & QR Ordering Platform</span>
          <span>Built for restaurants. No paid APIs required.</span>
        </div>
      </footer>
    </div>
  );
}