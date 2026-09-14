import { headers } from "next/headers";
import QRCode from "qrcode";

export default async function QrPage() {
  const h = await headers();
  const host = h.get("host") ?? "localhost:3000";
  const protocol = host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https";
  const url = `${protocol}://${host}/checkin`;

  const dataUrl = await QRCode.toDataURL(url, {
    width: 480,
    margin: 2,
    color: { dark: "#3a332c", light: "#ffffff" },
  });

  return (
    <main className="flex-1 flex flex-col items-center justify-center px-6 py-12 gap-6 text-center">
      <h1 className="text-3xl font-black text-(--color-primary-dark)">
        よりそい 体調入力QRコード
      </h1>
      <p className="text-(--color-text-soft)">
        このQRコードを事業所内に掲示してください。毎日同じものを使用できます。
      </p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={dataUrl}
        alt="体調入力ページへのQRコード"
        className="rounded-3xl border-4 border-(--color-border) bg-white p-4"
        width={320}
        height={320}
      />
      <p className="text-(--color-text-soft) text-sm break-all">{url}</p>
    </main>
  );
}
