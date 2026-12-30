'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useAuth, LoginModal } from '@/components/auth';
import { LostIcon, StatusScreen } from '@/components/shared/StatusScreen';
import { EventCatalog } from '@/components/admin/EventCatalog';
import { BTN_SECONDARY } from '@/components/admin/ui';
import { useNextRewardChange } from '@/hooks/useVietnamDate';
import type { EventOverview } from '@/app/api/admin/events/route';

function CatalogRequest() {
  const t = useTranslations('admin');
  const nextChange = useNextRewardChange();
  const [data, setData] = useState<EventOverview | 'denied' | 'error' | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!nextChange) return;
    const controller = new AbortController();
    async function load() {
      try {
        const res = await fetch('/api/admin/events', { cache: 'no-store', signal: controller.signal });
        if (res.status === 401 || res.status === 403) return setData('denied');
        if (!res.ok) return setData('error');
        setData(await res.json());
      } catch {
        if (!controller.signal.aborted) setData('error');
      }
    }
    void load();
    return () => controller.abort();
  }, [attempt, nextChange]);

  if (data === 'denied')
    return (
      <StatusScreen
        code="403"
        title={t('denied.title')}
        message={t('denied.message')}
        icon={<LostIcon />}
        actions={[{ label: t('home'), href: '/', primary: true }]}
      />
    );
  if (data === 'error')
    return (
      <div role="alert" className="mx-auto flex min-h-60 items-center justify-center gap-4">
        {t('loadError')}
        <button className={BTN_SECONDARY} onClick={() => setAttempt((n) => n + 1)}>
          {t('refresh')}
        </button>
      </div>
    );
  if (!data) return <div aria-busy="true" className="min-h-[70vh]" />;
  return <EventCatalog data={data} refresh={() => setAttempt((n) => n + 1)} />;
}

export default function EventsAdminPage() {
  const { user, isLoading } = useAuth();
  const t = useTranslations('admin');
  if (isLoading) return <div className="min-h-[70vh]" />;
  if (!user)
    return (
      <>
        <StatusScreen
          code={t('code')}
          title={t('signIn.title')}
          message={t('signIn.message')}
          icon={<LostIcon />}
          actions={[{ label: t('home'), href: '/', primary: true }]}
        />
        <LoginModal allowClose title={t('signIn.modal')} />
      </>
    );
  return <CatalogRequest key={user.id} />;
}
