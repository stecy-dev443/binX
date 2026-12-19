import type { Metadata } from "next";
import { IBM_Plex_Sans } from "next/font/google";
import "./globals.css";

const binxSans = IBM_Plex_Sans({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin", "latin-ext"],
  display: "swap",
  preload: true,
  adjustFontFallback: true,
  variable: "--font-binx-sans"
});

export const metadata: Metadata = {
  title: "BinX — Trade Beyond Limits",
  description: "A secure, multi-currency financial platform. Development preview.",
  robots: { index: false, follow: false }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className={binxSans.variable} data-theme="dark"><body>{children}</body></html>;
}
