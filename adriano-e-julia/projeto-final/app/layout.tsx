import type { Metadata } from "next";
import { Bricolage_Grotesque, Inter } from "next/font/google";
import "./globals.css";

// Títulos e header: Bricolage Grotesque (expressiva). Texto, tabelas e números: Inter (leitura).
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], weight: ["600", "700", "800"], display: "swap", variable: "--fonte-bricolage" });
const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--fonte-inter" });

export const metadata: Metadata = {
  title: { default: "Bid Shield", template: "%s · Bid Shield" },
  description: "Cotações B2B com propostas lacradas até o prazo e alertas de possível conluio entre fornecedores",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={`${bricolage.variable} ${inter.variable}`}>
      <body>{children}</body>
    </html>
  );
}
