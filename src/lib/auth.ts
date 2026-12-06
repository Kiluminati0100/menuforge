import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { db } from "./db";

const SESSION_COOKIE = "mf_session";
const SESSION_SECRET =
  process.env.SESSION_SECRET || "menuforge-dev-secret-change-in-production-please";

export interface SessionPayload {
  userId: string;
  email: string;
}

export function signToken(payload: SessionPayload): string {
  return jwt.sign(payload, SESSION_SECRET, { expiresIn: "30d" });
}

export function verifyToken(token: string): SessionPayload | null {
  try {
    return jwt.verify(token, SESSION_SECRET) as SessionPayload;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function setSessionCookie(payload: SessionPayload) {
  const store = await cookies();
  store.set(SESSION_COOKIE, signToken(payload), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function getCurrentUser() {
  const session = await getSession();
  if (!session) return null;
  const user = await db.user.findUnique({ where: { id: session.userId } });
  if (!user) return null;
  return {
    id: user.id as string,
    email: user.email as string,
    name: user.name as string | null,
    emailVerified: user.emailVerified as string | null,
  };
}

export async function getOwnedRestaurant(restaurantId: string) {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHORIZED");
  const restaurant = await db.restaurant.findUnique({ where: { id: restaurantId } });
  if (!restaurant || restaurant.ownerId !== user.id) throw new Error("FORBIDDEN");
  return restaurant;
}

export async function getOwnedRestaurantBySlug(slug: string) {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHORIZED");
  const restaurant = await db.restaurant.findUnique({ where: { slug } });
  if (!restaurant || restaurant.ownerId !== user.id) throw new Error("FORBIDDEN");
  return restaurant;
}