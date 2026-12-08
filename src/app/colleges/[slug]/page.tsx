import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  MapPin,
  Building2,
  Award,
  CheckCircle2,
  Home,
  GraduationCap,
  ArrowLeft,
  Clock,
  Shield,
} from 'lucide-react';
import prisma from '@/lib/prisma';
import { formatINR } from '@/lib/format';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { EnquiryForm } from '@/components/forms/EnquiryForm';

export const dynamic = 'force-dynamic';

export default async function CollegeProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const college = await prisma.college.findUnique({
    where: { slug },
    include: {
      university: true,
      campuses: true,
      departments: true,
      courses: {
        where: { deletedAt: null, isPublished: true },
        include: {
          department: { select: { name: true } },
          eligibilityRules: true,
          feeStructures: { orderBy: { tuitionFeePerYear: 'asc' } },
        },
      },
    },
  });

  if (!college || college.deletedAt || !college.isPublished) {
    notFound();
  }

  const highlights: string[] = college.highlights ? JSON.parse(college.highlights) : [];
  const facilities: string[] = college.facilities ? JSON.parse(college.facilities) : [];

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />

      <main className="flex-1 bg-slate-50">
        {/* Header Banner */}
        <section className="bg-navy-900 py-10 text-white">
          <div className="container-page space-y-4">
            <Link
              href="/colleges"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-300 hover:text-gold-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to College Directory
            </Link>

            <div className="flex flex-wrap items-start justify-between gap-6">
              <div className="max-w-3xl space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-royal-600/30 border border-royal-400/40 px-2.5 py-0.5 text-xs font-semibold text-royal-100">
                    {college.institutionType.replace(/_/g, ' ')}
                  </span>
                  {college.accreditation && (
                    <span className="rounded bg-gold-500/20 border border-gold-400/40 px-2.5 py-0.5 text-xs font-semibold text-gold-200">
                      {college.accreditation}
                    </span>
                  )}
                </div>
                <h1 className="font-display text-2xl font-bold sm:text-4xl">{college.name}</h1>
                <div className="flex flex-wrap items-center gap-4 text-sm text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-gold-400" />
                    {college.city}, {college.district}, {college.state}
                  </span>
                  {college.university && (
                    <span className="inline-flex items-center gap-1.5">
                      <Building2 className="h-4 w-4 text-gold-400" />
                      Affiliated to {college.university.name}
                    </span>
                  )}
                  {college.establishedYear && (
                    <span className="inline-flex items-center gap-1.5">
                      <Award className="h-4 w-4 text-gold-400" />
                      Est. {college.establishedYear}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <Link href="/apply" className="btn-gold">
                  Apply to This College
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Body Content */}
        <section className="container-page py-10 grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-8">
            {/* Overview & Highlights */}
            <div className="card-surface p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-navy-900">
                Institution Overview
              </h2>
              <p className="text-sm leading-relaxed text-slate-700">{college.overview}</p>

              {highlights.length > 0 && (
                <div className="pt-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                    Key Highlights
                  </h3>
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {highlights.map((h) => (
                      <li key={h} className="flex items-start gap-2 text-sm text-slate-700">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Courses, Eligibility & Fee Structures */}
            <div className="card-surface p-6 space-y-5">
              <div>
                <h2 className="font-display text-xl font-bold text-navy-900">
                  Courses, Eligibility &amp; Fee Structures (2026–27)
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Admin-maintained tuition and hostel fee estimates by admission quota.
                </p>
              </div>

              <div className="space-y-4">
                {college.courses.map((course) => (
                  <div key={course.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-5 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span className="text-xs font-semibold text-royal-600">
                          {course.degreeLevel} • {course.stream.replace(/_/g, ' ')}
                        </span>
                        <h3 className="font-display text-lg font-bold text-navy-900">
                          {course.name}
                        </h3>
                      </div>
                      <div className="flex items-center gap-3 text-xs font-medium text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {course.durationYears} Years
                        </span>
                        {course.intakeSeats && (
                          <span className="inline-flex items-center gap-1">
                            <GraduationCap className="h-3.5 w-3.5" />
                            {course.intakeSeats} Seats
                          </span>
                        )}
                      </div>
                    </div>

                    {course.overview && (
                      <p className="text-sm text-slate-600">{course.overview}</p>
                    )}

                    {/* Eligibility */}
                    {course.eligibilityRules.map((rule) => (
                      <div key={rule.id} className="rounded-lg border border-navy-100 bg-white p-3.5 text-xs space-y-1">
                        <p className="font-bold text-navy-900">
                          Eligibility: Minimum {rule.minimumPercent}% • {rule.requiredSubjects}
                        </p>
                        {rule.entranceExam && (
                          <p className="text-slate-600">Admission Mode: {rule.entranceExam}</p>
                        )}
                      </div>
                    ))}

                    {/* Fee Table */}
                    {course.feeStructures.length > 0 && (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="border-b border-slate-200 text-slate-500">
                              <th className="py-2 pr-3 font-semibold">Admission Quota</th>
                              <th className="py-2 pr-3 font-semibold">Tuition / Year</th>
                              <th className="py-2 pr-3 font-semibold">Hostel / Year</th>
                              <th className="py-2 font-semibold">Other Fees</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200/70">
                            {course.feeStructures.map((fee) => (
                              <tr key={fee.id} className="text-navy-900">
                                <td className="py-2.5 pr-3 font-semibold">{fee.quotaType}</td>
                                <td className="py-2.5 pr-3 font-bold text-royal-700">
                                  {formatINR(fee.tuitionFeePerYear)}
                                </td>
                                <td className="py-2.5 pr-3">{formatINR(fee.hostelFeePerYear)}</td>
                                <td className="py-2.5">{formatINR(fee.otherFees)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Campuses, Hostel & Facilities */}
            <div className="card-surface p-6 space-y-5">
              <h2 className="font-display text-xl font-bold text-navy-900">
                Campuses, Hostel &amp; Facilities
              </h2>

              <div className="grid gap-4 sm:grid-cols-2">
                {college.campuses.map((camp) => (
                  <div key={camp.id} className="rounded-lg border border-slate-200 p-4 space-y-1.5">
                    <p className="font-semibold text-sm text-navy-900">{camp.name}</p>
                    <p className="text-xs text-slate-600">{camp.address}</p>
                    <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-medium text-emerald-700">
                      {camp.hostelBoys && <span>• Boys Hostel</span>}
                      {camp.hostelGirls && <span>• Girls Hostel</span>}
                      {camp.transport && <span>• Bus Transport</span>}
                    </div>
                  </div>
                ))}
              </div>

              {college.hostelDetails && (
                <div className="rounded-lg border border-gold-200 bg-gold-50/50 p-4 flex items-start gap-3">
                  <Home className="mt-0.5 h-5 w-5 shrink-0 text-gold-700" />
                  <div>
                    <p className="text-sm font-bold text-navy-900">Residential Hostel Details</p>
                    <p className="mt-1 text-xs text-slate-700">{college.hostelDetails}</p>
                  </div>
                </div>
              )}

              {facilities.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {facilities.map((fac) => (
                    <span
                      key={fac}
                      className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-navy-800"
                    >
                      {fac}
                    </span>
                  ))}
                </div>
              )}

              {college.placementSummary && (
                <div className="rounded-lg border border-slate-200 bg-navy-50/50 p-4 flex items-start gap-3">
                  <Shield className="mt-0.5 h-5 w-5 shrink-0 text-navy-800" />
                  <div>
                    <p className="text-sm font-bold text-navy-900">Placements &amp; Career Outcomes</p>
                    <p className="mt-1 text-xs text-slate-700">{college.placementSummary}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Sticky Right Enquiry Sidebar */}
          <aside className="lg:col-span-4 space-y-6">
            <div className="lg:sticky lg:top-24 space-y-4">
              <EnquiryForm
                title={`Enquire About ${college.shortCode || college.name}`}
                defaultCollege={college.name}
                defaultStream={college.courses[0]?.stream || ''}
                defaultCourse={college.courses[0]?.name || ''}
                compact
              />
              <div className="card-surface p-5 space-y-3">
                <h3 className="font-display text-sm font-bold text-navy-900">
                  Ready to Apply Formally?
                </h3>
                <p className="text-xs text-slate-600">
                  Register via Mobile OTP to shortlist this campus in your official ASK Application and upload marksheets privately.
                </p>
                <Link href="/apply" className="btn-royal w-full text-center">
                  Start Student Application
                </Link>
              </div>
            </div>
          </aside>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
