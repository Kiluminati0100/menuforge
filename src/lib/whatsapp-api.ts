export interface WhatsAppApiResult { sent: boolean; messageId?: string; error?: string; }

export async function sendWhatsAppMessage(token: string, phoneNumberId: string, to: string, text: string): Promise<WhatsAppApiResult> {
  const url = `https://graph.facebook.com/v18.0/${phoneNumberId}/messages`;
  try {
    const res = await fetch(url, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to, type: "text", text: { body: text } }) });
    const data = await res.json();
    if (!res.ok) return { sent: false, error: data?.error?.message || data?.error?.error_data?.details || "WhatsApp API send failed" };
    return { sent: true, messageId: data?.messages?.[0]?.id };
  } catch (e: any) { return { sent: false, error: e.message }; }
}

export async function sendOrderToWhatsApp(restaurant: { whatsappApiEnabled: boolean; whatsappApiToken: string | null; whatsappPhoneNumberId: string | null; whatsapp: string | null }, message: string): Promise<WhatsAppApiResult & { fallbackToClickChat: boolean }> {
  if (!restaurant.whatsappApiEnabled || !restaurant.whatsappApiToken || !restaurant.whatsappPhoneNumberId || !restaurant.whatsapp) return { sent: false, fallbackToClickChat: true, error: "WhatsApp Business API not configured" };
  const result = await sendWhatsAppMessage(restaurant.whatsappApiToken, restaurant.whatsappPhoneNumberId, restaurant.whatsapp, message);
  return { ...result, fallbackToClickChat: !result.sent };
}