import { LinkButton } from "@/components/Button";

export default function TopPage() {
  return (
    <main className="flex-1 flex flex-col items-center justify-center px-6 py-12 gap-10">
      <div className="text-center">
        <h1 className="text-5xl font-black text-(--color-primary-dark) tracking-wide">
          よりそい
        </h1>
        <p className="mt-4 text-(--color-text-soft) text-lg">
          利用者体調管理ツール
        </p>
      </div>

      <div className="w-full max-w-sm flex flex-col gap-5">
        <LinkButton href="/checkin" className="py-6 text-2xl">
          きょうの体調を入力する
        </LinkButton>
        <LinkButton href="/staff/login" variant="secondary" className="py-6 text-xl">
          職員ログイン
        </LinkButton>
      </div>

      <a href="/qr" className="text-(--color-text-soft) underline text-sm mt-4">
        掲示用QRコードを表示
      </a>
    </main>
  );
}
