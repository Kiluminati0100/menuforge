export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { setSessionCookie } from "@/lib/auth";
import { generateOtpCode, sendEmail, buildVerificationEmail } from "@/lib/email";
import { verifyAntiSpam } from "@/lib/anti-spam";
import { z } from "zod";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  antiSpam: z.any().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    const { email, password, antiSpam } = parsed.data;
    if (!verifyAntiSpam(antiSpam)) {
      return NextResponse.json({ error: "Please complete the “Not a robot” challenge" }, { status: 400 });
    }
    const user = await db.user.findUnique({ where: { email: email.toLowerCase() } });
    if (!user) return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    if (!user.emailVerified) {
      const otp = generateOtpCode();
      const expiry = new Date(Date.now() + 10 * 60 * 1000);
      await db.user.update({ where: { id: user.id }, data: { otpCode: otp, otpExpiry: expiry } });
      const emailContent = buildVerificationEmail(user.name || "there", otp);
      const emailResult = await sendEmail({ to: user.email, ...emailContent });
      return NextResponse.json({ needsVerification: true, email: user.email, otp: emailResult.sent ? undefined : otp, message: emailResult.sent ? "A 6-digit verification code has been sent to your email." : "Verification code generated (dev mode — displayed on screen)." });
    }
    await setSessionCookie({ userId: user.id, email: user.email });
    return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email, emailVerified: user.emailVerified } });
  } catch (e) { return NextResponse.json({ error: "Login failed", details: String(e) }, { status: 500 }); }
}