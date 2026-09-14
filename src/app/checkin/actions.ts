"use server";

import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { calcAlertLevel } from "@/lib/alert";
import { jstStartOfDay } from "@/lib/date";
import {
  BreakfastStatus,
  ConditionLevel,
  MedicationStatus,
  MoodLevel,
} from "@/generated/prisma/enums";

const submitSchema = z.object({
  clientId: z.string().min(1),
  temperature: z.number().min(30).max(43).optional().nullable(),
  sleepHours: z.number().min(0).max(24).optional().nullable(),
  breakfast: z.enum(BreakfastStatus),
  medication: z.enum(MedicationStatus),
  condition: z.enum(ConditionLevel),
  mood: z.enum(MoodLevel),
  hasConsultation: z.boolean(),
  consultationText: z.string().max(1000).optional().nullable(),
});

export type SubmitDailyRecordInput = z.infer<typeof submitSchema>;

export async function submitDailyRecord(
  input: SubmitDailyRecordInput
): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = submitSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "入力内容を確認してください" };
  }
  const data = parsed.data;

  const client = await prisma.client.findUnique({ where: { id: data.clientId } });
  if (!client || !client.isActive) {
    return { ok: false, error: "利用者が見つかりません" };
  }

  const alertLevel = calcAlertLevel({
    condition: data.condition,
    mood: data.mood,
    hasConsultation: data.hasConsultation,
  });

  const recordDate = jstStartOfDay();
  const now = new Date();

  await prisma.dailyRecord.upsert({
    where: {
      clientId_recordDate: {
        clientId: data.clientId,
        recordDate,
      },
    },
    create: {
      clientId: data.clientId,
      recordDate,
      recordedAt: now,
      temperature: data.temperature ?? null,
      sleepHours: data.sleepHours ?? null,
      breakfast: data.breakfast,
      medication: data.medication,
      condition: data.condition,
      mood: data.mood,
      hasConsultation: data.hasConsultation,
      consultationText: data.hasConsultation ? data.consultationText ?? null : null,
      alertLevel,
    },
    update: {
      recordedAt: now,
      temperature: data.temperature ?? null,
      sleepHours: data.sleepHours ?? null,
      breakfast: data.breakfast,
      medication: data.medication,
      condition: data.condition,
      mood: data.mood,
      hasConsultation: data.hasConsultation,
      consultationText: data.hasConsultation ? data.consultationText ?? null : null,
      alertLevel,
      // 再送信された場合は職員の対応状況をリセットして再確認を促す
      status: "UNCONFIRMED",
      responseNote: null,
      respondedById: null,
      respondedAt: null,
    },
  });

  return { ok: true };
}
