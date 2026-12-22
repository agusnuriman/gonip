import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { SiteFooter } from "@/components/site-footer";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "GoNIP — Latihan SKD CPNS",
  description: "Aplikasi latihan mandiri simulasi SKD CPNS: 110 soal, skor per bagian, dan pembahasan.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html className={`${geistSans.variable} h-full antialiased`} lang="id">
      <body className="flex min-h-screen flex-col">
        <a
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-blue-700 focus:px-4 focus:py-2 focus:text-white"
          href="#isi"
        >
          Lompat ke isi
        </a>
        <div className="flex flex-1 flex-col" id="isi">
          {children}
        </div>
        <SiteFooter />
      </body>
    </html>
  );
}
