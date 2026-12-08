'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Search, MapPin, Building2, Home as HomeIcon, ArrowRight, Filter } from 'lucide-react';
import { formatINR } from '@/lib/format';
import { STREAMS } from '@/lib/constants';

export interface DirectoryCollege {
  id: string;
  slug: string;
  name: string;
  shortCode: string | null;
  institutionType: string;
  ownership: string;
  accreditation: string | null;
  city: string;
  district: string;
  overview: string;
  hostelAvailable: boolean;
  isFeatured: boolean;
  university: { name: string; shortName: string | null } | null;
  courses: {
    id: string;
    name: string;
    stream: string;
    degreeLevel: string;
    durationYears: number;
    feeStructures: { tuitionFeePerYear: number; quotaType: string }[];
  }[];
}

export function CollegeDirectoryClient({
  initialColleges,
  initialQuery = '',
  initialStream = '',
}: {
  initialColleges: DirectoryCollege[];
  initialQuery?: string;
  initialStream?: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [stream, setStream] = useState(initialStream);
  const [city, setCity] = useState('');
  const [hostelOnly, setHostelOnly] = useState(false);

  const cities = useMemo(
    () => Array.from(new Set(initialColleges.map((c) => c.city))).sort(),
    [initialColleges]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialColleges.filter((c) => {
      if (city && c.city !== city) return false;
      if (hostelOnly && !c.hostelAvailable) return false;
      if (stream && !c.courses.some((course) => course.stream === stream)) return false;
      if (q) {
        const matchesCollege =
          c.name.toLowerCase().includes(q) ||
          c.city.toLowerCase().includes(q) ||
          c.district.toLowerCase().includes(q) ||
          (c.accreditation ?? '').toLowerCase().includes(q);
        const matchesCourse = c.courses.some((course) => course.name.toLowerCase().includes(q));
        if (!matchesCollege && !matchesCourse) return false;
      }
      return true;
    });
  }, [initialColleges, query, stream, city, hostelOnly]);

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <div className="card-surface p-4 sm:p-5">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
          <Filter className="h-3.5 w-3.5 text-royal-600" />
          Filter Institutions &amp; Courses
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative lg:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search college name, city, or course..."
              className="input-field pl-9"
            />
          </div>
          <div className="lg:col-span-3">
            <select
              value={stream}
              onChange={(e) => setStream(e.target.value)}
              className="input-field"
              aria-label="Filter by academic stream"
            >
              <option value="">All Streams</option>
              {STREAMS.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div className="lg:col-span-2">
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="input-field"
              aria-label="Filter by city"
            >
              <option value="">All Cities</option>
              {cities.map((ct) => (
                <option key={ct} value={ct}>
                  {ct}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center justify-between gap-2 lg:col-span-2">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={hostelOnly}
                onChange={(e) => setHostelOnly(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-royal-600"
              />
              Hostel Only
            </label>
            {(query || stream || city || hostelOnly) && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setStream('');
                  setCity('');
                  setHostelOnly(false);
                }}
                className="text-xs font-semibold text-royal-600 hover:underline"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Count */}
      <p className="text-sm text-slate-600">
        Showing <span className="font-bold text-navy-900">{filtered.length}</span> verified institutions
      </p>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="card-surface p-10 text-center space-y-3">
          <p className="font-display text-lg font-bold text-navy-900">
            No matching institutions found
          </p>
          <p className="text-sm text-slate-600">
            Try clearing your filters or talk to an ASK counsellor for custom college recommendations.
          </p>
          <Link href="/contact" className="btn-primary">
            Ask a Counsellor
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((college) => {
            const minFee = college.courses
              .flatMap((c) => c.feeStructures)
              .sort((a, b) => a.tuitionFeePerYear - b.tuitionFeePerYear)[0];

            return (
              <article key={college.id} className="card-surface flex flex-col justify-between p-6">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-md bg-navy-50 px-2.5 py-1 text-xs font-semibold text-navy-800 border border-navy-100">
                      {college.institutionType.replace(/_/g, ' ')}
                    </span>
                    {college.accreditation && (
                      <span className="rounded-md bg-gold-50 px-2.5 py-1 text-xs font-semibold text-gold-800 border border-gold-200">
                        {college.accreditation.split('|')[0].trim()}
                      </span>
                    )}
                  </div>

                  <h2 className="mt-3 font-display text-lg font-bold text-navy-900 leading-snug">
                    <Link href={`/colleges/${college.slug}`} className="hover:text-royal-600">
                      {college.name}
                    </Link>
                  </h2>

                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {college.city}, {college.district}
                    </span>
                    {college.university?.shortName && (
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="h-3.5 w-3.5" />
                        {college.university.shortName}
                      </span>
                    )}
                    {college.hostelAvailable && (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                        <HomeIcon className="h-3.5 w-3.5" />
                        Hostel
                      </span>
                    )}
                  </div>

                  <p className="mt-3 line-clamp-3 text-sm text-slate-600">{college.overview}</p>

                  <div className="mt-4 space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Programmes ({college.courses.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {college.courses.slice(0, 3).map((course) => (
                        <span
                          key={course.id}
                          className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-700"
                        >
                          {course.name}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-4 flex items-center justify-between gap-3">
                  <div>
                    <span className="block text-[11px] uppercase tracking-wide text-slate-400 font-semibold">
                      Annual Tuition From
                    </span>
                    <span className="text-sm font-bold text-navy-900">
                      {minFee ? formatINR(minFee.tuitionFeePerYear) : 'On Request'}
                    </span>
                  </div>
                  <Link href={`/colleges/${college.slug}`} className="btn-primary py-2 px-3.5 text-xs">
                    View Profile
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
