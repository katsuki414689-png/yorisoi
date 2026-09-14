"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/auth";

export type AddClientState = { error?: string };

export async function addClientAction(
  _prevState: AddClientState,
  formData: FormData
): Promise<AddClientState> {
  await requireStaff();

  const name = String(formData.get("name") ?? "").trim();
  if (!name) {
    return { error: "名前を入力してください" };
  }

  const count = await prisma.client.count();
  await prisma.client.create({ data: { name, sortOrder: count } });

  revalidatePath("/staff/clients");
  revalidatePath("/checkin");
  return {};
}

export async function setClientActiveAction(formData: FormData) {
  await requireStaff();
  const id = String(formData.get("id") ?? "");
  const isActive = formData.get("isActive") === "true";
  if (!id) return;

  await prisma.client.update({ where: { id }, data: { isActive } });
  revalidatePath("/staff/clients");
  revalidatePath("/checkin");
}
