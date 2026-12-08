'use client';

import { useState } from 'react';
import { CheckCircle2, AlertCircle, Send, Calendar } from 'lucide-react';
import { STREAMS } from '@/lib/constants';

interface EnquiryFormProps {
  defaultSource?: 'WEBSITE_ENQUIRY' | 'CALLBACK_REQUEST' | 'COUNSELLING_BOOKING' | 'SCHOLARSHIP_ENQUIRY';
  defaultCollege?: string;
  defaultCourse?: string;
  defaultStream?: string;
  compact?: boolean;
  showAppointmentSlot?: boolean;
  title?: string;
}

export function EnquiryForm({
  defaultSource = 'WEBSITE_ENQUIRY',
  defaultCollege = '',
  defaultCourse = '',
  defaultStream = '',
  compact = false,
  showAppointmentSlot = false,
  title = 'Request Admission & Career Guidance',
}: EnquiryFormProps) {
  const [sourceCode, setSourceCode] = useState(defaultSource);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [district, setDistrict] = useState('Perambalur');
  const [interestedStream, setInterestedStream] = useState(defaultStream);
  const [interestedCourse, setInterestedCourse] = useState(defaultCourse);
  const [preferredCollege, setPreferredCollege] = useState(defaultCollege);
  const [academicSummary, setAcademicSummary] = useState('');
  const [enquiryMessage, setEnquiryMessage] = useState('');
  const [scheduleDate, setScheduleDate] = useState('');
  const [appointmentMode, setAppointmentMode] = useState<'IN_PERSON' | 'VIDEO' | 'PHONE'>('IN_PERSON');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{ referenceCode: string; assignedCounsellor: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/v1/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          phone,
          email,
          district,
          interestedStream,
          interestedCourse,
          preferredCollege,
          academicSummary,
          enquiryMessage,
          sourceCode,
          ...(showAppointmentSlot && scheduleDate
            ? { scheduleAppointmentFor: scheduleDate, appointmentMode }
            : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error?.message || 'Unable to submit enquiry. Please verify your details.');
      } else {
        setSuccess({
          referenceCode: json.data.referenceCode,
          assignedCounsellor: json.data.assignedCounsellor,
        });
        setFullName('');
        setPhone('');
        setEmail('');
        setAcademicSummary('');
        setEnquiryMessage('');
      }
    } catch {
      setError('Network error while submitting. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    return (
      <div className="card-surface p-6 text-center space-y-3 border-emerald-200 bg-emerald-50/50">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h3 className="font-display text-lg font-bold text-navy-900">Enquiry Confirmed</h3>
        <p className="text-sm text-slate-600">
          Your reference ID is{' '}
          <span className="font-mono font-bold text-navy-900">{success.referenceCode}</span>.
          Assigned to <span className="font-semibold">{success.assignedCounsellor}</span>.
        </p>
        <button
          type="button"
          onClick={() => setSuccess(null)}
          className="btn-secondary mt-2"
        >
          Submit Another Enquiry
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="card-surface p-5 sm:p-6 space-y-4">
      <div>
        <h3 className="font-display text-lg font-bold text-navy-900">{title}</h3>
        <p className="mt-1 text-xs text-slate-500">
          All enquiries are logged directly into our verified admission CRM for fast counsellor follow-up.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!compact && (
        <div className="grid grid-cols-3 gap-2">
          {[
            { code: 'WEBSITE_ENQUIRY', label: 'Enquiry' },
            { code: 'CALLBACK_REQUEST', label: 'Callback' },
            { code: 'COUNSELLING_BOOKING', label: 'Book Session' },
          ].map((tab) => (
            <button
              key={tab.code}
              type="button"
              onClick={() => setSourceCode(tab.code as typeof sourceCode)}
              className={`rounded-lg border px-2 py-2 text-xs font-semibold transition-colors ${
                sourceCode === tab.code
                  ? 'border-navy-900 bg-navy-900 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      <div className={`grid gap-3.5 ${compact ? 'grid-cols-1' : 'sm:grid-cols-2'}`}>
        <div>
          <label className="label-text" htmlFor="enq-name">Student Full Name *</label>
          <input
            id="enq-name"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="e.g. Karthik Sundaram"
            className="input-field"
          />
        </div>
        <div>
          <label className="label-text" htmlFor="enq-phone">Mobile Number *</label>
          <input
            id="enq-phone"
            required
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="10-digit mobile number"
            className="input-field"
          />
        </div>
      </div>

      <div className={`grid gap-3.5 ${compact ? 'grid-cols-1' : 'sm:grid-cols-2'}`}>
        <div>
          <label className="label-text" htmlFor="enq-email">Email Address</label>
          <input
            id="enq-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="student@example.com"
            className="input-field"
          />
        </div>
        <div>
          <label className="label-text" htmlFor="enq-district">District</label>
          <input
            id="enq-district"
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            placeholder="Perambalur, Trichy, Ariyalur..."
            className="input-field"
          />
        </div>
      </div>

      <div className={`grid gap-3.5 ${compact ? 'grid-cols-1' : 'sm:grid-cols-2'}`}>
        <div>
          <label className="label-text" htmlFor="enq-stream">Preferred Stream</label>
          <select
            id="enq-stream"
            value={interestedStream}
            onChange={(e) => setInterestedStream(e.target.value)}
            className="input-field"
          >
            <option value="">Select Stream</option>
            {STREAMS.map((s) => (
              <option key={s.code} value={s.code}>{s.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label-text" htmlFor="enq-course">Target Course</label>
          <input
            id="enq-course"
            value={interestedCourse}
            onChange={(e) => setInterestedCourse(e.target.value)}
            placeholder="e.g. B.E. CSE / B.Sc. Nursing / MBBS"
            className="input-field"
          />
        </div>
      </div>

      {!compact && (
        <div className="grid gap-3.5 sm:grid-cols-2">
          <div>
            <label className="label-text" htmlFor="enq-college">Preferred College (Optional)</label>
            <input
              id="enq-college"
              value={preferredCollege}
              onChange={(e) => setPreferredCollege(e.target.value)}
              placeholder="College name or city"
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text" htmlFor="enq-marks">12th Marks / Cutoff / NEET</label>
            <input
              id="enq-marks"
              value={academicSummary}
              onChange={(e) => setAcademicSummary(e.target.value)}
              placeholder="e.g. 88% PCM / Cutoff 182"
              className="input-field"
            />
          </div>
        </div>
      )}

      {(showAppointmentSlot || sourceCode === 'COUNSELLING_BOOKING') && (
        <div className="grid gap-3.5 rounded-lg border border-navy-100 bg-navy-50/50 p-3.5 sm:grid-cols-2">
          <div>
            <label className="label-text flex items-center gap-1" htmlFor="enq-slot">
              <Calendar className="h-3.5 w-3.5 text-royal-600" />
              Preferred Date &amp; Time
            </label>
            <input
              id="enq-slot"
              type="datetime-local"
              value={scheduleDate}
              onChange={(e) => setScheduleDate(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text" htmlFor="enq-mode">Counselling Mode</label>
            <select
              id="enq-mode"
              value={appointmentMode}
              onChange={(e) => setAppointmentMode(e.target.value as typeof appointmentMode)}
              className="input-field"
            >
              <option value="IN_PERSON">Perambalur Office (In-Person)</option>
              <option value="VIDEO">Online Video Consultation</option>
              <option value="PHONE">Phone Consultation</option>
            </select>
          </div>
        </div>
      )}

      <div>
        <label className="label-text" htmlFor="enq-msg">Questions or Notes</label>
        <textarea
          id="enq-msg"
          rows={compact ? 2 : 3}
          value={enquiryMessage}
          onChange={(e) => setEnquiryMessage(e.target.value)}
          placeholder="Tell us about your preferred location, hostel requirement, or scholarship questions..."
          className="input-field"
        />
      </div>

      <button type="submit" disabled={submitting} className="btn-primary w-full">
        <Send className="h-4 w-4" />
        {submitting ? 'Submitting...' : 'Submit Enquiry'}
      </button>
    </form>
  );
}
