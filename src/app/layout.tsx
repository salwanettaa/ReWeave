import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "@/components/app-shell";

export const metadata: Metadata = {
  title: "ReWeave — B2B Circular Material Sourcing & Multi-Agent Negotiation",
  description:
    "Platform B2B Industrial Symbiosis berbasis Multi-Agent AI dan Dual Human-in-the-Loop (Demo Data Sintetis).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className="h-full antialiased font-sans"
    >
      <body className="min-h-full flex flex-col"><AppShell>{children}</AppShell></body>
    </html>
  );
}
