import Link from 'next/link';
import { Clock, GraduationCap, MapPin, ArrowRight } from 'lucide-react';
import prisma from '@/lib/prisma';
import { formatINR } from '@/lib/format';
import { STREAMS } from '@/lib/constants';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';

export const dynamic = 'force-dynamic';

export default async function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ stream?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const activeStream = sp.stream?.trim() || '';
  const query = sp.q?.trim() || '';

  const courses = await prisma.course.findMany({
    where: {
      deletedAt: null,
      isPublished: true,
      ...(activeStream ? { stream: activeStream } : {}),
      ...(query
        ? {
            OR: [
              { name: { contains: query } },
              { college: { name: { contains: query } } },
              { college: { city: { contains: query } } },
            ],
          }
        : {}),
    },
    include: {
      college: { select: { name: true, slug: true, city: true, accreditation: true } },
      eligibilityRules: true,
      feeStructures: { orderBy: { tuitionFeePerYear: 'asc' } },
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
              Course Discovery
            </span>
            <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">
              Explore Degree &amp; Professional Programmes
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">
              Filter verified undergraduate and postgraduate programmes by stream, duration, eligibility criteria and transparent tuition fees.
            </p>
          </div>
        </section>

        <section className="container-page py-8 space-y-6">
          <form method="GET" className="card-surface p-4 flex flex-wrap items-center gap-3">
            <input
              type="text"
              name="q"
              defaultValue={query}
              placeholder="Search course title, college or city..."
              className="input-field flex-1 min-w-[220px]"
            />
            <select name="stream" defaultValue={activeStream} className="input-field sm:w-64">
              <option value="">All Academic Streams</option>
              {STREAMS.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.label}
                </option>
              ))}
            </select>
            <button type="submit" className="btn-primary">
              Filter Courses
            </button>
            {(activeStream || query) && (
              <Link href="/courses" className="btn-secondary">
                Reset
              </Link>
            )}
          </form>

          <p className="text-sm text-slate-600">
            Found <span className="font-bold text-navy-900">{courses.length}</span> courses
          </p>

          <div className="grid gap-5 md:grid-cols-2">
            {courses.map((course) => {
              const firstFee = course.feeStructures[0];
              const firstElig = course.eligibilityRules[0];

              return (
                <article key={course.id} className="card-surface p-6 flex flex-col justify-between space-y-4">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-royal-50 px-2.5 py-0.5 text-xs font-semibold text-royal-700">
                        {course.degreeLevel} • {course.stream.replace(/_/g, ' ')}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                        <Clock className="h-3.5 w-3.5" />
                        {course.durationYears} Years
                      </span>
                    </div>

                    <h2 className="font-display text-lg font-bold text-navy-900">{course.name}</h2>

                    <p className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
                      <MapPin className="h-3.5 w-3.5 text-gold-600" />
                      <Link href={`/colleges/${course.college.slug}`} className="hover:text-royal-600 hover:underline">
                        {course.college.name} ({course.college.city})
                      </Link>
                    </p>

                    {course.overview && (
                      <p className="text-sm text-slate-600">{course.overview}</p>
                    )}

                    {firstElig && (
                      <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-700">
                        <span className="font-bold text-navy-900">Eligibility:</span> Minimum{' '}
                        {firstElig.minimumPercent}% ({firstElig.requiredSubjects})
                      </div>
                    )}
                  </div>

                  <div className="border-t border-slate-100 pt-4 flex items-center justify-between gap-3">
                    <div>
                      <span className="block text-[11px] font-semibold uppercase text-slate-400">
                        {firstFee ? firstFee.quotaType : 'Fee Band'}
                      </span>
                      <span className="text-sm font-bold text-navy-900">
                        {firstFee ? `${formatINR(firstFee.tuitionFeePerYear)} / year` : 'View Profile'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link href={`/colleges/${course.college.slug}`} className="btn-secondary py-2 px-3 text-xs">
                        College Info
                      </Link>
                      <Link href="/apply" className="btn-primary py-2 px-3 text-xs">
                        <GraduationCap className="h-3.5 w-3.5" />
                        Apply
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
