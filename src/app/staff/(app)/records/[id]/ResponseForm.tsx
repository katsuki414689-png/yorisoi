"use client";

import { useActionState } from "react";
import { updateResponseAction, type UpdateResponseState } from "./actions";
import { responseStatusOptions } from "@/lib/labels";
import type { ResponseStatus } from "@/generated/prisma/enums";

const initialState: UpdateResponseState = {};

export function ResponseForm({
  recordId,
  currentStatus,
  currentNote,
}: {
  recordId: string;
  currentStatus: ResponseStatus;
  currentNote: string | null;
}) {
  const [state, formAction, isPending] = useActionState(updateResponseAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="recordId" value={recordId} />

      <div>
        <label className="block text-sm font-bold text-(--color-text-soft) mb-2">
          対応状況
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {responseStatusOptions.map((o) => (
            <label
              key={o.value}
              className="flex items-center gap-2 rounded-xl border-2 border-(--color-border) bg-white px-3 py-3 text-sm font-bold has-checked:border-(--color-primary) has-checked:bg-(--color-primary-soft) cursor-pointer"
            >
              <input
                type="radio"
                name="status"
                value={o.value}
                defaultChecked={o.value === currentStatus}
                className="accent-(--color-primary)"
              />
              {o.label}
            </label>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-bold text-(--color-text-soft) mb-2">
          対応メモ(誰が・どう対応したか・その後どうだったか)
        </label>
        <textarea
          name="responseNote"
          defaultValue={currentNote ?? ""}
          rows={5}
          placeholder="例：田中が声かけ。よく眠れていないとのこと。明日また様子を見る。"
          className="w-full rounded-2xl border-2 border-(--color-border) bg-white px-4 py-3 text-base"
        />
      </div>

      {state.error && <p className="text-(--color-alert-red) font-bold">{state.error}</p>}
      {state.success && <p className="text-(--color-alert-green) font-bold">保存しました</p>}

      <button
        type="submit"
        disabled={isPending}
        className="self-start rounded-2xl bg-(--color-primary) text-white px-6 py-3 text-base font-bold disabled:opacity-50"
      >
        {isPending ? "保存中..." : "対応内容を保存"}
      </button>
    </form>
  );
}
