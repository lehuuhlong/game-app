import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";

/**
 * The logo: one ô-li square from the notebook with a Caro move inked in it, the visitor's
 * blue X and the red O that answers it. Strokes draw themselves on when the page loads.
 */
export function BrandOrb({
  size = 32,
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
      <rect x="1.5" y="1.5" width="29" height="29" rx="4" fill="#fff" stroke="#26379a" strokeWidth="1.6" />
      <path d="M16 2v28M2 16h28" stroke="rgb(122 98 196 / 0.35)" strokeWidth="1" />
      <path
        d="M5.4 5.6c1.9 2 3.8 4.1 5.7 6.1M11 5.3c-1.9 2.2-3.9 4.3-5.8 6.4"
        stroke="#26379a"
        strokeWidth="2.2"
        strokeLinecap="round"
        pathLength={1}
        className="ink-draw"
      />
      <path
        d="M23.8 19.2c2.6.2 3.9 2.1 3.4 4.3-.5 2.1-2.6 3.3-4.6 2.8-2-.5-3-2.6-2.4-4.5.4-1.5 1.6-2.4 3.2-2.6"
        stroke="#cf2f46"
        strokeWidth="2.1"
        strokeLinecap="round"
        pathLength={1}
        className="ink-draw [--draw-delay:0.3s]"
      />
    </svg>
  );
}

/** Logo square with the hand-lettered wordmark, shared by the header and footer. */
export function BrandMark({ className = "" }: { className?: string }) {
  const t = useTranslations("nav");
  return (
    <Link
      href="/"
      aria-label={t("brandHome")}
      className={`group inline-flex min-h-11 shrink-0 items-center gap-2.5 rounded-lg py-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent ${className}`}
    >
      <BrandOrb className="transition-transform duration-300 group-hover:-rotate-6" />
      <span className="font-hand text-[21px] font-bold leading-none tracking-tight text-accent sm:text-[23px]">
        Game Portal
      </span>
    </Link>
  );
}
