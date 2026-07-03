import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Providers } from "@/components/Providers";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Verve Trades — Prop Firm Operating System",
  description:
    "Real-time Prop Firm Trading Operating System. Connect MT5 accounts, monitor rule compliance, predict risk, and manage multiple funded accounts from a single institutional-grade command center.",
  keywords: [
    "Verve Trades",
    "PropOS",
    "Prop Firm",
    "MT5",
    "MetaTrader 5",
    "Risk Management",
    "Trading Journal",
    "FTMO",
    "Funded Trading",
  ],
  authors: [{ name: "Verve Trades" }],
  icons: {
    icon: "/logo.svg",
  },
  openGraph: {
    title: "Verve Trades — PropOS",
    description: "Institutional-grade Prop Firm Operating System",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${jetbrainsMono.variable} font-sans antialiased bg-background text-foreground`}
      >
        <Providers>{children}</Providers>
        <Toaster />
      </body>
    </html>
  );
}
