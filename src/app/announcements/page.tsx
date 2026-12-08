import { Bell, Pin } from 'lucide-react';
import prisma from '@/lib/prisma';
import { formatDate } from '@/lib/format';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';

export const dynamic = 'force-dynamic';

export default async function AnnouncementsPage() {
  const announcements = await prisma.announcement.findMany({
    where: { isPublished: true },
    orderBy: [{ isPinned: 'desc' }, { publishedAt: 'desc' }],
  });

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 bg-slate-50">
        <section className="bg-navy-900 py-10 text-white">
          <div className="container-page">
            <span className="text-xs font-bold uppercase tracking-wider text-gold-300">
              Official Notices
            </span>
            <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">
              Announcements &amp; Admission Deadlines
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">
              Live counselling alerts, scholarship dates, and seminar updates managed directly by ASK administrators.
            </p>
          </div>
        </section>

        <section className="container-page py-10 max-w-4xl space-y-4">
          {announcements.map((ann) => (
            <article key={ann.id} className="card-surface p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-royal-50 px-3 py-1 text-xs font-semibold text-royal-700">
                    <Bell className="h-3.5 w-3.5" />
                    {ann.category.replace(/_/g, ' ')}
                  </span>
                  {ann.isPinned && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-gold-50 border border-gold-200 px-2.5 py-0.5 text-xs font-semibold text-gold-800">
                      <Pin className="h-3 w-3" />
                      Pinned
                    </span>
                  )}
                </div>
                <span className="text-xs text-slate-500">
                  Published {formatDate(ann.publishedAt)}
                </span>
              </div>
              <h2 className="font-display text-xl font-bold text-navy-900">{ann.title}</h2>
              <p className="text-sm font-medium text-slate-700">{ann.summary}</p>
              <p className="text-sm leading-relaxed text-slate-600">{ann.content}</p>
            </article>
          ))}
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
