import { loadSpendingMonths as loadMonths } from "@/lib/spending.mjs";
import type { SpendingMonth } from "@/lib/spending-types";

export type { SpendingMonth } from "@/lib/spending-types";

export function loadSpendingMonths(dir?: string): SpendingMonth[] {
  return loadMonths(dir) as SpendingMonth[];
}
