'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck, LogOut, FileCheck2, Calendar, GraduationCap } from 'lucide-react';
import { APPLICATION_STATUSES, getStatusMeta } from '@/lib/constants';
import { formatDateTime } from '@/lib/format';
import { BrandLogo } from '@/components/ui/BrandLogo';

interface ParentOverviewData {
  linkedStudents: Array<{
    id: string;
    relationship: string;
    authorizedAt: string;
    student: {
      studentCode: string;
      user: { fullName: string; phone: string | null };
      applications: Array<{
        id: string;
        applicationNumber: string;
        status: string;
        confirmedCollege: string | null;
        confirmedCourse: string | null;
        preferences: Array<{
          id: string;
          rank: number;
          college: { name: string; city: string };
          course: { name: string };
        }>;
        documents: Array<{
          id: string;
          documentType: string;
          verificationStatus: string;
        }>;
        statusHistory: Array<{
          id: string;
          toStatus: string;
          reason: string | null;
          changedAt: string;
        }>;
      }>;
      appointments: Array<{
        id: string;
        scheduledFor: string;
        mode: string;
        status: string;
        topic: string;
        counsellor: { fullName: string } | null;
      }>;
    };
  }>;
}

export function ParentPortalClient() {
  const router = useRouter();
  const [data, setData] = useState<ParentOverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/v1/parent/overview')
      .then((r) => r.json())
      .then((res) => {
        if (!res.success) {
          setError(res.error?.message || 'Access requires student authorization.');
        } else {
          setData(res.data);
        }
      })
      .catch(() => setError('Network error loading parent overview.'));
  }, []);

  async function logout() {
    await fetch('/api/v1/auth/logout', { method: 'POST' });
    router.push('/');
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="container-page flex h-16 items-center justify-between">
          <BrandLogo href="/" />
          <button type="button" onClick={logout} className="btn-secondary py-2 px-3 text-xs">
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </header>

      <main className="container-page py-8 max-w-4xl space-y-6">
        <div className="card-surface p-6 flex items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-royal-600">
              <ShieldCheck className="h-4 w-4" />
              Consent-Authorized Parent View (Read-Only)
            </span>
            <h1 className="mt-1 font-display text-2xl font-bold text-navy-900">
              Student Admission Progress
            </h1>
          </div>
        </div>

        {error && (
          <div className="card-surface p-6 text-sm text-rose-700 bg-rose-50 border-rose-200">
            {error}
          </div>
        )}

        {data?.linkedStudents.map((link) => {
          const app = link.student.applications[0];
          const statusMeta = app ? getStatusMeta(APPLICATION_STATUSES, app.status) : null;

          return (
            <div key={link.id} className="space-y-6">
              <div className="card-surface p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-500">Linked Student ({link.relationship})</p>
                    <h2 className="font-display text-xl font-bold text-navy-900">
                      {link.student.user.fullName}{' '}
                      <span className="font-mono text-xs text-slate-500">({link.student.studentCode})</span>
                    </h2>
                  </div>
                  {statusMeta && (
                    <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${statusMeta.color}`}>
                      {statusMeta.label}
                    </span>
                  )}
                </div>

                {app ? (
                  <div className="grid gap-4 sm:grid-cols-2 pt-2">
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                      <p className="text-xs font-bold text-navy-900 flex items-center gap-1.5">
                        <GraduationCap className="h-4 w-4 text-royal-600" />
                        Shortlisted Preferences ({app.applicationNumber})
                      </p>
                      <ul className="space-y-1 text-xs text-slate-700">
                        {app.preferences.map((p) => (
                          <li key={p.id}>
                            #{p.rank}: {p.course.name} — {p.college.name}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                      <p className="text-xs font-bold text-navy-900 flex items-center gap-1.5">
                        <FileCheck2 className="h-4 w-4 text-emerald-600" />
                        Document Verification Summary
                      </p>
                      <ul className="space-y-1 text-xs text-slate-700">
                        {app.documents.length === 0 ? (
                          <li>No documents uploaded yet.</li>
                        ) : (
                          app.documents.map((d) => (
                            <li key={d.id} className="flex justify-between">
                              <span>{d.documentType.replace(/_/g, ' ')}</span>
                              <span className="font-semibold">{d.verificationStatus}</span>
                            </li>
                          ))
                        )}
                      </ul>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">No application created yet.</p>
                )}

                {app && app.statusHistory.length > 0 && (
                  <div className="pt-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                      Recent Milestones
                    </p>
                    <div className="space-y-2">
                      {app.statusHistory.slice(0, 4).map((h) => (
                        <div key={h.id} className="flex justify-between text-xs border-b border-slate-100 pb-1.5">
                          <span className="font-semibold text-navy-900">{h.toStatus.replace(/_/g, ' ')}</span>
                          <span className="text-slate-500">{formatDateTime(h.changedAt)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {link.student.appointments.length > 0 && (
                <div className="card-surface p-6 space-y-3">
                  <h3 className="font-display text-base font-bold text-navy-900 flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-royal-600" />
                    Counselling Appointments
                  </h3>
                  {link.student.appointments.map((apt) => (
                    <div key={apt.id} className="flex justify-between text-xs border-b border-slate-100 pb-2">
                      <span>{apt.topic} ({apt.mode})</span>
                      <span className="font-semibold">{formatDateTime(apt.scheduledFor)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </main>
    </div>
  );
}
