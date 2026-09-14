"use client";

import { useActionState, useEffect, useRef } from "react";
import { addClientAction, type AddClientState } from "./actions";

const initialState: AddClientState = {};

export function AddClientForm() {
  const [state, formAction, isPending] = useActionState(addClientAction, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!state.error && !isPending) {
      formRef.current?.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPending]);

  return (
    <form ref={formRef} action={formAction} className="flex gap-3">
      <input
        name="name"
        type="text"
        required
        placeholder="利用者名"
        className="flex-1 rounded-2xl border-2 border-(--color-border) bg-white px-4 py-3 text-lg"
      />
      <button
        type="submit"
        disabled={isPending}
        className="rounded-2xl bg-(--color-primary) text-white px-6 py-3 font-bold disabled:opacity-50"
      >
        追加
      </button>
      {state.error && <p className="text-(--color-alert-red) text-sm self-center">{state.error}</p>}
    </form>
  );
}
