import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";
import { AppShell } from "@/components/app-shell";
import { isDemoAccountId } from "@/lib/server/demo-context";

export const metadata: Metadata = {
  title: "ReWeave — B2B Circular Material Sourcing & Multi-Agent Negotiation",
  description:
    "Platform B2B Industrial Symbiosis berbasis Multi-Agent AI dan Dual Human-in-the-Loop (Data Sintetis).",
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
    <html lang="id" className="h-full antialiased font-sans">
      <body className="min-h-full flex flex-col">
        <AppShell userId={context.get("x-rw-user") ?? ""} initialAuthenticated={Boolean(accountId)} initialAccountId={accountId ?? "buyer-nusantara"}>
          {children}
        </AppShell>
      </body>
    </html>
  );
}
