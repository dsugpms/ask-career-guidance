'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, Phone, UserCheck, ChevronDown } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';

interface SessionUserSummary {
  id: string;
  fullName: string;
  roles: string[];
}

const primaryNav = [
  { label: 'Home', href: '/' },
  { label: 'Colleges', href: '/colleges' },
  { label: 'Courses', href: '/courses' },
  { label: 'Career Guidance', href: '/career-guidance' },
  { label: 'Scholarships', href: '/scholarships' },
  { label: 'Admission Process', href: '/admission-process' },
];

const secondaryNav = [
  { label: 'About Us', href: '/about' },
  { label: 'Services', href: '/services' },
  { label: 'Universities', href: '/universities' },
  { label: 'Announcements', href: '/announcements' },
  { label: 'Contact Us', href: '/contact' },
];

export function SiteHeader({ initialUser }: { initialUser?: SessionUserSummary | null }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [user, setUser] = useState<SessionUserSummary | null>(initialUser ?? null);

  useEffect(() => {
    if (initialUser !== undefined) return;
    fetch('/api/v1/auth/me')
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data?.user) {
          setUser(res.data.user);
        }
      })
      .catch(() => {});
  }, [initialUser]);

  useEffect(() => {
    setMobileOpen(false);
    setMoreOpen(false);
  }, [pathname]);

  const portalHref = user?.roles.includes('ADMIN') || user?.roles.includes('STAFF')
    ? '/admin'
    : user?.roles.includes('COUNSELLOR')
    ? '/counsellor'
    : user?.roles.includes('PARENT')
    ? '/parent'
    : '/student';

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      {/* Top utility bar */}
      <div className="bg-navy-900 text-slate-200">
        <div className="container-page flex flex-wrap items-center justify-between gap-2 py-1.5 text-xs">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-gold-400" />
              <a href="tel:+917904820780" className="hover:text-white">
                7904820780
              </a>
              <span className="text-slate-500">/</span>
              <a href="tel:+918344179408" className="hover:text-white">
                8344179408
              </a>
            </span>
            <span className="hidden md:inline text-slate-500">|</span>
            <a
              href="mailto:kannanarchunan@gmail.com"
              className="hidden md:inline text-slate-300 hover:text-white"
            >
              kannanarchunan@gmail.com
            </a>
            <span className="hidden lg:inline text-slate-500">|</span>
            <span className="hidden lg:inline text-slate-300">
              Admissions 2026–27 Desk • Thuraimangalam, Perambalur
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/announcements" className="hover:text-gold-300">
              Alerts &amp; Deadlines
            </Link>
            {user ? (
              <Link
                href={portalHref}
                className="inline-flex items-center gap-1 font-semibold text-gold-300 hover:text-gold-200"
              >
                <UserCheck className="h-3.5 w-3.5" />
                {user.fullName.split(' ')[0]} Portal
              </Link>
            ) : (
              <Link href="/login" className="font-semibold text-gold-300 hover:text-gold-200">
                Portal Sign In
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Main sticky nav */}
      <div className="container-page flex h-16 items-center justify-between gap-3">
        <BrandLogo singleLine />

        <nav className="hidden xl:flex items-center gap-0.5" aria-label="Primary navigation">
          {primaryNav.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors ${
                  active
                    ? 'bg-navy-50 text-navy-900 font-semibold'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-navy-900'
                }`}
              >
                {item.label}
              </Link>
            );
          })}

          <div className="relative">
            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              className="inline-flex whitespace-nowrap items-center gap-1 rounded-lg px-2.5 py-2 text-[13px] font-medium text-slate-600 hover:bg-slate-100 hover:text-navy-900"
            >
              More
              <ChevronDown className="h-4 w-4" />
            </button>
            {moreOpen && (
              <div className="absolute right-0 mt-1.5 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-elevated">
                {secondaryNav.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-navy-50 hover:text-navy-900"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </nav>

        <div className="hidden xl:flex shrink-0 items-center gap-2">
          <Link href="/contact?intent=counselling" className="btn-secondary whitespace-nowrap py-2 px-3.5 text-xs">
            Book Counselling
          </Link>
          <Link href="/apply" className="btn-primary whitespace-nowrap py-2 px-4 text-xs">
            Apply Now
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-navy-900 xl:hidden"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white xl:hidden">
          <div className="container-page space-y-1 py-4">
            {[...primaryNav, ...secondaryNav].map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`block rounded-lg px-3 py-2.5 text-sm font-medium ${
                    active ? 'bg-navy-50 text-navy-900 font-semibold' : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-slate-100">
              <Link href="/contact?intent=counselling" className="btn-secondary w-full text-center">
                Book Counselling
              </Link>
              <Link href="/apply" className="btn-primary w-full text-center">
                Apply Now
              </Link>
            </div>
            <div className="pt-2">
              <Link
                href={user ? portalHref : '/login'}
                className="block w-full rounded-lg bg-gold-50 px-3 py-2.5 text-center text-sm font-semibold text-navy-900 border border-gold-200"
              >
                {user ? `Go to ${user.fullName.split(' ')[0]}'s Portal` : 'Student / Staff / Parent Login'}
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
