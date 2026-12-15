import type { Metadata } from "next";

import "@/app/v3/v3.css";

export const metadata: Metadata = {
  title: "YANFD — Spending",
  description: "Private monthly spending archive",
  robots: { index: false, follow: false },
};

export default function SpendingLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-svh bg-black text-white">{children}</div>;
}
