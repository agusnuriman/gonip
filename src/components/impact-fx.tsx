"use client";

import { gsap } from "gsap";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Efek "impact frame" untuk semua tombol .btn: ditekan gepeng, dilepas berkedip terbalik,
 * ledakan bergerigi, serpihan, tulisan katakana, lalu memantul. Satu pendengar di dokumen,
 * jadi tombol tidak perlu kode tambahan. Mati total bila pengguna meminta gerak berkurang.
 */

const NS = "http://www.w3.org/2000/svg";
const PRIMARY = "#f237a1";
const SECONDARY = "#2c40a7";

function motionOk() {
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Bintang bergerigi dengan lubang persegi panjang seukuran tombol, supaya tombol tetap terlihat. */
function starPath(w: number, h: number, spikes = 14) {
  const rx = w / 2 + 34;
  const ry = h / 2 + 30;
  let d = "";
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i / (spikes * 2)) * Math.PI * 2 + (i % 2 ? 0.05 : -0.04);
    const k = i % 2 ? 0.78 : 1.12 + ((i * 7) % 5) * 0.04;
    d += `${i ? "L" : "M"}${(Math.cos(a) * rx * k).toFixed(1)} ${(Math.sin(a) * ry * k).toFixed(1)}`;
  }
  const hx = w / 2;
  const hy = h / 2;
  return `${d}Z M${-hx} ${-hy}H${hx}V${hy}H${-hx}Z`;
}

function burst(el: HTMLElement, primary: boolean) {
  const rect = el.getBoundingClientRect();
  const host = (el.closest("dialog") as HTMLElement | null) ?? document.body;
  const layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  layer.style.cssText = `position:fixed;left:${rect.left + rect.width / 2}px;top:${rect.top + rect.height / 2}px;width:0;height:0;pointer-events:none;z-index:60;`;

  if (primary) {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("width", "1");
    svg.setAttribute("height", "1");
    svg.style.cssText = "position:absolute;left:0;top:0;overflow:visible;";
    const path = document.createElementNS(NS, "path");
    path.setAttribute("d", starPath(rect.width, rect.height));
    path.setAttribute("fill", SECONDARY);
    path.setAttribute("fill-rule", "evenodd");
    svg.append(path);
    layer.append(svg);
    gsap.fromTo(path, { scale: 0.55, opacity: 1, transformOrigin: "0 0" }, { scale: 1.2, opacity: 0, duration: 0.5, ease: "power2.out" });
  }

  const shardCount = primary ? 9 : 5;
  for (let i = 0; i < shardCount; i++) {
    const s = document.createElement("span");
    const size = 7 + Math.random() * 7;
    s.style.cssText = `position:absolute;left:${-size / 2}px;top:${-size / 2}px;width:${size}px;height:${size}px;background:${i % 2 ? PRIMARY : SECONDARY};transform:rotate(45deg);`;
    layer.append(s);
    const a = (i / shardCount) * Math.PI * 2 + Math.random() * 0.5;
    const dist = (primary ? 70 : 46) + Math.random() * 40;
    gsap.fromTo(
      s,
      { x: Math.cos(a) * rect.width * 0.3, y: Math.sin(a) * rect.height * 0.3, opacity: 1, scale: 1 },
      {
        x: Math.cos(a) * (rect.width * 0.5 + dist),
        y: Math.sin(a) * (rect.height * 0.5 + dist),
        rotate: 180 + Math.random() * 200,
        scale: 0.2,
        opacity: 0,
        duration: 0.55 + Math.random() * 0.2,
        ease: "power3.out",
      },
    );
  }

  if (primary) {
    const t = document.createElement("span");
    t.textContent = "ドン!";
    t.style.cssText = `position:absolute;left:0;top:${-rect.height / 2 - 18}px;translate:-50% -100%;font:italic 900 30px/1 'Hiragino Sans','Yu Gothic','Noto Sans JP',sans-serif;color:${PRIMARY};-webkit-text-stroke:5px #fff;paint-order:stroke fill;white-space:nowrap;`;
    layer.append(t);
    gsap
      .timeline()
      .fromTo(t, { scale: 0, rotate: -14, opacity: 1 }, { scale: 1.15, rotate: -6, duration: 0.22, ease: "back.out(3)" })
      .to(t, { y: -10, opacity: 0, duration: 0.3, delay: 0.25, ease: "power1.in" });
  }

  host.append(layer);
  window.setTimeout(() => layer.remove(), 1100);

  // Tombol sendiri: kedip terbalik satu bingkai, miring, lalu memantul tinggi dan mengendap.
  el.dataset.impactInv = "1";
  gsap
    .timeline({ onComplete: () => void gsap.set(el, { clearProps: "transform" }) })
    .set(el, { rotate: primary ? -3 : -1.5, scaleX: 1.06, scaleY: 0.9 })
    .call(() => void delete el.dataset.impactInv, undefined, 0.07)
    .to(el, { scaleX: 0.95, scaleY: primary ? 1.16 : 1.06, rotate: primary ? 1.5 : 0.5, duration: 0.14, ease: "power2.out" })
    .to(el, { scaleX: 1, scaleY: 1, rotate: 0, duration: 0.6, ease: "elastic.out(1, 0.4)" });
}

export function ImpactFx() {
  const router = useRouter();

  useEffect(() => {
    const find = (target: EventTarget | null) => {
      const el = (target as Element | null)?.closest?.(".btn") as HTMLElement | null;
      if (!el || (el as HTMLButtonElement).disabled || el.getAttribute("aria-disabled") === "true") return null;
      return el;
    };

    const onDown = (e: PointerEvent) => {
      const el = find(e.target);
      if (!el || !motionOk()) return;
      gsap.to(el, { scaleX: 1.05, scaleY: 0.88, duration: 0.09, ease: "power2.out", overwrite: true });
      const release = () => {
        if (el.dataset.impactInv !== "1") {
          gsap.to(el, { scaleX: 1, scaleY: 1, duration: 0.25, ease: "power2.out", clearProps: "transform" });
        }
        window.removeEventListener("pointerup", release);
        window.removeEventListener("pointercancel", release);
      };
      window.addEventListener("pointerup", release);
      window.addEventListener("pointercancel", release);
    };

    const onClick = (e: MouseEvent) => {
      const el = find(e.target);
      if (!el || !motionOk()) return;
      burst(el, el.classList.contains("btn-primary"));

      // Tautan memberi waktu efeknya terlihat sebelum pindah halaman.
      const plain = !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0);
      if (el instanceof HTMLAnchorElement && el.href && !el.target && plain && !e.defaultPrevented) {
        const url = new URL(el.href);
        if (url.origin === location.origin) {
          e.preventDefault();
          window.setTimeout(() => router.push(url.pathname + url.search + url.hash), 260);
        }
      }
    };

    document.addEventListener("pointerdown", onDown);
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("click", onClick, true);
    };
  }, [router]);

  return null;
}
