"use client";

import { useState } from "react";
import { useBasket } from "@/lib/client/basket";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, Loader2, MessageCircle, Copy, Check, Info } from "lucide-react";
import { toast } from "sonner";

interface Props {
  data: any;
  onBack: () => void;
  onConfirm: (result: any) => void;
}

export function CustomerCheckout({ data, onBack, onConfirm }: Props) {
  const { restaurant, table } = data;
  const basket = useBasket();
  const [orderType, setOrderType] = useState<"DINE_IN" | "TAKEAWAY" | "DELIVERY">(
    table ? "DINE_IN" : restaurant.enableTakeaway ? "TAKEAWAY" : "DINE_IN"
  );
  const [customer, setCustomer] = useState({ name: "", phone: "", address: "", instructions: "" });
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<any>(null);

  const availableTypes: { id: "DINE_IN" | "TAKEAWAY" | "DELIVERY"; label: string }[] = [];
  if (restaurant.enableDineIn && table) availableTypes.push({ id: "DINE_IN", label: "Dine-in" });
  if (restaurant.enableTakeaway) availableTypes.push({ id: "TAKEAWAY", label: "Takeaway" });
  if (restaurant.enableDelivery) availableTypes.push({ id: "DELIVERY", label: "Delivery" });

  const handleConfirm = async () => {
    if (basket.items.length === 0) {
      toast.error("Basket is empty");
      return;
    }
    if (orderType === "DINE_IN" && !basket.tablePublicId) {
      toast.error("Table QR is required for dine-in. Please scan your table QR code.");
      return;
    }
    setSubmitting(true);
    try {
      const payload: any = {
        orderType,
        tablePublicId: basket.tablePublicId,
        items: basket.items.map((bi) => ({
          itemId: bi.itemId,
          qty: bi.qty,
          variantIndex: bi.variantIndex,
          addonIndexes: bi.addonIndexes,
          instructions: bi.instructions,
        })),
        customer: {
          name: customer.name,
          phone: customer.phone,
          address: customer.address,
          instructions: customer.instructions,
        },
      };
      const res = await fetch(`/api/restaurants/${restaurant.id}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Order submission failed");
      }
      // Backend has verified prices and computed the bill.
      // For WhatsApp mode, the customer must still press Send in WhatsApp.
      setResult(data);
      // don't clear basket yet — only after they complete whatsapp handoff (handled on confirmation screen)
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  // After backend returns: if WhatsApp payload present, we show a "Send on WhatsApp" CTA.
  // If only web kitchen: we show success.
  if (result) {
    return <Handoff result={result} restaurant={restaurant} onDone={() => { basket.clear(); onConfirm(result); }} />;
  }

  return (
    <div className="min-h-screen bg-stone-50">
      <header className="bg-white border-b border-stone-200 sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center gap-3">
          <button onClick={onBack} className="p-1.5 -ml-1.5"><ArrowLeft className="w-4 h-4" /></button>
          <h1 className="font-semibold">Checkout</h1>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-5">
        {/* order type */}
        <section>
          <h2 className="text-sm font-semibold mb-2">Order type</h2>
          <div className="grid grid-cols-3 gap-2">
            {availableTypes.map((t) => (
              <button
                key={t.id}
                onClick={() => setOrderType(t.id)}
                className={`p-3 rounded-md border-2 text-sm ${
                  orderType === t.id ? "border-stone-900 bg-white" : "border-stone-200 bg-white"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          {table && orderType === "DINE_IN" && (
            <p className="text-xs text-stone-500 mt-2 flex items-center gap-1.5">
              <Info className="w-3 h-3" />
              Detected table: <strong>{table.name}</strong> · locked from your QR scan.
            </p>
          )}
        </section>

        {/* customer info */}
        <section className="bg-white rounded-lg border border-stone-200 p-4 space-y-3">
          <h2 className="text-sm font-semibold">Your details</h2>
          <div className="grid md:grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label className="text-xs">Name {orderType !== "TAKEAWAY" && "*"}</Label>
              <Input value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Phone {orderType === "DELIVERY" && "*"}</Label>
              <Input value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} />
            </div>
          </div>
          {orderType === "DELIVERY" && (
            <div className="space-y-2">
              <Label className="text-xs">Delivery address *</Label>
              <Textarea rows={2} value={customer.address} onChange={(e) => setCustomer({ ...customer, address: e.target.value })} />
            </div>
          )}
          <div className="space-y-2">
            <Label className="text-xs">Special instructions</Label>
            <Textarea rows={2} value={customer.instructions} onChange={(e) => setCustomer({ ...customer, instructions: e.target.value })} placeholder="e.g. less spicy, ring the bell" />
          </div>
        </section>

        {/* order summary */}
        <section className="bg-white rounded-lg border border-stone-200 p-4">
          <h2 className="text-sm font-semibold mb-3">Order summary</h2>
          <div className="space-y-2 text-sm">
            {basket.items.map((bi) => {
              const lineTotal = (bi.unitPrice + bi.addons.reduce((a: number, x: any) => a + x.price, 0)) * bi.qty;
              return (
                <div key={bi.key} className="flex justify-between gap-3">
                  <div className="flex-1">
                    <span className="font-medium">{bi.qty}× {bi.name}</span>
                    {bi.addons.length > 0 && (
                      <div className="text-xs text-stone-500 pl-3">
                        + {bi.addons.map((a: any) => a.name).join(", ")}
                      </div>
                    )}
                    {bi.instructions && (
                      <div className="text-xs text-amber-700 pl-3 italic">{bi.instructions}</div>
                    )}
                  </div>
                  <span className="font-medium">{restaurant.currencySymbol}{lineTotal.toFixed(2)}</span>
                </div>
              );
            })}
          </div>
          <div className="mt-3 pt-3 border-t border-stone-100 text-xs text-stone-500">
            Final bill (with taxes and charges) is calculated and verified on confirmation.
          </div>
        </section>

        {/* CTA */}
        <div className="pb-32">
          <Button
            size="lg"
            className="w-full"
            onClick={handleConfirm}
            disabled={submitting || basket.items.length === 0}
          >
            {submitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <MessageCircle className="w-4 h-4 mr-2" />}
            {submitting ? "Calculating bill…" : "Confirm order"}
          </Button>
          <p className="text-xs text-center text-stone-500 mt-2">
            Your bill is verified on our server before sending.
          </p>
        </div>
      </main>
    </div>
  );
}

function Handoff({ result, restaurant, onDone }: { result: any; restaurant: any; onDone: () => void }) {
  const [copied, setCopied] = useState(false);
  const [sent, setSent] = useState(false);

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(result.whatsapp?.message || "");
      setCopied(true);
      toast.success("Order message copied");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Copy failed — select the text manually.");
    }
  };

  const openWhatsapp = () => {
    if (result.whatsapp?.url) {
      window.open(result.whatsapp.url, "_blank");
      setSent(true);
    }
  };

  return (
    <div className="min-h-screen bg-stone-50">
      <div className="max-w-md mx-auto px-4 py-8">
        <div className="bg-white rounded-lg border border-stone-200 p-6 space-y-4">
          <div className="text-center">
            <div className="w-12 h-12 mx-auto rounded-full bg-emerald-100 grid place-items-center mb-3">
              <Check className="w-6 h-6 text-emerald-700" />
            </div>
            <h1 className="text-xl font-bold">Order {result.orderNumber} ready</h1>
            <p className="text-sm text-stone-600 mt-1">
              {result.channel === "WEB"
                ? "Your order has been sent to the kitchen."
                : "Your order has been prepared for WhatsApp."}
            </p>
          </div>

          {/* bill */}
          <div className="bg-stone-50 rounded-md p-3 text-sm font-mono space-y-1">
            {/* restaurant details on the bill */}
            <div className="border-b border-stone-200 pb-2 mb-2">
              <div className="font-bold text-sm">{restaurant.name}</div>
              {restaurant.address && <div className="text-xs text-stone-600">{restaurant.address}</div>}
              {restaurant.phone && <div className="text-xs text-stone-600">Phone: {restaurant.phone}</div>}
              {restaurant.email && <div className="text-xs text-stone-600">Email: {restaurant.email}</div>}
            </div>
            <div className="flex justify-between"><span className="text-stone-600">Subtotal</span><span>{restaurant.currencySymbol}{result.bill.subtotal}</span></div>
            {parseFloat(result.bill.discount) > 0 && <div className="flex justify-between"><span className="text-stone-600">Discount</span><span>-{restaurant.currencySymbol}{result.bill.discount}</span></div>}
            <div className="flex justify-between"><span className="text-stone-600">Taxable amount</span><span>{restaurant.currencySymbol}{result.bill.taxableAmount}</span></div>
            {parseFloat(result.bill.cgst) > 0 && <div className="flex justify-between"><span className="text-stone-600">CGST</span><span>{restaurant.currencySymbol}{result.bill.cgst}</span></div>}
            {parseFloat(result.bill.sgst) > 0 && <div className="flex justify-between"><span className="text-stone-600">SGST</span><span>{restaurant.currencySymbol}{result.bill.sgst}</span></div>}
            {parseFloat(result.bill.igst) > 0 && <div className="flex justify-between"><span className="text-stone-600">IGST</span><span>{restaurant.currencySymbol}{result.bill.igst}</span></div>}
            {(result.bill.customTaxes || []).map((ct: any) => (
              parseFloat(ct.amount) > 0 && (
                <div key={ct.id} className="flex justify-between">
                  <span className="text-stone-600">{ct.name}</span>
                  <span>{restaurant.currencySymbol}{ct.amount}</span>
                </div>
              )
            ))}
            {parseFloat(result.bill.serviceCharge) > 0 && <div className="flex justify-between"><span className="text-stone-600">Service charge</span><span>{restaurant.currencySymbol}{result.bill.serviceCharge}</span></div>}
            {parseFloat(result.bill.packagingCharge) > 0 && <div className="flex justify-between"><span className="text-stone-600">Packaging</span><span>{restaurant.currencySymbol}{result.bill.packagingCharge}</span></div>}
            {parseFloat(result.bill.deliveryCharge) > 0 && <div className="flex justify-between"><span className="text-stone-600">Delivery</span><span>{restaurant.currencySymbol}{result.bill.deliveryCharge}</span></div>}
            {parseFloat(result.bill.roundOff) !== 0 && <div className="flex justify-between"><span className="text-stone-600">Round off</span><span>{restaurant.currencySymbol}{result.bill.roundOff}</span></div>}
            <div className="flex justify-between font-bold border-t border-stone-200 pt-1 mt-1">
              <span>Final total</span>
              <span>{restaurant.currencySymbol}{result.bill.total}</span>
            </div>
          </div>

          {/* WhatsApp CTA */}
          {result.whatsapp ? (
            <div className="space-y-3">
              {result.whatsappAutoSent ? (
                <div className="bg-emerald-50 text-emerald-900 text-xs p-3 rounded-md">
                  <strong>Order sent automatically!</strong> Your order has been delivered to the
                  restaurant&apos;s WhatsApp via the WhatsApp Business API. No further action needed.
                </div>
              ) : (
                <div className="bg-amber-50 text-amber-900 text-xs p-3 rounded-md">
                  <strong>Important:</strong> Pressing the button below opens WhatsApp with your order pre-filled.
                  You must tap <strong>Send</strong> inside WhatsApp to deliver the order to the restaurant.
                  We cannot send it automatically.
                </div>
              )}
              {!result.whatsappAutoSent && (
                <Button size="lg" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white" onClick={openWhatsapp}>
                  <MessageCircle className="w-4 h-4 mr-2" /> Send on WhatsApp
                </Button>
              )}
              <Button size="sm" variant="outline" className="w-full" onClick={copyMessage}>
                {copied ? <><Check className="w-3.5 h-3.5 mr-1.5" /> Copied</> : <><Copy className="w-3.5 h-3.5 mr-1.5" /> Copy message</>}
              </Button>
              {result.whatsappAutoSent ? (
                <Button size="lg" className="w-full" onClick={onDone}>
                  <Check className="w-4 h-4 mr-2" /> Done
                </Button>
              ) : sent ? (
                <div className="text-xs text-center text-stone-500">
                  Opened WhatsApp. Did you press Send?{" "}
                  <button className="underline" onClick={onDone}>Yes, I&apos;ve sent it</button>
                </div>
              ) : null}
            </div>
          ) : (
            <Button size="lg" className="w-full" onClick={onDone}>Done</Button>
          )}

          <details className="text-xs text-stone-500">
            <summary className="cursor-pointer">View order message</summary>
            <pre className="whitespace-pre-wrap mt-2 p-2 bg-stone-50 rounded text-[10px]">
              {result.whatsapp?.message || "(no message — web kitchen only)"}
            </pre>
          </details>
        </div>
      </div>
    </div>
  );
}
