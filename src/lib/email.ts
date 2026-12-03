import { generateOtpCode } from "./otp";

export interface EmailPayload { to: string; subject: string; text: string; html?: string; templateId?: number; variables?: Record<string, any>; }
export interface EmailResult { sent: boolean; preview?: string; error?: string; messageId?: string; }
export { generateOtpCode };

export function getEmailMode(): "mailjet-api" | "smtp" | "dev" {
  if (process.env.MAILJET_API_KEY && process.env.MAILJET_SECRET_KEY) return "mailjet-api";
  if (process.env.SMTP_HOST) return "smtp";
  return "dev";
}

export async function sendEmail(payload: EmailPayload): Promise<EmailResult> {
  const mode = getEmailMode();
  if (mode === "dev") {
    console.log("\n========== EMAIL (DEV MODE) ==========\n" + `To: ${payload.to}\nSubject: ${payload.subject}\n---\n${payload.text}\n=======================================\n`);
    return { sent: false, preview: payload.text };
  }
  const fromEmail = process.env.MAILJET_FROM_EMAIL || "noreply@menuforge.app";
  const fromName = process.env.MAILJET_FROM_NAME || "MENUFORGE";
  try {
    if (mode === "mailjet-api") return await sendViaMailjetApi(payload, fromEmail, fromName);
    else return await sendViaSmtp(payload, fromEmail, fromName);
  } catch (e: any) { console.error("Email send failed:", e.message); return { sent: false, error: e.message, preview: payload.text }; }
}

async function sendViaMailjetApi(payload: EmailPayload, fromEmail: string, fromName: string): Promise<EmailResult> {
  const Mailjet = (await import("node-mailjet")).default || (await import("node-mailjet"));
  const mailjet = Mailjet.apiConnect(process.env.MAILJET_API_KEY!, process.env.MAILJET_SECRET_KEY!);
  const message: any = { From: { Email: fromEmail, Name: fromName }, To: [{ Email: payload.to }], Subject: payload.subject };
  if (payload.templateId) { message.TemplateID = payload.templateId; message.TemplateLanguage = true; if (payload.variables) message.Variables = payload.variables; }
  else { message.TextPart = payload.text; if (payload.html) message.HTMLPart = payload.html; }
  const result = await mailjet.post("send", { version: "v3.1" }).request({ Messages: [message] });
  const body = result.body as any;
  const msg = body?.Messages?.[0];
  if (msg?.Status === "success") return { sent: true, messageId: msg.MessageID || msg.MessageUUID };
  return { sent: false, error: msg?.Errors?.[0]?.ErrorMessage || "Mailjet send failed" };
}

async function sendViaSmtp(payload: EmailPayload, fromEmail: string, fromName: string): Promise<EmailResult> {
  const nodemailer = await import("nodemailer");
  const transporter = nodemailer.createTransport({ host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT) || 587, secure: process.env.SMTP_SECURE === "true", auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } });
  const info = await transporter.sendMail({ from: `"${fromName}" <${fromEmail}>`, to: payload.to, subject: payload.subject, text: payload.text, html: payload.html });
  return { sent: true, messageId: info.messageId };
}

export function buildVerificationEmail(name: string, code: string): { subject: string; text: string; html: string; templateId?: number; variables?: Record<string, any> } {
  const subject = `Your MENUFORGE verification code: ${code}`;
  const text = `Hi ${name},\n\nWelcome to MENUFORGE! Here is your email verification code:\n\n    ${code}\n\nThis code expires in 10 minutes. Enter it in the app to activate your account.\n\nIf you didn't create an account, you can safely ignore this email.\n\n— MENUFORGE Team`;
  const html = `<div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;"><h2 style="color: #1c1917;">Welcome to MENUFORGE</h2><p>Hi ${name},</p><p>Here is your email verification code:</p><div style="text-align: center; margin: 24px 0;"><span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #1c1917; background: #f5f5f4; padding: 16px 32px; border-radius: 8px; display: inline-block;">${code}</span></div><p style="color: #78716c; font-size: 14px;">This code expires in 10 minutes. Enter it in the app to activate your account.</p></div>`;
  const templateId = process.env.MAILJET_TEMPLATE_ID ? Number(process.env.MAILJET_TEMPLATE_ID) : undefined;
  const variables = templateId ? { code, name } : undefined;
  return { subject, text, html, templateId, variables };
}