import Link from 'next/link';
import { Building2, ExternalLink, MapPin } from 'lucide-react';
import prisma from '@/lib/prisma';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';

export const dynamic = 'force-dynamic';

export default async function UniversitiesPage() {
  const universities = await prisma.university.findMany({
    where: { deletedAt: null, isPublished: true },
    include: {
      colleges: {
        where: { deletedAt: null, isPublished: true },
        select: { id: true, name: true, slug: true, city: true },
      },
    },
    orderBy: { name: 'asc' },
  });

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />

      <main className="flex-1 bg-slate-50">
        <section className="bg-navy-900 py-10 text-white">
          <div className="container-page">
            <span className="text-xs font-bold uppercase tracking-wider text-gold-300">
              Affiliating &amp; State Universities
            </span>
            <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">
              Recognised Universities
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">
              All partner colleges guided by ASK Career Guidance operate under recognised state, central, or statutory universities.
            </p>
          </div>
        </section>

        <section className="container-page py-10 grid gap-6 md:grid-cols-2">
          {universities.map((u) => (
            <article key={u.id} className="card-surface p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-navy-900 text-gold-300">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-royal-600">
                      {u.type} University
                    </span>
                    <h2 className="font-display text-lg font-bold text-navy-900">{u.name}</h2>
                  </div>
                </div>
                {u.accreditation && (
                  <span className="rounded bg-gold-50 border border-gold-200 px-2.5 py-1 text-xs font-semibold text-gold-800">
                    {u.accreditation}
                  </span>
                )}
              </div>

              <p className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                <MapPin className="h-3.5 w-3.5" />
                {u.city}, {u.state}
              </p>

              {u.overview && <p className="text-sm text-slate-600">{u.overview}</p>}

              <div className="border-t border-slate-100 pt-3">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Guided Colleges Under {u.shortName || u.name} ({u.colleges.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {u.colleges.map((c) => (
                    <Link
                      key={c.id}
                      href={`/colleges/${c.slug}`}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-navy-900 hover:border-royal-300 hover:text-royal-700"
                    >
                      {c.name}
                    </Link>
                  ))}
                </div>
              </div>

              {u.website && (
                <a
                  href={u.website}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-royal-600 hover:underline"
                >
                  Official University Portal <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </article>
          ))}
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
