"use client";

import { gsap } from "gsap";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { Logo } from "./logo";

const EMAIL = "imnnra@gmail.com";
const UNDUH = "https://github.com/agusnuriman/gonip/releases/latest";

const link =
  "inline-flex min-h-11 items-center gap-2.5 text-sm text-white underline-offset-4 hover:underline focus-visible:outline-white";

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg aria-hidden="true" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
      {children}
    </svg>
  );
}

function External({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className={link} href={href} rel="noopener noreferrer" target="_blank">
      {children}
      <span className="sr-only"> (tab baru)</span>
    </a>
  );
}

export function SiteFooter() {
  const pathname = usePathname();
  const ujian = /^\/simulasi\/[^/]+/.test(pathname);
  const isi = useRef<HTMLDivElement>(null);

  // Kolom naik bergantian saat footer pertama kali terlihat. Isinya tidak pernah disembunyikan lebih dulu.
  useEffect(() => {
    const el = isi.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      gsap.from(el.children, { y: 16, opacity: 0, duration: 0.5, ease: "power3.out", stagger: 0.08, clearProps: "transform,opacity" });
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      gsap.killTweensOf(el.children);
      gsap.set(el.children, { clearProps: "transform,opacity" });
    };
  }, [ujian]);

  // Selama ujian cukup satu baris: tidak ada tautan yang mengajak keluar dari halaman.
  if (ujian) {
    return (
      <footer className="relative z-10 border-t-2 border-secondary bg-paper py-5 text-sm text-ink-soft">
        <p className="mx-auto max-w-6xl pl-4 pr-20 xl:pr-4">GoNIP adalah aplikasi latihan mandiri, bukan aplikasi resmi BKN.</p>
      </footer>
    );
  }

  return (
    <footer className="relative z-10 mt-12 bg-secondary text-white print:hidden">
      <div aria-hidden="true" className="h-1.5 bg-primary" />
      {/* pr-20: ruang untuk tombol gulir yang mengambang di kanan bawah. */}
      <div className="mx-auto max-w-5xl pb-6 pl-4 pr-20 pt-10 xl:pr-4">
        <div className="grid gap-8 sm:grid-cols-2 md:grid-cols-[1.6fr_1fr_1.2fr]" ref={isi}>
          <div className="sm:col-span-2 md:col-span-1">
            <Logo inverse />
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/85">
              Latihan SKD CPNS gratis dengan format ujian 110 soal, skor per bagian, dan evaluasi hasil.
            </p>
          </div>
          <nav aria-labelledby="footer-aplikasi">
            <p className="font-mono text-xs font-bold uppercase tracking-widest text-white/85" id="footer-aplikasi">
              Aplikasi
            </p>
            <ul className="mt-2">
              <li><Link className={link} href="/">Beranda</Link></li>
              <li><Link className={link} href="/simulasi">Pilih paket soal</Link></li>
              <li><External href={UNDUH}>Unduh untuk Android</External></li>
            </ul>
          </nav>
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-widest text-white/85" id="footer-kontak">
              Hubungi pembuat
            </p>
            <ul aria-labelledby="footer-kontak" className="mt-2">
              <li>
                <a aria-label={`Email ${EMAIL}`} className={`${link} select-text`} href={`mailto:${EMAIL}?subject=GoNIP`}>
                  <Icon><rect height="16" rx="2" width="20" x="2" y="4" /><path d="m3 7 9 6 9-6" /></Icon>
                  {EMAIL}
                </a>
              </li>
              <li>
                <External href="https://www.instagram.com/agusnrimn/">
                  <Icon><rect height="18" rx="5" width="18" x="3" y="3" /><circle cx="12" cy="12" r="4" /><path d="M17.5 6.5h.01" /></Icon>
                  <span><span className="sr-only">Instagram </span>@agusnrimn</span>
                </External>
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-8 flex flex-col gap-1 border-t border-white/30 pt-5 text-xs text-white/85 md:flex-row md:justify-between md:gap-6">
          <p>© 2026 Agus Nur Iman</p>
          <p>Aplikasi latihan mandiri, bukan aplikasi resmi BKN.</p>
        </div>
      </div>
    </footer>
  );
}
