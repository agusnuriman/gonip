"use client";

import { gsap } from "gsap";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { useEffect, useState } from "react";
import { scrollDuration } from "@/lib/scroll";

gsap.registerPlugin(ScrollToPlugin);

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
      gsap.killTweensOf(window);
    };
  }, []);

  function scrollToEdge(edge: "top" | "bottom") {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const target = edge === "top" ? 0 : max;
    gsap.killTweensOf(window);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      window.scrollTo({ top: target, behavior: "auto" });
      return;
    }
    gsap.to(window, {
      // autoKill: animasi berhenti begitu pengguna menggulir sendiri.
      scrollTo: { y: edge === "top" ? 0 : "max", autoKill: true },
      duration: scrollDuration(target - window.scrollY),
      ease: "power3.inOut",
    });
  }

  const button =
    "flex h-11 w-11 items-center justify-center rounded-full border-2 border-secondary bg-surface text-secondary shadow-riso-sm transition-[opacity,transform,visibility,background-color] duration-200 ease-out hover:bg-secondary-soft active:translate-x-0.5 active:translate-y-0.5 active:shadow-none motion-reduce:transition-none";
  const hidden = "invisible pointer-events-none translate-y-2 scale-90 opacity-0";

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col gap-2 print:hidden">
      <button
        aria-label="Gulir ke atas"
        className={`${button} ${state.up ? "" : hidden}`}
        onClick={() => scrollToEdge("top")}
        type="button"
      >
        <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" viewBox="0 0 24 24">
          <path d="M12 19V5M5 12l7-7 7 7" />
        </svg>
      </button>
      <button
        aria-label="Gulir ke bawah"
        className={`${button} ${state.down ? "" : hidden}`}
        onClick={() => scrollToEdge("bottom")}
        type="button"
      >
        <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" viewBox="0 0 24 24">
          <path d="M12 5v14M5 12l7 7 7-7" />
        </svg>
      </button>
    </div>
  );
}
