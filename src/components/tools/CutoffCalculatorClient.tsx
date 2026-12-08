'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Calculator, AlertTriangle, CheckCircle2, Calendar } from 'lucide-react';
import { formatDate } from '@/lib/format';

interface CutoffRuleSummary {
  id: string;
  stream: string;
  title: string;
  formulaSummary: string;
  maxScore: number;
  disclaimer: string;
  effectiveDate: string;
}

interface EvaluationResult {
  stream: string;
  title: string;
  score: number;
  maxScore: number;
  formulaSummary: string;
  guidanceBand: string;
  effectiveDate: string;
  disclaimer: string;
}

export function CutoffCalculatorClient({ rules }: { rules: CutoffRuleSummary[] }) {
  const [stream, setStream] = useState(rules[0]?.stream || 'ENGINEERING');
  const [maths, setMaths] = useState('92');
  const [physics, setPhysics] = useState('86');
  const [chemistry, setChemistry] = useState('84');
  const [biology, setBiology] = useState('88');
  const [neetScore, setNeetScore] = useState('540');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<EvaluationResult | null>(null);

  const activeRule = rules.find((r) => r.stream === stream);

  async function handleCalculate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/v1/cutoff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stream,
          mathematics: Number(maths) || 0,
          physics: Number(physics) || 0,
          chemistry: Number(chemistry) || 0,
          biology: Number(biology) || 0,
          neetScore: Number(neetScore) || 0,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error?.message || 'Unable to compute cutoff.');
      } else {
        setResult(json.data.result);
      }
    } catch {
      setError('Network error while evaluating cutoff.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <form onSubmit={handleCalculate} className="card-surface p-6 space-y-5 lg:col-span-7">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy-900 text-gold-300">
            <Calculator className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-navy-900">
              Cutoff &amp; Eligibility Calculator
            </h2>
            <p className="text-xs text-slate-500">
              Uses admin-maintained, clearly dated 2026–27 calculation rules
            </p>
          </div>
        </div>

        <div>
          <label className="label-text" htmlFor="calc-stream">Select Admission Stream</label>
          <select
            id="calc-stream"
            value={stream}
            onChange={(e) => {
              setStream(e.target.value);
              setResult(null);
              setError(null);
            }}
            className="input-field"
          >
            {rules.map((r) => (
              <option key={r.id} value={r.stream}>
                {r.title}
              </option>
            ))}
          </select>
        </div>

        {activeRule && (
          <div className="rounded-lg border border-navy-100 bg-navy-50/70 p-3.5 text-xs space-y-1">
            <p className="font-bold text-navy-900">{activeRule.formulaSummary}</p>
            <p className="inline-flex items-center gap-1 text-slate-500">
              <Calendar className="h-3.5 w-3.5" />
              Rule Effective Date: {formatDate(activeRule.effectiveDate)}
            </p>
          </div>
        )}

        {stream === 'MEDICAL' ? (
          <div>
            <label className="label-text" htmlFor="calc-neet">NEET-UG Score (out of 720)</label>
            <input
              id="calc-neet"
              type="number"
              min={0}
              max={720}
              required
              value={neetScore}
              onChange={(e) => setNeetScore(e.target.value)}
              className="input-field"
            />
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text" htmlFor="calc-phy">Physics Marks (out of 100)</label>
              <input
                id="calc-phy"
                type="number"
                min={0}
                max={100}
                required
                value={physics}
                onChange={(e) => setPhysics(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text" htmlFor="calc-che">Chemistry Marks (out of 100)</label>
              <input
                id="calc-che"
                type="number"
                min={0}
                max={100}
                required
                value={chemistry}
                onChange={(e) => setChemistry(e.target.value)}
                className="input-field"
              />
            </div>
            {(stream === 'ENGINEERING' || stream === 'AGRICULTURE') && (
              <div>
                <label className="label-text" htmlFor="calc-mat">Mathematics Marks (out of 100)</label>
                <input
                  id="calc-mat"
                  type="number"
                  min={0}
                  max={100}
                  required
                  value={maths}
                  onChange={(e) => setMaths(e.target.value)}
                  className="input-field"
                />
              </div>
            )}
            {(stream === 'NURSING' || stream === 'AGRICULTURE' || stream === 'ALLIED_HEALTH') && (
              <div>
                <label className="label-text" htmlFor="calc-bio">Biology Marks (out of 100)</label>
                <input
                  id="calc-bio"
                  type="number"
                  min={0}
                  max={100}
                  required
                  value={biology}
                  onChange={(e) => setBiology(e.target.value)}
                  className="input-field"
                />
              </div>
            )}
          </div>
        )}

        {error && (
          <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </p>
        )}

        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? 'Calculating...' : 'Calculate Indicative Cutoff'}
        </button>
      </form>

      <div className="lg:col-span-5 space-y-4">
        {result ? (
          <div className="card-surface p-6 space-y-4 border-royal-200">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                Calculated Guidance Result
              </span>
              <span className="text-xs text-slate-400">
                Dated {formatDate(result.effectiveDate)}
              </span>
            </div>

            <div className="rounded-xl bg-navy-900 p-5 text-white">
              <p className="text-xs uppercase tracking-wider text-gold-300">Indicative Score</p>
              <p className="mt-1 font-display text-4xl font-bold">
                {result.score} <span className="text-lg font-normal text-slate-300">/ {result.maxScore}</span>
              </p>
              <p className="mt-3 text-sm font-medium text-gold-200">{result.guidanceBand}</p>
            </div>

            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 flex items-start gap-2.5 text-xs text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <p>{result.disclaimer}</p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Link href={`/courses?stream=${result.stream}`} className="btn-royal flex-1 text-center">
                View Matching Courses
              </Link>
              <Link href="/contact?intent=counselling" className="btn-secondary flex-1 text-center">
                Discuss With Counsellor
              </Link>
            </div>
          </div>
        ) : (
          <div className="card-surface p-6 space-y-4 bg-white">
            <h3 className="font-display text-lg font-bold text-navy-900">
              How Cutoff Guidance Works
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Enter your 12th Board subject marks or NEET-UG score to check your indicative band across Engineering (TNEA), Agriculture (TNAU), Medical, and Nursing pathways.
            </p>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600 space-y-2">
              <p className="font-bold text-navy-900">Important Policy Note</p>
              <p>
                All cutoff formulas are dated and maintained by ASK academic administrators. Community reservations, 7.5% Government School quota, and annual merit ranks affect actual seat allotment.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
