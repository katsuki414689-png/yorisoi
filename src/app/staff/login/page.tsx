import { LoginForm } from "./LoginForm";

export default async function StaffLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string }>;
}) {
  const { from } = await searchParams;

  return (
    <main className="flex-1 flex flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm">
        <h1 className="text-3xl font-black text-(--color-primary-dark) text-center mb-2">
          よりそい
        </h1>
        <p className="text-center text-(--color-text-soft) mb-8">職員ログイン</p>
        <LoginForm from={from} />
      </div>
    </main>
  );
}
