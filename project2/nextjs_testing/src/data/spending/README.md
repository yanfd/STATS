# Monthly spending archive

`/spending` is a private archive on the same gate as `/log` and `/logseq`.

Sign-in uses `LOGSEQ_PASSWORD` and `LOGSEQ_SESSION_SECRET` (`/api/logseq-auth`, cookie `logseq_session`). There is no second password and no separate env var.

## Add another month

Add another JSON file in this directory. The page reads every `YYYY-MM.json` on request and lists them newest first. No page change, no new route.

```
src/data/spending/YYYY-MM.json
```

Copy `2026-11.json` and keep the same summary shape. `id` must match the filename (`"2026-12"` lives in `2026-12.json`).

Required: `id`, `period.start`, `period.end`, `period.days`, `totals.account_outflow`, `categories` (`name`, `count`, `amount`), `dining_split` (`type`, `count`, `amount`, and `share` when you already have it), `notes`.

Shown when present: `income`, `context`, `totals` reconciliation figures, `unnecessary_named`, `unnecessary_total`, `extra_beyond_baseline_food`, `redundant_approx`, `keep`.

Do not put these files under `public/`, and do not use the gitignored runtime `data/` directory (comments). Raw transaction exports stay out of this folder. Unknown keys, including a transaction dump, are dropped before the page renders. The page shows the summary, category breakdown, dining split, and notes.
