import { redirect } from "next/navigation";

import { SpendingArchive } from "@/app/spending/spending-archive";
import { hasLogseqSession } from "@/lib/logseq-server";
import { loadSpendingMonths } from "@/lib/spending";

export const dynamic = "force-dynamic";

const MONTH_ID = /^\d{4}-\d{2}$/;

export default async function SpendingPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string | string[] }>;
}) {
  const params = await searchParams;
  const requested = Array.isArray(params.month) ? params.month[0] : params.month;
  const returnTo =
    requested && MONTH_ID.test(requested)
      ? `/spending?month=${requested}`
      : "/spending";

  if (!(await hasLogseqSession())) {
    redirect(`/logseq-login?returnTo=${encodeURIComponent(returnTo)}`);
  }

  const months = loadSpendingMonths();
  const initialId = months.some((month) => month.id === requested)
    ? requested!
    : (months[0]?.id ?? "");

  return <SpendingArchive months={months} initialId={initialId} />;
}
