'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { UserPlus, AlertCircle, CheckCircle2 } from 'lucide-react';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [district, setDistrict] = useState('Perambalur');
  const [consentAccepted, setConsentAccepted] = useState(true);

  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [uatOtpHint, setUatOtpHint] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function requestOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!consentAccepted) {
      setError('Please accept the Data Privacy & Consent Notice to proceed.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/v1/auth/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, purpose: 'REGISTER' }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error?.message || 'Unable to send verification OTP.');
      } else {
        setOtpSent(true);
        if (json.data.uatPreviewOtp) {
          setUatOtpHint(json.data.uatPreviewOtp);
        }
      }
    } catch {
      setError('Network error sending OTP.');
    } finally {
      setLoading(false);
    }
  }

  async function verifyAndRegister(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/v1/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone,
          otp,
          purpose: 'REGISTER',
          fullName,
          email,
          district,
          consentAccepted,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error?.message || 'Registration failed.');
      } else {
        router.push('/student');
        router.refresh();
      }
    } catch {
      setError('Network error verifying OTP.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />

      <main className="flex-1 bg-slate-50 py-10">
        <div className="container-page max-w-xl">
          <div className="card-surface p-6 sm:p-8 space-y-6">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-navy-900 text-gold-300">
                <UserPlus className="h-5 w-5" />
              </div>
              <div>
                <h1 className="font-display text-2xl font-bold text-navy-900">
                  Student Portal Registration
                </h1>
                <p className="text-xs text-slate-500">
                  Verify your mobile number via OTP to begin your 2026–27 application
                </p>
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={otpSent ? verifyAndRegister : requestOtp} className="space-y-4">
              <div>
                <label className="label-text" htmlFor="reg-name">Student Full Name *</label>
                <input
                  id="reg-name"
                  required
                  disabled={otpSent}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="As per 10th / 12th Marksheet"
                  className="input-field"
                />
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="label-text" htmlFor="reg-phone">Mobile Number *</label>
                  <input
                    id="reg-phone"
                    required
                    type="tel"
                    disabled={otpSent}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit mobile"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text" htmlFor="reg-district">District</label>
                  <input
                    id="reg-district"
                    disabled={otpSent}
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label className="label-text" htmlFor="reg-email">Email Address (Optional)</label>
                <input
                  id="reg-email"
                  type="email"
                  disabled={otpSent}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@example.com"
                  className="input-field"
                />
              </div>

              <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentAccepted}
                  onChange={(e) => setConsentAccepted(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-royal-600"
                />
                <span>
                  I consent to ASK Career Guidance processing my personal and academic records solely for admission counselling and application verification in accordance with the{' '}
                  <Link href="/policies/privacy" className="font-semibold text-royal-600 underline">
                    Privacy Policy
                  </Link>.
                </span>
              </label>

              {otpSent && (
                <>
                  {uatOtpHint && (
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
                      <span className="inline-flex items-center gap-1.5">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        UAT Preview OTP: <strong className="font-mono text-sm">{uatOtpHint}</strong>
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
                    <label className="label-text" htmlFor="reg-otp">Enter 6-Digit OTP</label>
                    <input
                      id="reg-otp"
                      required
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                      placeholder="6-digit OTP"
                      className="input-field font-mono tracking-widest text-center text-base"
                    />
                  </div>
                </>
              )}

              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading
                  ? 'Processing...'
                  : otpSent
                  ? 'Verify OTP & Enter Student Portal'
                  : 'Send Registration OTP'}
              </button>
            </form>

            <p className="border-t border-slate-100 pt-4 text-center text-xs text-slate-600">
              Already registered?{' '}
              <Link href="/login?tab=student" className="font-bold text-royal-600 hover:underline">
                Sign in here
              </Link>
            </p>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
