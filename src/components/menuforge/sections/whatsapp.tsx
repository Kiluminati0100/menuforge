"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Save, Loader2, MessageCircle, Info } from "lucide-react";
import { useSideConfirmation } from "../side-confirmation";

interface Restaurant { id: string; }

export function WhatsappSection({ restaurant }: { restaurant: Restaurant }) {
  const [whatsapp, setWhatsapp] = useState("");
  const [enableWhatsapp, setEnableWhatsapp] = useState(true);
  const [enableWebKitchen, setEnableWebKitchen] = useState(false);
  const [whatsappApiEnabled, setWhatsappApiEnabled] = useState(false);
  const [whatsappApiToken, setWhatsappApiToken] = useState("");
  const [whatsappPhoneNumberId, setWhatsappPhoneNumberId] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`/api/restaurants/${restaurant.id}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        const r = d.restaurant;
        setWhatsapp(r.whatsapp || "");
        setEnableWhatsapp(r.enableWhatsapp);
        setEnableWebKitchen(r.enableWebKitchen);
        setWhatsappApiEnabled(r.whatsappApiEnabled || false);
        setWhatsappApiToken(r.whatsappApiToken || "");
        setWhatsappPhoneNumberId(r.whatsappPhoneNumberId || "");
      });
  }, [restaurant.id]);

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/restaurants/${restaurant.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ whatsapp: whatsapp.replace(/[^0-9]/g, ""), enableWhatsapp, enableWebKitchen, whatsappApiEnabled, whatsappApiToken: whatsappApiEnabled ? whatsappApiToken : null, whatsappPhoneNumberId: whatsappApiEnabled ? whatsappPhoneNumberId : null }),
      });
      if (!res.ok) throw new Error("Failed to save");
      useSideConfirmation.getState().show({ type: "success", title: "WhatsApp settings saved", description: enableWhatsapp ? "Orders will be sent to " + whatsapp : "WhatsApp ordering is now disabled." });
    } catch { toast.error("Failed to save"); }
    finally { setSaving(false); }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div><h1 className="text-2xl font-bold">WhatsApp ordering</h1><p className="text-sm text-stone-500 mt-1">Receive orders on your restaurant WhatsApp via click-to-chat. No WhatsApp API, no paid integrations.</p></div>
      <Card className="bg-white"><CardHeader><CardTitle className="text-base">WhatsApp number</CardTitle></CardHeader><CardContent className="space-y-4"><div className="space-y-2"><Label>Number with country code</Label><Input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="919876543210" /><p className="text-xs text-stone-500">Country code + number, digits only. e.g. <code>91</code> for India, then the 10-digit number. This generates a <code>wa.me/&lt;number&gt;</code> link.</p></div><div className="flex items-center gap-3 pt-2"><Switch checked={enableWhatsapp} onCheckedChange={setEnableWhatsapp} /><Label>Enable WhatsApp ordering</Label></div></CardContent></Card>
      <Card className="bg-white"><CardHeader><CardTitle className="text-base">Ordering mode</CardTitle></CardHeader><CardContent className="space-y-3"><div className="flex items-start gap-3"><Switch checked={enableWebKitchen} onCheckedChange={setEnableWebKitchen} /><div><Label>Also enable web kitchen dashboard</Label><p className="text-xs text-stone-500 mt-0.5">If on, customer orders are also saved to the backend and shown in the kitchen dashboard. If off, only WhatsApp click-to-chat is used.</p></div></div><div className="flex items-start gap-3 p-3 bg-amber-50 rounded-md"><Info className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" /><p className="text-xs text-amber-900">Without the WhatsApp Business API, MENUFORGE cannot automatically send or verify messages. The customer must press &quot;Send&quot; inside WhatsApp. Orders are not marked confirmed just because WhatsApp opened.</p></div></CardContent></Card>
      <Card className="bg-white border-stone-200"><CardHeader><div className="flex items-center justify-between"><div><CardTitle className="text-base">WhatsApp Business API (auto-send)</CardTitle><p className="text-xs text-stone-500 mt-1">Optional. When enabled, orders are sent to your WhatsApp automatically — no customer &quot;Send&quot; button needed.</p></div><Switch checked={whatsappApiEnabled} onCheckedChange={setWhatsappApiEnabled} /></div></CardHeader>{whatsappApiEnabled && (<CardContent className="space-y-4"><div className="space-y-2"><Label>Cloud API access token</Label><Input type="password" value={whatsappApiToken} onChange={(e) => setWhatsappApiToken(e.target.value)} placeholder="EAAG..." /><p className="text-xs text-stone-500">From Meta WhatsApp Business dashboard → WhatsApp → API Setup.</p></div><div className="space-y-2"><Label>Phone Number ID</Label><Input value={whatsappPhoneNumberId} onChange={(e) => setWhatsappPhoneNumberId(e.target.value)} placeholder="123456789012345" /><p className="text-xs text-stone-500">From the same dashboard — the ID of your WhatsApp Business phone number.</p></div><div className="flex items-start gap-3 p-3 bg-blue-50 rounded-md"><Info className="w-4 h-4 text-blue-700 flex-shrink-0 mt-0.5" /><div className="text-xs text-blue-900"><strong>How it works:</strong> When a customer confirms an order, MENUFORGE calls the WhatsApp Cloud API to send the order message directly to your restaurant number. No manual &quot;Send&quot; needed — the order arrives instantly.<br /><strong>Setup:</strong> Create a Meta Business app, add WhatsApp, get your token and Phone Number ID from the API Setup screen. During testing, only verified recipient numbers can receive messages.</div></div></CardContent>)}</Card>
      <Card className="bg-stone-50 border-stone-200"><CardHeader><div className="flex items-center gap-2"><MessageCircle className="w-4 h-4" /><CardTitle className="text-base">How it works</CardTitle></div></CardHeader><CardContent><ol className="text-sm text-stone-700 space-y-2 list-decimal list-inside"><li>Customer adds items to the basket and proceeds to checkout.</li><li>Backend recomputes the bill using the configured tax engine.</li><li>A pre-filled message is generated with order details, table number and final total.</li><li>Customer taps the WhatsApp button — opens the WhatsApp app/web with the message ready.</li><li>Customer presses Send. The order reaches your restaurant WhatsApp instantly.</li><li>If WhatsApp doesn&apos;t open, a copy-message fallback is shown.</li></ol></CardContent></Card>
      <div className="flex justify-end"><Button onClick={save} disabled={saving}>{saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}Save settings</Button></div>
    </div>
  );
}