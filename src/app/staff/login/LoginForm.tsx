"use client";

import { useActionState } from "react";
import { loginAction, type LoginState } from "./actions";

const initialState: LoginState = {};

export function LoginForm({ from }: { from?: string }) {
  const [state, formAction, isPending] = useActionState(loginAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="from" value={from ?? "/staff/dashboard"} />
      <div>
        <label className="block text-sm font-bold text-(--color-text-soft) mb-1">
          職員ID
        </label>
        <input
          name="loginId"
          type="text"
          autoComplete="username"
          required
          className="w-full rounded-2xl border-2 border-(--color-border) bg-white px-4 py-3 text-lg"
        />
      </div>
      <div>
        <label className="block text-sm font-bold text-(--color-text-soft) mb-1">
          パスワード
        </label>
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="w-full rounded-2xl border-2 border-(--color-border) bg-white px-4 py-3 text-lg"
        />
      </div>
      {state.error && (
        <p className="text-(--color-alert-red) font-bold text-center">{state.error}</p>
      )}
      <button
        type="submit"
        disabled={isPending}
        className="mt-2 rounded-2xl bg-(--color-primary) text-white px-6 py-4 text-lg font-bold disabled:opacity-50"
      >
        {isPending ? "ログイン中..." : "ログイン"}
      </button>
    </form>
  );
}
