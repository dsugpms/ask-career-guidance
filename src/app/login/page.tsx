'use client';

import { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ShieldCheck, KeyRound, Smartphone, Users, AlertCircle, CheckCircle2 } from 'lucide-react';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab =
    searchParams.get('tab') === 'staff'
      ? 'staff'
      : searchParams.get('tab') === 'parent'
      ? 'parent'
      : 'student';

  const [tab, setTab] = useState<'student' | 'staff' | 'parent'>(initialTab);

  // Staff password login
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // OTP login (student / parent)
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [uatOtpHint, setUatOtpHint] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function routeByRoles(roles: string[]) {
    const redirectParam = searchParams.get('redirect');
    if (redirectParam) {
      router.push(redirectParam);
      router.refresh();
      return;
    }
    if (roles.includes('ADMIN') || roles.includes('STAFF')) {
      router.push('/admin');
    } else if (roles.includes('COUNSELLOR')) {
      router.push('/counsellor');
    } else if (roles.includes('PARENT')) {
      router.push('/parent');
    } else {
      router.push('/student');
    }
    router.refresh();
  }

  async function handleStaffLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error?.message || 'Sign in failed.');
      } else {
        routeByRoles(json.data.user.roles);
      }
    } catch {
      setError('Network error during sign in.');
    } finally {
      setLoading(false);
    }
  }

  async function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    setUatOtpHint(null);
    try {
      const purpose = tab === 'parent' ? 'PARENT_ACCESS' : 'LOGIN';
      const res = await fetch('/api/v1/auth/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, purpose }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error?.message || 'Could not send OTP.');
      } else {
        setOtpSent(true);
        if (json.data.uatPreviewOtp) {
          setUatOtpHint(json.data.uatPreviewOtp);
        }
      }
    } catch {
      setError('Network error while requesting OTP.');
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const purpose = tab === 'parent' ? 'PARENT_ACCESS' : 'LOGIN';
      const res = await fetch('/api/v1/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, otp, purpose }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error?.message || 'OTP verification failed.');
      } else {
        routeByRoles(json.data.user.roles);
      }
    } catch {
      setError('Network error verifying OTP.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container-page max-w-4xl py-10 grid gap-8 lg:grid-cols-12 items-start">
      <div className="lg:col-span-7 card-surface p-6 sm:p-8 space-y-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-royal-600">
            <ShieldCheck className="h-4 w-4" />
            Role-Based Secure Access
          </span>
          <h1 className="mt-1 font-display text-2xl font-bold text-navy-900">
            Sign In to ASK Career Guidance
          </h1>
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-100 p-1">
          {[
            { key: 'student', label: 'Student OTP', icon: Smartphone },
            { key: 'staff', label: 'Staff / Admin', icon: KeyRound },
            { key: 'parent', label: 'Parent Access', icon: Users },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setTab(item.key as typeof tab);
                  setError(null);
                  setOtpSent(false);
                  setUatOtpHint(null);
                }}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 px-2 text-xs font-semibold transition-colors ${
                  tab === item.key
                    ? 'bg-white text-navy-900 shadow-sm'
                    : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {tab === 'staff' ? (
          <form onSubmit={handleStaffLogin} className="space-y-4">
            <div>
              <label className="label-text" htmlFor="staff-id">Official Email or Mobile</label>
              <input
                id="staff-id"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="name@askcareerguidance.in"
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text" htmlFor="staff-pwd">Password</label>
              <input
                id="staff-pwd"
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="input-field"
              />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? 'Signing in...' : 'Sign In to Workspace'}
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            <form onSubmit={otpSent ? handleVerifyOtp : handleRequestOtp} className="space-y-4">
              <div>
                <label className="label-text" htmlFor="otp-phone">
                  {tab === 'parent' ? 'Authorized Parent Mobile Number' : 'Registered Student Mobile Number'}
                </label>
                <input
                  id="otp-phone"
                  required
                  type="tel"
                  disabled={otpSent}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 9876543210"
                  className="input-field disabled:bg-slate-100"
                />
              </div>

              {otpSent && (
                <>
                  {uatOtpHint && (
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
                      <span className="inline-flex items-center gap-1.5">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        UAT Test OTP: <strong className="font-mono text-sm">{uatOtpHint}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => setOtp(uatOtpHint)}
                        className="font-bold text-royal-700 underline"
                      >
                        Auto-fill
                      </button>
                    </div>
                  )}

                  <div>
                    <label className="label-text" htmlFor="otp-code">6-Digit Verification OTP</label>
                    <input
                      id="otp-code"
                      required
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                      placeholder="Enter 6-digit code"
                      className="input-field font-mono tracking-widest text-center text-base"
                    />
                  </div>
                </>
              )}

              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading
                  ? 'Processing...'
                  : otpSent
                  ? 'Verify OTP & Sign In'
                  : 'Send Verification OTP'}
              </button>

              {otpSent && (
                <button
                  type="button"
                  onClick={() => {
                    setOtpSent(false);
                    setOtp('');
                    setUatOtpHint(null);
                  }}
                  className="w-full text-xs font-semibold text-slate-500 hover:text-navy-900"
                >
                  Change mobile number
                </button>
              )}
            </form>

            {tab === 'student' && (
              <p className="border-t border-slate-100 pt-4 text-center text-xs text-slate-600">
                New applicant?{' '}
                <Link href="/register" className="font-bold text-royal-600 hover:underline">
                  Register with Mobile OTP
                </Link>
              </p>
            )}
          </div>
        )}
      </div>

      {/* UAT / Evaluation Test Accounts Panel */}
      <aside className="lg:col-span-5 card-surface p-6 space-y-4 bg-navy-900 text-white">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-gold-300">
            UAT &amp; Role Verification Desk
          </span>
          <h2 className="mt-1 font-display text-lg font-bold">Test Accounts</h2>
          <p className="mt-1 text-xs text-slate-300">
            Select any test role below to pre-fill credentials and verify end-to-end RBAC workflows.
          </p>
        </div>

        <div className="space-y-2.5 text-xs">
          <button
            type="button"
            onClick={() => {
              setTab('staff');
              setIdentifier('admin@askcareerguidance.in');
              setPassword('AskAdmin@2026');
              setError(null);
            }}
            className="w-full rounded-lg border border-navy-700 bg-navy-950/70 p-3 text-left hover:border-gold-400 transition-colors"
          >
            <p className="font-bold text-gold-300">Platform Administrator</p>
            <p className="text-slate-300 mt-0.5">admin@askcareerguidance.in</p>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('staff');
              setIdentifier('karthik.counsellor@askcareerguidance.in');
              setPassword('AskCounsellor@2026');
              setError(null);
            }}
            className="w-full rounded-lg border border-navy-700 bg-navy-950/70 p-3 text-left hover:border-gold-400 transition-colors"
          >
            <p className="font-bold text-gold-300">Senior Counsellor (Scoped CRM)</p>
            <p className="text-slate-300 mt-0.5">karthik.counsellor@askcareerguidance.in</p>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('student');
              setPhone('9876543210');
              setOtpSent(false);
              setError(null);
            }}
            className="w-full rounded-lg border border-navy-700 bg-navy-950/70 p-3 text-left hover:border-gold-400 transition-colors"
          >
            <p className="font-bold text-gold-300">Student Applicant (OTP Login)</p>
            <p className="text-slate-300 mt-0.5">+91 9876543210 • Aravindh Kumar M</p>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('parent');
              setPhone('9876543299');
              setOtpSent(false);
              setError(null);
            }}
            className="w-full rounded-lg border border-navy-700 bg-navy-950/70 p-3 text-left hover:border-gold-400 transition-colors"
          >
            <p className="font-bold text-gold-300">Authorized Parent (Read-Only)</p>
            <p className="text-slate-300 mt-0.5">+91 9876543299 • Muruganandam K</p>
          </button>
        </div>
      </aside>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 bg-slate-50">
        <Suspense fallback={<div className="container-page py-16 text-center text-sm">Loading sign in...</div>}>
          <LoginFormContent />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
