import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ShieldCheck, ArrowRight, UserPlus, LogIn, CheckCircle2 } from 'lucide-react';
import { getCurrentUser } from '@/server/modules/auth/auth.service';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';

export const dynamic = 'force-dynamic';

export default async function ApplyEntryPage() {
  const user = await getCurrentUser();
  if (user?.studentId) {
    redirect('/student');
  }

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />

      <main className="flex-1 bg-slate-50 py-12">
        <div className="container-page max-w-4xl space-y-8">
          <div className="text-center space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-50 border border-gold-200 px-3.5 py-1 text-xs font-bold text-gold-800">
              <ShieldCheck className="h-4 w-4" />
              2026–27 Student Application Portal
            </span>
            <h1 className="font-display text-3xl font-bold text-navy-900 sm:text-4xl">
              Start Your Managed Admission Application
            </h1>
            <p className="mx-auto max-w-2xl text-sm text-slate-600">
              Register with your mobile number to save and resume your multi-step application, upload documents privately, and receive your unique ASK Application Reference ID.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="card-surface p-7 space-y-5 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-navy-900 text-gold-300">
                  <UserPlus className="h-5 w-5" />
                </div>
                <h2 className="font-display text-xl font-bold text-navy-900">
                  New Student Applicant
                </h2>
                <p className="text-sm text-slate-600">
                  Verify your mobile number via OTP and create your secure student application profile in under 2 minutes.
                </p>
                <ul className="space-y-2 text-xs text-slate-600 pt-1">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    Save draft and resume anytime
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    Shortlist multiple colleges &amp; courses
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    Private access-controlled certificate vault
                  </li>
                </ul>
              </div>
              <Link href="/register" className="btn-primary w-full">
                Register With Mobile OTP <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="card-surface p-7 space-y-5 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-royal-600 text-white">
                  <LogIn className="h-5 w-5" />
                </div>
                <h2 className="font-display text-xl font-bold text-navy-900">
                  Returning Student
                </h2>
                <p className="text-sm text-slate-600">
                  Sign in with your registered mobile number (OTP) or password to continue your draft, check verification status, or download your acknowledgement.
                </p>
              </div>
              <Link href="/login?tab=student" className="btn-royal w-full">
                Sign In to Continue <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
