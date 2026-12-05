import type { Metadata } from "next";
import { LibraryView } from "@/components/library-view";

export const metadata: Metadata = { title: "配方库 Library" };

export default function Home() {
  return <LibraryView />;
}
