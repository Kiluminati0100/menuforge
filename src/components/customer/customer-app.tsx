"use client";

import { useEffect, useState } from "react";
import { useBasket } from "@/lib/client/basket";
import { CustomerMenu } from "./customer-menu";
import { CustomerCheckout } from "./customer-checkout";
import { OrderConfirmation } from "./order-confirmation";
import { Loader2 } from "lucide-react";

interface RestaurantData {
  restaurant: any;
  table: { id: string; name: string } | null;
  menus: any[];
  closed?: boolean;
}

export function CustomerApp({
  slug,
  tablePublicId,
}: {
  slug: string;
  tablePublicId?: string;
}) {
  const [data, setData] = useState<RestaurantData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<"menu" | "checkout" | "confirmation">("menu");
  const [orderResult, setOrderResult] = useState<any>(null);

  const setRestaurant = useBasket((s) => s.setRestaurant);
  const setTable = useBasket((s) => s.setTable);

  useEffect(() => {
    const url = `/api/public/restaurants/${slug}${tablePublicId ? `?table=${tablePublicId}` : ""}`;
    fetch(url, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.error) {
          setError(d.error);
        } else {
          setData(d);
          if (d.restaurant && !d.closed) {
            setRestaurant(d.restaurant.id, slug);
            if (d.table) {
              setTable(tablePublicId!, d.table.name);
            }
          }
        }
        setLoading(false);
      })
      .catch(() => {
        setError("Failed to load");
        setLoading(false);
      });
  }, [slug, tablePublicId]);

  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center bg-stone-50">
        <Loader2 className="w-6 h-6 animate-spin text-stone-500" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen grid place-items-center bg-stone-50 p-6 text-center">
        <div>
          <h1 className="text-xl font-bold text-stone-900">Restaurant not found</h1>
          <p className="text-sm text-stone-600 mt-2">{error}</p>
          <a href="https://menuforge.app" target="_blank" rel="noopener noreferrer" className="inline-block mt-4 text-sm underline">Visit MENUFORGE</a>
        </div>
      </div>
    );
  }

  if (data?.closed) {
    return (
      <div className="min-h-screen grid place-items-center bg-stone-50 p-6 text-center">
        <div>
          {data.restaurant?.logoUrl && (
            <img src={data.restaurant.logoUrl} alt="logo" className="w-20 h-20 object-contain mx-auto mb-4 rounded" />
          )}
          <h1 className="text-2xl font-bold text-stone-900">{data.restaurant?.name}</h1>
          <p className="text-stone-600 mt-2">This restaurant is currently closed and not accepting orders.</p>
          <p className="text-xs text-stone-400 mt-4">Please come back during operating hours.</p>
        </div>
      </div>
    );
  }

  if (!data) return null;

  if (view === "checkout") {
    return (
      <CustomerCheckout
        data={data}
        onBack={() => setView("menu")}
        onConfirm={(result) => {
          setOrderResult(result);
          setView("confirmation");
        }}
      />
    );
  }

  if (view === "confirmation" && orderResult) {
    return (
      <OrderConfirmation
        result={orderResult}
        restaurant={data.restaurant}
        onBackToMenu={() => {
          setView("menu");
          setOrderResult(null);
        }}
      />
    );
  }

  return (
    <CustomerMenu
      data={data}
      onCheckout={() => setView("checkout")}
    />
  );
}