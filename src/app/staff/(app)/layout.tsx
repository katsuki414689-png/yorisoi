import Link from "next/link";
import { getCurrentStaff } from "@/lib/auth";
import { logoutAction } from "./actions";

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const staff = await getCurrentStaff();

  return (
    <div className="flex-1 flex flex-col">
      <header className="bg-white border-b border-(--color-border) sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <Link href="/staff/dashboard" className="text-xl font-black text-(--color-primary-dark)">
            よりそい 職員画面
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            <Link href="/staff/dashboard" className="font-bold hover:text-(--color-primary)">
              今日の一覧
            </Link>
            <Link href="/staff/clients" className="font-bold hover:text-(--color-primary)">
              利用者管理
            </Link>
            {staff && <span className="text-(--color-text-soft)">{staff.name} さん</span>}
            <form action={logoutAction}>
              <button type="submit" className="font-bold text-(--color-text-soft) hover:text-(--color-alert-red)">
                ログアウト
              </button>
            </form>
          </nav>
        </div>
      </header>
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-6">{children}</main>
    </div>
  );
}
