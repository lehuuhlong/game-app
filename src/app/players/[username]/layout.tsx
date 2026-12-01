import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export async function generateMetadata({ params }: { params: Promise<{ username: string }> }): Promise<Metadata> {
  const { username } = await params;
  const name = decodeURIComponent(username);
  return {
    title: `${name} — Player profile · Game Portal`,
    description: `${name}'s records, duel ledger and match history on Game Portal.`,
  };
}

export default function PlayerLayout({ children }: { children: ReactNode }) {
  return children;
}
