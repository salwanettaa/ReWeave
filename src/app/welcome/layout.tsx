import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ReWeave: sisa produksi satu pabrik, bahan baku pabrik lain",
  description:
    "ReWeave mempertemukan kain sisa pabrik tekstil dengan produsen furnitur. Dua agen menegosiasikan harga, server menghitung biaya, dan kedua perusahaan yang memutuskan.",
};

export default function WelcomeLayout({ children }: { children: React.ReactNode }) {
  return children;
}
