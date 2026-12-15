import fs from "node:fs";
import path from "node:path";

const MONTH_FILE = /^(\d{4}-\d{2})\.json$/;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

// 吃喝相关 in the monthly report is these three categories, not a separate stored total.
const FOOD_CATEGORY_NAMES = ["餐饮外卖", "零食便利烟酒", "咖啡饮品"];

export const DEFAULT_SPENDING_DIR = path.join(
  process.cwd(),
  "src",
  "data",
  "spending",
);

function isFiniteNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function requireNumber(value, label) {
  if (!isFiniteNumber(value)) {
    throw new Error(`Spending month is missing a numeric ${label}`);
  }
  return value;
}

function optionalNumber(value) {
  if (value == null) return undefined;
  if (!isFiniteNumber(value)) {
    throw new Error("Spending month has a non-numeric optional amount");
  }
  return value;
}

function optionalString(value) {
  if (value == null || value === "") return undefined;
  if (typeof value !== "string") {
    throw new Error("Spending month has a non-string note");
  }
  return value;
}

function parseISODate(value) {
  const match = ISO_DATE.exec(value);
  if (!match) return null;
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
}

function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function isPartialPeriod(period) {
  const start = parseISODate(period.start);
  const end = parseISODate(period.end);
  if (!start || !end) return false;
  const sameMonth = start.year === end.year && start.month === end.month;
  return !(
    sameMonth &&
    start.day === 1 &&
    end.day === daysInMonth(end.year, end.month)
  );
}

function namedAmounts(value, label) {
  if (value == null) return undefined;
  if (!Array.isArray(value)) {
    throw new Error(`${label} must be a list`);
  }
  return value.map((item) => ({
    name: optionalString(item?.name) ?? "",
    amount: requireNumber(item?.amount, label),
  }));
}

export function parseSpendingMonth(raw, filename) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error(`${filename} is not a spending month object`);
  }

  const match = filename.match(MONTH_FILE);
  if (!match || raw.id !== match[1]) {
    throw new Error(`${filename} id must match its YYYY-MM filename`);
  }

  const period = raw.period ?? {};
  const start = optionalString(period.start);
  const end = optionalString(period.end);
  if (!start || !end || !parseISODate(start) || !parseISODate(end)) {
    throw new Error(`${filename} period dates must be YYYY-MM-DD`);
  }

  if (!Array.isArray(raw.categories)) {
    throw new Error(`${filename} categories must be a list`);
  }
  if (!Array.isArray(raw.dining_split)) {
    throw new Error(`${filename} dining_split must be a list`);
  }

  const categories = raw.categories.map((item) => ({
    name: optionalString(item?.name) ?? "",
    count: requireNumber(item?.count, "category count"),
    amount: requireNumber(item?.amount, "category amount"),
  }));
  const diningAmounts = raw.dining_split.map((item) =>
    requireNumber(item?.amount, "dining amount"),
  );
  const diningTotal = diningAmounts.reduce((sum, amount) => sum + amount, 0);
  const diningSplit = raw.dining_split.map((item) => {
    const amount = requireNumber(item?.amount, "dining amount");
    return {
      type: optionalString(item?.type) ?? "",
      count: requireNumber(item?.count, "dining count"),
      amount,
      share: isFiniteNumber(item?.share)
        ? item.share
        : diningTotal > 0
          ? amount / diningTotal
          : 0,
    };
  });

  const notes = Array.isArray(raw.notes)
    ? raw.notes.map((note, index) => {
        if (typeof note !== "string") {
          throw new Error(`${filename} notes[${index}] must be a string`);
        }
        return note;
      })
    : [];

  const income = raw.income
    ? {
        salary: optionalNumber(raw.income.salary),
        housing_fund_withdrawal: optionalNumber(raw.income.housing_fund_withdrawal),
        reimbursement: optionalNumber(raw.income.reimbursement),
        note: optionalString(raw.income.note),
      }
    : undefined;

  const context = raw.context
    ? {
        housing: optionalString(raw.context.housing),
        education: optionalString(raw.context.education),
        travel_note: optionalString(raw.context.travel_note),
        baseline_food_per_day: optionalNumber(raw.context.baseline_food_per_day),
        baseline_food_month_approx: optionalNumber(
          raw.context.baseline_food_month_approx,
        ),
      }
    : undefined;

  const totals = raw.totals ?? {};

  return {
    id: match[1],
    label: optionalString(raw.label) ?? match[1],
    period: {
      start,
      end,
      days: requireNumber(period.days, "period days"),
    },
    currency: optionalString(raw.currency) ?? "CNY",
    income,
    totals: {
      account_outflow: requireNumber(totals.account_outflow, "account_outflow"),
      personal_burden_after_helens_aa: optionalNumber(
        totals.personal_burden_after_helens_aa,
      ),
      deposit_view_approx: optionalNumber(totals.deposit_view_approx),
      helens_aa: optionalNumber(totals.helens_aa),
      ticket_12306: optionalNumber(totals.ticket_12306),
      wechat_friend_inflows: optionalNumber(totals.wechat_friend_inflows),
    },
    context,
    categories,
    dining_split: diningSplit,
    unnecessary_named: namedAmounts(raw.unnecessary_named, "unnecessary_named"),
    unnecessary_total: optionalNumber(raw.unnecessary_total),
    extra_beyond_baseline_food: optionalNumber(raw.extra_beyond_baseline_food),
    redundant_approx: optionalNumber(raw.redundant_approx),
    keep: namedAmounts(raw.keep, "keep"),
    notes,
  };
}

export function presentSpendingMonth(month) {
  const outflow = month.totals.account_outflow;
  const categories = month.categories.map((category) => ({
    ...category,
    share: outflow > 0 ? category.amount / outflow : 0,
  }));
  const foodAmount = categories
    .filter((category) => FOOD_CATEGORY_NAMES.includes(category.name))
    .reduce((sum, category) => sum + category.amount, 0);
  const entryCount = categories.reduce((sum, category) => sum + category.count, 0);
  const salary = month.income?.salary;

  return {
    ...month,
    categories,
    derived: {
      foodAmount,
      foodCategories: FOOD_CATEGORY_NAMES,
      entryCount,
      daily: month.period.days > 0 ? outflow / month.period.days : null,
      salaryShare: isFiniteNumber(salary) && salary > 0 ? outflow / salary : null,
      partialPeriod: isPartialPeriod(month.period),
    },
  };
}

export function loadSpendingMonths(dir = DEFAULT_SPENDING_DIR) {
  if (!fs.existsSync(dir)) return [];

  return fs
    .readdirSync(dir)
    .filter((name) => MONTH_FILE.test(name))
    .sort()
    .reverse()
    .map((name) => {
      const filePath = path.join(dir, name);
      const raw = JSON.parse(fs.readFileSync(filePath, "utf8"));
      return presentSpendingMonth(parseSpendingMonth(raw, name));
    });
}
