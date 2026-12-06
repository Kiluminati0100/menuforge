export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

/**
 * POST /api/auth/resend-verification
 * Generates a new verification token for the current user (if not yet verified)
 * and returns it (dev mode). In production, this is where you would email it.
 */
export async function POST() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.emailVerified) {
    return NextResponse.json({ ok: true, alreadyVerified: true });
  }
  const verificationToken = randomBytes(16).toString("hex");
  await db.user.update({
    where: { id: user.id },
    data: { verificationToken },
  });
  return NextResponse.json({ ok: true, verificationToken });
}
