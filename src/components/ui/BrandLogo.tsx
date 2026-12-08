import Link from 'next/link';

export function BrandLogo({
  theme = 'light',
  href = '/',
  singleLine = false,
}: {
  theme?: 'light' | 'dark';
  href?: string;
  singleLine?: boolean;
}) {
  const isDark = theme === 'dark';

  return (
    <Link
      href={href}
      className={`inline-flex items-center gap-2.5 focus:outline-none ${
        singleLine ? 'shrink-0' : 'min-w-0 max-w-full'
      }`}
    >
      <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-gold-400/50 bg-white p-0.5 shadow-sm">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/ask-logo.jpg"
          alt="ASK Career Guidance Logo"
          className="h-full w-full object-contain"
        />
      </div>
      <div className="leading-tight min-w-0">
        <span
          className={`block whitespace-nowrap font-display text-sm sm:text-base font-bold tracking-tight ${
            isDark ? 'text-white' : 'text-navy-900'
          }`}
        >
          ASK Career Guidance
        </span>
        <span
          className={`block ${singleLine ? 'whitespace-nowrap' : 'whitespace-normal'} text-[10px] sm:text-[11px] font-medium tracking-wide ${
            isDark ? 'text-gold-300' : 'text-slate-500'
          }`}
        >
          Awareness • Ambition • Action • Achievement
        </span>
      </div>
    </Link>
  );
}
