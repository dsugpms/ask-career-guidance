import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';

export default function PrivacyPolicyPage() {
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
              Privacy &amp; Data Protection Policy
            </h1>
          </div>

          <div className="space-y-4 text-sm leading-relaxed text-slate-700">
            <p>
              ASK Career Guidance (Perambalur, Tamil Nadu, India) respects the privacy of students, parents, and guardians. We collect only personal and academic data strictly necessary for career counselling, admission applications, scholarship screening, and document verification in line with applicable Indian data-protection requirements.
            </p>
            <h2 className="font-display text-lg font-bold text-navy-900 pt-2">
              1. Consent &amp; Purpose Limitation
            </h2>
            <p>
              Student registration and application submission capture explicit consent records. Optional parent/guardian portal access is strictly disabled unless the student explicitly links and authorizes the parent account, and may be revoked by the student at any time.
            </p>
            <h2 className="font-display text-lg font-bold text-navy-900 pt-2">
              2. Private Document Handling
            </h2>
            <p>
              Uploaded marksheets, transfer certificates, community certificates, and identity proofs are stored in private, non-public object storage and accessed only through backend-authenticated, role-verified endpoints with full audit logging.
            </p>
            <h2 className="font-display text-lg font-bold text-navy-900 pt-2">
              3. Retention &amp; Deletion Requests
            </h2>
            <p>
              Students may request correction or deletion of personal records once active admission obligations conclude by writing to kannanarchunan@gmail.com or calling 7904820780 / 8344179408.
            </p>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
