import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { headers } from "next/headers";
import "./globals.css";
import { AppShell } from "@/components/app-shell";
import { isDemoAccountId } from "@/lib/server/demo-context";

// Typefaces from docs/design.md: Plus Jakarta Sans for UI, JetBrains Mono for IDs, amounts, and the tool log.
const sans = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-plus-jakarta", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains-mono", display: "swap" });

export const metadata: Metadata = {
  title: "ReWeave: sourcing material sisa industri",
  description:
    "Workspace B2B untuk mencocokkan material sisa industri dengan kebutuhan pabrik, dengan negosiasi agen dan persetujuan dua pihak (data sintetis).",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const context = await headers();
  const workspace = context.get("x-rw-workspace");
  const accountId = workspace && isDemoAccountId(workspace) ? workspace : null;

  return (
    <html lang="id" className={`${sans.variable} ${mono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <AppShell userId={context.get("x-rw-user") ?? ""} initialAuthenticated={Boolean(accountId)} initialAccountId={accountId ?? "buyer-nusantara"}>
          {children}
        </AppShell>
      </body>
    </html>
  );
}
