'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  PhoneCall,
  Calendar,
  MessageSquarePlus,
  CheckCircle2,
  Search,
  LogOut,
  Plus,
  User,
  X,
} from 'lucide-react';
import { LEAD_STATUSES, STREAMS, getStatusMeta } from '@/lib/constants';
import { formatDateTime } from '@/lib/format';
import { BrandLogo } from '@/components/ui/BrandLogo';

interface LeadRow {
  id: string;
  referenceCode: string;
  fullName: string;
  phone: string;
  email: string | null;
  district: string | null;
  interestedStream: string | null;
  interestedCourse: string | null;
  preferredCollege: string | null;
  preferredLocation: string | null;
  academicSummary: string | null;
  status: string;
  priority: string;
  nextFollowUpAt: string | null;
  createdAt: string;
  source: { code: string; name: string };
  _count: { notes: number; followUps: number };
}

interface LeadDetail extends LeadRow {
  notes: Array<{ id: string; content: string; createdAt: string; author: { fullName: string } }>;
  followUps: Array<{
    id: string;
    scheduledAt: string;
    mode: string;
    status: string;
    outcome: string | null;
    notes: string | null;
  }>;
  interactions: Array<{ id: string; channel: string; summary: string; interactedAt: string }>;
}

export function CounsellorWorkspaceClient({ counsellorName }: { counsellorName: string }) {
  const router = useRouter();
  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedLead, setSelectedLead] = useState<LeadDetail | null>(null);

  // Detail actions
  const [noteInput, setNoteInput] = useState('');
  const [nextFollowUpDate, setNextFollowUpDate] = useState('');
  const [followUpMode, setFollowUpMode] = useState<'CALL' | 'WHATSAPP' | 'IN_PERSON'>('CALL');
  const [newStatus, setNewStatus] = useState('');
  const [profileCourse, setProfileCourse] = useState('');
  const [profileMarks, setProfileMarks] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  // New Walk-in Lead modal
  const [showNewLead, setShowNewLead] = useState(false);
  const [newLeadName, setNewLeadName] = useState('');
  const [newLeadPhone, setNewLeadPhone] = useState('');
  const [newLeadStream, setNewLeadStream] = useState('ENGINEERING');
  const [newLeadCourse, setNewLeadCourse] = useState('');

  const loadLeads = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      if (search) params.set('q', search);
      const res = await fetch(`/api/v1/crm/leads?${params.toString()}`);
      const json = await res.json();
      if (json.success) {
        setLeads(json.data.leads);
      }
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    loadLeads();
  }, [loadLeads]);

  async function openLeadDetail(id: string) {
    const res = await fetch(`/api/v1/crm/leads/${id}`);
    const json = await res.json();
    if (json.success && json.data.lead) {
      const l = json.data.lead as LeadDetail;
      setSelectedLead(l);
      setNewStatus(l.status);
      setProfileCourse(l.interestedCourse || '');
      setProfileMarks(l.academicSummary || '');
    }
  }

  async function mutateLead(leadId: string, payload: Record<string, unknown>, message: string) {
    const res = await fetch(`/api/v1/crm/leads/${leadId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (json.success) {
      setToast(message);
      await openLeadDetail(leadId);
      await loadLeads();
    }
  }

  async function createWalkInLead(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/v1/crm/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: newLeadName,
        phone: newLeadPhone,
        interestedStream: newLeadStream,
        interestedCourse: newLeadCourse,
        sourceCode: 'WALK_IN',
      }),
    });
    const json = await res.json();
    if (json.success) {
      setShowNewLead(false);
      setNewLeadName('');
      setNewLeadPhone('');
      setNewLeadCourse('');
      setToast('Lead added to your queue.');
      loadLeads();
    }
  }

  async function logout() {
    await fetch('/api/v1/auth/logout', { method: 'POST' });
    router.push('/');
    router.refresh();
  }

  const confirmedCount = leads.filter((l) => l.status === 'ADMISSION_CONFIRMED').length;
  const activeCount = leads.filter(
    (l) => !['ADMISSION_CONFIRMED', 'NOT_INTERESTED', 'LOST'].includes(l.status)
  ).length;
  const conversionRate = leads.length > 0 ? Math.round((confirmedCount / leads.length) * 100) : 0;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="container-page flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <BrandLogo href="/" />
            <span className="hidden sm:inline-block rounded-full bg-navy-50 border border-navy-100 px-3 py-1 text-xs font-bold text-navy-900">
              Counsellor Workspace
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-xs font-semibold text-slate-600">
              <User className="inline h-3.5 w-3.5 mr-1 text-royal-600" />
              {counsellorName}
            </span>
            <button type="button" onClick={logout} className="btn-secondary py-2 px-3 text-xs">
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="container-page py-8 space-y-6">
        {/* Personal KPIs */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="card-surface p-5">
            <p className="text-xs font-semibold uppercase text-slate-500">My Assigned Leads</p>
            <p className="mt-1 font-display text-3xl font-bold text-navy-900">{leads.length}</p>
          </div>
          <div className="card-surface p-5">
            <p className="text-xs font-semibold uppercase text-slate-500">Active Pipeline</p>
            <p className="mt-1 font-display text-3xl font-bold text-royal-600">{activeCount}</p>
          </div>
          <div className="card-surface p-5">
            <p className="text-xs font-semibold uppercase text-slate-500">Confirmed Admissions</p>
            <p className="mt-1 font-display text-3xl font-bold text-emerald-600">{confirmedCount}</p>
          </div>
          <div className="card-surface p-5">
            <p className="text-xs font-semibold uppercase text-slate-500">My Conversion Rate</p>
            <p className="mt-1 font-display text-3xl font-bold text-gold-600">{conversionRate}%</p>
          </div>
        </div>

        {toast && (
          <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <span>{toast}</span>
            <button type="button" onClick={() => setToast(null)} className="text-xs font-bold">Dismiss</button>
          </div>
        )}

        {/* Toolbar */}
        <div className="card-surface p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search my leads by name, phone, course..."
                className="input-field pl-9 py-2"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input-field sm:w-52 py-2"
            >
              <option value="">All My Statuses</option>
              {LEAD_STATUSES.map((s) => (
                <option key={s.code} value={s.code}>{s.label}</option>
              ))}
            </select>
          </div>
          <button type="button" onClick={() => setShowNewLead(true)} className="btn-primary py-2 text-xs">
            <Plus className="h-4 w-4" /> Log Walk-in Lead
          </button>
        </div>

        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Assigned Leads Table */}
          <div className={`${selectedLead ? 'lg:col-span-7' : 'lg:col-span-12'} card-surface overflow-hidden`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Student</th>
                    <th className="px-4 py-3 font-semibold">Interest</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Next Follow-Up</th>
                    <th className="px-4 py-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">Loading assigned leads...</td></tr>
                  ) : leads.length === 0 ? (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No assigned leads match this filter.</td></tr>
                  ) : (
                    leads.map((l) => {
                      const sm = getStatusMeta(LEAD_STATUSES, l.status);
                      return (
                        <tr
                          key={l.id}
                          onClick={() => openLeadDetail(l.id)}
                          className={`cursor-pointer hover:bg-navy-50/40 transition-colors ${
                            selectedLead?.id === l.id ? 'bg-navy-50/70' : ''
                          }`}
                        >
                          <td className="px-4 py-3">
                            <p className="font-bold text-navy-900">{l.fullName}</p>
                            <p className="text-slate-500">{l.phone} • {l.district || 'TN'}</p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-medium text-navy-900">{l.interestedCourse || l.interestedStream || 'General'}</p>
                            <p className="text-slate-500">{l.academicSummary || l.source.name}</p>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className={`inline-block whitespace-nowrap rounded-full border px-2.5 py-0.5 font-semibold ${sm.color}`}>
                              {sm.label}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-slate-600">
                            {l.nextFollowUpAt ? formatDateTime(l.nextFollowUpAt) : 'Not scheduled'}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button type="button" className="font-semibold text-royal-600 hover:underline">
                              Open
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Contextual Detail Panel */}
          {selectedLead && (
            <aside className="lg:col-span-5 card-surface p-5 space-y-5">
              <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <span className="font-mono text-[11px] font-bold text-royal-600">
                    {selectedLead.referenceCode}
                  </span>
                  <h2 className="font-display text-lg font-bold text-navy-900">
                    {selectedLead.fullName}
                  </h2>
                  <p className="text-xs text-slate-500">
                    <PhoneCall className="inline h-3 w-3 mr-1" />
                    {selectedLead.phone} • {selectedLead.email || 'No email'}
                  </p>
                </div>
                <button type="button" onClick={() => setSelectedLead(null)} className="text-slate-400 hover:text-navy-900">
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Status & Counselling Profile */}
              <div className="space-y-3 rounded-xl bg-slate-50 p-3.5 border border-slate-200">
                <label className="label-text mb-1">Update Lead Status</label>
                <div className="flex gap-2">
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                    className="input-field py-2 text-xs"
                  >
                    {LEAD_STATUSES.filter((s) => s.code !== 'ADMISSION_CONFIRMED').map((s) => (
                      <option key={s.code} value={s.code}>{s.label}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      mutateLead(
                        selectedLead.id,
                        { action: 'UPDATE_STATUS', status: newStatus },
                        'Lead status updated.'
                      )
                    }
                    className="btn-primary py-2 px-3 text-xs shrink-0"
                  >
                    Update
                  </button>
                </div>

                <div className="grid gap-2 pt-2">
                  <input
                    value={profileCourse}
                    onChange={(e) => setProfileCourse(e.target.value)}
                    placeholder="Counselling Course Choice"
                    className="input-field py-1.5 text-xs"
                  />
                  <input
                    value={profileMarks}
                    onChange={(e) => setProfileMarks(e.target.value)}
                    placeholder="Academic Marks / Cutoff Summary"
                    className="input-field py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      mutateLead(
                        selectedLead.id,
                        {
                          action: 'UPDATE_COUNSELLING_PROFILE',
                          interestedCourse: profileCourse,
                          academicSummary: profileMarks,
                        },
                        'Counselling profile saved.'
                      )
                    }
                    className="btn-secondary py-1.5 text-xs"
                  >
                    Save Academic &amp; Course Notes
                  </button>
                </div>
              </div>

              {/* Schedule Follow-up */}
              <div className="space-y-2">
                <label className="label-text flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-royal-600" />
                  Schedule Follow-Up
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="datetime-local"
                    value={nextFollowUpDate}
                    onChange={(e) => setNextFollowUpDate(e.target.value)}
                    className="input-field py-1.5 text-xs"
                  />
                  <select
                    value={followUpMode}
                    onChange={(e) => setFollowUpMode(e.target.value as typeof followUpMode)}
                    className="input-field py-1.5 text-xs"
                  >
                    <option value="CALL">Phone Call</option>
                    <option value="WHATSAPP">WhatsApp</option>
                    <option value="IN_PERSON">Office Visit</option>
                  </select>
                </div>
                <button
                  type="button"
                  disabled={!nextFollowUpDate}
                  onClick={() => {
                    mutateLead(
                      selectedLead.id,
                      {
                        action: 'ADD_FOLLOWUP',
                        scheduledAt: nextFollowUpDate,
                        mode: followUpMode,
                      },
                      'Follow-up scheduled.'
                    );
                    setNextFollowUpDate('');
                  }}
                  className="btn-royal w-full py-2 text-xs"
                >
                  Schedule Reminder
                </button>

                {selectedLead.followUps.length > 0 && (
                  <div className="space-y-1.5 pt-2">
                    {selectedLead.followUps.slice(0, 3).map((fu) => (
                      <div key={fu.id} className="flex items-center justify-between rounded border border-slate-200 px-2.5 py-2 text-xs">
                        <div>
                          <p className="font-semibold text-navy-900">{fu.mode} • {formatDateTime(fu.scheduledAt)}</p>
                          <p className="text-slate-500">{fu.status}</p>
                        </div>
                        {fu.status === 'PENDING' && (
                          <button
                            type="button"
                            onClick={() =>
                              mutateLead(
                                selectedLead.id,
                                { action: 'COMPLETE_FOLLOWUP', followUpId: fu.id, outcome: 'Spoken with student' },
                                'Follow-up marked completed.'
                              )
                            }
                            className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Done
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Interaction Notes */}
              <div className="space-y-2">
                <label className="label-text flex items-center gap-1">
                  <MessageSquarePlus className="h-3.5 w-3.5 text-royal-600" />
                  Counselling Notes
                </label>
                <div className="flex gap-2">
                  <input
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Record call outcome or parent discussion..."
                    className="input-field py-2 text-xs"
                  />
                  <button
                    type="button"
                    disabled={!noteInput.trim()}
                    onClick={() => {
                      mutateLead(
                        selectedLead.id,
                        { action: 'ADD_NOTE', noteContent: noteInput },
                        'Interaction note recorded.'
                      );
                      setNoteInput('');
                    }}
                    className="btn-secondary py-2 px-3 text-xs shrink-0"
                  >
                    Add
                  </button>
                </div>

                <div className="max-h-48 overflow-y-auto space-y-2 pt-1">
                  {selectedLead.notes.map((n) => (
                    <div key={n.id} className="rounded-lg bg-slate-50 p-2.5 text-xs border border-slate-100">
                      <p className="text-slate-800">{n.content}</p>
                      <p className="mt-1 text-[10px] text-slate-400">
                        {n.author.fullName} • {formatDateTime(n.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </aside>
          )}
        </div>
      </main>

      {/* Walk-in Lead Modal */}
      {showNewLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4">
          <form onSubmit={createWalkInLead} className="card-surface w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-navy-900">Add Walk-in / Direct Lead</h3>
              <button type="button" onClick={() => setShowNewLead(false)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <div>
              <label className="label-text">Student Name *</label>
              <input required value={newLeadName} onChange={(e) => setNewLeadName(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="label-text">Mobile Number *</label>
              <input required value={newLeadPhone} onChange={(e) => setNewLeadPhone(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="label-text">Stream</label>
              <select value={newLeadStream} onChange={(e) => setNewLeadStream(e.target.value)} className="input-field">
                {STREAMS.map((s) => (
                  <option key={s.code} value={s.code}>{s.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Interested Course</label>
              <input value={newLeadCourse} onChange={(e) => setNewLeadCourse(e.target.value)} className="input-field" />
            </div>
            <button type="submit" className="btn-primary w-full">Save Lead</button>
          </form>
        </div>
      )}
    </div>
  );
}
