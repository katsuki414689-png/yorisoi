"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createStaffSession, verifyPassword } from "@/lib/auth";

export type LoginState = { error?: string };

export async function loginAction(
  _prevState: LoginState,
  formData: FormData
): Promise<LoginState> {
  const loginId = String(formData.get("loginId") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const from = String(formData.get("from") ?? "/staff/dashboard");

  if (!loginId || !password) {
    return { error: "IDとパスワードを入力してください" };
  }

  const staff = await prisma.staff.findUnique({ where: { loginId } });
  if (!staff) {
    return { error: "IDまたはパスワードが正しくありません" };
  }

  const valid = await verifyPassword(password, staff.passwordHash);
  if (!valid) {
    return { error: "IDまたはパスワードが正しくありません" };
  }

  await createStaffSession(staff.id);
  redirect(from.startsWith("/staff") ? from : "/staff/dashboard");
}
