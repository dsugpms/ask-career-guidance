import Link from 'next/link';
import { CheckCircle2, FileText, ArrowRight, ShieldCheck } from 'lucide-react';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { DOCUMENT_TYPES } from '@/lib/constants';

const workflowSteps = [
  'Website enquiry, callback, or office walk-in is recorded with source and timestamp.',
  'System checks for likely duplicate leads and alerts authorised staff for review.',
  'Lead is assigned to a qualified ASK counsellor manually or via load-balanced rules.',
  'Counsellor contacts student/parent and logs call outcome, notes and follow-up schedule.',
  'Counselling session captures academic profile, cutoff score, course and city preferences.',
  'Student registers via Mobile OTP and completes the multi-step application form.',
  'Student uploads required academic & identity documents into private encrypted storage.',
  'Authorised verification staff inspect documents and record approval or clarification requests.',
  'Application status advances through timestamped history with responsible staff ID.',
  'Admission outcome is recorded only after the official institutional confirmation process.',
  'Dashboards, reports, and parent portal reflect real-time verified application progress.',
];

export default function AdmissionProcessPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />

      <main className="flex-1 bg-slate-50">
        <section className="bg-navy-900 py-10 text-white">
          <div className="container-page">
            <span className="text-xs font-bold uppercase tracking-wider text-gold-300">
              Governance &amp; Student Journey
            </span>
            <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">
              Step-by-Step Admission Process
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">
              Every enquiry, counselling note, document review, and seat confirmation follows a structured, auditable workflow.
            </p>
          </div>
        </section>

        <section className="container-page py-10 grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7 card-surface p-6 space-y-5">
            <h2 className="font-display text-xl font-bold text-navy-900">
              11-Stage Managed Admission Workflow
            </h2>
            <ol className="space-y-3.5">
              {workflowSteps.map((text, idx) => (
                <li key={idx} className="flex items-start gap-3.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy-900 text-xs font-bold text-gold-300">
                    {idx + 1}
                  </span>
                  <p className="pt-0.5 text-sm text-slate-700 leading-relaxed">{text}</p>
                </li>
              ))}
            </ol>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="card-surface p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <FileText className="h-5 w-5 text-royal-600" />
                <h2 className="font-display text-lg font-bold text-navy-900">
                  Document Preparation Checklist
                </h2>
              </div>
              <p className="text-xs text-slate-500">
                Accepted formats: PDF, JPG, or PNG (up to 5 MB per file) stored in private access-controlled buckets.
              </p>
              <ul className="space-y-2.5">
                {DOCUMENT_TYPES.map((doc) => (
                  <li key={doc.code} className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
                    <span className="inline-flex items-center gap-2 font-medium text-navy-900">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      {doc.label}
                    </span>
                    <span className={`font-semibold ${doc.required ? 'text-royal-700' : 'text-slate-500'}`}>
                      {doc.required ? 'Required' : 'If Applicable'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="card-surface p-6 bg-navy-900 text-white space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-gold-300">
                <ShieldCheck className="h-4 w-4" />
                Ready to Begin?
              </div>
              <h3 className="font-display text-lg font-bold">Start Your Online Application</h3>
              <p className="text-xs text-slate-300">
                Save progress anytime, upload certificates safely, and download your official application acknowledgement.
              </p>
              <Link href="/apply" className="btn-gold w-full">
                Proceed to Student Portal <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
