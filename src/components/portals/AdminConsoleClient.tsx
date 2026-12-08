'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  LayoutDashboard,
  Users,
  FileCheck2,
  Building2,
  Megaphone,
  BarChart3,
  ShieldCheck,
  Search,
  LogOut,
  Menu,
  X,
  CheckCircle2,
  AlertTriangle,
  Kanban,
  Table as TableIcon,
  Download,
  ExternalLink,
} from 'lucide-react';
import {
  APPLICATION_STATUSES,
  LEAD_STATUSES,
  getStatusMeta,
} from '@/lib/constants';
import { formatDateTime } from '@/lib/format';
import { BrandLogo } from '@/components/ui/BrandLogo';
import {
  AdminDirectoryTab,
  AdminCmsTab,
  AdminReportsTab,
  AdminSecurityAuditTab,
} from '@/components/portals/admin/AdminDirectoryCmsTabs';

type TabKey = 'overview' | 'crm' | 'applications' | 'directory' | 'cms' | 'reports' | 'security';

interface OverviewPayload {
  kpis: {
    totalLeads: number;
    newLeads: number;
    counsellingLeads: number;
    confirmedAdmissions: number;
    totalApplications: number;
    submittedApplications: number;
    pendingFollowUps: number;
    pendingDocs: number;
    totalColleges: number;
    totalCourses: number;
  };
  funnel: Array<{ status: string; count: number }>;
  sourceBreakdown: Array<{ source: string; count: number }>;
  counsellorPerformance: Array<{
    id: string;
    fullName: string;
    assigned: number;
    active: number;
    converted: number;
    conversionRate: number;
  }>;
  recentMessages: Array<{
    id: string;
    channel: string;
    recipient: string;
    body: string;
    status: string;
    createdAt: string;
  }>;
}

interface CrmLead {
  id: string;
  referenceCode: string;
  fullName: string;
  phone: string;
  district: string | null;
  interestedStream: string | null;
  interestedCourse: string | null;
  status: string;
  duplicateFlag: boolean;
  createdAt: string;
  source: { code: string; name: string };
  assignedTo: { id: string; fullName: string } | null;
}

interface AdminApplication {
  id: string;
  applicationNumber: string;
  status: string;
  submittedAt: string | null;
  confirmedCollege: string | null;
  confirmedCourse: string | null;
  student: {
    studentCode: string;
    community: string | null;
    user: { fullName: string; phone: string | null };
  };
  preferences: Array<{
    id: string;
    rank: number;
    college: { name: string };
    course: { name: string };
  }>;
  documents: Array<{
    id: string;
    documentType: string;
    originalFileName: string;
    verificationStatus: string;
  }>;
}

export function AdminConsoleClient({ adminName, roles }: { adminName: string; roles: string[] }) {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const [overview, setOverview] = useState<OverviewPayload | null>(null);
  const [leads, setLeads] = useState<CrmLead[]>([]);
  const [counsellors, setCounsellors] = useState<Array<{ id: string; fullName: string }>>([]);
  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>([]);
  const [bulkAssignee, setBulkAssignee] = useState('');
  const [crmView, setCrmView] = useState<'table' | 'kanban'>('table');
  const [crmStatusFilter, setCrmStatusFilter] = useState('');

  const [applications, setApplications] = useState<AdminApplication[]>([]);
  const [activeApp, setActiveApp] = useState<AdminApplication | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 5000);
  };

  const loadData = useCallback(async () => {
    const [ovRes, crmRes, appRes] = await Promise.all([
      fetch('/api/v1/admin/overview'),
      fetch(`/api/v1/crm/leads?${new URLSearchParams({ ...(globalSearch ? { q: globalSearch } : {}), ...(crmStatusFilter ? { status: crmStatusFilter } : {}) }).toString()}`),
      fetch(`/api/v1/applications?${new URLSearchParams({ ...(globalSearch ? { q: globalSearch } : {}) }).toString()}`),
    ]);
    const [ovJson, crmJson, appJson] = await Promise.all([ovRes.json(), crmRes.json(), appRes.json()]);
    if (ovJson.success) setOverview(ovJson.data);
    if (crmJson.success) {
      setLeads(crmJson.data.leads);
      setCounsellors(crmJson.data.counsellors);
      if (!bulkAssignee && crmJson.data.counsellors[0]) {
        setBulkAssignee(crmJson.data.counsellors[0].id);
      }
    }
    if (appJson.success) {
      setApplications(appJson.data.applications);
    }
  }, [globalSearch, crmStatusFilter, bulkAssignee]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleBulkAssign() {
    if (selectedLeadIds.length === 0 || !bulkAssignee) return;
    const res = await fetch('/api/v1/crm/leads', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ leadIds: selectedLeadIds, assignedToId: bulkAssignee }),
    });
    const json = await res.json();
    if (json.success) {
      setSelectedLeadIds([]);
      notify(`Assigned ${json.data.updatedCount} lead(s) to counsellor.`);
      loadData();
    }
  }

  async function handleVerifyDocument(docId: string, decision: 'APPROVED' | 'CLARIFICATION_REQUESTED' | 'REJECTED') {
    const comments =
      decision === 'APPROVED'
        ? 'Verified clear and valid.'
        : window.prompt('Enter verification note / clarification reason:') || 'Please re-upload clearer document.';
    const res = await fetch(`/api/v1/documents/${docId}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision, comments }),
    });
    if (res.ok) {
      notify(`Document marked as ${decision}.`);
      await loadData();
      setActiveApp((prev) => (prev ? applications.find((a) => a.id === prev.id) ?? null : null));
    }
  }

  async function handleTransitionApp(app: AdminApplication, toStatus: string) {
    const reason = window.prompt(`Enter note for transitioning ${app.applicationNumber} to ${toStatus}:`) || `Updated to ${toStatus}`;
    const confirmedCollege =
      toStatus === 'ADMISSION_CONFIRMED'
        ? app.preferences[0]?.college.name || window.prompt('Confirmed College Name:') || 'Partner Institution'
        : undefined;
    const confirmedCourse =
      toStatus === 'ADMISSION_CONFIRMED'
        ? app.preferences[0]?.course.name || window.prompt('Confirmed Course Name:') || 'Degree Programme'
        : undefined;

    const res = await fetch(`/api/v1/applications/${app.id}/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ toStatus, reason, confirmedCollege, confirmedCourse }),
    });
    const json = await res.json();
    if (json.success) {
      notify(`Application ${app.applicationNumber} transitioned to ${toStatus}.`);
      setActiveApp(null);
      loadData();
    }
  }

  async function logout() {
    await fetch('/api/v1/auth/logout', { method: 'POST' });
    router.push('/');
    router.refresh();
  }

  const navItems: Array<{ key: TabKey; label: string; icon: typeof LayoutDashboard }> = [
    { key: 'overview', label: 'Executive Dashboard', icon: LayoutDashboard },
    { key: 'crm', label: 'Admission Lead CRM', icon: Users },
    { key: 'applications', label: 'Applications & Docs', icon: FileCheck2 },
    { key: 'directory', label: 'Colleges & Fees', icon: Building2 },
    { key: 'cms', label: 'Website CMS & Rules', icon: Megaphone },
    { key: 'reports', label: 'Reports & Exports', icon: BarChart3 },
    { key: 'security', label: 'Staff, RBAC & Audit', icon: ShieldCheck },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-navy-950/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Persistent Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 overflow-hidden bg-navy-950 text-slate-200 flex flex-col justify-between transition-transform lg:static lg:translate-x-0 no-print ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="flex h-16 items-center justify-between border-b border-navy-800 px-5">
            <BrandLogo theme="dark" href="/" />
            <button type="button" onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-400">
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="p-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setTab(item.key);
                    setSidebarOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-royal-600 text-white'
                      : 'text-slate-300 hover:bg-navy-900 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-navy-800 p-4 space-y-2 text-xs">
          <Link
            href="/"
            className="flex items-center justify-between rounded-lg bg-navy-900 px-3 py-2 text-gold-300 hover:bg-navy-800"
          >
            <span>View Public Website</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <p className="text-[11px] text-slate-500 px-1">
            Signed in as {roles.join(', ')}
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-x-hidden">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 no-print">
          <div className="flex items-center gap-3 flex-1">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-navy-900 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Global search across leads, phones, applications..."
                className="input-field py-2 pl-9"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:block text-right">
              <p className="text-xs font-bold text-navy-900">{adminName}</p>
              <p className="text-[11px] text-slate-500">{roles[0]}</p>
            </div>
            <button type="button" onClick={logout} className="btn-secondary py-2 px-3 text-xs">
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6">
          {toast && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{toast}</span>
            </div>
          )}

          {/* OVERVIEW TAB */}
          {tab === 'overview' && overview && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold text-navy-900">
                  Executive Admission Overview
                </h1>
                <p className="text-xs text-slate-500">
                  Live operational KPIs across public enquiries, counselling, document verification, and confirmed seats.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                {[
                  { label: 'Total Enquiries', value: overview.kpis.totalLeads, accent: 'text-navy-900' },
                  { label: 'Active Counselling', value: overview.kpis.counsellingLeads, accent: 'text-royal-600' },
                  { label: 'Submitted Apps', value: overview.kpis.submittedApplications, accent: 'text-indigo-700' },
                  { label: 'Pending Doc Reviews', value: overview.kpis.pendingDocs, accent: 'text-amber-700' },
                  { label: 'Confirmed Admissions', value: overview.kpis.confirmedAdmissions, accent: 'text-emerald-600' },
                ].map((kpi) => (
                  <div key={kpi.label} className="card-surface p-5">
                    <p className="text-xs font-semibold uppercase text-slate-500">{kpi.label}</p>
                    <p className={`mt-1 font-display text-3xl font-bold ${kpi.accent}`}>{kpi.value}</p>
                  </div>
                ))}
              </div>

              <div className="grid gap-6 lg:grid-cols-12">
                {/* Lead Funnel Visual */}
                <div className="lg:col-span-6 card-surface p-6 space-y-4">
                  <h2 className="font-display text-base font-bold text-navy-900">
                    Admission Pipeline Breakdown
                  </h2>
                  <div className="space-y-2.5">
                    {overview.funnel.map((f) => {
                      const pct = overview.kpis.totalLeads > 0 ? Math.round((f.count / overview.kpis.totalLeads) * 100) : 0;
                      return (
                        <div key={f.status} className="space-y-1 text-xs">
                          <div className="flex justify-between font-medium">
                            <span className="text-navy-900">{f.status.replace(/_/g, ' ')}</span>
                            <span className="text-slate-600">{f.count} ({pct}%)</span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                            <div className="h-full rounded-full bg-royal-600" style={{ width: `${Math.max(pct, 4)}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Counsellor Performance */}
                <div className="lg:col-span-6 card-surface p-6 space-y-4">
                  <h2 className="font-display text-base font-bold text-navy-900">
                    Counsellor Conversion Scorecard
                  </h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 text-slate-500">
                        <tr>
                          <th className="py-2">Counsellor</th>
                          <th className="py-2">Assigned</th>
                          <th className="py-2">Active</th>
                          <th className="py-2">Confirmed</th>
                          <th className="py-2 text-right">Conv. %</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {overview.counsellorPerformance.map((cp) => (
                          <tr key={cp.id}>
                            <td className="py-2.5 font-semibold text-navy-900">{cp.fullName}</td>
                            <td className="py-2.5">{cp.assigned}</td>
                            <td className="py-2.5 text-royal-600">{cp.active}</td>
                            <td className="py-2.5 text-emerald-700 font-bold">{cp.converted}</td>
                            <td className="py-2.5 text-right font-semibold">{cp.conversionRate}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Outbound Notifications Log */}
              <div className="card-surface p-6 space-y-3">
                <h2 className="font-display text-base font-bold text-navy-900">
                  Recent Integration Dispatches (WhatsApp / Email / SMS)
                </h2>
                <div className="divide-y divide-slate-100 text-xs">
                  {overview.recentMessages.slice(0, 6).map((m) => (
                    <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                      <div>
                        <span className="rounded bg-navy-50 px-2 py-0.5 font-bold text-navy-900 mr-2">
                          {m.channel}
                        </span>
                        <span className="font-semibold text-navy-900">{m.recipient}</span>
                        <p className="text-slate-600 mt-0.5 line-clamp-1">{m.body}</p>
                      </div>
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700">
                        {m.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* CRM TAB */}
          {tab === 'crm' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-display text-2xl font-bold text-navy-900">Admission Lead CRM</h1>
                  <p className="text-xs text-slate-500">
                    Manage leads, duplicate flags, counsellor assignments, and pipeline progression.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCrmView('table')}
                    className={`btn-secondary py-2 px-3 text-xs ${crmView === 'table' ? 'border-navy-900 bg-navy-50' : ''}`}
                  >
                    <TableIcon className="h-3.5 w-3.5" /> Table
                  </button>
                  <button
                    type="button"
                    onClick={() => setCrmView('kanban')}
                    className={`btn-secondary py-2 px-3 text-xs ${crmView === 'kanban' ? 'border-navy-900 bg-navy-50' : ''}`}
                  >
                    <Kanban className="h-3.5 w-3.5" /> Kanban
                  </button>
                </div>
              </div>

              <div className="card-surface p-4 flex flex-wrap items-center justify-between gap-3">
                <select
                  value={crmStatusFilter}
                  onChange={(e) => setCrmStatusFilter(e.target.value)}
                  className="input-field sm:w-56 py-2"
                >
                  <option value="">All Lead Statuses</option>
                  {LEAD_STATUSES.map((s) => (
                    <option key={s.code} value={s.code}>{s.label}</option>
                  ))}
                </select>

                {selectedLeadIds.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-royal-700">{selectedLeadIds.length} selected</span>
                    <select
                      value={bulkAssignee}
                      onChange={(e) => setBulkAssignee(e.target.value)}
                      className="input-field w-48 py-1.5 text-xs"
                    >
                      {counsellors.map((c) => (
                        <option key={c.id} value={c.id}>{c.fullName}</option>
                      ))}
                    </select>
                    <button type="button" onClick={handleBulkAssign} className="btn-primary py-1.5 px-3 text-xs">
                      Assign Selected
                    </button>
                  </div>
                )}
              </div>

              {crmView === 'table' ? (
                <div className="card-surface overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                      <tr>
                        <th className="px-3 py-3">Select</th>
                        <th className="px-4 py-3">Ref &amp; Student</th>
                        <th className="px-4 py-3">Course / Stream</th>
                        <th className="px-4 py-3">Source</th>
                        <th className="px-4 py-3">Owner</th>
                        <th className="px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {leads.map((l) => {
                        const sm = getStatusMeta(LEAD_STATUSES, l.status);
                        const checked = selectedLeadIds.includes(l.id);
                        return (
                          <tr key={l.id} className="hover:bg-slate-50">
                            <td className="px-3 py-3">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) =>
                                  setSelectedLeadIds(
                                    e.target.checked
                                      ? [...selectedLeadIds, l.id]
                                      : selectedLeadIds.filter((id) => id !== l.id)
                                  )
                                }
                              />
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-mono text-[11px] text-slate-500 whitespace-nowrap">{l.referenceCode}</span>
                                {l.duplicateFlag && (
                                  <span className="inline-flex shrink-0 whitespace-nowrap items-center gap-0.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                                    <AlertTriangle className="h-3 w-3" /> Possible Dup
                                  </span>
                                )}
                              </div>
                              <p className="font-bold text-navy-900">{l.fullName}</p>
                              <p className="text-slate-500 whitespace-nowrap">{l.phone} • {l.district || 'TN'}</p>
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-medium text-navy-900">{l.interestedCourse || 'General Guidance'}</p>
                              <p className="text-slate-500">{l.interestedStream || '—'}</p>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">{l.source.name}</td>
                            <td className="px-4 py-3 font-medium whitespace-nowrap">{l.assignedTo?.fullName ?? 'Unassigned'}</td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span className={`inline-block whitespace-nowrap rounded-full border px-2.5 py-0.5 font-semibold ${sm.color}`}>
                                {sm.label}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {['NEW', 'ASSIGNED', 'COUNSELLING', 'ADMISSION_CONFIRMED'].map((colStatus) => {
                    const colLeads = leads.filter((l) => l.status === colStatus);
                    const sm = getStatusMeta(LEAD_STATUSES, colStatus);
                    return (
                      <div key={colStatus} className="card-surface p-3.5 space-y-3 bg-slate-100/60">
                        <div className="flex items-center justify-between">
                          <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${sm.color}`}>
                            {sm.label}
                          </span>
                          <span className="text-xs font-bold text-slate-600">{colLeads.length}</span>
                        </div>
                        <div className="space-y-2.5">
                          {colLeads.map((l) => (
                            <div key={l.id} className="rounded-lg border border-slate-200 bg-white p-3 text-xs space-y-1 shadow-sm">
                              <p className="font-bold text-navy-900">{l.fullName}</p>
                              <p className="text-slate-500">{l.interestedCourse || l.interestedStream}</p>
                              <p className="text-[11px] text-royal-600 font-medium">
                                {l.assignedTo?.fullName ?? 'Unassigned'}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* APPLICATIONS & DOCUMENT VERIFICATION TAB */}
          {tab === 'applications' && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl font-bold text-navy-900">
                  Student Applications &amp; Document Verification
                </h1>
                <p className="text-xs text-slate-500">
                  Inspect private student uploads, verify authenticity, and confirm final admissions.
                </p>
              </div>

              <div className="grid gap-6 lg:grid-cols-12 items-start">
                <div className={`${activeApp ? 'lg:col-span-6' : 'lg:col-span-12'} card-surface overflow-x-auto`}>
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                      <tr>
                        <th className="px-4 py-3">App No.</th>
                        <th className="px-4 py-3">Applicant</th>
                        <th className="px-4 py-3">Docs</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Review</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {applications.map((app) => {
                        const sm = getStatusMeta(APPLICATION_STATUSES, app.status);
                        return (
                          <tr key={app.id} className="hover:bg-slate-50">
                            <td className="px-4 py-3 font-mono font-bold text-royal-700">{app.applicationNumber}</td>
                            <td className="px-4 py-3">
                              <p className="font-bold text-navy-900">{app.student.user.fullName}</p>
                              <p className="text-slate-500">{app.student.user.phone}</p>
                            </td>
                            <td className="px-4 py-3">{app.documents.length} uploaded</td>
                            <td className="px-4 py-3">
                              <span className={`rounded-full border px-2.5 py-0.5 font-semibold ${sm.color}`}>
                                {sm.label}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => setActiveApp(app)}
                                className="font-bold text-royal-600 hover:underline"
                              >
                                Inspect
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {activeApp && (
                  <div className="lg:col-span-6 card-surface p-6 space-y-5">
                    <div className="flex items-start justify-between border-b border-slate-100 pb-3">
                      <div>
                        <span className="font-mono text-xs font-bold text-royal-700">
                          {activeApp.applicationNumber}
                        </span>
                        <h2 className="font-display text-lg font-bold text-navy-900">
                          {activeApp.student.user.fullName}
                        </h2>
                        <p className="text-xs text-slate-500">
                          Submitted: {formatDateTime(activeApp.submittedAt)}
                        </p>
                      </div>
                      <button type="button" onClick={() => setActiveApp(null)}>
                        <X className="h-5 w-5 text-slate-400" />
                      </button>
                    </div>

                    <div className="space-y-2 text-xs">
                      <p className="font-bold uppercase tracking-wider text-slate-500">Preferences</p>
                      {activeApp.preferences.map((p) => (
                        <div key={p.id} className="rounded bg-slate-50 p-2.5 border border-slate-200">
                          #{p.rank}: <strong>{p.course.name}</strong> — {p.college.name}
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2.5 text-xs">
                      <p className="font-bold uppercase tracking-wider text-slate-500">Private Documents</p>
                      {activeApp.documents.length === 0 ? (
                        <p className="text-slate-500">No documents uploaded yet.</p>
                      ) : (
                        activeApp.documents.map((doc) => (
                          <div key={doc.id} className="rounded-lg border border-slate-200 p-3 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-navy-900">{doc.documentType.replace(/_/g, ' ')}</span>
                              <a
                                href={`/api/v1/documents/${doc.id}/download`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 font-semibold text-royal-600 hover:underline"
                              >
                                <Download className="h-3.5 w-3.5" /> Inspect File
                              </a>
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-slate-500">Status: <strong>{doc.verificationStatus}</strong></span>
                              <div className="flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleVerifyDocument(doc.id, 'APPROVED')}
                                  className="rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white"
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleVerifyDocument(doc.id, 'CLARIFICATION_REQUESTED')}
                                  className="rounded bg-amber-500 px-2.5 py-1 text-[11px] font-semibold text-white"
                                >
                                  Clarify
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleVerifyDocument(doc.id, 'REJECTED')}
                                  className="rounded bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white"
                                >
                                  Reject
                                </button>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="border-t border-slate-100 pt-4 space-y-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Application Decision Workflow
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleTransitionApp(activeApp, 'VERIFIED')}
                          className="btn-secondary py-2 px-3 text-xs"
                        >
                          Mark Verified
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTransitionApp(activeApp, 'SHORTLISTED')}
                          className="btn-royal py-2 px-3 text-xs"
                        >
                          Shortlist
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTransitionApp(activeApp, 'ADMISSION_CONFIRMED')}
                          className="btn-gold py-2 px-3 text-xs"
                        >
                          Confirm Admission
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'directory' && <AdminDirectoryTab onNotify={notify} />}
          {tab === 'cms' && <AdminCmsTab onNotify={notify} />}
          {tab === 'reports' && <AdminReportsTab />}
          {tab === 'security' && <AdminSecurityAuditTab onNotify={notify} />}
        </main>
      </div>
    </div>
  );
}
