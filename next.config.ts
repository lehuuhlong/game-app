import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// Interface languages: the request config picks the language from the cookie or Accept-Language.
const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const isDev = process.env.NODE_ENV !== "production";

/** The Socket.io server (Railway): its HTTP origin for REST polls and its WebSocket origin. */
function socketOrigins(): string[] {
  const raw = process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:4000";
  try {
    const url = new URL(raw);
    const ws = `${url.protocol === "https:" ? "wss:" : "ws:"}//${url.host}`;
    return [url.origin, ws];
  } catch {
    return [];
  }
}

/**
 * Content Security Policy. Inline scripts stay allowed because Next.js streams its own inline
 * bootstrap scripts (and the layout's engine flag); everything else is limited to this site,
 * the socket server and Vercel Analytics. `frame-ancestors 'none'` keeps the PIN dialog from
 * being framed (clickjacking).
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://va.vercel-scripts.com`,
  "style-src 'self' 'unsafe-inline'",
  // Avatars are data URLs or /api/users/<id>/avatar; very old ones redirect to an https URL.
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src 'self' ${socketOrigins().join(" ")} https://vitals.vercel-insights.com${isDev ? " ws://localhost:* http://localhost:*" : ""}`,
  "media-src 'self' blob: data:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  // Only when the socket server is on https too (a local `npm start` talks to http://localhost).
  ...(!isDev && socketOrigins()[0]?.startsWith("https:") ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }]),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default withNextIntl(nextConfig);
