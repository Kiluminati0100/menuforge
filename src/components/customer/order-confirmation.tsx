"use client";

import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";

export function OrderConfirmation({ result, restaurant, onBackToMenu }: { result: any; restaurant: any; onBackToMenu: () => void }) {
  return (
    <div className="min-h-screen bg-stone-50 grid place-items-center px-4">
      <div className="max-w-md w-full bg-white rounded-lg border border-stone-200 p-6 text-center">
        <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 grid place-items-center mb-3">
          <Check className="w-7 h-7 text-emerald-700" />
        </div>
        <h1 className="text-xl font-bold">Thank you!</h1>
        <p className="text-sm text-stone-600 mt-1">Order <strong>{result.orderNumber}</strong> · {restaurant.currencySymbol}{result.bill.total}</p>
        <p className="text-xs text-stone-500 mt-2">{result.channel === "WEB" ? "Your order has been received by the kitchen. Sit tight!" : "If you sent the WhatsApp message, the restaurant will confirm shortly."}</p>
        <div className="mt-6 space-y-2">
          <Button className="w-full" onClick={onBackToMenu}>Back to menu</Button>
        </div>
        <p className="text-[11px] text-stone-400 mt-4">
          Powered by{" "}
          <a
            href="https://menuforge.app"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-stone-600 hover:text-stone-900"
          >
            MENUFORGE
          </a>
        </p>
      </div>
    </div>
  );
}