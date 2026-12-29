import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PharmacieOS — Officines et patients au Bénin",
  description:
    "PharmacieOS numérise le quotidien des officines béninoises : statut d'ouverture, catalogue, stocks, commandes et urgence médicale. SYSCOHADA, XOF, MTN MoMo, Moov Money, Celtiis Cash.",
};

export default function RootLayout({
  children,
}: React.PropsWithChildren) {
  return (
    <html lang="fr" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
