import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';

export default function TermsPolicyPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 bg-slate-50 py-12">
        <div className="container-page max-w-3xl card-surface p-8 space-y-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-royal-600">
              Policy Version 2026.1
            </span>
            <h1 className="mt-1 font-display text-3xl font-bold text-navy-900">
              Terms of Advisory &amp; Portal Use
            </h1>
          </div>

          <div className="space-y-4 text-sm leading-relaxed text-slate-700">
            <p>
              ASK Career Guidance provides academic counselling, college discovery, application management, and document preparation assistance. Final admission allotment and statutory counselling ranks remain subject to the respective universities, state selection committees (TNEA, TN DME, TNAU), and institutional eligibility norms.
            </p>
            <h2 className="font-display text-lg font-bold text-navy-900 pt-2">
              1. Accuracy of Applicant Records
            </h2>
            <p>
              Applicants and parents are responsible for ensuring all submitted board marks, category certificates, and contact details are authentic and accurate.
            </p>
            <h2 className="font-display text-lg font-bold text-navy-900 pt-2">
              2. Fee &amp; Cutoff Disclaimers
            </h2>
            <p>
              Published fee structures and cutoff calculations are maintained with effective dates for planning guidance and may be revised by institutions or statutory fee committees.
            </p>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
