"use client";

import { useEffect, useState } from "react";

/** Batas jarak (px) dari ujung halaman sebelum tombol dianggap perlu. */
const EDGE = 200;

/** Tombol mengambang untuk melompat ke atas atau ke bawah halaman yang panjang. */
export function ScrollButtons() {
  const [state, setState] = useState({ up: false, down: false });

  useEffect(() => {
    function update() {
      const root = document.documentElement;
      setState({
        up: window.scrollY > EDGE,
        down: window.scrollY + window.innerHeight < root.scrollHeight - EDGE,
      });
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    const observer = new ResizeObserver(update);
    observer.observe(document.body);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      observer.disconnect();
    };
  }, []);

  function scrollTo(top: number) {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
  }

  const button =
    "flex h-11 w-11 items-center justify-center rounded-full border-2 border-secondary bg-surface text-secondary shadow-riso-sm transition-transform hover:bg-secondary-soft active:translate-x-0.5 active:translate-y-0.5 active:shadow-none";

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col gap-2 print:hidden">
      {state.up ? (
        <button aria-label="Gulir ke atas" className={button} onClick={() => scrollTo(0)} type="button">
          <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" viewBox="0 0 24 24">
            <path d="M12 19V5M5 12l7-7 7 7" />
          </svg>
        </button>
      ) : null}
      {state.down ? (
        <button
          aria-label="Gulir ke bawah"
          className={button}
          onClick={() => scrollTo(document.documentElement.scrollHeight)}
          type="button"
        >
          <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" viewBox="0 0 24 24">
            <path d="M12 5v14M5 12l7 7 7-7" />
          </svg>
        </button>
      ) : null}
    </div>
  );
}
