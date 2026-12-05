import type { Metadata } from "next";
import { SchemaView } from "@/components/schema-view";

export const metadata: Metadata = { title: "格式 Schema" };

export default function SchemaPage() {
  return <SchemaView />;
}
