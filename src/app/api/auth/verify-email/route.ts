export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

/**
 * GET /api/auth/verify-email?token=<token>
 * Marks the user's email as verified and clears the token.
 */
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  if (!token) {
    return NextResponse.json({ error: "Missing token" }, { status: 400 });
  }
  const user = await db.user.findFirst({ where: { verificationToken: token } });
  if (!user) {
    return NextResponse.json(
      { error: "Invalid or expired verification token" },
      { status: 400 }
    );
  }
  await db.user.update({
    where: { id: user.id },
    data: { emailVerified: new Date(), verificationToken: null },
  });
  return NextResponse.json({
    ok: true,
    message: "Email verified successfully",
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      emailVerified: new Date().toISOString(),
    },
  });
}
