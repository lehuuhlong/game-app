import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { getLocale, getTranslations } from 'next-intl/server';
import { alternates } from '@/i18n/metadata';

export async function generateMetadata({ params }: { params: Promise<{ username: string }> }): Promise<Metadata> {
  const { username } = await params;
  const name = decodeURIComponent(username);
  const [t, locale] = await Promise.all([getTranslations('profile.meta'), getLocale()]);
  return {
    title: t('title', { name }),
    description: t('description', { name }),
    alternates: alternates(`/players/${encodeURIComponent(name)}`, locale),
  };
}

export default function PlayerLayout({ children }: { children: ReactNode }) {
  return children;
}
