import Link from 'next/link';
import { Compass, Stethoscope, Cpu, Sprout, HeartPulse, ArrowRight } from 'lucide-react';
import prisma from '@/lib/prisma';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { CutoffCalculatorClient } from '@/components/tools/CutoffCalculatorClient';

export const dynamic = 'force-dynamic';

export default async function CareerGuidancePage() {
  const rules = await prisma.cutoffRule.findMany({
    where: { isPublished: true },
    orderBy: { stream: 'asc' },
  });

  const serializedRules = rules.map((r) => ({
    ...r,
    effectiveDate: r.effectiveDate.toISOString(),
  }));

  const tracks = [
    {
      icon: Cpu,
      stream: 'ENGINEERING',
      title: 'Engineering & Technology (B.E. / B.Tech.)',
      desc: 'TNEA 200-mark PCM guidance, choice-filling strategy for CSE, AI & DS, ECE, Mechanical and Government/Autonomous seats.',
    },
    {
      icon: Stethoscope,
      stream: 'MEDICAL',
      title: 'Medical & Dental (MBBS / BDS)',
      desc: 'NEET-UG score evaluation, Tamil Nadu DME state quota vs All India Quota counselling, and NMC-approved campus selection.',
    },
    {
      icon: HeartPulse,
      stream: 'NURSING',
      title: 'Nursing & Allied Health Sciences',
      desc: 'INC-recognised B.Sc. Nursing, Cardiac Technology, Radiology, Physiotherapy and hospital-integrated clinical degrees.',
    },
    {
      icon: Sprout,
      stream: 'AGRICULTURE',
      title: 'Agriculture & Forestry (TNAU)',
      desc: 'TNAU constituent and affiliated B.Sc. (Hons.) Agriculture campuses with ICAR-aligned practical farm training.',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />

      <main className="flex-1 bg-slate-50">
        <section className="bg-navy-900 py-10 text-white">
          <div className="container-page">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gold-300">
              <Compass className="h-3.5 w-3.5" />
              Career Guidance &amp; Cutoff Tools
            </span>
            <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">
              Stream Pathways &amp; Cutoff Evaluation
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">
              Assess your eligibility across Engineering, Medical, Nursing, Allied Health, and Agriculture using dated, transparent cutoff rules.
            </p>
          </div>
        </section>

        <section className="container-page py-10 space-y-12">
          <CutoffCalculatorClient rules={serializedRules} />

          <div className="space-y-6">
            <h2 className="font-display text-2xl font-bold text-navy-900">
              Specialised Career Advisory Tracks
            </h2>
            <div className="grid gap-6 md:grid-cols-2">
              {tracks.map((tr) => {
                const Icon = tr.icon;
                return (
                  <div key={tr.stream} className="card-surface p-6 flex flex-col justify-between space-y-4">
                    <div className="space-y-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-navy-900 text-gold-300">
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="font-display text-lg font-bold text-navy-900">{tr.title}</h3>
                      <p className="text-sm text-slate-600 leading-relaxed">{tr.desc}</p>
                    </div>
                    <div className="flex items-center gap-3 pt-2">
                      <Link
                        href={`/courses?stream=${tr.stream}`}
                        className="text-xs font-bold text-royal-600 hover:underline inline-flex items-center gap-1"
                      >
                        Explore Courses <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                      <Link
                        href="/contact?intent=counselling"
                        className="text-xs font-bold text-navy-800 hover:underline"
                      >
                        Book 1-on-1 Session
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
