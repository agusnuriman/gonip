/** Logo GoNIP: huruf G yang memeluk bulatan jawaban terpilih, plus nama dalam huruf aplikasi. */
export function Logo({ tagline, inverse = false }: { tagline?: string; inverse?: boolean }) {
  return (
    <p className="flex items-center gap-2">
      <svg aria-hidden="true" className="h-7 w-7 shrink-0" viewBox="0 0 256 256">
        <path
          d="M201.54 54.46A104 104 0 1 0 232.00 128.00L194.00 128.00A66 66 0 1 1 174.67 81.33ZM164 128V160H218V128Z"
          fill={inverse ? "#FFFFFF" : "#2C40A7"}
        />
        <circle cx="116" cy="128" fill="#F237A1" r="24" />
      </svg>
      <span className={`text-lg font-bold tracking-tight ${inverse ? "text-white" : "text-secondary"}`}>GoNIP</span>
      {tagline ? <span className="text-sm text-ink-soft">{tagline}</span> : null}
    </p>
  );
}
