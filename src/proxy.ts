import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

/** Locale routing for pages (see src/i18n/routing.ts). API routes and files are left alone. */
export default createMiddleware(routing);

export const config = {
  // Everything but API routes, Next internals, Vercel internals and paths with a file extension.
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
