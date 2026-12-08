import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/server/modules/auth/auth.service';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { ScholarshipListClient } from '@/components/scholarships/ScholarshipListClient';
import { EnquiryForm } from '@/components/forms/EnquiryForm';

export const dynamic = 'force-dynamic';

export default async function ScholarshipsPage() {
  const [scholarships, user] = await Promise.all([
    prisma.scholarship.findMany({
      where: { deletedAt: null, isPublished: true },
      orderBy: { createdAt: 'desc' },
    }),
    getCurrentUser(),
  ]);

  const serialized = scholarships.map((s) => ({
    ...s,
    deadlineDate: s.deadlineDate ? s.deadlineDate.toISOString() : null,
  }));

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />

      <main className="flex-1 bg-slate-50">
        <section className="bg-navy-900 py-10 text-white">
          <div className="container-page">
            <span className="text-xs font-bold uppercase tracking-wider text-gold-300">
              Financial Aid &amp; Concessions
            </span>
            <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">
              Scholarships &amp; Fee Support Schemes
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">
              Explore Tamil Nadu Government concessions, First Graduate waivers, and ASK Rural Merit Grants. Eligible students can apply directly from their Student Portal.
            </p>
          </div>
        </section>

        <section className="container-page py-10 space-y-12">
          <ScholarshipListClient
            scholarships={serialized}
            isStudentLoggedIn={Boolean(user?.studentId)}
          />

          <div className="max-w-2xl mx-auto">
            <EnquiryForm
              defaultSource="SCHOLARSHIP_ENQUIRY"
              title="Need Help Checking Scholarship Eligibility?"
              compact
            />
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
