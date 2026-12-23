/** Ornamen dekoratif gaya riso: dua tinta bertumpuk dan sedikit meleset, seperti cetakan dua warna. */
export function RisoArt({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`relative isolate ${className}`}>
      <div className="halftone absolute -right-2 top-4 h-28 w-28 opacity-40" />
      <div className="halftone-pink absolute -left-2 bottom-2 h-24 w-32 opacity-50" />
      <div className="animate-drift absolute left-[8%] top-[6%] size-[58%] rounded-full bg-secondary mix-blend-multiply" />
      <div className="animate-drift absolute bottom-[4%] right-[6%] size-[54%] rounded-full bg-primary mix-blend-multiply [animation-delay:-4s]" />
      <svg className="absolute inset-0 m-auto w-[46%] text-white drop-shadow-[3px_3px_0_var(--color-secondary)]" viewBox="0 0 256 256">
        <path fill="currentColor" d="M201.54 54.46A104 104 0 1 0 232.00 128.00L194.00 128.00A66 66 0 1 1 174.67 81.33ZM164 128V160H218V128Z" />
        <circle cx="116" cy="128" r="24" fill="var(--color-primary)" />
      </svg>
    </div>
  );
}
