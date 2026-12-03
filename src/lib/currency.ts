export interface Currency { code: string; symbol: string; name: string; decimals: number; }
export const CURRENCIES: Currency[] = [
  { code: "INR", symbol: "₹", name: "Indian Rupee", decimals: 2 },
  { code: "USD", symbol: "$", name: "US Dollar", decimals: 2 },
  { code: "EUR", symbol: "€", name: "Euro", decimals: 2 },
  { code: "GBP", symbol: "£", name: "British Pound", decimals: 2 },
  { code: "AED", symbol: "AED ", name: "UAE Dirham", decimals: 2 },
  { code: "SAR", symbol: "SAR ", name: "Saudi Riyal", decimals: 2 },
  { code: "QAR", symbol: "QAR ", name: "Qatari Riyal", decimals: 2 },
  { code: "OMR", symbol: "OMR ", name: "Omani Rial", decimals: 3 },
  { code: "KWD", symbol: "KWD ", name: "Kuwaiti Dinar", decimals: 3 },
  { code: "BHD", symbol: "BHD ", name: "Bahraini Dinar", decimals: 3 },
  { code: "SGD", symbol: "S$", name: "Singapore Dollar", decimals: 2 },
  { code: "MYR", symbol: "RM", name: "Malaysian Ringgit", decimals: 2 },
  { code: "AUD", symbol: "A$", name: "Australian Dollar", decimals: 2 },
  { code: "CAD", symbol: "C$", name: "Canadian Dollar", decimals: 2 },
  { code: "NZD", symbol: "NZ$", name: "New Zealand Dollar", decimals: 2 },
  { code: "JPY", symbol: "¥", name: "Japanese Yen", decimals: 0 },
  { code: "CNY", symbol: "¥", name: "Chinese Yuan", decimals: 2 },
  { code: "HKD", symbol: "HK$", name: "Hong Kong Dollar", decimals: 2 },
  { code: "THB", symbol: "฿", name: "Thai Baht", decimals: 2 },
  { code: "ZAR", symbol: "R", name: "South African Rand", decimals: 2 },
  { code: "PKR", symbol: "Rs ", name: "Pakistani Rupee", decimals: 2 },
  { code: "BDT", symbol: "৳", name: "Bangladeshi Taka", decimals: 2 },
  { code: "LKR", symbol: "Rs ", name: "Sri Lankan Rupee", decimals: 2 },
  { code: "NPR", symbol: "Rs ", name: "Nepali Rupee", decimals: 2 },
  { code: "NGN", symbol: "₦", name: "Nigerian Naira", decimals: 2 },
  { code: "KES", symbol: "KSh ", name: "Kenyan Shilling", decimals: 2 },
];
const CURRENCY_MAP = new Map(CURRENCIES.map((c) => [c.code, c]));
export function getCurrency(code: string): Currency { return CURRENCY_MAP.get(code) || CURRENCIES[0]; }
export function formatMoney(amount: string | number, currencyCode: string = "INR", symbolOverride?: string): string {
  const cur = getCurrency(currencyCode);
  const symbol = symbolOverride || cur.symbol;
  const n = typeof amount === "number" ? amount : parseFloat(amount);
  if (isNaN(n)) return `${symbol}0.00`;
  return `${symbol}${n.toFixed(cur.decimals)}`;
}