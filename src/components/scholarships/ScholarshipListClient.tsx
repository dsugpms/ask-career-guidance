'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Award, Calendar, CheckCircle2, AlertCircle } from 'lucide-react';
import { formatDate, formatINR } from '@/lib/format';

interface ScholarshipItem {
  id: string;
  slug: string;
  title: string;
  provider: string;
  category: string;
  maxBenefitAmount: number | null;
  benefitSummary: string;
  eligibilityCriteria: string;
  applicableStreams: string;
  deadlineDate: string | null;
}

export function ScholarshipListClient({
  scholarships,
  isStudentLoggedIn,
}: {
  scholarships: ScholarshipItem[];
  isStudentLoggedIn: boolean;
}) {
  const [categoryFilter, setCategoryFilter] = useState('');
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const visible = scholarships.filter((s) =>
    categoryFilter ? s.category === categoryFilter : true
  );

  async function applyScholarship(scholarshipId: string) {
    setApplyingId(scholarshipId);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/v1/scholarships', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scholarshipId }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setStatusMsg({
          type: 'err',
          text: json.error?.message || 'Unable to submit scholarship application.',
        });
      } else {
        setStatusMsg({
          type: 'ok',
          text: `Scholarship application submitted! Reference: ${json.data.application.referenceCode}`,
        });
      }
    } catch {
      setStatusMsg({ type: 'err', text: 'Network error. Please try again.' });
    } finally {
      setApplyingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 card-surface p-4">
        <div className="flex flex-wrap gap-2">
          {[
            { code: '', label: 'All Categories' },
            { code: 'FIRST_GRADUATE', label: 'First Graduate' },
            { code: 'COMMUNITY', label: 'Community / Govt' },
            { code: 'MERIT', label: 'Merit & School Aid' },
          ].map((cat) => (
            <button
              key={cat.code}
              type="button"
              onClick={() => setCategoryFilter(cat.code)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                categoryFilter === cat.code
                  ? 'bg-navy-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
        <span className="text-xs font-medium text-slate-500">
          Showing {visible.length} active schemes
        </span>
      </div>

      {statusMsg && (
        <div
          className={`flex items-center gap-2 rounded-xl border p-4 text-sm ${
            statusMsg.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {statusMsg.type === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {visible.map((s) => (
          <article key={s.id} className="card-surface p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-50 border border-gold-200 px-3 py-0.5 text-xs font-bold text-gold-800">
                  <Award className="h-3.5 w-3.5" />
                  {s.category.replace(/_/g, ' ')}
                </span>
                {s.deadlineDate && (
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                    <Calendar className="h-3.5 w-3.5" />
                    Deadline: {formatDate(s.deadlineDate)}
                  </span>
                )}
              </div>

              <div>
                <p className="text-xs font-semibold text-royal-600">{s.provider}</p>
                <h2 className="mt-0.5 font-display text-lg font-bold text-navy-900">{s.title}</h2>
              </div>

              <p className="text-sm text-slate-700">{s.benefitSummary}</p>

              <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600">
                <span className="font-bold text-navy-900">Eligibility: </span>
                {s.eligibilityCriteria}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4 flex items-center justify-between gap-3">
              <div>
                <span className="block text-[11px] font-semibold uppercase text-slate-400">
                  Max Annual Benefit
                </span>
                <span className="text-sm font-bold text-navy-900">
                  {s.maxBenefitAmount ? formatINR(s.maxBenefitAmount) : 'As Per Govt Norms'}
                </span>
              </div>

              {isStudentLoggedIn ? (
                <button
                  type="button"
                  disabled={applyingId === s.id}
                  onClick={() => applyScholarship(s.id)}
                  className="btn-primary py-2 px-4 text-xs"
                >
                  {applyingId === s.id ? 'Submitting...' : 'Apply via Student Portal'}
                </button>
              ) : (
                <Link href="/login?redirect=/scholarships" className="btn-secondary py-2 px-4 text-xs">
                  Sign In to Apply
                </Link>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
