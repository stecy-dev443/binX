import type { Metadata } from "next";
import { TypographyPreview } from "@/components/typography-preview";

export const metadata: Metadata = {
  title: "Typography System | BinX",
  description: "BinX typography tokens and financial data type preview."
};

export default function TypographyPage() {
  return <TypographyPreview />;
}
