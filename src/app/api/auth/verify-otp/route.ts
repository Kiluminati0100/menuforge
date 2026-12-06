export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { setSessionCookie } from "@/lib/auth";
import { z } from "zod";

const schema = z.object({ email: z.string().email(), code: z.string().length(6) });

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Email and 6-digit code are required" }, { status: 400 });
    const { email, code } = parsed.data;
    const user = await db.user.findUnique({ where: { email: email.toLowerCase() } });
    if (!user) return NextResponse.json({ error: "No account found with this email" }, { status: 404 });
    if (user.emailVerified) { await setSessionCookie({ userId: user.id, email: user.email }); return NextResponse.json({ ok: true, alreadyVerified: true, user: { id: user.id, name: user.name, email: user.email, emailVerified: user.emailVerified } }); }
    if (!user.otpCode || !user.otpExpiry) return NextResponse.json({ error: "No verification code was issued. Please request a new one." }, { status: 400 });
    if (new Date() > user.otpExpiry) return NextResponse.json({ error: "Verification code has expired. Please request a new one." }, { status: 400 });
    if (user.otpCode !== code) return NextResponse.json({ error: "Invalid verification code" }, { status: 400 });
    await db.user.update({ where: { id: user.id }, data: { emailVerified: new Date(), otpCode: null, otpExpiry: null } });
    await setSessionCookie({ userId: user.id, email: user.email });
    return NextResponse.json({ ok: true, user: { id: user.id, name: user.name, email: user.email, emailVerified: new Date().toISOString() } });
  } catch (e) { return NextResponse.json({ error: "Verification failed", details: String(e) }, { status: 500 }); }
}