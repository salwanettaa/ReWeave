import type { Metadata } from "next";
import { cookies } from "next/headers";
import "./globals.css";
import { AppShell } from "@/components/app-shell";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/server/auth";
import { demoCookie, isDemoAccountId } from "@/lib/server/demo-context";

export const metadata: Metadata = {
  title: "ReWeave — B2B Circular Material Sourcing & Multi-Agent Negotiation",
  description:
    "Platform B2B Industrial Symbiosis berbasis Multi-Agent AI dan Dual Human-in-the-Loop (Demo Data Sintetis).",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const fromSession = verifySessionToken(cookieStore.get(SESSION_COOKIE)?.value);
  const rawDemo = cookieStore.get(demoCookie)?.value;
  const fromDemo = rawDemo && isDemoAccountId(rawDemo) ? rawDemo : null;
  const accountId = fromSession ?? fromDemo;

  return (
    <html lang="id" className="h-full antialiased font-sans">
      <body className="min-h-full flex flex-col">
        <AppShell initialAuthenticated={Boolean(accountId)} initialAccountId={accountId ?? "buyer-nusantara"}>
          {children}
        </AppShell>
      </body>
    </html>
  );
}
