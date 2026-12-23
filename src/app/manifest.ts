import type { MetadataRoute } from "next";

// Dipakai browser untuk "Tambahkan ke layar utama" dan oleh PWABuilder untuk membuat APK (TWA).
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "GoNIP: Latihan SKD CPNS",
    short_name: "GoNIP",
    description: "Aplikasi latihan mandiri simulasi SKD CPNS: 110 soal, skor per bagian, dan pembahasan.",
    lang: "id",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#FBF7F0",
    theme_color: "#2C40A7",
    categories: ["education"],
    shortcuts: [
      {
        name: "Mulai simulasi",
        short_name: "Simulasi",
        description: "Mulai simulasi SKD 110 soal",
        url: "/simulasi",
        icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
    ],
    screenshots: [
      { src: "/screenshots/wide.png", sizes: "1280x1000", type: "image/png", form_factor: "wide", label: "Soal figural dengan navigasi soal" },
      { src: "/screenshots/narrow.png", sizes: "780x1688", type: "image/png", form_factor: "narrow", label: "Soal bacaan di ponsel" },
    ],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
