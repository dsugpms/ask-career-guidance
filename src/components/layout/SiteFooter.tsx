import Link from 'next/link';
import { MapPin, Phone, Mail, Clock, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 bg-navy-950 text-slate-300 no-print">
      <div className="container-page py-12 lg:py-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <BrandLogo theme="dark" />
            <p className="text-sm leading-relaxed text-slate-400">
              Structured admission guidance, verified college &amp; fee comparison, and end-to-end student application management serving Tamil Nadu students from Perambalur.
            </p>
            <div className="inline-flex items-center gap-2 rounded-lg border border-navy-700 bg-navy-900 px-3 py-2 text-xs text-gold-300">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Private Access-Controlled Student Documents</span>
            </div>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-white">
              Admissions &amp; Discovery
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link href="/colleges" className="hover:text-gold-300">College Directory</Link></li>
              <li><Link href="/courses" className="hover:text-gold-300">Course Finder</Link></li>
              <li><Link href="/universities" className="hover:text-gold-300">Affiliating Universities</Link></li>
              <li><Link href="/career-guidance" className="hover:text-gold-300">Cutoff &amp; Eligibility Tools</Link></li>
              <li><Link href="/scholarships" className="hover:text-gold-300">Scholarships &amp; Schemes</Link></li>
              <li><Link href="/admission-process" className="hover:text-gold-300">Admission Workflow</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-white">
              Portals &amp; Advisory
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link href="/apply" className="hover:text-gold-300">Student Application Portal</Link></li>
              <li><Link href="/login" className="hover:text-gold-300">Counsellor &amp; Staff Sign In</Link></li>
              <li><Link href="/login?tab=parent" className="hover:text-gold-300">Parent / Guardian Access</Link></li>
              <li><Link href="/services" className="hover:text-gold-300">Our Services</Link></li>
              <li><Link href="/about" className="hover:text-gold-300">About ASK Career Guidance</Link></li>
              <li><Link href="/announcements" className="hover:text-gold-300">Latest Announcements</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-white">
              Perambalur Office
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-400">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
                <span>Amma Complex, 1st Floor, Perambalur Collector Office Road, Thuraimangalam, Perambalur, Tamil Nadu 621 212</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-gold-400" />
                <span>
                  <a href="tel:+917904820780" className="hover:text-white">7904820780</a>
                  {', '}
                  <a href="tel:+918344179408" className="hover:text-white">8344179408</a>
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-gold-400" />
                <a href="mailto:kannanarchunan@gmail.com" className="hover:text-white">
                  kannanarchunan@gmail.com
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 shrink-0 text-gold-400" />
                <span>Mon – Sat: 9:30 AM – 6:30 PM</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-navy-800 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center">
          <p>&copy; {new Date().getFullYear()} ASK Career Guidance. All rights reserved.</p>
          <div className="flex flex-wrap gap-5">
            <Link href="/policies/privacy" className="hover:text-white">Privacy &amp; Data Protection</Link>
            <Link href="/policies/terms" className="hover:text-white">Terms of Service</Link>
            <Link href="/contact" className="hover:text-white">Support Desk</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
