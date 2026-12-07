"use client";

import { useEffect, useMemo, useState } from "react";
import { useBasket } from "@/lib/client/basket";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Search, ShoppingCart, Plus, Minus, Trash2, Leaf, Flame, X, ArrowLeft, Info,
} from "lucide-react";
import { useNavigate } from "@/lib/client/router";
import { toast } from "sonner";
import {
  type Branding, fontStack, borderRadiusForShape, ensureFontLoaded,
} from "@/lib/branding";

interface Props {
  data: any;
  onCheckout: () => void;
}

export function CustomerMenu({ data, onCheckout }: Props) {
  const { restaurant, table, menus } = data;
  const branding = restaurant.branding || {};
  const basket = useBasket();
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [itemConfig, setItemConfig] = useState<any>(null);
  const navigate = useNavigate();

  // gather all categories across menus
  const allCategories = useMemo(() => {
    const list: { menuName: string; categoryId: string; categoryName: string; items: any[] }[] = [];
    for (const m of menus) {
      for (const c of m.categories) {
        list.push({ menuName: m.name, categoryId: c.id, categoryName: c.name, items: c.items });
      }
    }
    return list;
  }, [menus]);

  const filteredCategories = useMemo(() => {
    if (!search.trim()) return allCategories;
    const q = search.toLowerCase();
    return allCategories
      .map((c) => ({ ...c, items: c.items.filter((i: any) => i.name.toLowerCase().includes(q) || (i.description || "").toLowerCase().includes(q)) }))
      .filter((c) => c.items.length > 0);
  }, [allCategories, search]);

  const itemCount = basket.items.reduce((s, i) => s + i.qty, 0);
  const basketTotal = basket.items.reduce(
    (s, i) => s + (i.unitPrice + i.addons.reduce((a: number, x: any) => a + x.price, 0)) * i.qty,
    0
  );

  // Load the chosen Google Font client-side so it actually renders.
  useEffect(() => {
    ensureFontLoaded(branding.font);
  }, [branding.font]);

  const fontFamily = fontStack(branding.font);
  const radius = borderRadiusForShape(branding.imageShape);
  const layout = branding.layout || "list";

  // Compute contrast-safe text colors for the chosen background.
  const isDarkBg = (() => {
    const hex = (branding.bgColor || "#FFFFFF").replace("#", "");
    if (hex.length !== 6) return false;
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    return (r * 299 + g * 587 + b * 114) / 1000 < 128;
  })();
  const bodyColor = isDarkBg ? "#F5F5F4" : (branding.primaryColor || "#0F172A");
  const mutedColor = isDarkBg ? "#A8A29E" : "#78716C";
  const borderColor = isDarkBg ? "#44403C" : "#E7E5E4";

  const bgStyle = { background: branding.bgColor || "#FFFFFF", fontFamily };
  const primaryStyle = { color: bodyColor };
  const accentBg = { background: branding.primaryColor || "#0F172A" };

  const addItemToBasket = (item: any, variantIndex?: number, addonIndexes: number[] = [], instructions?: string) => {
    const variants = item.variants || [];
    const addons = item.addons || [];
    const variant = variantIndex != null ? variants[variantIndex] : null;
    const unitPrice = variant ? variant.price : (item.discountedPrice != null ? item.discountedPrice : item.basePrice);
    const selectedAddons = addonIndexes.map((i: number) => addons[i]).filter(Boolean);
    const key = `${item.id}-${variantIndex ?? "default"}-${addonIndexes.slice().sort().join(",")}`;
    basket.add({
      key,
      itemId: item.id,
      name: variant ? `${item.name} (${variant.name})` : item.name,
      imageUrl: item.imageUrl,
      qty: 1,
      unitPrice,
      variantIndex,
      variantName: variant?.name,
      addonIndexes,
      addons: selectedAddons,
      instructions,
      isVeg: item.isVeg,
    });
    toast.success(`${item.name} added to basket`);
  };

  return (
    <div className="min-h-screen flex flex-col" style={bgStyle}>
      {/* top bar */}
      <div
        className="sticky top-0 z-30 backdrop-blur border-b"
        style={{ background: `${branding.bgColor || "#FFFFFF"}F5`, borderColor, fontFamily }}
      >
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-3">
          {/* Restaurant name shown in the top bar so customers always know
              whose menu they're on — no back arrow because the menu IS the page. */}
          <div className="flex items-center gap-2 flex-shrink-0">
            {restaurant.logoUrl ? (
              <img src={restaurant.logoUrl} alt="" className="w-7 h-7 object-cover" style={{ borderRadius: radius }} />
            ) : (
              <div
                className="w-7 h-7 grid place-items-center text-white text-xs font-bold"
                style={{ ...accentBg, borderRadius: radius, fontFamily }}
              >
                {restaurant.name?.charAt(0)}
              </div>
            )}
            <span className="text-sm font-semibold hidden sm:inline" style={{ color: bodyColor, fontFamily }}>
              {restaurant.name}
            </span>
          </div>
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: mutedColor }} />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search dishes…"
              className="pl-9 h-9"
              style={{ background: isDarkBg ? "#1C1917" : "#FFFFFF", color: bodyColor, borderColor, fontFamily }}
            />
          </div>
        </div>
        {/* category tabs */}
        {!search && allCategories.length > 0 && (
          <div className="max-w-3xl mx-auto px-4 pb-2 flex gap-2 overflow-x-auto no-scrollbar">
            {allCategories.map((c) => (
              <button
                key={c.categoryId}
                onClick={() => {
                  setActiveCategory(c.categoryId);
                  document.getElementById(`cat-${c.categoryId}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                className="px-3 py-1 text-xs whitespace-nowrap transition"
                style={
                  activeCategory === c.categoryId
                    ? { ...accentBg, color: "#FFFFFF", borderRadius: radius }
                    : { background: isDarkBg ? "#292524" : "#F5F5F4", color: bodyColor, borderRadius: radius, fontFamily }
                }
              >
                {c.categoryName}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* cover */}
      {restaurant.coverUrl && (
        <div className="relative h-40 md:h-56">
          <img src={restaurant.coverUrl} alt="cover" className="w-full h-full object-cover" style={{ borderRadius: 0 }} />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
        </div>
      )}

      {/* restaurant header */}
      <header className="max-w-3xl mx-auto w-full px-4 pt-4 pb-2">
        <div className="flex items-start gap-4">
          {restaurant.logoUrl ? (
            <img
              src={restaurant.logoUrl}
              alt="logo"
              className="w-16 h-16 object-cover border"
              style={{ borderRadius: radius, borderColor }}
            />
          ) : (
            <div
              className="w-16 h-16 grid place-items-center text-white font-bold"
              style={{ ...accentBg, borderRadius: radius, fontFamily }}
            >
              {restaurant.name?.charAt(0)}
            </div>
          )}
          <div className="flex-1">
            <h1 className="text-xl font-bold" style={{ ...primaryStyle, fontFamily }}>{restaurant.name}</h1>
            {restaurant.description && (
              <p className="text-sm mt-0.5" style={{ color: mutedColor }}>{restaurant.description}</p>
            )}
            <div className="flex items-center gap-3 mt-1 text-xs" style={{ color: mutedColor }}>
              {table && (
                <span className="px-2 py-0.5 rounded text-white font-medium" style={{ ...accentBg, borderRadius: radius }}>
                  {table.name}
                </span>
              )}
              {restaurant.isOpen && <span className="text-emerald-600">● Open</span>}
              {restaurant.address && <span>{restaurant.address}</span>}
            </div>
          </div>
        </div>
      </header>

      {/* menu */}
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 pb-32">
        {filteredCategories.length === 0 && (
          <div className="text-center py-12" style={{ color: mutedColor }}>
            {search ? "No dishes match your search." : "Menu is empty."}
          </div>
        )}
        {filteredCategories.map((c) => (
          <section key={c.categoryId} id={`cat-${c.categoryId}`} className="pt-6">
            <h2
              className="text-sm uppercase tracking-wider font-semibold mb-3"
              style={{ color: branding.secondaryColor || "#64748B", fontFamily }}
            >
              {c.categoryName}
            </h2>

            {layout === "grid" && (
              <div className="grid grid-cols-2 gap-3">
                {c.items.map((item: any) => (
                  <ItemCardGrid
                    key={item.id}
                    item={item}
                    branding={branding}
                    bodyColor={bodyColor}
                    mutedColor={mutedColor}
                    borderColor={borderColor}
                    radius={radius}
                    fontFamily={fontFamily}
                    currencySymbol={restaurant.currencySymbol}
                    onAdd={() => {
                      if (item.variants?.length > 0 || item.addons?.length > 0) {
                        setItemConfig({ item, variantIndex: item.variants?.length > 0 ? 0 : undefined, addonIndexes: [], instructions: "" });
                      } else {
                        addItemToBasket(item);
                      }
                    }}
                  />
                ))}
              </div>
            )}

            {layout === "compact" && (
              <div className="divide-y" style={{ borderColor }}>
                {c.items.map((item: any) => (
                  <ItemCardCompact
                    key={item.id}
                    item={item}
                    branding={branding}
                    bodyColor={bodyColor}
                    mutedColor={mutedColor}
                    borderColor={borderColor}
                    fontFamily={fontFamily}
                    currencySymbol={restaurant.currencySymbol}
                    onAdd={() => {
                      if (item.variants?.length > 0 || item.addons?.length > 0) {
                        setItemConfig({ item, variantIndex: item.variants?.length > 0 ? 0 : undefined, addonIndexes: [], instructions: "" });
                      } else {
                        addItemToBasket(item);
                      }
                    }}
                  />
                ))}
              </div>
            )}

            {layout === "list" && (
              <div className="space-y-3">
                {c.items.map((item: any) => (
                  <ItemCard
                    key={item.id}
                    item={item}
                    branding={branding}
                    bodyColor={bodyColor}
                    mutedColor={mutedColor}
                    borderColor={borderColor}
                    radius={radius}
                    fontFamily={fontFamily}
                    currencySymbol={restaurant.currencySymbol}
                    onAdd={() => {
                      if (item.variants?.length > 0 || item.addons?.length > 0) {
                        setItemConfig({ item, variantIndex: item.variants?.length > 0 ? 0 : undefined, addonIndexes: [], instructions: "" });
                      } else {
                        addItemToBasket(item);
                      }
                    }}
                  />
                ))}
              </div>
            )}
          </section>
        ))}
      </main>

      {/* MENUFORGE branding footer — only a small credit, no redirect */}
      <footer className="border-t py-4 text-center" style={{ borderColor, background: branding.bgColor || "#FFFFFF" }}>
        <a
          href="https://menuforge.app"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-[11px] hover:opacity-70 transition"
          style={{ color: mutedColor, fontFamily }}
        >
          <span className="font-semibold" style={{ color: branding.secondaryColor || "#64748B" }}>MENUFORGE</span>
          <span>·</span>
          <span>Build your digital menu free</span>
        </a>
      </footer>

      {/* floating basket bar */}
      {itemCount > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-full max-w-md px-4">
          <button
            onClick={() => setSheetOpen(true)}
            className="w-full rounded-full shadow-lg flex items-center justify-between px-5 py-3 text-white"
            style={accentBg}
          >
            <span className="flex items-center gap-2">
              <span className="bg-white/25 rounded-full w-6 h-6 grid place-items-center text-sm font-bold">{itemCount}</span>
              View basket
            </span>
            <span>{restaurant.currencySymbol}{basketTotal.toFixed(2)}</span>
          </button>
        </div>
      )}

      {/* basket sheet */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="bottom" className="h-[85vh] flex flex-col">
          <SheetHeader>
            <SheetTitle>Your basket{table && ` · ${table.name}`}</SheetTitle>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto px-4 pb-4">
            {basket.items.length === 0 ? (
              <div className="text-center text-stone-500 py-12">
                <ShoppingCart className="w-10 h-10 mx-auto mb-3 text-stone-300" />
                Basket is empty.
              </div>
            ) : (
              <div className="space-y-3">
                {basket.items.map((bi) => {
                  const lineTotal = (bi.unitPrice + bi.addons.reduce((a: number, x: any) => a + x.price, 0)) * bi.qty;
                  return (
                    <div key={bi.key} className="border border-stone-200 rounded-lg p-3">
                      <div className="flex items-start gap-3">
                        <div className={`mt-1 w-3 h-3 border-2 flex-shrink-0 ${bi.isVeg ? "border-emerald-600" : "border-red-600"}`}>
                          <div className={`w-full h-full m-0.5 ${bi.isVeg ? "bg-emerald-600" : "bg-red-600"}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm">{bi.name}</div>
                          {bi.addons.length > 0 && (
                            <div className="text-xs text-stone-500 mt-0.5">
                              + {bi.addons.map((a: any) => `${a.name} (+${restaurant.currencySymbol}${a.price})`).join(", ")}
                            </div>
                          )}
                          {bi.instructions && (
                            <div className="text-xs text-amber-700 italic mt-0.5">Note: {bi.instructions}</div>
                          )}
                          <div className="flex items-center justify-between mt-2">
                            <div className="flex items-center gap-2">
                              <button
                                className="w-6 h-6 rounded-full border border-stone-300 grid place-items-center"
                                onClick={() => basket.updateQty(bi.key, bi.qty - 1)}
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="text-sm font-medium w-6 text-center">{bi.qty}</span>
                              <button
                                className="w-6 h-6 rounded-full border border-stone-300 grid place-items-center"
                                onClick={() => basket.updateQty(bi.key, bi.qty + 1)}
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                            <div className="text-sm font-semibold">{restaurant.currencySymbol}{lineTotal.toFixed(2)}</div>
                          </div>
                        </div>
                        <button onClick={() => basket.remove(bi.key)} className="text-stone-400 hover:text-red-600">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
                <button
                  className="text-xs text-stone-500 underline"
                  onClick={() => { if (confirm("Clear basket?")) basket.clear(); }}
                >
                  Clear basket
                </button>
              </div>
            )}
          </div>
          {basket.items.length > 0 && (
            <div className="border-t border-stone-200 p-4 space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-stone-600">Subtotal</span>
                <span className="font-semibold">{restaurant.currencySymbol}{basketTotal.toFixed(2)}</span>
              </div>
              <p className="text-xs text-stone-500">Taxes and charges calculated at checkout.</p>
              <Button
                className="w-full"
                style={accentBg}
                onClick={() => { setSheetOpen(false); onCheckout(); }}
              >
                Proceed to checkout
              </Button>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* item configurator */}
      {itemConfig && (
        <ItemConfigurator
          item={itemConfig.item}
          state={itemConfig}
          setState={setItemConfig}
          currencySymbol={restaurant.currencySymbol}
          onClose={() => setItemConfig(null)}
          onConfirm={() => {
            addItemToBasket(itemConfig.item, itemConfig.variantIndex, itemConfig.addonIndexes, itemConfig.instructions);
            setItemConfig(null);
          }}
        />
      )}
    </div>
  );
}

function VegMark({ isVeg, shape }: { isVeg: boolean; shape?: string }) {
  const radius = shape === "circle" ? "9999px" : shape === "square" ? "0" : "2px";
  return (
    <div
      className={`inline-flex w-3 h-3 border-2 flex-shrink-0 ${isVeg ? "border-emerald-600" : "border-red-600"}`}
      style={{ borderRadius: radius }}
    >
      <div className={`w-full h-full m-0.5 ${isVeg ? "bg-emerald-600" : "bg-red-600"}`} />
    </div>
  );
}

function ItemCard({
  item, branding, onAdd, bodyColor, mutedColor, borderColor, radius, fontFamily, currencySymbol,
}: any) {
  const price = item.discountedPrice != null ? item.discountedPrice : item.basePrice;
  const hasOptions = (item.variants?.length || 0) > 0 || (item.addons?.length || 0) > 0;
  return (
    <div className="flex items-start gap-3 py-3 border-b last:border-0" style={{ borderColor }}>
      <div className="mt-1"><VegMark isVeg={item.isVeg} shape={branding.imageShape} /></div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-medium text-sm" style={{ color: bodyColor, fontFamily }}>{item.name}</span>
          {item.featured && <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">Featured</span>}
          {item.isVegan && <Leaf className="w-3 h-3 text-emerald-600" />}
          {item.spiceLevel > 0 && (
            <span className="flex items-center text-orange-600">
              {Array.from({ length: item.spiceLevel }).map((_, i) => <Flame key={i} className="w-3 h-3" />)}
            </span>
          )}
        </div>
        {item.description && (
          <p className="text-xs mt-0.5 line-clamp-2" style={{ color: mutedColor }}>{item.description}</p>
        )}
        {item.allergens && (
          <p className="text-[10px] mt-0.5" style={{ color: mutedColor }}>Allergens: {item.allergens}</p>
        )}
        <div className="flex items-center gap-2 mt-1.5">
          <span className="font-semibold text-sm" style={{ color: branding.secondaryColor || "#64748B", fontFamily }}>
            {currencySymbol}{price.toFixed(2)}
          </span>
          {item.discountedPrice != null && (
            <span className="text-xs line-through" style={{ color: mutedColor }}>{currencySymbol}{item.basePrice.toFixed(2)}</span>
          )}
          {hasOptions && <span className="text-[10px]" style={{ color: mutedColor }}>customisable</span>}
        </div>
      </div>
      <div className="flex flex-col items-end gap-2">
        {item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt={item.name}
            className="w-16 h-16 object-cover"
            style={{ borderRadius: radius }}
          />
        ) : null}
        <Button
          size="sm"
          variant="outline"
          className="h-7 px-2.5 text-xs"
          onClick={onAdd}
          disabled={!item.available}
        >
          {item.available ? <><Plus className="w-3 h-3 mr-1" /> ADD</> : "Unavailable"}
        </Button>
      </div>
    </div>
  );
}

function ItemCardGrid({
  item, branding, onAdd, bodyColor, mutedColor, borderColor, radius, fontFamily, currencySymbol,
}: any) {
  const price = item.discountedPrice != null ? item.discountedPrice : item.basePrice;
  return (
    <div className="border rounded-lg overflow-hidden" style={{ borderColor }}>
      {item.imageUrl ? (
        <img
          src={item.imageUrl}
          alt={item.name}
          className="w-full h-24 object-cover"
          style={{ borderRadius: 0 }}
        />
      ) : (
        <div
          className="h-24 grid place-items-center"
          style={{ background: (branding.secondaryColor || "#64748B") + "22" }}
        >
          <VegMark isVeg={item.isVeg} shape={branding.imageShape} />
        </div>
      )}
      <div className="p-2.5">
        <div className="flex items-center gap-1.5">
          <VegMark isVeg={item.isVeg} shape={branding.imageShape} />
          <span className="font-medium text-xs truncate" style={{ color: bodyColor, fontFamily }}>{item.name}</span>
        </div>
        {item.description && (
          <p className="text-[11px] mt-1 line-clamp-2" style={{ color: mutedColor }}>{item.description}</p>
        )}
        <div className="flex items-center justify-between mt-2">
          <span className="font-semibold text-sm" style={{ color: branding.secondaryColor || "#64748B", fontFamily }}>
            {currencySymbol}{price.toFixed(2)}
          </span>
          <Button
            size="sm"
            variant="outline"
            className="h-7 px-2 text-xs"
            onClick={onAdd}
            disabled={!item.available}
          >
            {item.available ? <><Plus className="w-3 h-3" /></> : "—"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function ItemCardCompact({
  item, branding, onAdd, bodyColor, mutedColor, borderColor, fontFamily, currencySymbol,
}: any) {
  const price = item.discountedPrice != null ? item.discountedPrice : item.basePrice;
  return (
    <div
      className="flex items-center gap-2 py-2 cursor-pointer hover:opacity-80"
      style={{ borderColor }}
      onClick={onAdd}
    >
      <VegMark isVeg={item.isVeg} shape={branding.imageShape} />
      <div className="flex-1 min-w-0">
        <span className="text-sm font-medium" style={{ color: bodyColor, fontFamily }}>{item.name}</span>
        {item.spiceLevel > 0 && (
          <span className="ml-1 inline-flex items-center text-orange-600">
            {Array.from({ length: item.spiceLevel }).map((_, i) => <Flame key={i} className="w-2.5 h-2.5" />)}
          </span>
        )}
      </div>
      <span className="text-xs" style={{ color: mutedColor, fontFamily }}>
        {currencySymbol}{price.toFixed(2)}
      </span>
      <Plus className="w-3.5 h-3.5" style={{ color: branding.secondaryColor || "#64748B" }} />
    </div>
  );
}

function ItemConfigurator({
  item, state, setState, currencySymbol, onClose, onConfirm,
}: any) {
  const variants = item.variants || [];
  const addons = item.addons || [];
  const selectedVariant = state.variantIndex != null ? variants[state.variantIndex] : null;
  const unitPrice = selectedVariant ? selectedVariant.price : (item.discountedPrice != null ? item.discountedPrice : item.basePrice);
  const addonTotal = state.addonIndexes.reduce((s: number, i: number) => s + (addons[i]?.price || 0), 0);
  const total = unitPrice + addonTotal;

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{item.name}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          {item.description && <p className="text-sm text-stone-600">{item.description}</p>}

          {variants.length > 0 && (
            <div className="space-y-2">
              <Label className="text-xs uppercase">Choose size</Label>
              <div className="space-y-1.5">
                {variants.map((v: any, i: number) => (
                  <label
                    key={i}
                    className={`flex items-center justify-between p-2.5 rounded-md border cursor-pointer ${
                      state.variantIndex === i ? "border-stone-900 bg-stone-50" : "border-stone-200"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        checked={state.variantIndex === i}
                        onChange={() => setState({ ...state, variantIndex: i })}
                      />
                      <span className="text-sm">{v.name}</span>
                    </div>
                    <span className="text-sm font-medium">₹{v.price.toFixed(2)}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {addons.length > 0 && (
            <div className="space-y-2">
              <Label className="text-xs uppercase">Add-ons</Label>
              <div className="space-y-1.5">
                {addons.map((a: any, i: number) => {
                  const checked = state.addonIndexes.includes(i);
                  return (
                    <label
                      key={i}
                      className={`flex items-center justify-between p-2.5 rounded-md border cursor-pointer ${
                        checked ? "border-stone-900 bg-stone-50" : "border-stone-200"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            const next = checked
                              ? state.addonIndexes.filter((x: number) => x !== i)
                              : [...state.addonIndexes, i];
                            setState({ ...state, addonIndexes: next });
                          }}
                        />
                        <span className="text-sm">{a.name}</span>
                      </div>
                      <span className="text-sm font-medium">+₹{a.price.toFixed(2)}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label className="text-xs uppercase">Special instructions (optional)</Label>
            <Textarea
              rows={2}
              placeholder="e.g. less spicy, no onion"
              value={state.instructions}
              onChange={(e) => setState({ ...state, instructions: e.target.value })}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={onConfirm} className="flex-1">
            Add · ₹{total.toFixed(2)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
