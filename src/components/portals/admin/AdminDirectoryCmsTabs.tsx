'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Building2,
  Plus,
  Download,
  Printer,
  Shield,
  FileText,
  Megaphone,
  CheckCircle2,
  Trash2,
  Award,
  Upload,
} from 'lucide-react';
import { formatDate, formatDateTime, formatINR } from '@/lib/format';
import { STREAMS } from '@/lib/constants';

interface DirectoryCollegeRow {
  id: string;
  slug: string;
  name: string;
  city: string;
  institutionType: string;
  isPublished: boolean;
  isFeatured: boolean;
  courses: Array<{
    id: string;
    name: string;
    feeStructures: Array<{ id: string; quotaType: string; tuitionFeePerYear: number }>;
  }>;
}

export function AdminDirectoryTab({ onNotify }: { onNotify: (msg: string) => void }) {
  const [colleges, setColleges] = useState<DirectoryCollegeRow[]>([]);
  const [showAdd, setShowAdd] = useState(false);

  const [name, setName] = useState('');
  const [city, setCity] = useState('Perambalur');
  const [district, setDistrict] = useState('Perambalur');
  const [type, setType] = useState('ENGINEERING');
  const [accreditation, setAccreditation] = useState('NAAC A+');
  const [overview, setOverview] = useState('');
  const [courseName, setCourseName] = useState('');
  const [fee, setFee] = useState('65000');

  const load = useCallback(async () => {
    const res = await fetch('/api/v1/institutions?all=true');
    const json = await res.json();
    if (json.success) setColleges(json.data.colleges);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/v1/institutions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        city,
        district,
        institutionType: type,
        accreditation,
        overview,
        courseName: courseName || undefined,
        courseStream: type,
        tuitionFeePerYear: Number(fee) || undefined,
      }),
    });
    const json = await res.json();
    if (json.success) {
      setShowAdd(false);
      setName('');
      setOverview('');
      setCourseName('');
      onNotify('College & course published to public directory.');
      load();
    }
  }

  async function togglePublish(slug: string, current: boolean) {
    await fetch(`/api/v1/institutions/${slug}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isPublished: !current }),
    });
    onNotify(`Institution visibility ${!current ? 'published' : 'hidden'}.`);
    load();
  }

  async function updateFee(slug: string, feeId: string, currentAmount: number) {
    const input = window.prompt('Enter updated annual tuition fee (INR):', String(currentAmount));
    if (!input) return;
    const val = Number(input);
    if (!Number.isFinite(val) || val <= 0) return;

    await fetch(`/api/v1/institutions/${slug}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ updateFeeId: feeId, newTuitionFeePerYear: val }),
    });
    onNotify('Fee structure updated and synced to public website.');
    load();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-navy-900">
            Colleges, Courses &amp; Fee Structures
          </h2>
          <p className="text-xs text-slate-500">
            Any published institution or fee update reflects immediately on the public site.
          </p>
        </div>
        <button type="button" onClick={() => setShowAdd((v) => !v)} className="btn-primary py-2 text-xs">
          <Plus className="h-4 w-4" /> Add Institution &amp; Course
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleCreate} className="card-surface p-5 space-y-4">
          <h3 className="font-display text-base font-bold text-navy-900">New Institution Profile</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="College Full Name *" className="input-field" />
            <select value={type} onChange={(e) => setType(e.target.value)} className="input-field">
              {STREAMS.map((s) => (
                <option key={s.code} value={s.code}>{s.label}</option>
              ))}
            </select>
            <input value={accreditation} onChange={(e) => setAccreditation(e.target.value)} placeholder="Accreditation (NAAC/NBA)" className="input-field" />
            <input required value={city} onChange={(e) => setCity(e.target.value)} placeholder="City *" className="input-field" />
            <input required value={district} onChange={(e) => setDistrict(e.target.value)} placeholder="District *" className="input-field" />
            <input value={courseName} onChange={(e) => setCourseName(e.target.value)} placeholder="Primary Course (e.g. B.E. CSE)" className="input-field" />
            <input type="number" value={fee} onChange={(e) => setFee(e.target.value)} placeholder="Annual Tuition INR" className="input-field" />
            <input required value={overview} onChange={(e) => setOverview(e.target.value)} placeholder="Institution Overview *" className="input-field sm:col-span-2" />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="btn-primary py-2 text-xs">Save Institution</button>
            <button type="button" onClick={() => setShowAdd(false)} className="btn-secondary py-2 text-xs">Cancel</button>
          </div>
        </form>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {colleges.map((c) => (
          <div key={c.id} className="card-surface p-5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[11px] font-bold uppercase text-royal-600">
                  {c.institutionType} • {c.city}
                </span>
                <h3 className="font-display text-base font-bold text-navy-900">{c.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => togglePublish(c.slug, c.isPublished)}
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  c.isPublished ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {c.isPublished ? 'Published' : 'Hidden'}
              </button>
            </div>
            <div className="space-y-1.5 text-xs">
              {c.courses.map((cr) => (
                <div key={cr.id} className="rounded-lg bg-slate-50 border border-slate-200 p-2.5 space-y-1">
                  <p className="font-semibold text-navy-900">{cr.name}</p>
                  {cr.feeStructures.map((f) => (
                    <div key={f.id} className="flex items-center justify-between text-slate-600">
                      <span>{f.quotaType}: <strong>{formatINR(f.tuitionFeePerYear)}/yr</strong></span>
                      <button
                        type="button"
                        onClick={() => updateFee(c.slug, f.id, f.tuitionFeePerYear)}
                        className="font-semibold text-royal-600 hover:underline"
                      >
                        Edit Fee
                      </button>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminCmsTab({ onNotify }: { onNotify: (msg: string) => void }) {
  const [announcements, setAnnouncements] = useState<
    Array<{ id: string; title: string; category: string; summary: string; isPinned: boolean; publishedAt: string }>
  >([]);
  const [settings, setSettings] = useState<Array<{ key: string; value: string; description: string | null }>>([]);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('ADMISSION_ALERT');
  const [summary, setSummary] = useState('');

  // Founder & Leadership state
  const [fHeading, setFHeading] = useState('Meet Our Founder & Leadership');
  const [fName, setFName] = useState('Kannan Archunan');
  const [fDesig, setFDesig] = useState('Founder & Chief Executive Officer (CEO)');
  const [fExp, setFExp] = useState('15');
  const [fAdmissions, setFAdmissions] = useState('20000');
  const [fBio, setFBio] = useState('');
  const [fTagline, setFTagline] = useState('');
  const [fPhotoUrl, setFPhotoUrl] = useState('/images/founder-kannan.jpg');
  const [fPhotoFile, setFPhotoFile] = useState<File | null>(null);
  const [fSaving, setFSaving] = useState(false);

  const load = useCallback(async () => {
    const [cmsRes, founderRes] = await Promise.all([
      fetch('/api/v1/admin/cms'),
      fetch('/api/v1/admin/founder'),
    ]);
    const [json, fJson] = await Promise.all([cmsRes.json(), founderRes.json()]);
    if (json.success) {
      setAnnouncements(json.data.announcements);
      setSettings(json.data.settings);
    }
    if (fJson.success && fJson.data.founder) {
      const f = fJson.data.founder;
      setFHeading(f.sectionHeading);
      setFName(f.name);
      setFDesig(f.designation);
      setFExp(String(f.experienceYears));
      setFAdmissions(String(f.admissionsCount));
      setFBio(f.bio);
      setFTagline(f.tagline);
      setFPhotoUrl(f.photoUrl);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function addAnnouncement(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/v1/admin/cms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entity: 'ANNOUNCEMENT',
        action: 'CREATE',
        title,
        category,
        summary,
        isPinned: true,
      }),
    });
    const json = await res.json();
    if (json.success) {
      setTitle('');
      setSummary('');
      onNotify('Announcement published to public website.');
      load();
    }
  }

  async function deleteAnnouncement(id: string) {
    await fetch('/api/v1/admin/cms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entity: 'ANNOUNCEMENT', action: 'DELETE', id }),
    });
    onNotify('Announcement removed.');
    load();
  }

  async function toggleAutoAssign(current: string) {
    const next = current === 'ROUND_ROBIN' ? 'MANUAL' : 'ROUND_ROBIN';
    await fetch('/api/v1/admin/cms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entity: 'SETTING', action: 'UPDATE', settingKey: 'AUTO_ASSIGN_STRATEGY', settingValue: next }),
    });
    onNotify(`Lead auto-assignment switched to ${next}.`);
    load();
  }

  async function saveFounderDetails(e: React.FormEvent) {
    e.preventDefault();
    setFSaving(true);
    try {
      const res = await fetch('/api/v1/admin/founder', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sectionHeading: fHeading,
          name: fName,
          designation: fDesig,
          experienceYears: Number(fExp) || 0,
          admissionsCount: Number(fAdmissions) || 0,
          bio: fBio,
          tagline: fTagline,
        }),
      });
      const json = await res.json();
      if (json.success) {
        onNotify('Founder & Leadership profile updated on About Us page.');
        load();
      }
    } finally {
      setFSaving(false);
    }
  }

  async function uploadFounderPhoto(e: React.FormEvent) {
    e.preventDefault();
    if (!fPhotoFile) return;
    setFSaving(true);
    try {
      const fd = new FormData();
      fd.append('photo', fPhotoFile);
      const res = await fetch('/api/v1/admin/founder', { method: 'POST', body: fd });
      const json = await res.json();
      if (json.success) {
        setFPhotoFile(null);
        setFPhotoUrl(json.data.founder.photoUrl);
        onNotify('Founder photograph uploaded and updated.');
      }
    } finally {
      setFSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Founder & Leadership Management Card */}
      <div className="card-surface p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-display text-base font-bold text-navy-900 flex items-center gap-2">
              <Award className="h-4 w-4 text-gold-600" />
              Founder &amp; Leadership Profile (About Us Page)
            </h3>
            <p className="text-xs text-slate-500">
              Manage founder biography, photograph, and animated achievement counters shown on /about.
            </p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12 items-start">
          <form onSubmit={uploadFounderPhoto} className="lg:col-span-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Current Photograph</p>
            <div className="aspect-[4/5] w-full max-w-[220px] overflow-hidden rounded-lg border border-slate-200 bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={fPhotoUrl} alt={fName} className="h-full w-full object-cover object-top" />
            </div>
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.webp"
              onChange={(e) => setFPhotoFile(e.target.files?.[0] ?? null)}
              className="block w-full text-xs text-slate-600 file:mr-2 file:rounded-lg file:border-0 file:bg-navy-900 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
            />
            <button type="submit" disabled={!fPhotoFile || fSaving} className="btn-secondary w-full py-2 text-xs">
              <Upload className="h-3.5 w-3.5" /> Upload New Photo
            </button>
          </form>

          <form onSubmit={saveFounderDetails} className="lg:col-span-8 space-y-3.5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label-text">Section Heading</label>
                <input required value={fHeading} onChange={(e) => setFHeading(e.target.value)} className="input-field" />
              </div>
              <div>
                <label className="label-text">Founder Name</label>
                <input required value={fName} onChange={(e) => setFName(e.target.value)} className="input-field" />
              </div>
              <div>
                <label className="label-text">Designation</label>
                <input required value={fDesig} onChange={(e) => setFDesig(e.target.value)} className="input-field" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="label-text">Years Exp.</label>
                  <input required type="number" min={0} value={fExp} onChange={(e) => setFExp(e.target.value)} className="input-field" />
                </div>
                <div>
                  <label className="label-text">Admissions</label>
                  <input required type="number" min={0} value={fAdmissions} onChange={(e) => setFAdmissions(e.target.value)} className="input-field" />
                </div>
              </div>
            </div>
            <div>
              <label className="label-text">Biography (Separate paragraphs with blank line)</label>
              <textarea required rows={5} value={fBio} onChange={(e) => setFBio(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="label-text">Leadership Motto / Tagline</label>
              <input required value={fTagline} onChange={(e) => setFTagline(e.target.value)} className="input-field" />
            </div>
            <button type="submit" disabled={fSaving} className="btn-primary py-2 text-xs">
              {fSaving ? 'Saving...' : 'Save Founder Profile & Counters'}
            </button>
          </form>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={addAnnouncement} className="lg:col-span-5 card-surface p-5 space-y-3.5">
          <h3 className="font-display text-base font-bold text-navy-900 flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-royal-600" />
            Publish New Announcement
          </h3>
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Headline *" className="input-field" />
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field">
            <option value="ADMISSION_ALERT">Admission Alert</option>
            <option value="COUNSELLING">Counselling Schedule</option>
            <option value="SCHOLARSHIP">Scholarship Notice</option>
            <option value="EXAM_UPDATE">Exam / Cutoff Update</option>
          </select>
          <textarea required rows={3} value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Announcement summary *" className="input-field" />
          <button type="submit" className="btn-primary w-full py-2 text-xs">Publish Announcement</button>
        </form>

        <div className="lg:col-span-7 card-surface p-5 space-y-3">
          <h3 className="font-display text-base font-bold text-navy-900">Active Website Announcements</h3>
          <div className="space-y-2.5">
            {announcements.map((a) => (
              <div key={a.id} className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 p-3 text-xs">
                <div>
                  <span className="font-bold text-royal-600">{a.category}</span> • {formatDate(a.publishedAt)}
                  <p className="font-bold text-navy-900 mt-0.5">{a.title}</p>
                  <p className="text-slate-600">{a.summary}</p>
                </div>
                <button type="button" onClick={() => deleteAnnouncement(a.id)} className="text-rose-600 hover:text-rose-800">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card-surface p-5 space-y-3">
        <h3 className="font-display text-base font-bold text-navy-900">CRM &amp; Platform Configuration</h3>
        <div className="divide-y divide-slate-100 text-xs">
          {settings.map((s) => (
            <div key={s.key} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div>
                <p className="font-bold text-navy-900">{s.key}</p>
                <p className="text-slate-500">{s.description}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="rounded bg-slate-100 px-2.5 py-1 font-mono font-semibold text-navy-900">{s.value}</span>
                {s.key === 'AUTO_ASSIGN_STRATEGY' && (
                  <button type="button" onClick={() => toggleAutoAssign(s.value)} className="btn-secondary py-1 px-2.5 text-xs">
                    Toggle Rule
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminReportsTab() {
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('monthly');
  const [report, setReport] = useState<{
    summary: { leadsInPeriod: number; applicationsInPeriod: number; confirmedInPeriod: number };
    leads: Array<{ referenceCode: string; fullName: string; phone: string; status: string; source: { name: string }; assignedTo: { fullName: string } | null }>;
  } | null>(null);

  useEffect(() => {
    fetch(`/api/v1/admin/reports?period=${period}`)
      .then((r) => r.json())
      .then((res) => {
        if (res.success) setReport(res.data);
      });
  }, [period]);

  return (
    <div className="space-y-5">
      <div className="card-surface p-4 flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-2">
          {(['daily', 'weekly', 'monthly'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize ${
                period === p ? 'bg-navy-900 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <a href={`/api/v1/admin/reports?period=${period}&format=csv`} className="btn-secondary py-2 text-xs">
            <Download className="h-3.5 w-3.5" /> Export CSV / Excel
          </a>
          <button type="button" onClick={() => window.print()} className="btn-primary py-2 text-xs">
            <Printer className="h-3.5 w-3.5" /> Export Printable PDF
          </button>
        </div>
      </div>

      {report && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="card-surface p-5">
              <p className="text-xs font-semibold uppercase text-slate-500">Enquiries ({period})</p>
              <p className="mt-1 font-display text-3xl font-bold text-navy-900">{report.summary.leadsInPeriod}</p>
            </div>
            <div className="card-surface p-5">
              <p className="text-xs font-semibold uppercase text-slate-500">Applications ({period})</p>
              <p className="mt-1 font-display text-3xl font-bold text-royal-600">{report.summary.applicationsInPeriod}</p>
            </div>
            <div className="card-surface p-5">
              <p className="text-xs font-semibold uppercase text-slate-500">Confirmed Admissions</p>
              <p className="mt-1 font-display text-3xl font-bold text-emerald-600">{report.summary.confirmedInPeriod}</p>
            </div>
          </div>

          <div className="card-surface overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Ref</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Counsellor</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.leads.map((l) => (
                  <tr key={l.referenceCode}>
                    <td className="px-4 py-2.5 font-mono">{l.referenceCode}</td>
                    <td className="px-4 py-2.5 font-semibold text-navy-900">{l.fullName} ({l.phone})</td>
                    <td className="px-4 py-2.5">{l.source.name}</td>
                    <td className="px-4 py-2.5">{l.assignedTo?.fullName ?? 'Unassigned'}</td>
                    <td className="px-4 py-2.5 font-semibold">{l.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminSecurityAuditTab({ onNotify }: { onNotify: (msg: string) => void }) {
  const [users, setUsers] = useState<Array<{ id: string; fullName: string; email: string | null; isActive: boolean; userRoles: Array<{ role: { code: string } }> }>>([]);
  const [auditLogs, setAuditLogs] = useState<Array<{ id: string; action: string; entityType: string; entityId: string; createdAt: string; actor: { fullName: string } | null }>>([]);

  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('AskStaff@2026');
  const [newRole, setNewRole] = useState<'COUNSELLOR' | 'STAFF' | 'ADMIN'>('COUNSELLOR');
  const [newDesig, setNewDesig] = useState('Admission Counsellor');

  const load = useCallback(async () => {
    const [uRes, aRes] = await Promise.all([
      fetch('/api/v1/admin/users'),
      fetch('/api/v1/admin/audit'),
    ]);
    const [uJson, aJson] = await Promise.all([uRes.json(), aRes.json()]);
    if (uJson.success) setUsers(uJson.data.users);
    if (aJson.success) setAuditLogs(aJson.data.auditLogs);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function createStaff(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/v1/admin/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: newName,
        email: newEmail,
        password: newPassword,
        roleCode: newRole,
        designation: newDesig,
      }),
    });
    const json = await res.json();
    if (json.success) {
      setNewName('');
      setNewEmail('');
      onNotify(`Staff account created for ${json.data.user.email}`);
      load();
    }
  }

  async function toggleUser(userId: string, isActive: boolean) {
    await fetch('/api/v1/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, isActive: !isActive }),
    });
    onNotify('Account status updated.');
    load();
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={createStaff} className="lg:col-span-5 card-surface p-5 space-y-3">
          <h3 className="font-display text-base font-bold text-navy-900 flex items-center gap-2">
            <Shield className="h-4 w-4 text-royal-600" />
            Add Staff / Counsellor User
          </h3>
          <input required value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Full Name *" className="input-field" />
          <input required type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="Official Email *" className="input-field" />
          <input required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Initial Password *" className="input-field" />
          <select value={newRole} onChange={(e) => setNewRole(e.target.value as typeof newRole)} className="input-field">
            <option value="COUNSELLOR">Counsellor</option>
            <option value="STAFF">Verification Staff</option>
            <option value="ADMIN">Administrator</option>
          </select>
          <input required value={newDesig} onChange={(e) => setNewDesig(e.target.value)} placeholder="Designation" className="input-field" />
          <button type="submit" className="btn-primary w-full py-2 text-xs">Create Account</button>
        </form>

        <div className="lg:col-span-7 card-surface p-5 space-y-3 overflow-x-auto">
          <h3 className="font-display text-base font-bold text-navy-900">Users &amp; Role Assignments</h3>
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2">Name</th>
                <th className="py-2">Roles</th>
                <th className="py-2">Status</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-2">
                    <p className="font-semibold text-navy-900">{u.fullName}</p>
                    <p className="text-slate-500">{u.email}</p>
                  </td>
                  <td className="py-2">{u.userRoles.map((r) => r.role.code).join(', ')}</td>
                  <td className="py-2">
                    <span className={`font-semibold ${u.isActive ? 'text-emerald-700' : 'text-rose-600'}`}>
                      {u.isActive ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  <td className="py-2 text-right">
                    <button type="button" onClick={() => toggleUser(u.id, u.isActive)} className="text-royal-600 font-semibold hover:underline">
                      {u.isActive ? 'Disable' : 'Enable'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card-surface p-5 space-y-3">
        <h3 className="font-display text-base font-bold text-navy-900 flex items-center gap-2">
          <FileText className="h-4 w-4 text-royal-600" />
          Immutable Operational &amp; Security Audit Trail
        </h3>
        <div className="overflow-x-auto max-h-96">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-3 py-2">Timestamp</th>
                <th className="px-3 py-2">Actor</th>
                <th className="px-3 py-2">Action</th>
                <th className="px-3 py-2">Entity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="px-3 py-2 text-slate-500 whitespace-nowrap">{formatDateTime(log.createdAt)}</td>
                  <td className="px-3 py-2 font-semibold text-navy-900">{log.actor?.fullName ?? 'System / Public'}</td>
                  <td className="px-3 py-2 font-mono text-royal-700">{log.action}</td>
                  <td className="px-3 py-2 text-slate-600">{log.entityType} ({log.entityId.slice(0, 8)}…)</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
