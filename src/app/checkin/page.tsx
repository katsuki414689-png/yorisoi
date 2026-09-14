import { prisma } from "@/lib/prisma";
import { CheckinWizard } from "./CheckinWizard";

export const dynamic = "force-dynamic";

export default async function CheckinPage() {
  const clients = await prisma.client.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true },
  });

  return (
    <main className="flex-1 flex flex-col px-4 py-6 max-w-lg mx-auto w-full">
      <CheckinWizard clients={clients} />
    </main>
  );
}
