"use client";

import type { ReactNode } from "react";
import { IntlProvider, useLocale, useMessages, useTimeZone } from "next-intl";

type Tree = { [key: string]: unknown };

const isTree = (value: unknown): value is Tree =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function merge(base: Tree, extra: Tree): Tree {
  const out: Tree = { ...base };
  for (const [key, value] of Object.entries(extra)) {
    const current = out[key];
    out[key] = isTree(current) && isTree(value) ? merge(current, value) : value;
  }
  return out;
}

/**
 * Adds route-scoped namespaces (`play.<game>`, `admin`) on top of the messages the root
 * layout already ships, so those pages read them without every page carrying them.
 */
export function ExtraMessages({ messages, children }: { messages: Tree; children: ReactNode }) {
  const parent = useMessages() as unknown as Tree;
  const locale = useLocale();
  const timeZone = useTimeZone();
  return (
    <IntlProvider locale={locale} timeZone={timeZone} messages={merge(parent, messages) as never}>
      {children}
    </IntlProvider>
  );
}
