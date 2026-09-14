import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { AddClientForm } from "./AddClientForm";
import { setClientActiveAction } from "./actions";

export default async function ClientsPage() {
  const clients = await prisma.client.findMany({
    orderBy: [{ isActive: "desc" }, { sortOrder: "asc" }, { name: "asc" }],
  });

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-black mb-6">利用者管理</h1>

      <div className="rounded-2xl border-2 border-(--color-border) bg-white p-5 mb-8">
        <h2 className="text-lg font-bold mb-3">利用者を追加</h2>
        <AddClientForm />
      </div>

      <div className="flex flex-col gap-2">
        {clients.map((c) => (
          <div
            key={c.id}
            className={`flex items-center justify-between rounded-2xl border-2 p-4 ${
              c.isActive
                ? "border-(--color-border) bg-white"
                : "border-(--color-border) bg-(--color-alert-gray-bg) opacity-70"
            }`}
          >
            <div className="flex items-center gap-3">
              <span className="text-lg font-bold">{c.name}</span>
              {!c.isActive && (
                <span className="text-xs font-bold text-(--color-alert-gray)">停止中</span>
              )}
            </div>
            <div className="flex items-center gap-4">
              <Link
                href={`/staff/clients/${c.id}/history`}
                className="text-sm font-bold text-(--color-primary-dark) underline"
              >
                過去の記録
              </Link>
              <form action={setClientActiveAction}>
                <input type="hidden" name="id" value={c.id} />
                <input type="hidden" name="isActive" value={(!c.isActive).toString()} />
                <button
                  type="submit"
                  className="text-sm font-bold text-(--color-text-soft) underline"
                >
                  {c.isActive ? "利用停止にする" : "再開する"}
                </button>
              </form>
            </div>
          </div>
        ))}
        {clients.length === 0 && (
          <p className="text-center text-(--color-text-soft) py-8">
            まだ利用者が登録されていません。
          </p>
        )}
      </div>
    </div>
  );
}
