import type { Metadata } from "next";
import { Suspense } from "react";
import { RecipeView } from "@/components/recipe-view";

export const metadata: Metadata = { title: "配方 Recipe" };

export default async function RecipePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense fallback={<main className="page"><p className="muted">…</p></main>}>
      <RecipeView id={id} />
    </Suspense>
  );
}
