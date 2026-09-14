import "server-only";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

export const SESSION_COOKIE = "yorisoi_staff_session";
const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8時間

function getSecretKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error("AUTH_SECRET が設定されていません(.envを確認してください)");
  }
  return new TextEncoder().encode(secret);
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export async function createStaffSession(staffId: string) {
  const token = await new SignJWT({ staffId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(getSecretKey());

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function destroyStaffSession() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function getSessionStaffId(): Promise<string | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return typeof payload.staffId === "string" ? payload.staffId : null;
  } catch {
    return null;
  }
}

export async function getCurrentStaff() {
  const staffId = await getSessionStaffId();
  if (!staffId) return null;
  return prisma.staff.findUnique({ where: { id: staffId } });
}

export async function requireStaff() {
  const staff = await getCurrentStaff();
  if (!staff) {
    throw new Error("認証が必要です");
  }
  return staff;
}
