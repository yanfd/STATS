import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import { formatCny, formatShare } from "./spending-format.mjs";
import { DEFAULT_SPENDING_DIR, loadSpendingMonths } from "./spending.mjs";

const MINIMAL = {
  period: { start: "2026-11-01", end: "2026-11-30", days: 30 },
  currency: "CNY",
  totals: { account_outflow: 10 },
  categories: [{ name: "餐饮外卖", count: 1, amount: 10 }],
  dining_split: [{ type: "水煮", count: 1, amount: 10, share: 1 }],
  notes: [],
};

test("seed month matches the 2026-11 summary", () => {
  const months = loadSpendingMonths(DEFAULT_SPENDING_DIR);
  assert.equal(months.length, 1);
  const month = months[0];
  assert.equal(month.id, "2026-11");
  assert.equal(month.period.start, "2026-11-20");
  assert.equal(month.period.end, "2026-12-15");
  assert.equal(month.period.days, 26);
  assert.equal(month.totals.account_outflow, 4065.79);
  assert.equal(month.totals.personal_burden_after_helens_aa, 3973.79);
  assert.equal(formatCny(month.totals.account_outflow), "4,065.79");
  assert.equal(formatCny(month.derived.daily), "156.38");
  assert.equal(formatCny(month.derived.foodAmount), "2,124.27");
  assert.equal(formatShare(month.derived.salaryShare), "68.8%");
  assert.equal(month.derived.entryCount, 158);
  assert.equal(month.derived.partialPeriod, true);
  assert.equal(month.categories[0].name, "餐饮外卖");
  assert.equal(month.categories[0].amount, 1710.06);
  assert.equal(formatShare(month.categories[0].share), "42.1%");
  assert.equal(month.dining_split.length, 6);
  assert.equal(formatShare(month.dining_split[3].share), "38.0%");
  assert.ok(month.notes.some((note) => note.includes("MiniMax")));
  assert.equal(JSON.stringify(month).includes("transactions"), false);
});

test("another JSON file is another month, newest first", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "spending-"));
  fs.writeFileSync(
    path.join(dir, "2026-11.json"),
    JSON.stringify({ ...MINIMAL, id: "2026-11", label: "2026-11" }),
  );
  fs.writeFileSync(
    path.join(dir, "2026-12.json"),
    JSON.stringify({
      ...MINIMAL,
      id: "2026-12",
      label: "2026-12",
      period: { start: "2026-12-01", end: "2026-12-31", days: 31 },
      totals: { account_outflow: 20 },
    }),
  );
  fs.writeFileSync(path.join(dir, "README.md"), "not a month");
  fs.writeFileSync(path.join(dir, "notes.txt"), "not a month");

  const months = loadSpendingMonths(dir);
  assert.deepEqual(
    months.map((month) => month.id),
    ["2026-12", "2026-11"],
  );
  assert.equal(months[0].derived.partialPeriod, false);
  assert.equal(months[1].derived.partialPeriod, false);
});

test("filename and id must agree, and transaction dumps are not kept", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "spending-"));
  fs.writeFileSync(
    path.join(dir, "2026-11.json"),
    JSON.stringify({ ...MINIMAL, id: "2026-12" }),
  );
  assert.throws(() => loadSpendingMonths(dir), /id must match/);

  const ok = fs.mkdtempSync(path.join(os.tmpdir(), "spending-ok-"));
  fs.writeFileSync(
    path.join(ok, "2026-11.json"),
    JSON.stringify({
      ...MINIMAL,
      id: "2026-11",
      transactions: [{ merchant: "secret shop", amount: 9 }],
    }),
  );
  const [month] = loadSpendingMonths(ok);
  assert.equal("transactions" in month, false);
  assert.equal(JSON.stringify(month).includes("secret shop"), false);
});
