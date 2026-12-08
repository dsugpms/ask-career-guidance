import { MapPin, Phone, Mail, Clock } from 'lucide-react';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { EnquiryForm } from '@/components/forms/EnquiryForm';

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ intent?: string }>;
}) {
  const sp = await searchParams;
  const isCounselling = sp.intent === 'counselling';

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />

      <main className="flex-1 bg-slate-50">
        <section className="bg-navy-900 py-10 text-white">
          <div className="container-page">
            <span className="text-xs font-bold uppercase tracking-wider text-gold-300">
              Get In Touch
            </span>
            <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">
              {isCounselling ? 'Book a Career Counselling Session' : 'Contact ASK Career Guidance'}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">
              Reach our Perambalur office or schedule a phone/video counselling slot with our certified admission advisors.
            </p>
          </div>
        </section>

        <section className="container-page py-10 grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-6">
            <div className="card-surface p-6 space-y-5">
              <h2 className="font-display text-xl font-bold text-navy-900">
                Perambalur Head Office
              </h2>

              <div className="space-y-4 text-sm text-slate-700">
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-royal-600" />
                  <div>
                    <p className="font-semibold text-navy-900">Address</p>
                    <p>Amma Complex, 1st Floor, Perambalur Collector Office Road, Thuraimangalam, Perambalur, Tamil Nadu 621 212</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="mt-0.5 h-5 w-5 shrink-0 text-royal-600" />
                  <div>
                    <p className="font-semibold text-navy-900">Admissions Helpline</p>
                    <p>
                      <a href="tel:+917904820780" className="hover:text-royal-600">7904820780</a>
                      {', '}
                      <a href="tel:+918344179408" className="hover:text-royal-600">8344179408</a>
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-5 w-5 shrink-0 text-royal-600" />
                  <div>
                    <p className="font-semibold text-navy-900">Email</p>
                    <p>
                      <a href="mailto:kannanarchunan@gmail.com" className="hover:text-royal-600">
                        kannanarchunan@gmail.com
                      </a>
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-5 w-5 shrink-0 text-royal-600" />
                  <div>
                    <p className="font-semibold text-navy-900">Office Hours</p>
                    <p>Monday – Saturday: 9:30 AM to 6:30 PM IST</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="card-surface p-6 space-y-2 bg-navy-50/70 border-navy-100">
              <h3 className="font-display text-sm font-bold text-navy-900">
                Serving Districts Across Central &amp; Northern Tamil Nadu
              </h3>
              <p className="text-xs leading-relaxed text-slate-600">
                In-person support for students from Perambalur, Ariyalur, Tiruchirappalli, Cuddalore, Villupuram, Salem, and Thanjavur; online counselling across India.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7">
            <EnquiryForm
              defaultSource={isCounselling ? 'COUNSELLING_BOOKING' : 'WEBSITE_ENQUIRY'}
              showAppointmentSlot
              title={
                isCounselling
                  ? 'Schedule Your Counselling Appointment'
                  : 'Send an Admission Enquiry or Callback Request'
              }
            />
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
