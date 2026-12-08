export const LEAD_STATUSES = [
  { code: 'NEW', label: 'New', color: 'bg-slate-100 text-slate-700 border-slate-200' },
  { code: 'ASSIGNED', label: 'Assigned', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  { code: 'CONTACTED', label: 'Contacted', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { code: 'INTERESTED', label: 'Interested', color: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
  { code: 'COUNSELLING', label: 'Counselling', color: 'bg-amber-50 text-amber-800 border-amber-200' },
  { code: 'APPLICATION_STARTED', label: 'Application Started', color: 'bg-purple-50 text-purple-700 border-purple-200' },
  { code: 'APPLIED', label: 'Applied', color: 'bg-violet-50 text-violet-700 border-violet-200' },
  { code: 'ADMISSION_CONFIRMED', label: 'Admission Confirmed', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { code: 'ON_HOLD', label: 'On Hold', color: 'bg-yellow-50 text-yellow-800 border-yellow-200' },
  { code: 'NOT_INTERESTED', label: 'Not Interested', color: 'bg-stone-100 text-stone-600 border-stone-200' },
  { code: 'LOST', label: 'Lost', color: 'bg-rose-50 text-rose-700 border-rose-200' },
] as const;

export const APPLICATION_STATUSES = [
  { code: 'DRAFT', label: 'Draft Saved', color: 'bg-slate-100 text-slate-700 border-slate-200' },
  { code: 'SUBMITTED', label: 'Submitted', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  { code: 'UNDER_REVIEW', label: 'Under Review', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { code: 'DOC_CLARIFICATION', label: 'Clarification Needed', color: 'bg-amber-50 text-amber-800 border-amber-200' },
  { code: 'VERIFIED', label: 'Documents Verified', color: 'bg-teal-50 text-teal-700 border-teal-200' },
  { code: 'SHORTLISTED', label: 'Shortlisted', color: 'bg-purple-50 text-purple-700 border-purple-200' },
  { code: 'ADMISSION_CONFIRMED', label: 'Admission Confirmed', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { code: 'REJECTED', label: 'Rejected', color: 'bg-rose-50 text-rose-700 border-rose-200' },
  { code: 'WITHDRAWN', label: 'Withdrawn', color: 'bg-stone-100 text-stone-600 border-stone-200' },
] as const;

export const DOCUMENT_TYPES = [
  { code: 'PHOTO', label: 'Passport Size Photograph', required: true },
  { code: 'SSLC_MARKSHEET', label: '10th / SSLC Marksheet', required: true },
  { code: 'HSC_MARKSHEET', label: '12th / HSC Marksheet', required: true },
  { code: 'TRANSFER_CERTIFICATE', label: 'Transfer Certificate (TC)', required: true },
  { code: 'COMMUNITY_CERTIFICATE', label: 'Community Certificate', required: false },
  { code: 'ID_PROOF', label: 'Aadhaar / Government ID Proof', required: true },
  { code: 'INCOME_CERTIFICATE', label: 'Income / First Graduate Certificate', required: false },
] as const;

export const STREAMS = [
  { code: 'ENGINEERING', label: 'Engineering & Technology' },
  { code: 'MEDICAL', label: 'Medical & Dental' },
  { code: 'NURSING', label: 'Nursing' },
  { code: 'ALLIED_HEALTH', label: 'Allied Health Sciences' },
  { code: 'AGRICULTURE', label: 'Agriculture & Forestry' },
  { code: 'ARTS_SCIENCE', label: 'Arts, Science & Commerce' },
  { code: 'MANAGEMENT', label: 'Management & MBA' },
] as const;

export function getStatusMeta(
  list: ReadonlyArray<{ code: string; label: string; color: string }>,
  code: string
) {
  return (
    list.find((item) => item.code === code) ?? {
      code,
      label: code.replace(/_/g, ' '),
      color: 'bg-slate-100 text-slate-700 border-slate-200',
    }
  );
}
