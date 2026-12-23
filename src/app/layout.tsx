import type { Metadata } from "next";
import { Overpass_Mono, Space_Grotesk } from "next/font/google";
import { ImpactFx } from "@/components/impact-fx";
import { ScrollButtons } from "@/components/scroll-buttons";
import { SiteFooter } from "@/components/site-footer";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

const overpassMono = Overpass_Mono({
  variable: "--font-overpass-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "GoNIP — Latihan SKD CPNS",
  description: "Aplikasi latihan mandiri simulasi SKD CPNS: 110 soal, skor per bagian, dan pembahasan.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html className={`${spaceGrotesk.variable} ${overpassMono.variable} h-full antialiased`} lang="id">
      <body className="flex min-h-screen flex-col">
        <a
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:font-semibold focus:text-white"
          href="#isi"
        >
          Lompat ke isi
        </a>
        <div className="relative z-10 flex flex-1 flex-col" id="isi">
          {children}
        </div>
        <SiteFooter />
        <ScrollButtons />
        <ImpactFx />
      </body>
    </html>
  );
}
