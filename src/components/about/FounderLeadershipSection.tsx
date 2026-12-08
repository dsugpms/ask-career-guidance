'use client';

import { useEffect, useRef, useState } from 'react';
import { Award, GraduationCap, Briefcase, Quote } from 'lucide-react';
import type { FounderProfile } from '@/server/modules/cms/founder.service';

function AnimatedCounter({
  target,
  suffix = '+',
  active,
}: {
  target: number;
  suffix?: string;
  active: boolean;
}) {
  const [displayValue, setDisplayValue] = useState(target);
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    if (!active || hasAnimatedRef.current) return;
    hasAnimatedRef.current = true;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || target <= 0) {
      setDisplayValue(target);
      return;
    }

    const durationMs = 1100;
    const startTime = performance.now();

    let rafId = 0;
    const step = (now: number) => {
      const progress = Math.min((now - startTime) / durationMs, 1);
      // Smooth easeOutCubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(eased * target));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        setDisplayValue(target);
      }
    };

    setDisplayValue(0);
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [active, target]);

  return (
    <span>
      {new Intl.NumberFormat('en-IN').format(displayValue)}
      {suffix}
    </span>
  );
}

export function FounderLeadershipSection({ founder }: { founder: FounderProfile }) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const paragraphs = founder.bio
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="founder-leadership-heading"
      className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 sm:p-10 lg:p-12 shadow-card"
    >
      {/* Subtle architectural accent */}
      <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-gold-100/40 blur-3xl" />

      <div
        className={`relative grid items-center gap-8 lg:grid-cols-12 lg:gap-12 transition-all duration-700 ${
          inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
        }`}
      >
        {/* Left Column: Actual Founder Photograph */}
        <div className="lg:col-span-5">
          <div className="group relative mx-auto max-w-md overflow-hidden rounded-2xl border-2 border-gold-300/70 bg-gradient-to-b from-navy-50 to-white p-2.5 shadow-elevated transition-all duration-300 hover:-translate-y-1 hover:border-gold-400">
            <div className="overflow-hidden rounded-xl bg-slate-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={founder.photoUrl}
                alt={`${founder.name} — ${founder.designation}, ASK Career Guidance`}
                className="aspect-[4/4.6] w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.02]"
              />
            </div>
            <div className="mt-2.5 flex items-center justify-between rounded-lg bg-navy-900 px-4 py-2.5 text-white">
              <div>
                <p className="font-display text-sm font-bold tracking-tight">{founder.name}</p>
                <p className="text-[11px] text-gold-300 font-medium">ASK Career Guidance</p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-gold-400/50 bg-gold-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-gold-200">
                <Award className="h-3 w-3" />
                CEO
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: Leadership Heading, Badge, Bio & Achievement Counters */}
        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-royal-600">
              Leadership &amp; Vision
            </span>
            <h2
              id="founder-leadership-heading"
              className="font-display text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl lg:text-4xl"
            >
              {founder.sectionHeading}
            </h2>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <h3 className="font-display text-xl font-bold text-navy-900 sm:text-2xl">
                {founder.name}
              </h3>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-300 bg-navy-900 px-3.5 py-1 text-xs font-semibold text-gold-300 shadow-sm">
                <Award className="h-3.5 w-3.5 text-gold-400" />
                {founder.designation}
              </span>
            </div>
          </div>

          <div className="space-y-3.5 text-sm sm:text-base leading-relaxed text-slate-700">
            {paragraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>

          {/* Two Animated Achievement Counters */}
          <div className="grid gap-4 sm:grid-cols-2 pt-1">
            <div className="group rounded-xl border border-navy-100 bg-slate-50/80 p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-royal-300 hover:bg-white hover:shadow-card">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Industry Leadership
                </span>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-900 text-gold-300 transition-colors group-hover:bg-royal-600 group-hover:text-white">
                  <Briefcase className="h-4 w-4" />
                </div>
              </div>
              <p
                className="mt-2 font-display text-3xl font-bold text-navy-900 sm:text-4xl"
                aria-label={`${founder.experienceYears}+ Years of Experience`}
              >
                <AnimatedCounter target={founder.experienceYears} active={inView} />
              </p>
              <p className="mt-1 text-xs font-semibold text-royal-700">
                Years of Experience
              </p>
            </div>

            <div className="group rounded-xl border border-gold-200 bg-gold-50/60 p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-gold-400 hover:bg-white hover:shadow-card">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Student Impact
                </span>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gold-500 text-navy-950 transition-colors group-hover:bg-navy-900 group-hover:text-gold-300">
                  <GraduationCap className="h-4 w-4" />
                </div>
              </div>
              <p
                className="mt-2 font-display text-3xl font-bold text-navy-900 sm:text-4xl"
                aria-label={`${founder.admissionsCount.toLocaleString('en-IN')}+ Successful Student Admissions`}
              >
                <AnimatedCounter target={founder.admissionsCount} active={inView} />
              </p>
              <p className="mt-1 text-xs font-semibold text-gold-800">
                Successful Student Admissions
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-xl border border-navy-100 bg-navy-50/60 px-4 py-3 text-xs sm:text-sm font-semibold text-navy-900">
            <Quote className="h-4 w-4 shrink-0 text-gold-600" />
            <span>{founder.tagline}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
