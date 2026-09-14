"use server";

import { redirect } from "next/navigation";
import { destroyStaffSession } from "@/lib/auth";

export async function logoutAction() {
  await destroyStaffSession();
  redirect("/staff/login");
}
