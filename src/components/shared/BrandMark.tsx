import Link from "next/link";

export function BrandOrb({
  size = 30,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle
        cx="16"
        cy="16"
        r="12.5"
        stroke="rgba(226,232,240,0.85)"
        strokeWidth="1.2"
      />
      <circle
        cx="16"
        cy="16"
        r="8"
        stroke="rgba(148,163,184,0.45)"
        strokeWidth="1"
      />
      <circle
        cx="27.5"
        cy="11"
        r="2.2"
        fill="#93c5fd"
        className="origin-center transition-transform duration-500 group-hover:rotate-[60deg] motion-reduce:transition-none"
        style={{ transformOrigin: "16px 16px" }}
      />
    </svg>
  );
}

/** Ring-and-satellite logo with the stacked wordmark, shared by the header and footer. */
export function BrandMark({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label="Game Portal home"
      className={`group inline-flex min-h-11 items-center gap-3 rounded-lg py-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-400 ${className}`}
    >
      <BrandOrb />
      <span className="flex flex-col leading-none">
        <span className="font-[family-name:var(--font-display)] text-[15px] font-light uppercase tracking-[0.42em] text-white [font-stretch:118%]">
          Game
        </span>
        <span className="mt-1 font-[family-name:var(--font-display)] text-[11px] uppercase tracking-[0.3em] text-blue-300 [font-stretch:112%]">
          Portal
        </span>
      </span>
    </Link>
  );
}
