import type { ReactNode } from "react";
import { getMessages, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/config";
import { ExtraMessages } from "@/components/shared/ExtraMessages";

/**
 * Namespaces the root layout leaves out of every page's client payload: the per-game screen
 * copy (`play`, ~half of all messages) and the admin console. Pages that read them wrap
 * their client components in `ScopedMessages`. Secret season conditions are rendered only
 * on the server after discovery or admin authorization.
 */
export const ROUTE_SCOPED_NAMESPACES = ["play", "admin", "seasonConditions"] as const;

type Tree = Record<string, unknown>;

/** `play.common` and `play.room` are shared by every game screen. */
const PLAY_SHARED = ["common", "room"];

/**
 * Nested provider for a route: the `play.<id>` namespaces of the listed games (plus the
 * shared ones) and/or whole top-level namespaces such as `admin`.
 */
export async function ScopedMessages({
  locale,
  games = [],
  namespaces = [],
  children,
}: {
  locale: string;
  games?: string[];
  namespaces?: string[];
  children: ReactNode;
}) {
  const lang = locale as Locale;
  setRequestLocale(lang);
  const all = (await getMessages({ locale: lang })) as unknown as Tree;
  const picked: Tree = {};
  for (const name of namespaces) picked[name] = all[name];
  if (games.length > 0) {
    const play = (all.play ?? {}) as Tree;
    const scoped: Tree = {};
    for (const key of [...PLAY_SHARED, ...games]) scoped[key] = play[key];
    picked.play = scoped;
  }
  return <ExtraMessages messages={picked}>{children}</ExtraMessages>;
}

/** Layout for a game route: `play.common`, `play.room` and the game's own namespace. */
export function gameLayout(game: string) {
  return async function GameLayout({
    children,
    params,
  }: {
    children: ReactNode;
    params: Promise<{ locale: string }>;
  }) {
    const { locale } = await params;
    return (
      <ScopedMessages locale={locale} games={[game]}>
        {children}
      </ScopedMessages>
    );
  };
}
