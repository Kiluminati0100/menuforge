import Decimal from "decimal.js";

Decimal.set({ precision: 20, rounding: Decimal.ROUND_HALF_UP });

export interface TaxComponent {
  id: string;
  name: string;
  rate: string;
  type: "PERCENT" | "FLAT";
  applyOn: "TAXABLE" | "POST_TAX";
  enabled: boolean;
}

export interface TaxConfig {
  gstRate: string;
  gstInclusive: boolean;
  cgst: string;
  sgst: string;
  igst: string;
  useIgst: boolean;
  serviceCharge: string;
  serviceChargeFlat: string;
  packagingCharge: string;
  deliveryCharge: string;
  rounding: "NONE" | "UP" | "DOWN" | "NEAREST";
  roundingTo: string;
  customTaxes: TaxComponent[];
}

export const DEFAULT_TAX_CONFIG: TaxConfig = {
  gstRate: "5", gstInclusive: false, cgst: "2.5", sgst: "2.5", igst: "5",
  useIgst: false, serviceCharge: "0", serviceChargeFlat: "0",
  packagingCharge: "0", deliveryCharge: "0", rounding: "NONE", roundingTo: "0.05", customTaxes: [],
};

export interface OrderLineInput { name: string; qty: number; unitPrice: string | number; addons: { name: string; price: string | number }[]; }
export interface BillLine { name: string; qty: number; unitPrice: string; addonTotal: string; lineTotal: string; addons: { name: string; price: string }[]; }
export interface CustomTaxLine { id: string; name: string; amount: string; }
export interface BillResult {
  lines: BillLine[]; subtotal: string; discount: string; taxableAmount: string;
  cgst: string; sgst: string; igst: string; customTaxes: CustomTaxLine[];
  serviceCharge: string; packagingCharge: string; deliveryCharge: string;
  roundOff: string; total: string; itemCount: number;
}
export interface DiscountInput { type: "PERCENT" | "FLAT"; value: string; }

function d(v: string | number | Decimal): Decimal {
  if (v instanceof Decimal) return v;
  return new Decimal(typeof v === "number" ? String(v) : v);
}

function applyRounding(amount: Decimal, cfg: TaxConfig): { rounded: Decimal; roundOff: Decimal } {
  if (cfg.rounding === "NONE") return { rounded: amount, roundOff: new Decimal(0) };
  const step = d(cfg.roundingTo || "0.05");
  if (step.lte(0)) return { rounded: amount, roundOff: new Decimal(0) };
  let rounded: Decimal;
  if (cfg.rounding === "UP") rounded = amount.div(step).ceil().mul(step);
  else if (cfg.rounding === "DOWN") rounded = amount.div(step).floor().mul(step);
  else rounded = amount.div(step).round().mul(step);
  return { rounded, roundOff: rounded.minus(amount) };
}

export function computeBill(lines: OrderLineInput[], cfg: TaxConfig, discount: DiscountInput = { type: "PERCENT", value: "0" }, orderType: "DINE_IN" | "TAKEAWAY" | "DELIVERY" = "DINE_IN"): BillResult {
  const billLines: BillLine[] = lines.map((l) => {
    const unit = d(l.unitPrice);
    const addonTotal = l.addons.reduce((sum, a) => sum.plus(d(a.price)), new Decimal(0));
    const lineTotal = unit.plus(addonTotal).mul(l.qty);
    return { name: l.name, qty: l.qty, unitPrice: unit.toFixed(2), addonTotal: addonTotal.toFixed(2), lineTotal: lineTotal.toFixed(2), addons: l.addons.map((a) => ({ name: a.name, price: d(a.price).toFixed(2) })) };
  });
  const subtotal = billLines.reduce((sum, l) => sum.plus(d(l.lineTotal)), new Decimal(0));
  let discountAmt = new Decimal(0);
  if (discount.type === "PERCENT") discountAmt = subtotal.mul(d(discount.value)).div(100);
  else discountAmt = d(discount.value);
  if (discountAmt.gt(subtotal)) discountAmt = subtotal;
  const taxableAmount = subtotal.minus(discountAmt);
  let cgst = new Decimal(0), sgst = new Decimal(0), igst = new Decimal(0);
  const gstRate = d(cfg.gstRate || "0");
  if (gstRate.gt(0)) {
    if (cfg.gstInclusive) {
      const tax = taxableAmount.minus(taxableAmount.div(new Decimal(1).plus(gstRate.div(100))));
      if (cfg.useIgst) igst = tax; else { cgst = tax.div(2); sgst = tax.div(2); }
    } else {
      const tax = taxableAmount.mul(gstRate).div(100);
      if (cfg.useIgst) igst = tax; else { cgst = taxableAmount.mul(d(cfg.cgst || "0")).div(100); sgst = taxableAmount.mul(d(cfg.sgst || "0")).div(100); }
    }
  }
  let service = new Decimal(0);
  if (d(cfg.serviceCharge || "0").gt(0)) service = taxableAmount.mul(d(cfg.serviceCharge)).div(100);
  service = service.plus(d(cfg.serviceChargeFlat || "0"));
  const packaging = d(cfg.packagingCharge || "0");
  const delivery = orderType === "DELIVERY" ? d(cfg.deliveryCharge || "0") : new Decimal(0);
  const customTaxLines: CustomTaxLine[] = [];
  let cumulativeTaxBase = taxableAmount.plus(cgst).plus(sgst).plus(igst);
  for (const ct of cfg.customTaxes || []) {
    if (!ct.enabled) continue;
    const rate = d(ct.rate || "0");
    if (rate.lte(0)) continue;
    let amount: Decimal;
    if (ct.type === "FLAT") amount = rate;
    else { const base = ct.applyOn === "POST_TAX" ? cumulativeTaxBase : taxableAmount; amount = base.mul(rate).div(100); }
    customTaxLines.push({ id: ct.id, name: ct.name, amount: amount.toFixed(2) });
    if (ct.applyOn === "POST_TAX") cumulativeTaxBase = cumulativeTaxBase.plus(amount);
  }
  const customTaxesTotal = customTaxLines.reduce((sum, t) => sum.plus(d(t.amount)), new Decimal(0));
  const beforeRound = taxableAmount.plus(cgst).plus(sgst).plus(igst).plus(customTaxesTotal).plus(service).plus(packaging).plus(delivery);
  const { rounded, roundOff } = applyRounding(beforeRound, cfg);
  return { lines: billLines, subtotal: subtotal.toFixed(2), discount: discountAmt.toFixed(2), taxableAmount: taxableAmount.toFixed(2), cgst: cgst.toFixed(2), sgst: sgst.toFixed(2), igst: igst.toFixed(2), customTaxes: customTaxLines, serviceCharge: service.toFixed(2), packagingCharge: packaging.toFixed(2), deliveryCharge: delivery.toFixed(2), roundOff: roundOff.toFixed(2), total: rounded.toFixed(2), itemCount: lines.reduce((s, l) => s + l.qty, 0) };
}

export function buildWhatsAppMessage(opts: {
  restaurantName: string; restaurantAddress?: string; restaurantPhone?: string; restaurantEmail?: string;
  orderNumber: string; orderType: string; tableLabel?: string; bill: BillResult;
  customerName?: string; customerPhone?: string; address?: string; instructions?: string; currencySymbol: string;
}): string {
  const { restaurantName, restaurantAddress, restaurantPhone, restaurantEmail, orderNumber, orderType, tableLabel, bill, customerName, customerPhone, address, instructions, currencySymbol } = opts;
  const lines: string[] = [];
  lines.push("*NEW ORDER — MENUFORGE*");
  lines.push("");
  lines.push(`Restaurant: ${restaurantName}`);
  if (restaurantAddress) lines.push(`Address: ${restaurantAddress}`);
  if (restaurantPhone) lines.push(`Phone: ${restaurantPhone}`);
  if (restaurantEmail) lines.push(`Email: ${restaurantEmail}`);
  lines.push(`Order Number: ${orderNumber}`);
  lines.push(`Order Type: ${orderType}`);
  if (tableLabel) lines.push(`Table: ${tableLabel}`);
  lines.push("");
  lines.push("*ORDER DETAILS*");
  lines.push("");
  bill.lines.forEach((l, i) => {
    lines.push(`${i + 1}. ${l.name}`);
    lines.push(`    Quantity: ${l.qty}`);
    lines.push(`    Unit Price: ${currencySymbol}${l.unitPrice}`);
    if (l.addons.length > 0) l.addons.forEach((a) => lines.push(`    + ${a.name}: ${currencySymbol}${a.price}`));
    lines.push(`    Total: ${currencySymbol}${l.lineTotal}`);
  });
  lines.push("");
  lines.push("*BILL SUMMARY*");
  lines.push(`Subtotal: ${currencySymbol}${bill.subtotal}`);
  if (d(bill.discount).gt(0)) lines.push(`Discount: -${currencySymbol}${bill.discount}`);
  lines.push(`Taxable Amount: ${currencySymbol}${bill.taxableAmount}`);
  if (d(bill.cgst).gt(0)) lines.push(`CGST: ${currencySymbol}${bill.cgst}`);
  if (d(bill.sgst).gt(0)) lines.push(`SGST: ${currencySymbol}${bill.sgst}`);
  if (d(bill.igst).gt(0)) lines.push(`IGST: ${currencySymbol}${bill.igst}`);
  for (const ct of bill.customTaxes || []) { if (d(ct.amount).gt(0)) lines.push(`${ct.name}: ${currencySymbol}${ct.amount}`); }
  if (d(bill.serviceCharge).gt(0)) lines.push(`Service Charge: ${currencySymbol}${bill.serviceCharge}`);
  if (d(bill.packagingCharge).gt(0)) lines.push(`Packaging: ${currencySymbol}${bill.packagingCharge}`);
  if (d(bill.deliveryCharge).gt(0)) lines.push(`Delivery: ${currencySymbol}${bill.deliveryCharge}`);
  if (d(bill.roundOff).abs().gt(0)) lines.push(`Round Off: ${currencySymbol}${bill.roundOff}`);
  lines.push("");
  lines.push(`*FINAL TOTAL: ${currencySymbol}${bill.total}*`);
  lines.push("");
  if (customerName) lines.push(`Customer: ${customerName}`);
  if (customerPhone) lines.push(`Phone: ${customerPhone}`);
  if (address) lines.push(`Address: ${address}`);
  if (instructions) lines.push(`Instructions: ${instructions}`);
  lines.push("");
  lines.push("Please prepare this order.");
  return lines.join("\n");
}

export function formatCurrency(amount: string | number, symbol = "₹"): string {
  return `${symbol}${d(amount).toFixed(2)}`;
}