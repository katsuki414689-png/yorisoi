"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/auth";
import { ResponseStatus } from "@/generated/prisma/enums";

export type UpdateResponseState = { error?: string; success?: boolean };

export async function updateResponseAction(
  _prevState: UpdateResponseState,
  formData: FormData
): Promise<UpdateResponseState> {
  const staff = await requireStaff();

  const recordId = String(formData.get("recordId") ?? "");
  const status = String(formData.get("status") ?? "");
  const responseNote = String(formData.get("responseNote") ?? "").trim();

  if (!recordId || !Object.values(ResponseStatus).includes(status as never)) {
    return { error: "入力内容を確認してください" };
  }

  await prisma.dailyRecord.update({
    where: { id: recordId },
    data: {
      status: status as ResponseStatus,
      responseNote: responseNote || null,
      respondedById: staff.id,
      respondedAt: new Date(),
    },
  });

  revalidatePath(`/staff/records/${recordId}`);
  revalidatePath("/staff/dashboard");

  return { success: true };
}
