import Link from 'next/link';
import { ShieldCheck, Users, MapPin, Award, ArrowRight } from 'lucide-react';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { getFounderProfile } from '@/server/modules/cms/founder.service';
import { FounderLeadershipSection } from '@/components/about/FounderLeadershipSection';

export const dynamic = 'force-dynamic';

export default async function AboutPage() {
  const founder = await getFounderProfile();

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 bg-slate-50">
        <section className="bg-navy-900 py-12 text-white">
          <div className="container-page max-w-4xl">
            <span className="text-xs font-bold uppercase tracking-wider text-gold-300">
              About ASK Career Guidance
            </span>
            <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">
              Empowering Students With Honest, Structured Admission Guidance
            </h1>
            <p className="mt-3 text-base text-slate-300 leading-relaxed">
              Headquartered in Perambalur, Tamil Nadu, ASK Career Guidance bridges the gap between ambitious students, concerned parents, and accredited higher-education institutions across South India.
            </p>
          </div>
        </section>

        <section className="container-page py-12 space-y-12">
          {/* Founder & Leadership Section */}
          <FounderLeadershipSection founder={founder} />

          {/* Existing 3-Pillar Cards (Untouched) */}
          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                icon: ShieldCheck,
                title: 'Zero Hidden Claims',
                desc: 'We publish clear fee structures, accreditation badges, and dated cutoff calculation rules so families make informed decisions.',
              },
              {
                icon: Users,
                title: 'Dedicated Counsellor Accountability',
                desc: 'Every student enquiry is tracked from initial call through document verification and formal admission confirmation.',
              },
              {
                icon: Award,
                title: 'Scholarship & First Graduate Focus',
                desc: 'We actively screen students for Tamil Nadu First Graduate waivers, Post-Matric aid, and institutional merit concessions.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="card-surface p-6 space-y-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-navy-900 text-gold-300">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="font-display text-lg font-bold text-navy-900">{item.title}</h2>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>

          {/* Existing Perambalur Office Card (Untouched) */}
          <div className="card-surface p-8 flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-royal-600">
                <MapPin className="h-4 w-4" />
                Visit Our Perambalur Guidance Centre
              </div>
              <h2 className="font-display text-2xl font-bold text-navy-900">
                Amma Complex, 1st Floor, Perambalur Collector Office Road, Thuraimangalam, Perambalur, Tamil Nadu 621 212
              </h2>
              <p className="text-sm text-slate-600">
                Call 7904820780 / 8344179408 or write to kannanarchunan@gmail.com. Open Monday to Saturday, 9:30 AM – 6:30 PM.
              </p>
            </div>
            <Link href="/contact?intent=counselling" className="btn-primary shrink-0">
              Book an Office Visit <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
