import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

/**
 * Locale-aware `Link`, `useRouter`, `usePathname` and `redirect`: hrefs are written without a
 * locale (`/games`) and get the current one's prefix; `usePathname` returns the path without it.
 * Use these instead of `next/link` and the path helpers of `next/navigation`.
 */
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
