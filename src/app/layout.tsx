import type { Metadata } from "next";
import "./globals.css";
import { ExchangeNav } from "@/components/exchange-nav";
import "./exchange.css";
import "./binance-nav.css";
import "./binx-color-system.css";

export const metadata: Metadata = {
  title: "BinX — Trade Beyond Limits",
  description: "A secure, multi-currency financial platform. Development preview.",
  robots: { index: false, follow: false }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><ExchangeNav />{children}</body></html>;
}