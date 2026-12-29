import type { Metadata } from "next";
import { Instrument_Sans, JetBrains_Mono, Noto_Sans_Devanagari } from "next/font/google";
import "./globals.css";
import SiteNav from "@/components/SiteNav";

const instrument = Instrument_Sans({ variable: "--font-instrument", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], weight: ["400", "500", "600"] });
const devanagari = Noto_Sans_Devanagari({ variable: "--font-devanagari", subsets: ["devanagari"], weight: ["500", "600"] });

export const metadata: Metadata = {
  title: "Lakshya · Goal-based money planner",
  description: "House, education, retirement: see your real chance of reaching each goal across 1,500 simulated futures, and how much SIP it takes.",
  openGraph: {
    title: "Lakshya · Goal-based money planner",
    description: "Plan SIPs for every life goal with inflation, step-ups and 1,500 simulated market futures.",
    type: "website",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${instrument.variable} ${jetbrains.variable} ${devanagari.variable} font-sans antialiased`}>
        <SiteNav />
        <main className="min-h-[calc(100vh-52px)]">{children}</main>
      </body>
    </html>
  );
}
