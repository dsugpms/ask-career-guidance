import prisma from '@/lib/prisma';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { CollegeDirectoryClient } from '@/components/directory/CollegeDirectoryClient';

export const dynamic = 'force-dynamic';

export default async function CollegesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; stream?: string }>;
}) {
  const sp = await searchParams;

  const colleges = await prisma.college.findMany({
    where: { deletedAt: null, isPublished: true },
    include: {
      university: { select: { name: true, shortName: true } },
      courses: {
        where: { deletedAt: null, isPublished: true },
        include: {
          feeStructures: { orderBy: { tuitionFeePerYear: 'asc' } },
        },
      },
    },
    orderBy: [{ isFeatured: 'desc' }, { name: 'asc' }],
  });

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 bg-slate-50">
        <section className="bg-navy-900 py-10 text-white">
          <div className="container-page">
            <span className="text-xs font-bold uppercase tracking-wider text-gold-300">
              Verified Institution Directory
            </span>
            <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">
              Partner Colleges &amp; Campuses
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">
              Search accredited Engineering, Medical, Nursing, Allied Health, Agriculture and Arts &amp; Science colleges across Tamil Nadu with transparent fee structures and hostel details.
            </p>
          </div>
        </section>

        <section className="container-page py-10">
          <CollegeDirectoryClient
            initialColleges={colleges}
            initialQuery={sp.q ?? ''}
            initialStream={sp.stream ?? ''}
          />
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
