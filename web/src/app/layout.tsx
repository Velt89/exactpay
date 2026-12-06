import type { Metadata } from "next";
import { Inter, Inter_Tight, JetBrains_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { Header } from "@/components/Header";
import { Providers } from "./providers";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const interTight = Inter_Tight({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-inter-tight", display: "swap" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-jetbrains", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL("https://exactpay-velt89.vercel.app"),
  title: { default: "ExactPay", template: "%s · ExactPay" },
  description: "ExactPay — exact-amount invoice payments with Confirmation of Payee, in tUSD8 on QDay Aevum testnet.",
  openGraph: {
    title: "ExactPay — invoices that can't be short-paid",
    description:
      "Exact-amount invoice payments with Confirmation of Payee, in tUSD8 on QDay Aevum testnet. The amount is fixed on-chain at creation, so a dust payment can never mark an invoice paid.",
    url: "https://exactpay-velt89.vercel.app",
    siteName: "ExactPay",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "ExactPay — invoices that can't be short-paid",
    description: "Exact-amount invoice payments with Confirmation of Payee, in tUSD8 on QDay Aevum testnet.",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${interTight.variable} ${jetbrains.variable}`}>
      <body>
        <Providers>
          <Header />
          {children}
        </Providers>
      </body>
    </html>
  );
}
