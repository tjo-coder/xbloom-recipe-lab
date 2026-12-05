import type { Metadata } from "next";
import { Suspense } from "react";
import { CompareView } from "@/components/compare-view";

export const metadata: Metadata = { title: "对照 Compare" };

export default function ComparePage() {
  return (
    <Suspense fallback={<main className="page"><p className="muted">…</p></main>}>
      <CompareView />
    </Suspense>
  );
}
