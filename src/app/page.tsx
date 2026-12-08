import Link from 'next/link';
import {
  ArrowRight,
  Search,
  ShieldCheck,
  GraduationCap,
  Building2,
  Award,
  FileCheck2,
  Compass,
  MapPin,
  Bell,
  Quote,
  CheckCircle2,
  Calculator,
  BookOpen,
  Users,
} from 'lucide-react';
import prisma from '@/lib/prisma';
import { formatDate, formatINR } from '@/lib/format';
import { STREAMS } from '@/lib/constants';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { EnquiryForm } from '@/components/forms/EnquiryForm';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [banner, featuredColleges, announcements, testimonials, faqs, collegeCount, courseCount, scholarshipCount] =
    await Promise.all([
      prisma.banner.findFirst({ where: { placement: 'HOME_HERO', isActive: true }, orderBy: { sortOrder: 'asc' } }),
      prisma.college.findMany({
        where: { deletedAt: null, isPublished: true, isFeatured: true },
        include: {
          university: { select: { shortName: true } },
          courses: {
            where: { deletedAt: null, isPublished: true },
            include: { feeStructures: { orderBy: { tuitionFeePerYear: 'asc' }, take: 1 } },
          },
        },
        take: 6,
      }),
      prisma.announcement.findMany({
        where: { isPublished: true },
        orderBy: [{ isPinned: 'desc' }, { publishedAt: 'desc' }],
        take: 3,
      }),
      prisma.testimonial.findMany({ where: { isPublished: true }, take: 3 }),
      prisma.faqItem.findMany({ where: { isPublished: true }, orderBy: { sortOrder: 'asc' }, take: 4 }),
      prisma.college.count({ where: { deletedAt: null, isPublished: true } }),
      prisma.course.count({ where: { deletedAt: null, isPublished: true } }),
      prisma.scholarship.count({ where: { deletedAt: null, isPublished: true } }),
    ]);

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-navy-950 text-white">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(34,71,227,0.22),transparent_55%),radial-gradient(circle_at_bottom_left,rgba(196,148,63,0.16),transparent_50%)]" />
          <div className="container-page relative py-14 sm:py-20 lg:py-24">
            <div className="grid items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7 space-y-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-gold-400/40 bg-navy-900/80 px-3.5 py-1.5 text-xs font-semibold text-gold-300">
                  <ShieldCheck className="h-4 w-4" />
                  <span>ASK Career Guidance • Perambalur, Tamil Nadu</span>
                </div>

                <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl lg:leading-[1.12]">
                  {banner?.title ??
                    'Structured Career Guidance & Verified College Admissions for 2026–27'}
                </h1>

                <p className="max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                  {banner?.subtitle ??
                    'Explore accredited Engineering, Medical, Nursing, Allied Health, and Agriculture colleges with transparent fee comparison, TNEA/NEET cutoff tools, and a guided student application portal.'}
                </p>

                <div className="flex flex-wrap gap-3 pt-1">
                  <Link href="/apply" className="btn-gold px-6 py-3 text-base">
                    Apply Now
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/contact?intent=counselling"
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-500 bg-navy-900/70 px-6 py-3 text-base font-semibold text-white transition-colors hover:border-gold-400 hover:bg-navy-800"
                  >
                    Book Counselling
                  </Link>
                </div>

                {/* Searchable Course & College Discovery Bar */}
                <form
                  action="/colleges"
                  method="GET"
                  className="mt-4 rounded-xl border border-navy-700 bg-white p-2 shadow-elevated"
                >
                  <div className="grid gap-2 sm:grid-cols-12">
                    <div className="relative sm:col-span-6">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        name="q"
                        placeholder="Search college, course or city..."
                        className="w-full rounded-lg border-0 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-navy-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-royal-600"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <select
                        name="stream"
                        className="w-full rounded-lg border-0 bg-slate-50 px-3 py-2.5 text-sm text-navy-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-royal-600"
                      >
                        <option value="">All Academic Streams</option>
                        {STREAMS.map((s) => (
                          <option key={s.code} value={s.code}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <button type="submit" className="btn-royal w-full py-2.5">
                        Search
                      </button>
                    </div>
                  </div>
                </form>
              </div>

              {/* Trust & Live Directory Summary Panel */}
              <div className="lg:col-span-5">
                <div className="rounded-2xl border border-navy-700/80 bg-navy-900/90 p-6 shadow-elevated space-y-5">
                  <div className="flex items-center justify-between border-b border-navy-800 pb-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-gold-300">
                        Admissions Ecosystem
                      </p>
                      <h2 className="mt-1 font-display text-xl font-bold text-white">
                        Verified Guidance Desk
                      </h2>
                    </div>
                    <GraduationCap className="h-9 w-9 text-gold-400" />
                  </div>

                  <div className="grid grid-cols-2 gap-3.5">
                    <div className="rounded-xl border border-navy-800 bg-navy-950/70 p-4">
                      <p className="text-2xl font-bold text-white">{collegeCount}+</p>
                      <p className="mt-0.5 text-xs text-slate-400">Partner Institutions</p>
                    </div>
                    <div className="rounded-xl border border-navy-800 bg-navy-950/70 p-4">
                      <p className="text-2xl font-bold text-gold-300">{courseCount}+</p>
                      <p className="mt-0.5 text-xs text-slate-400">Verified Programmes</p>
                    </div>
                    <div className="rounded-xl border border-navy-800 bg-navy-950/70 p-4">
                      <p className="text-2xl font-bold text-white">{scholarshipCount}</p>
                      <p className="mt-0.5 text-xs text-slate-400">Active Scholarships</p>
                    </div>
                    <div className="rounded-xl border border-navy-800 bg-navy-950/70 p-4">
                      <p className="text-2xl font-bold text-emerald-400">100%</p>
                      <p className="mt-0.5 text-xs text-slate-400">Transparent Fee Data</p>
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-1 text-xs text-slate-300">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-gold-400" />
                      <span>TNEA, NEET-UG, TNAU &amp; Paramedical Counselling Support</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-gold-400" />
                      <span>Private Document Verification &amp; Unique Application Tracking</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-gold-400" />
                      <span>Optional Consent-Based Parent Progress Access</span>
                    </div>
                  </div>

                  <div className="pt-1">
                    <Link
                      href="/career-guidance"
                      className="flex w-full items-center justify-between rounded-lg border border-gold-400/30 bg-gold-500/10 px-4 py-2.5 text-sm font-semibold text-gold-300 hover:bg-gold-500/20"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Calculator className="h-4 w-4" />
                        Try 2026 Cutoff &amp; Eligibility Calculator
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Explore Academic Streams */}
        <section className="py-12 sm:py-16 bg-white border-b border-slate-200">
          <div className="container-page">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-royal-600">
                  Academic Pathways
                </span>
                <h2 className="mt-1 font-display text-2xl font-bold text-navy-900 sm:text-3xl">
                  Explore Courses by Discipline
                </h2>
              </div>
              <Link href="/courses" className="text-sm font-semibold text-royal-600 hover:text-royal-700 inline-flex items-center gap-1">
                Browse all courses <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {STREAMS.slice(0, 6).map((stream) => (
                <Link
                  key={stream.code}
                  href={`/courses?stream=${stream.code}`}
                  className="group rounded-xl border border-slate-200 bg-slate-50/60 p-5 transition-all hover:border-royal-300 hover:bg-white hover:shadow-card"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy-900 text-gold-300 group-hover:bg-royal-600 group-hover:text-white transition-colors">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-display text-base font-bold text-navy-900">
                    {stream.label}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    View eligible colleges, cutoffs &amp; annual fee structures
                  </p>
                </Link>
              ))}
              <Link
                href="/scholarships"
                className="group rounded-xl border border-gold-200 bg-gold-50/70 p-5 transition-all hover:border-gold-400 hover:shadow-card sm:col-span-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gold-500 text-navy-950">
                    <Award className="h-5 w-5" />
                  </div>
                  <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-gold-700 border border-gold-200">
                    State &amp; Merit Aid
                  </span>
                </div>
                <h3 className="mt-4 font-display text-base font-bold text-navy-900">
                  Scholarships, First Graduate &amp; Fee Concessions
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  Check eligibility for Tamil Nadu First Graduate, Post-Matric, Pudhumai Penn &amp; ASK Merit Grants.
                </p>
              </Link>
            </div>
          </div>
        </section>

        {/* Featured Partner Institutions */}
        <section className="py-14 sm:py-18 bg-slate-50">
          <div className="container-page">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-royal-600">
                  Curated Directory
                </span>
                <h2 className="mt-1 font-display text-2xl font-bold text-navy-900 sm:text-3xl">
                  Featured Colleges &amp; Campuses
                </h2>
                <p className="mt-1.5 text-sm text-slate-600">
                  Compare accreditation, campuses, course eligibility, hostel facilities and official fee bands.
                </p>
              </div>
              <Link href="/colleges" className="btn-secondary">
                View Full Directory
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {featuredColleges.map((college) => {
                const minFee = college.courses
                  .flatMap((c) => c.feeStructures)
                  .sort((a, b) => a.tuitionFeePerYear - b.tuitionFeePerYear)[0];

                return (
                  <article key={college.id} className="card-surface flex flex-col justify-between p-6">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="inline-flex items-center rounded-md bg-navy-50 px-2.5 py-1 text-xs font-semibold text-navy-800 border border-navy-100">
                          {college.institutionType.replace(/_/g, ' ')}
                        </span>
                        {college.accreditation && (
                          <span className="text-xs font-semibold text-gold-700 bg-gold-50 px-2 py-1 rounded border border-gold-200">
                            {college.accreditation.split('|')[0].trim()}
                          </span>
                        )}
                      </div>

                      <h3 className="mt-3 font-display text-lg font-bold text-navy-900 leading-snug">
                        <Link href={`/colleges/${college.slug}`} className="hover:text-royal-600">
                          {college.name}
                        </Link>
                      </h3>

                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-slate-400" />
                          {college.city}, {college.district}
                        </span>
                        {college.university?.shortName && (
                          <span className="inline-flex items-center gap-1">
                            <Building2 className="h-3.5 w-3.5 text-slate-400" />
                            {college.university.shortName}
                          </span>
                        )}
                      </div>

                      <p className="mt-3 line-clamp-3 text-sm text-slate-600">
                        {college.overview}
                      </p>
                    </div>

                    <div className="mt-5 border-t border-slate-100 pt-4 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-[11px] uppercase tracking-wide text-slate-400 font-semibold">
                          Tuition From
                        </p>
                        <p className="text-sm font-bold text-navy-900">
                          {minFee ? `${formatINR(minFee.tuitionFeePerYear)}/yr` : 'View Details'}
                        </p>
                      </div>
                      <Link href={`/colleges/${college.slug}`} className="btn-primary py-2 px-3.5 text-xs">
                        Profile &amp; Fees
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* How ASK Works — Admission Journey */}
        <section className="py-14 sm:py-16 bg-white border-y border-slate-200">
          <div className="container-page">
            <div className="mx-auto max-w-2xl text-center">
              <span className="text-xs font-bold uppercase tracking-wider text-royal-600">
                End-to-End Accountability
              </span>
              <h2 className="mt-1 font-display text-2xl font-bold text-navy-900 sm:text-3xl">
                Transparent 4-Stage Admission Process
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                From your initial enquiry in Perambalur or online, to document verification and confirmed college seat.
              </p>
            </div>

            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  step: '01',
                  icon: Compass,
                  title: 'Career & Cutoff Assessment',
                  desc: 'Discuss marks, stream interests, budget, and preferred locations with an assigned ASK counsellor.',
                },
                {
                  step: '02',
                  icon: Building2,
                  title: 'College & Fee Shortlisting',
                  desc: 'Compare accredited campuses, hostel facilities, counselling vs management fees, and scholarships.',
                },
                {
                  step: '03',
                  icon: FileCheck2,
                  title: 'Portal Application & Verification',
                  desc: 'Complete your multi-step application, upload certificates privately, and receive staff verification.',
                },
                {
                  step: '04',
                  icon: GraduationCap,
                  title: 'Confirmed Admission & Handover',
                  desc: 'Receive official acknowledgement, track status changes, and confirm your college enrolment smoothly.',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.step} className="rounded-xl border border-slate-200 bg-slate-50/70 p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-navy-900 text-gold-300">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="font-display text-2xl font-bold text-slate-300">{item.step}</span>
                    </div>
                    <h3 className="mt-4 font-display text-base font-bold text-navy-900">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
                  </div>
                );
              })}
            </div>

            <div className="mt-8 text-center">
              <Link href="/admission-process" className="btn-secondary">
                View Complete 11-Step Governance Workflow
              </Link>
            </div>
          </div>
        </section>

        {/* Announcements & Services */}
        <section className="py-14 bg-slate-50">
          <div className="container-page grid gap-8 lg:grid-cols-12">
            {/* Announcements */}
            <div className="lg:col-span-7 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-royal-600">
                    Admission Desk Updates
                  </span>
                  <h2 className="mt-1 font-display text-2xl font-bold text-navy-900">
                    Latest Announcements
                  </h2>
                </div>
                <Link href="/announcements" className="whitespace-nowrap shrink-0 text-sm font-semibold text-royal-600 hover:text-royal-700">
                  All updates &rarr;
                </Link>
              </div>

              <div className="space-y-3.5">
                {announcements.map((ann) => (
                  <div key={ann.id} className="card-surface p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-royal-50 px-2.5 py-0.5 text-xs font-semibold text-royal-700">
                        <Bell className="h-3 w-3" />
                        {ann.category.replace(/_/g, ' ')}
                      </span>
                      <span className="text-xs text-slate-400">{formatDate(ann.publishedAt)}</span>
                    </div>
                    <h3 className="mt-2.5 font-display text-base font-bold text-navy-900">
                      {ann.title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">{ann.summary}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Enquiry Form */}
            <div className="lg:col-span-5">
              <EnquiryForm
                title="Request a Free Counselling Call"
                showAppointmentSlot
              />
            </div>
          </div>
        </section>

        {/* Testimonials & FAQs */}
        <section className="py-14 bg-white border-t border-slate-200">
          <div className="container-page space-y-14">
            <div>
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-royal-600">
                    Student Stories
                  </span>
                  <h2 className="mt-1 font-display text-2xl font-bold text-navy-900">
                    Trusted by Students &amp; Parents
                  </h2>
                </div>
                <Users className="h-6 w-6 text-gold-500" />
              </div>

              <div className="mt-6 grid gap-6 md:grid-cols-3">
                {testimonials.map((t) => (
                  <blockquote key={t.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-6 flex flex-col justify-between">
                    <div>
                      <Quote className="h-6 w-6 text-gold-500" />
                      <p className="mt-3 text-sm leading-relaxed text-slate-700">
                        &ldquo;{t.quote}&rdquo;
                      </p>
                    </div>
                    <footer className="mt-4 border-t border-slate-200 pt-3">
                      <p className="text-sm font-bold text-navy-900">{t.studentName}</p>
                      <p className="text-xs text-slate-500">
                        {t.courseAndCollege} • {t.batchYear}
                      </p>
                    </footer>
                  </blockquote>
                ))}
              </div>
            </div>

            <div>
              <h2 className="font-display text-2xl font-bold text-navy-900">
                Frequently Asked Questions
              </h2>
              <div className="mt-6 grid gap-4 md:grid-cols-2">
                {faqs.map((faq) => (
                  <div key={faq.id} className="rounded-xl border border-slate-200 bg-white p-5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-royal-600">
                      {faq.category}
                    </span>
                    <h3 className="mt-1 font-display text-base font-bold text-navy-900">
                      {faq.question}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{faq.answer}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
