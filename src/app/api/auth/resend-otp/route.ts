export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { generateOtpCode, sendEmail, buildVerificationEmail } from "@/lib/email";
import { z } from "zod";

const schema = z.object({ email: z.string().email() });

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Valid email is required" }, { status: 400 });
    const { email } = parsed.data;
    const user = await db.user.findUnique({ where: { email: email.toLowerCase() } });
    if (!user) return NextResponse.json({ ok: true, message: "If an account exists, a new code has been sent." });
    if (user.emailVerified) return NextResponse.json({ ok: true, alreadyVerified: true });
    const otp = generateOtpCode();
    const expiry = new Date(Date.now() + 10 * 60 * 1000);
    await db.user.update({ where: { id: user.id }, data: { otpCode: otp, otpExpiry: expiry } });
    const emailContent = buildVerificationEmail(user.name || "there", otp);
    const emailResult = await sendEmail({ to: user.email, ...emailContent });
    return NextResponse.json({ ok: true, email: user.email, otp: emailResult.sent ? undefined : otp, message: emailResult.sent ? "A new verification code has been sent to your email." : "New code generated (dev mode — displayed on screen)." });
  } catch (e) { return NextResponse.json({ error: "Failed to resend code", details: String(e) }, { status: 500 }); }
}