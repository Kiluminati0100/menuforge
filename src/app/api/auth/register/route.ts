export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { generateOtpCode, sendEmail, buildVerificationEmail } from "@/lib/email";
import { verifyAntiSpam } from "@/lib/anti-spam";
import { z } from "zod";

const schema = z.object({
  name: z.string().min(1).max(80),
  email: z.string().email(),
  password: z.string().min(6).max(80),
  antiSpam: z.any().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
    const { name, email, password, antiSpam } = parsed.data;
    if (!verifyAntiSpam(antiSpam)) {
      return NextResponse.json({ error: "Please complete the “Not a robot” challenge" }, { status: 400 });
    }
    const existing = await db.user.findUnique({ where: { email: email.toLowerCase() } });
    if (existing) {
      if (!existing.emailVerified) {
        const otp = generateOtpCode();
        const expiry = new Date(Date.now() + 10 * 60 * 1000);
        await db.user.update({ where: { id: existing.id }, data: { otpCode: otp, otpExpiry: expiry, name, passwordHash: await bcrypt.hash(password, 10) } });
        const emailContent = buildVerificationEmail(name, otp);
        const result = await sendEmail({ to: email, ...emailContent });
        return NextResponse.json({ needsVerification: true, email, otp: result.sent ? undefined : otp, message: result.sent ? "A 6-digit verification code has been sent to your email." : "Verification code generated (dev mode — displayed on screen)." });
      }
      return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const otp = generateOtpCode();
    const expiry = new Date(Date.now() + 10 * 60 * 1000);
    const user = await db.user.create({ data: { name, email: email.toLowerCase(), passwordHash, otpCode: otp, otpExpiry: expiry } });
    const emailContent = buildVerificationEmail(user.name || "there", otp);
    const emailResult = await sendEmail({ to: user.email, ...emailContent });
    return NextResponse.json({ needsVerification: true, email: user.email, otp: emailResult.sent ? undefined : otp, message: emailResult.sent ? "A 6-digit verification code has been sent to your email." : "Verification code generated (dev mode — displayed on screen)." });
  } catch (e: any) {
    console.error("Registration error:", e?.message || String(e));
    return NextResponse.json({ error: "Registration failed", details: e?.message || String(e) }, { status: 500 });
  }
}
