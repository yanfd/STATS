"use client";

import { useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";

import { formatCny, formatCount, formatShare } from "@/lib/spending-format.mjs";
import type { DiningRow, NamedAmount, SpendingMonth } from "@/lib/spending-types";

const mono = {
  fontFamily: '"PP Supply Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
} as const;

const display = {
  fontFamily: '"Neue Haas Display", "Helvetica Neue", Helvetica, Arial, sans-serif',
} as const;

const MONTH_ABBREV = [
  "",
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function monthParts(id: string) {
  const [year = "", month = ""] = id.split("-");
  const index = Number(month);
  return {
    year,
    label: MONTH_ABBREV[index] || month,
  };
}

function selectMonth(id: string) {
  const url = new URL(window.location.href);
  url.searchParams.set("month", id);
  window.history.replaceState(null, "", `${url.pathname}${url.search}`);
}

export function SpendingArchive({
  months,
  initialId,
}: {
  months: SpendingMonth[];
  initialId: string;
}) {
  const [activeId, setActiveId] = useState(initialId);
  const month = months.find((item) => item.id === activeId) ?? months[0];

  function onSelect(id: string) {
    setActiveId(id);
    selectMonth(id);
  }

  return (
    <div className="relative min-h-svh overflow-x-hidden bg-black text-white">
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 30% 20%, rgba(60,20,80,0.22) 0%, transparent 55%), radial-gradient(ellipse at 80% 80%, rgba(20,40,80,0.16) 0%, transparent 50%)",
        }}
      />

      <div className="relative z-10 mx-auto max-w-3xl px-6 pb-20 pt-10 md:pt-16">
        <div className="mb-10 flex items-center justify-between">
          <a
            href="/logseq"
            className="text-[10px] uppercase tracking-[0.2em] text-white/30 transition-colors hover:text-white/70"
            style={mono}
          >
            ← log
          </a>
          <span className="text-[10px] uppercase tracking-[0.2em] text-white/20" style={mono}>
            spending
          </span>
        </div>
        <p className="text-[10px] uppercase tracking-[0.35em] text-white/30" style={mono}>
          private archive
        </p>
        <h1 className="mt-3 text-4xl font-light tracking-tight md:text-6xl" style={display}>
          月度账单
        </h1>
        <p className="mt-4 max-w-md text-sm font-light leading-relaxed text-white/40">
          已去掉退款，以及自己给自己的微信零钱充值。
        </p>

        <MonthStrip months={months} activeId={month?.id ?? ""} onSelect={onSelect} />

        {month ? (
          <AnimatePresence mode="wait">
            <motion.div
              key={month.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
            >
              <MonthBody month={month} />
            </motion.div>
          </AnimatePresence>
        ) : (
          <p className="mt-16 text-[10px] uppercase tracking-[0.3em] text-white/30" style={mono}>
            No months yet
          </p>
        )}
      </div>
    </div>
  );
}

function MonthStrip({
  months,
  activeId,
  onSelect,
}: {
  months: SpendingMonth[];
  activeId: string;
  onSelect: (id: string) => void;
}) {
  if (months.length === 0) return null;

  const yearMap = new Map<string, SpendingMonth[]>();
  for (const month of months) {
    const { year } = monthParts(month.id);
    const group = yearMap.get(year);
    if (group) group.push(month);
    else yearMap.set(year, [month]);
  }

  const years = Array.from(yearMap.keys());
  const chips: ReactNode[] = [];
  years.forEach((year, index) => {
    if (index > 0) {
      chips.push(<span key={`gap-${year}`} className="mx-2 h-5 w-px shrink-0 bg-white/15" />);
    }
    chips.push(
      <span
        key={`year-${year}`}
        className="shrink-0 select-none text-xs uppercase tracking-[0.2em] text-white/30"
        style={mono}
      >
        {year}
      </span>,
    );
    for (const month of yearMap.get(year) ?? []) {
      const active = month.id === activeId;
      chips.push(
        <button
          key={month.id}
          type="button"
          aria-pressed={active}
          onClick={() => onSelect(month.id)}
          className={`shrink-0 px-3 py-1.5 text-xs uppercase tracking-[0.15em] transition-colors ${
            active ? "bg-white text-black" : "text-white/45 hover:bg-white/10 hover:text-white"
          }`}
          style={mono}
        >
          {monthParts(month.id).label}
        </button>,
      );
    }
  });

  return (
    <nav className="mt-10 overflow-x-auto border-y border-white/10 py-3" aria-label="Months">
      <div className="flex min-w-max items-center gap-1">{chips}</div>
    </nav>
  );
}

function MonthBody({ month }: { month: SpendingMonth }) {
  const outflow = month.totals.account_outflow;
  const dining = month.categories.find((category) => category.name === "餐饮外卖");
  const stats = [
    month.totals.personal_burden_after_helens_aa != null
      ? { label: "个人负担", value: formatCny(month.totals.personal_burden_after_helens_aa) }
      : null,
    month.derived.daily != null
      ? { label: "日均", value: formatCny(month.derived.daily) }
      : null,
    { label: "笔数", value: formatCount(month.derived.entryCount) },
    month.derived.salaryShare != null
      ? { label: "占工资", value: formatShare(month.derived.salaryShare) }
      : null,
    dining ? { label: "餐饮外卖", value: formatCny(dining.amount) } : null,
    { label: "吃喝相关", value: formatCny(month.derived.foodAmount) },
  ].filter((item): item is { label: string; value: string } => item != null);

  return (
    <div data-month={month.id}>
      <div className="mt-10">
        <p
          className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] uppercase tracking-[0.22em] text-white/35"
          style={mono}
        >
          <span>{month.period.start}</span>
          <span className="text-white/15">/</span>
          <span>{month.period.end}</span>
          <span className="text-white/15">/</span>
          <span>{month.period.days} days</span>
          {month.derived.partialPeriod ? (
            <>
              <span className="text-white/15">/</span>
              <span className="whitespace-nowrap">非完整自然月</span>
            </>
          ) : null}
        </p>
        <p
          className="mt-6 text-5xl font-light tracking-tight tabular-nums md:text-7xl"
          style={display}
        >
          {formatCny(outflow)}
        </p>
        <p className="mt-3 text-[10px] uppercase tracking-[0.3em] text-white/30" style={mono}>
          账户流出 · {month.currency}
        </p>
      </div>

      <div className="mt-10 grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3">
        {stats.map((stat) => (
          <div key={stat.label}>
            <p className="text-xl font-light tabular-nums md:text-2xl" style={display}>
              {stat.value}
            </p>
            <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-white/25" style={mono}>
              {stat.label}
            </p>
          </div>
        ))}
      </div>
      <p className="mt-6 text-[10px] leading-relaxed tracking-[0.08em] text-white/25" style={mono}>
        吃喝相关 = {month.derived.foodCategories.join(" + ")}
      </p>

      {month.categories.length > 0 ? (
        <Section kicker="categories / 分类">
          <AmountBars
            rows={month.categories.map((category) => ({
              key: category.name,
              title: category.name,
              meta: `${formatCount(category.count)} 笔 · ${formatShare(category.share)}`,
              amount: category.amount,
              width: category.amount,
            }))}
          />
        </Section>
      ) : null}

      {month.dining_split.length > 0 ? (
        <Section kicker="dining / 餐饮">
          <AmountBars
            rows={month.dining_split.map((row: DiningRow) => ({
              key: row.type,
              title: row.type,
              meta: `${formatCount(row.count)} 笔 · ${formatShare(row.share)}`,
              amount: row.amount,
              width: row.amount,
            }))}
          />
        </Section>
      ) : null}

      <Scope month={month} />
      <Cut month={month} />

      {month.notes.length > 0 ? (
        <Section kicker="notes / 备注">
          <ul className="space-y-3">
            {month.notes.map((note, index) => (
              <li key={`${index}-${note}`} className="text-sm font-light leading-relaxed text-white/55">
                {note}
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
    </div>
  );
}

function Section({ kicker, children }: { kicker: string; children: ReactNode }) {
  return (
    <section className="mt-16 border-t border-white/10 pt-8">
      <h2 className="mb-6 text-[10px] uppercase tracking-[0.3em] text-white/30" style={mono}>
        {kicker}
      </h2>
      {children}
    </section>
  );
}

function AmountBars({
  rows,
}: {
  rows: { key: string; title: string; meta: string; amount: number; width: number }[];
}) {
  const max = Math.max(...rows.map((row) => row.width), 0);
  return (
    <div>
      {rows.map((row) => (
        <div key={row.key} className="border-b border-white/5 py-3">
          <div className="flex items-baseline justify-between gap-4">
            <div className="min-w-0">
              <p className="truncate text-sm font-light text-white/80">{row.title}</p>
              <p className="mt-1 text-[10px] tracking-[0.12em] text-white/25" style={mono}>
                {row.meta}
              </p>
            </div>
            <p className="shrink-0 text-sm tabular-nums text-white/70" style={display}>
              {formatCny(row.amount)}
            </p>
          </div>
          <div className="mt-3 h-[2px] bg-white/10">
            <div
              className="h-[2px] bg-white/40"
              style={{ width: max > 0 ? `${(row.width / max) * 100}%` : "0%" }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function Scope({ month }: { month: SpendingMonth }) {
  const income = month.income;
  const lines = [
    income?.salary != null ? { label: "工资", value: formatCny(income.salary) } : null,
    income?.housing_fund_withdrawal != null
      ? { label: "公积金提取", value: formatCny(income.housing_fund_withdrawal) }
      : null,
    income?.reimbursement != null
      ? { label: "报销", value: formatCny(income.reimbursement) }
      : null,
    month.totals.helens_aa != null
      ? { label: "海伦司 AA", value: formatCny(month.totals.helens_aa) }
      : null,
    month.totals.wechat_friend_inflows != null
      ? { label: "好友转入", value: formatCny(month.totals.wechat_friend_inflows) }
      : null,
    month.totals.ticket_12306 != null
      ? { label: "12306", value: formatCny(month.totals.ticket_12306) }
      : null,
    month.totals.deposit_view_approx != null
      ? { label: "存款视角约", value: formatCny(month.totals.deposit_view_approx) }
      : null,
  ].filter((item): item is { label: string; value: string } => item != null);

  const context = [
    month.context?.housing,
    month.context?.education,
    month.context?.travel_note,
    month.context?.baseline_food_per_day != null
      ? `饮食基线 ${formatCny(month.context.baseline_food_per_day)} / 日`
      : null,
    month.context?.baseline_food_month_approx != null
      ? `约 ${formatCny(month.context.baseline_food_month_approx)} / 月`
      : null,
  ].filter((line): line is string => Boolean(line));

  if (lines.length === 0 && !income?.note && context.length === 0) return null;

  return (
    <Section kicker="scope / 口径">
    <div className="space-y-6">
      {lines.length > 0 ? (
        <dl className="divide-y divide-white/5 border-y border-white/5">
          {lines.map((line) => (
            <div key={line.label} className="flex items-baseline justify-between gap-4 py-2.5">
              <dt className="text-[10px] uppercase tracking-[0.18em] text-white/30" style={mono}>
                {line.label}
              </dt>
              <dd className="text-sm tabular-nums text-white/70" style={display}>
                {line.value}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
      {income?.note ? (
        <p className="text-sm font-light leading-relaxed text-white/45">{income.note}</p>
      ) : null}
      {context.length > 0 ? (
        <ul className="space-y-2">
          {context.map((line) => (
            <li key={line} className="text-sm font-light text-white/45">
              {line}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
    </Section>
  );
}

function Cut({ month }: { month: SpendingMonth }) {
  const totals = [
    month.unnecessary_total != null
      ? { label: "点名可省", value: formatCny(month.unnecessary_total) }
      : null,
    month.extra_beyond_baseline_food != null
      ? { label: "超出饮食基线", value: formatCny(month.extra_beyond_baseline_food) }
      : null,
    month.redundant_approx != null
      ? { label: "冗余约", value: formatCny(month.redundant_approx) }
      : null,
  ].filter((item): item is { label: string; value: string } => item != null);

  if (totals.length === 0 && !month.unnecessary_named?.length && !month.keep?.length) {
    return null;
  }

  return (
    <Section kicker="cut / 取舍">
    <div className="space-y-8">
      {totals.length > 0 ? (
        <div className="grid grid-cols-3 gap-4">
          {totals.map((item) => (
            <div key={item.label}>
              <p className="text-lg font-light tabular-nums" style={display}>
                {item.value}
              </p>
              <p className="mt-1 text-[10px] uppercase tracking-[0.16em] text-white/25" style={mono}>
                {item.label}
              </p>
            </div>
          ))}
        </div>
      ) : null}
      <NamedList kicker="可省" items={month.unnecessary_named} />
      <NamedList kicker="保留" items={month.keep} />
    </div>
    </Section>
  );
}

function NamedList({ kicker, items }: { kicker: string; items?: NamedAmount[] }) {
  if (!items || items.length === 0) return null;
  return (
    <div>
      <p className="mb-2 text-[10px] uppercase tracking-[0.22em] text-white/25" style={mono}>
        {kicker}
      </p>
      <ul className="divide-y divide-white/5 border-y border-white/5">
        {items.map((item) => (
          <li key={`${kicker}-${item.name}`} className="flex items-baseline justify-between gap-4 py-2">
            <span className="text-sm font-light text-white/60">{item.name}</span>
            <span className="text-sm tabular-nums text-white/45" style={display}>
              {formatCny(item.amount)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
