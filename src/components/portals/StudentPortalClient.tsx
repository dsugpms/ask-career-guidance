'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Upload,
  FileText,
  Users,
  Printer,
  LogOut,
  AlertCircle,
  Clock,
  ShieldCheck,
  Plus,
  Trash2,
  Download,
} from 'lucide-react';
import {
  APPLICATION_STATUSES,
  DOCUMENT_TYPES,
  getStatusMeta,
} from '@/lib/constants';
import { formatDateTime } from '@/lib/format';
import { BrandLogo } from '@/components/ui/BrandLogo';

interface PortalData {
  student: {
    id: string;
    studentCode: string;
    dateOfBirth: string | null;
    gender: string | null;
    community: string | null;
    addressLine: string | null;
    city: string | null;
    district: string | null;
    pincode: string | null;
    user: { fullName: string; email: string | null; phone: string | null };
    guardians: Array<{
      id: string;
      fullName: string;
      relationship: string;
      phone: string;
      email: string | null;
      occupation: string | null;
    }>;
    academicRecords: Array<{
      id: string;
      level: string;
      boardOrUniv: string;
      schoolOrCollege: string;
      passingYear: number;
      stream: string | null;
      percentage: number;
      physicsMarks: number | null;
      chemistryMarks: number | null;
      mathsMarks: number | null;
      biologyMarks: number | null;
    }>;
    parentLinks: Array<{
      id: string;
      relationship: string;
      isAuthorized: boolean;
      parentUser: { fullName: string; phone: string | null };
    }>;
    appointments: Array<{
      id: string;
      scheduledFor: string;
      mode: string;
      status: string;
      topic: string;
      counsellor: { fullName: string } | null;
    }>;
    scholarshipApplications: Array<{
      id: string;
      referenceCode: string;
      status: string;
      scholarship: { title: string; provider: string };
    }>;
  };
  application: {
    id: string;
    applicationNumber: string;
    status: string;
    currentStep: number;
    declarationAccepted: boolean;
    submittedAt: string | null;
    confirmedCollege: string | null;
    confirmedCourse: string | null;
    remarks: string | null;
    preferences: Array<{
      id: string;
      rank: number;
      collegeId: string;
      courseId: string;
      hostelNeeded: boolean;
      college: { name: string; city: string };
      course: { name: string };
    }>;
    documents: Array<{
      id: string;
      documentType: string;
      originalFileName: string;
      sizeBytes: number;
      verificationStatus: string;
      uploadedAt: string;
      verifications: Array<{ decision: string; comments: string | null; reviewer: { fullName: string } }>;
    }>;
    statusHistory: Array<{
      id: string;
      fromStatus: string | null;
      toStatus: string;
      reason: string | null;
      changedAt: string;
      changedBy: { fullName: string };
    }>;
  };
  colleges: Array<{
    id: string;
    name: string;
    city: string;
    courses: Array<{ id: string; name: string; stream: string }>;
  }>;
  notifications: Array<{
    id: string;
    channel: string;
    body: string;
    createdAt: string;
  }>;
}

const STEPS = [
  '1. Personal Profile',
  '2. Guardian Details',
  '3. Academic Marks',
  '4. Preferences',
  '5. Documents',
  '6. Review & Submit',
];

export function StudentPortalClient() {
  const router = useRouter();
  const [data, setData] = useState<PortalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Step 1 state
  const [fullName, setFullName] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('Male');
  const [community, setCommunity] = useState('BC');
  const [addressLine, setAddressLine] = useState('');
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('Perambalur');
  const [pincode, setPincode] = useState('');

  // Step 2 state
  const [gName, setGName] = useState('');
  const [gRel, setGRel] = useState('Father');
  const [gPhone, setGPhone] = useState('');
  const [gOcc, setGOcc] = useState('');

  // Step 3 state
  const [board, setBoard] = useState('Tamil Nadu State Board');
  const [school, setSchool] = useState('');
  const [passingYear, setPassingYear] = useState(2026);
  const [stream, setStream] = useState('PCM + Computer Science');
  const [percentage, setPercentage] = useState(85);
  const [phy, setPhy] = useState(85);
  const [che, setChe] = useState(85);
  const [mat, setMat] = useState(85);
  const [bio, setBio] = useState(0);

  // Step 4 state
  const [prefs, setPrefs] = useState<Array<{ collegeId: string; courseId: string; hostelNeeded: boolean }>>([]);

  // Step 5 state
  const [docType, setDocType] = useState<string>('HSC_MARKSHEET');
  const [uploadFile, setUploadFile] = useState<File | null>(null);

  // Step 6 & Parent consent
  const [declaration, setDeclaration] = useState(false);
  const [parentName, setParentName] = useState('');
  const [parentPhone, setParentPhone] = useState('');

  const loadPortal = useCallback(async () => {
    try {
      const res = await fetch('/api/v1/student/portal');
      const json = await res.json();
      if (!res.ok || !json.success) {
        router.push('/login?tab=student');
        return;
      }
      const d = json.data as PortalData;
      setData(d);

      setFullName(d.student.user.fullName || '');
      setDob(d.student.dateOfBirth || '');
      setGender(d.student.gender || 'Male');
      setCommunity(d.student.community || 'BC');
      setAddressLine(d.student.addressLine || '');
      setCity(d.student.city || '');
      setDistrict(d.student.district || 'Perambalur');
      setPincode(d.student.pincode || '');

      const g = d.student.guardians[0];
      if (g) {
        setGName(g.fullName);
        setGRel(g.relationship);
        setGPhone(g.phone);
        setGOcc(g.occupation || '');
      }

      const hsc = d.student.academicRecords.find((a) => a.level === 'HSC_12TH') ?? d.student.academicRecords[0];
      if (hsc) {
        setBoard(hsc.boardOrUniv);
        setSchool(hsc.schoolOrCollege);
        setPassingYear(hsc.passingYear);
        setStream(hsc.stream || '');
        setPercentage(hsc.percentage);
        setPhy(hsc.physicsMarks ?? 0);
        setChe(hsc.chemistryMarks ?? 0);
        setMat(hsc.mathsMarks ?? 0);
        setBio(hsc.biologyMarks ?? 0);
      }

      if (d.application.preferences.length > 0) {
        setPrefs(
          d.application.preferences.map((p) => ({
            collegeId: p.collegeId,
            courseId: p.courseId,
            hostelNeeded: p.hostelNeeded,
          }))
        );
      } else if (d.colleges[0]?.courses[0]) {
        setPrefs([
          {
            collegeId: d.colleges[0].id,
            courseId: d.colleges[0].courses[0].id,
            hostelNeeded: false,
          },
        ]);
      }

      setDeclaration(d.application.declarationAccepted);
    } catch {
      setToast({ type: 'err', text: 'Failed to load portal data.' });
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadPortal();
  }, [loadPortal]);

  async function postAction(payload: Record<string, unknown>, nextStep?: number) {
    setSaving(true);
    setToast(null);
    try {
      const res = await fetch('/api/v1/student/portal', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setToast({ type: 'err', text: json.error?.message || 'Unable to save.' });
      } else {
        setToast({ type: 'ok', text: json.data.message || 'Saved successfully.' });
        await loadPortal();
        if (nextStep) setStep(nextStep);
      }
    } catch {
      setToast({ type: 'err', text: 'Network error while saving.' });
    } finally {
      setSaving(false);
    }
  }

  async function handleDocumentUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!uploadFile || !data) return;
    setSaving(true);
    setToast(null);
    try {
      const fd = new FormData();
      fd.append('applicationId', data.application.id);
      fd.append('documentType', docType);
      fd.append('file', uploadFile);

      const res = await fetch('/api/v1/documents', { method: 'POST', body: fd });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setToast({ type: 'err', text: json.error?.message || 'Upload failed.' });
      } else {
        setToast({ type: 'ok', text: 'Document uploaded securely to private vault.' });
        setUploadFile(null);
        await loadPortal();
      }
    } catch {
      setToast({ type: 'err', text: 'Upload error.' });
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    await fetch('/api/v1/auth/logout', { method: 'POST' });
    router.push('/');
    router.refresh();
  }

  if (loading || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-600">
        Loading Student Portal...
      </div>
    );
  }

  const appStatusMeta = getStatusMeta(APPLICATION_STATUSES, data.application.status);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white no-print">
        <div className="container-page flex h-16 items-center justify-between gap-4">
          <BrandLogo href="/" />
          <div className="flex items-center gap-3">
            <div className="hidden sm:block text-right">
              <p className="text-xs font-bold text-navy-900">{data.student.user.fullName}</p>
              <p className="text-[11px] font-mono text-slate-500">{data.student.studentCode}</p>
            </div>
            <button type="button" onClick={handleLogout} className="btn-secondary py-2 px-3 text-xs">
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="container-page py-8 space-y-6">
        {/* Application Summary Banner */}
        <div className="card-surface p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-xs font-bold text-royal-700 bg-royal-50 px-2.5 py-1 rounded border border-royal-100">
                {data.application.applicationNumber}
              </span>
              <span className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${appStatusMeta.color}`}>
                {appStatusMeta.label}
              </span>
            </div>
            <h1 className="font-display text-2xl font-bold text-navy-900">
              Student Admission Workspace
            </h1>
            {data.application.remarks && (
              <p className="text-xs text-slate-600">
                <strong>Desk Remark:</strong> {data.application.remarks}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-2 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-secondary py-2 text-xs"
            >
              <Printer className="h-4 w-4" />
              Print Acknowledgement
            </button>
          </div>
        </div>

        {toast && (
          <div
            className={`flex items-center gap-2 rounded-xl border p-4 text-sm no-print ${
              toast.type === 'ok'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-rose-200 bg-rose-50 text-rose-800'
            }`}
          >
            {toast.type === 'ok' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{toast.text}</span>
          </div>
        )}

        {/* Stepper Nav */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 no-print">
          {STEPS.map((label, idx) => {
            const sNum = idx + 1;
            const active = step === sNum;
            const done = data.application.currentStep > sNum;
            return (
              <button
                key={label}
                type="button"
                onClick={() => setStep(sNum)}
                className={`rounded-lg border px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
                  active
                    ? 'border-navy-900 bg-navy-900 text-white'
                    : done
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Main Wizard Content */}
          <div className="lg:col-span-8 space-y-6">
            {step === 1 && (
              <section className="card-surface p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-navy-900">
                  Step 1: Personal &amp; Contact Information
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label-text">Full Name</label>
                    <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="input-field" />
                  </div>
                  <div>
                    <label className="label-text">Date of Birth</label>
                    <input type="date" value={dob} onChange={(e) => setDob(e.target.value)} className="input-field" />
                  </div>
                  <div>
                    <label className="label-text">Gender</label>
                    <select value={gender} onChange={(e) => setGender(e.target.value)} className="input-field">
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="label-text">Community Category</label>
                    <select value={community} onChange={(e) => setCommunity(e.target.value)} className="input-field">
                      {['OC', 'BC', 'BCM', 'MBC', 'DNC', 'SC', 'SCA', 'ST'].map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="label-text">Residential Address</label>
                    <input value={addressLine} onChange={(e) => setAddressLine(e.target.value)} className="input-field" />
                  </div>
                  <div>
                    <label className="label-text">City / Town</label>
                    <input value={city} onChange={(e) => setCity(e.target.value)} className="input-field" />
                  </div>
                  <div>
                    <label className="label-text">District &amp; Pincode</label>
                    <div className="grid grid-cols-2 gap-2">
                      <input value={district} onChange={(e) => setDistrict(e.target.value)} placeholder="District" className="input-field" />
                      <input value={pincode} onChange={(e) => setPincode(e.target.value)} placeholder="Pincode" className="input-field" />
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      postAction(
                        {
                          action: 'SAVE_PROFILE',
                          fullName,
                          dateOfBirth: dob,
                          gender,
                          community,
                          addressLine,
                          city,
                          district,
                          pincode,
                        },
                        2
                      )
                    }
                    className="btn-primary"
                  >
                    {saving ? 'Saving...' : 'Save & Continue'}
                  </button>
                </div>
              </section>
            )}

            {step === 2 && (
              <section className="card-surface p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-navy-900">
                  Step 2: Parent / Guardian Details
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label-text">Guardian Name *</label>
                    <input value={gName} onChange={(e) => setGName(e.target.value)} className="input-field" />
                  </div>
                  <div>
                    <label className="label-text">Relationship</label>
                    <select value={gRel} onChange={(e) => setGRel(e.target.value)} className="input-field">
                      <option value="Father">Father</option>
                      <option value="Mother">Mother</option>
                      <option value="Guardian">Guardian</option>
                    </select>
                  </div>
                  <div>
                    <label className="label-text">Guardian Mobile *</label>
                    <input value={gPhone} onChange={(e) => setGPhone(e.target.value)} className="input-field" />
                  </div>
                  <div>
                    <label className="label-text">Occupation</label>
                    <input value={gOcc} onChange={(e) => setGOcc(e.target.value)} className="input-field" />
                  </div>
                </div>
                <div className="flex justify-between pt-2">
                  <button type="button" onClick={() => setStep(1)} className="btn-secondary">Back</button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      postAction(
                        {
                          action: 'SAVE_GUARDIAN',
                          guardianName: gName,
                          guardianRelationship: gRel,
                          guardianPhone: gPhone,
                          guardianOccupation: gOcc,
                        },
                        3
                      )
                    }
                    className="btn-primary"
                  >
                    {saving ? 'Saving...' : 'Save & Continue'}
                  </button>
                </div>
              </section>
            )}

            {step === 3 && (
              <section className="card-surface p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-navy-900">
                  Step 3: 12th / HSC Academic Information
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label-text">Board / University</label>
                    <input value={board} onChange={(e) => setBoard(e.target.value)} className="input-field" />
                  </div>
                  <div>
                    <label className="label-text">School Name</label>
                    <input value={school} onChange={(e) => setSchool(e.target.value)} className="input-field" />
                  </div>
                  <div>
                    <label className="label-text">Passing Year</label>
                    <input type="number" value={passingYear} onChange={(e) => setPassingYear(Number(e.target.value))} className="input-field" />
                  </div>
                  <div>
                    <label className="label-text">Overall Percentage (%)</label>
                    <input type="number" step="0.1" value={percentage} onChange={(e) => setPercentage(Number(e.target.value))} className="input-field" />
                  </div>
                  <div>
                    <label className="label-text">Physics Marks (100)</label>
                    <input type="number" value={phy} onChange={(e) => setPhy(Number(e.target.value))} className="input-field" />
                  </div>
                  <div>
                    <label className="label-text">Chemistry Marks (100)</label>
                    <input type="number" value={che} onChange={(e) => setChe(Number(e.target.value))} className="input-field" />
                  </div>
                  <div>
                    <label className="label-text">Mathematics Marks (100)</label>
                    <input type="number" value={mat} onChange={(e) => setMat(Number(e.target.value))} className="input-field" />
                  </div>
                  <div>
                    <label className="label-text">Biology Marks (100)</label>
                    <input type="number" value={bio} onChange={(e) => setBio(Number(e.target.value))} className="input-field" />
                  </div>
                </div>
                <div className="flex justify-between pt-2">
                  <button type="button" onClick={() => setStep(2)} className="btn-secondary">Back</button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      postAction(
                        {
                          action: 'SAVE_ACADEMIC',
                          level: 'HSC_12TH',
                          boardOrUniv: board,
                          schoolOrCollege: school,
                          passingYear,
                          stream,
                          percentage,
                          physicsMarks: phy,
                          chemistryMarks: che,
                          mathsMarks: mat,
                          biologyMarks: bio,
                        },
                        4
                      )
                    }
                    className="btn-primary"
                  >
                    {saving ? 'Saving...' : 'Save & Continue'}
                  </button>
                </div>
              </section>
            )}

            {step === 4 && (
              <section className="card-surface p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-navy-900">
                    Step 4: Course &amp; College Preferences
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      const firstCol = data.colleges[0];
                      const firstCourse = firstCol?.courses[0];
                      if (firstCol && firstCourse) {
                        setPrefs([...prefs, { collegeId: firstCol.id, courseId: firstCourse.id, hostelNeeded: false }]);
                      }
                    }}
                    className="btn-secondary py-1.5 px-3 text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Preference
                  </button>
                </div>

                <div className="space-y-3">
                  {prefs.map((pref, idx) => {
                    const selectedCollege = data.colleges.find((c) => c.id === pref.collegeId);
                    const courses = selectedCollege?.courses ?? [];
                    return (
                      <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold uppercase text-royal-700">
                            Choice Priority #{idx + 1}
                          </span>
                          {prefs.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setPrefs(prefs.filter((_, i) => i !== idx))}
                              className="text-xs text-rose-600 hover:underline inline-flex items-center gap-1"
                            >
                              <Trash2 className="h-3.5 w-3.5" /> Remove
                            </button>
                          )}
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <select
                            value={pref.collegeId}
                            onChange={(e) => {
                              const newCol = data.colleges.find((c) => c.id === e.target.value);
                              const next = [...prefs];
                              next[idx] = {
                                ...next[idx],
                                collegeId: e.target.value,
                                courseId: newCol?.courses[0]?.id || '',
                              };
                              setPrefs(next);
                            }}
                            className="input-field"
                          >
                            {data.colleges.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name} ({c.city})
                              </option>
                            ))}
                          </select>

                          <select
                            value={pref.courseId}
                            onChange={(e) => {
                              const next = [...prefs];
                              next[idx] = { ...next[idx], courseId: e.target.value };
                              setPrefs(next);
                            }}
                            className="input-field"
                          >
                            {courses.map((cr) => (
                              <option key={cr.id} value={cr.id}>
                                {cr.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                          <input
                            type="checkbox"
                            checked={pref.hostelNeeded}
                            onChange={(e) => {
                              const next = [...prefs];
                              next[idx] = { ...next[idx], hostelNeeded: e.target.checked };
                              setPrefs(next);
                            }}
                          />
                          Hostel accommodation required
                        </label>
                      </div>
                    );
                  })}
                </div>

                <div className="flex justify-between pt-2">
                  <button type="button" onClick={() => setStep(3)} className="btn-secondary">Back</button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => postAction({ action: 'SAVE_PREFERENCES', preferences: prefs }, 5)}
                    className="btn-primary"
                  >
                    {saving ? 'Saving...' : 'Save Preferences & Continue'}
                  </button>
                </div>
              </section>
            )}

            {step === 5 && (
              <section className="card-surface p-6 space-y-5">
                <div>
                  <h2 className="font-display text-lg font-bold text-navy-900">
                    Step 5: Private Document Upload &amp; Verification Checklist
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Upload PDF, JPG, or PNG files (max 5 MB). Documents are stored privately and verified by authorised staff.
                  </p>
                </div>

                <form onSubmit={handleDocumentUpload} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="label-text">Document Type</label>
                      <select value={docType} onChange={(e) => setDocType(e.target.value)} className="input-field">
                        {DOCUMENT_TYPES.map((d) => (
                          <option key={d.code} value={d.code}>
                            {d.label} {d.required ? '(Required)' : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="label-text">Select File (PDF / JPG / PNG)</label>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)}
                        className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-navy-900 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white"
                      />
                    </div>
                  </div>
                  <button type="submit" disabled={!uploadFile || saving} className="btn-royal text-xs">
                    <Upload className="h-3.5 w-3.5" />
                    {saving ? 'Uploading...' : 'Upload Document Privately'}
                  </button>
                </form>

                {/* Checklist & Uploaded Files */}
                <div className="space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Uploaded Documents ({data.application.documents.length})
                  </h3>
                  {data.application.documents.length === 0 ? (
                    <p className="text-sm text-slate-500 py-3">
                      No documents uploaded yet. Upload your 10th/12th marksheets and ID proof above.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-200 rounded-xl border border-slate-200">
                      {data.application.documents.map((doc) => (
                        <div key={doc.id} className="flex flex-wrap items-center justify-between gap-3 p-3.5 text-xs">
                          <div className="flex items-center gap-2.5">
                            <FileText className="h-4 w-4 text-royal-600 shrink-0" />
                            <div>
                              <p className="font-bold text-navy-900">{doc.documentType.replace(/_/g, ' ')}</p>
                              <p className="text-slate-500">
                                {doc.originalFileName} ({Math.round(doc.sizeBytes / 1024)} KB)
                              </p>
                              {doc.verifications[0]?.comments && (
                                <p className="mt-0.5 text-amber-700 font-medium">
                                  Note: {doc.verifications[0].comments}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`rounded-full px-2.5 py-0.5 font-semibold ${
                                doc.verificationStatus === 'APPROVED'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : doc.verificationStatus === 'CLARIFICATION_REQUESTED'
                                  ? 'bg-amber-50 text-amber-800'
                                  : doc.verificationStatus === 'REJECTED'
                                  ? 'bg-rose-50 text-rose-700'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {doc.verificationStatus.replace(/_/g, ' ')}
                            </span>
                            <a
                              href={`/api/v1/documents/${doc.id}/download`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-semibold text-royal-600 hover:underline"
                            >
                              <Download className="h-3.5 w-3.5" /> View
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex justify-between pt-2">
                  <button type="button" onClick={() => setStep(4)} className="btn-secondary">Back</button>
                  <button type="button" onClick={() => setStep(6)} className="btn-primary">
                    Proceed to Review &amp; Submit
                  </button>
                </div>
              </section>
            )}

            {step === 6 && (
              <section className="card-surface p-6 space-y-5">
                <h2 className="font-display text-lg font-bold text-navy-900">
                  Step 6: Final Review &amp; Declaration
                </h2>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs">
                  <p><strong>Applicant:</strong> {data.student.user.fullName} ({data.student.studentCode})</p>
                  <p><strong>Application Reference:</strong> {data.application.applicationNumber}</p>
                  <p><strong>Shortlisted Preferences:</strong> {data.application.preferences.map((p) => `${p.course.name} @ ${p.college.name}`).join(' | ') || 'None saved yet'}</p>
                  <p><strong>Uploaded Documents:</strong> {data.application.documents.length}</p>
                </div>

                <label className="flex items-start gap-2.5 rounded-lg border border-navy-100 bg-navy-50/40 p-3.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={declaration}
                    onChange={(e) => setDeclaration(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-royal-600"
                  />
                  <span>
                    I hereby declare that all academic marks, personal details, and uploaded documents are genuine and accurate. I authorise ASK Career Guidance to submit and verify these details for admission processing.
                  </span>
                </label>

                <div className="flex justify-between pt-2">
                  <button type="button" onClick={() => setStep(5)} className="btn-secondary">Back</button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      postAction({
                        action: 'SUBMIT_APPLICATION',
                        declarationAccepted: declaration,
                      })
                    }
                    className="btn-gold"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    {saving ? 'Submitting...' : 'Submit Application'}
                  </button>
                </div>
              </section>
            )}
          </div>

          {/* Right Sidebar: Status Timeline, Parent Consent, Appointments */}
          <aside className="lg:col-span-4 space-y-6 no-print">
            {/* Status Timeline */}
            <div className="card-surface p-5 space-y-3">
              <h3 className="font-display text-sm font-bold text-navy-900 flex items-center gap-2">
                <Clock className="h-4 w-4 text-royal-600" />
                Application Status History
              </h3>
              {data.application.statusHistory.length === 0 ? (
                <p className="text-xs text-slate-500">Draft created. Submit when ready.</p>
              ) : (
                <ul className="space-y-3 border-l-2 border-slate-200 pl-3.5">
                  {data.application.statusHistory.map((h) => (
                    <li key={h.id} className="text-xs">
                      <p className="font-bold text-navy-900">{h.toStatus.replace(/_/g, ' ')}</p>
                      {h.reason && <p className="text-slate-600">{h.reason}</p>}
                      <p className="text-[11px] text-slate-400">
                        {formatDateTime(h.changedAt)} • {h.changedBy.fullName}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Parent / Guardian Access Control */}
            <div className="card-surface p-5 space-y-3">
              <h3 className="font-display text-sm font-bold text-navy-900 flex items-center gap-2">
                <Users className="h-4 w-4 text-gold-600" />
                Parent / Guardian Portal Access
              </h3>
              <p className="text-xs text-slate-500">
                Optional: authorize a parent mobile number for read-only progress tracking. You can revoke access anytime.
              </p>

              {data.student.parentLinks.map((link) => (
                <div key={link.id} className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs">
                  <div>
                    <p className="font-bold text-navy-900">{link.parentUser.fullName}</p>
                    <p className="text-slate-500">
                      {link.parentUser.phone} • {link.isAuthorized ? 'Authorized' : 'Revoked'}
                    </p>
                  </div>
                  {link.isAuthorized && (
                    <button
                      type="button"
                      onClick={() => postAction({ action: 'REVOKE_PARENT', parentLinkId: link.id })}
                      className="text-xs font-semibold text-rose-600 hover:underline"
                    >
                      Revoke
                    </button>
                  )}
                </div>
              ))}

              <div className="space-y-2 pt-1">
                <input
                  value={parentName}
                  onChange={(e) => setParentName(e.target.value)}
                  placeholder="Parent Full Name"
                  className="input-field py-2 text-xs"
                />
                <input
                  value={parentPhone}
                  onChange={(e) => setParentPhone(e.target.value)}
                  placeholder="Parent 10-digit Mobile"
                  className="input-field py-2 text-xs"
                />
                <button
                  type="button"
                  disabled={!parentName || !parentPhone || saving}
                  onClick={() => {
                    postAction({
                      action: 'AUTHORIZE_PARENT',
                      parentName,
                      parentPhone,
                    });
                    setParentName('');
                    setParentPhone('');
                  }}
                  className="btn-secondary w-full py-2 text-xs"
                >
                  Authorize Parent View
                </button>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
