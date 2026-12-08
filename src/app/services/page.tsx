import Link from 'next/link';
import {
  Compass,
  FileCheck2,
  Award,
  Building2,
  ClipboardCheck,
  Users,
  ArrowRight,
} from 'lucide-react';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';

const services = [
  {
    icon: Compass,
    title: '1-on-1 Career & Stream Counselling',
    desc: 'Personalised evaluation of 10th/12th marks, NEET/TNEA cutoffs, aptitude, and long-term industry demand.',
  },
  {
    icon: Building2,
    title: 'College & Fee Comparison Advisory',
    desc: 'Side-by-side comparison of NAAC/NBA accreditation, hostel safety, placement records, and official fee bands.',
  },
  {
    icon: ClipboardCheck,
    title: 'Counselling Choice Filling Strategy',
    desc: 'Structured preference-order planning for TNEA Engineering, TN Medical/Paramedical, and TNAU Agriculture portals.',
  },
  {
    icon: FileCheck2,
    title: 'Digital Application & Document Verification',
    desc: 'Private encrypted upload of certificates with pre-verification by ASK staff to prevent rejections.',
  },
  {
    icon: Award,
    title: 'Scholarship & First Graduate Assistance',
    desc: 'Step-by-step guidance on First Graduate, Post-Matric, Pudhumai Penn, and Tamil Pudhalvan documentation.',
  },
  {
    icon: Users,
    title: 'Parent Progress Transparency',
    desc: 'Optional student-authorized parent portal to monitor application milestones and upcoming appointments.',
  },
];

export default function ServicesPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 bg-slate-50">
        <section className="bg-navy-900 py-10 text-white">
          <div className="container-page">
            <span className="text-xs font-bold uppercase tracking-wider text-gold-300">
              Our Advisory Services
            </span>
            <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">
              Comprehensive Admission &amp; Student Support
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">
              End-to-end academic guidance designed for clarity, compliance, and stress-free admissions.
            </p>
          </div>
        </section>

        <section className="container-page py-12 space-y-10">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {services.map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.title} className="card-surface p-6 space-y-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-navy-900 text-gold-300">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="font-display text-lg font-bold text-navy-900">{s.title}</h2>
                  <p className="text-sm text-slate-600 leading-relaxed">{s.desc}</p>
                </div>
              );
            })}
          </div>

          <div className="card-surface bg-navy-900 p-8 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold">Need Personalised Guidance?</h2>
              <p className="mt-1 text-sm text-slate-300">
                Speak with a specialist counsellor at our Perambalur desk or book an online session.
              </p>
            </div>
            <Link href="/contact?intent=counselling" className="btn-gold shrink-0">
              Schedule Session <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
