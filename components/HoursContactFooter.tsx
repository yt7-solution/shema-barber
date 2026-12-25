'use client';

import { useMemo } from 'react';
import { Clock, Instagram, Mail, MapPin, Phone } from 'lucide-react';
import ClippedHeadline from '@/components/ClippedHeadline';
import { gregorianToEthiopian } from '@/lib/ethiopian-calendar';

const OPENING_HOURS = [
  { days: 'ሰኞ – ዓርብ', hours: '08:30 – 20:00' },
  { days: 'ቅዳሜ', hours: '08:00 – 21:00' },
  { days: 'እሑድ', hours: '10:00 – 18:00' },
] as const;

const CONTACT_ITEMS = [
  {
    icon: MapPin,
    label: 'አድራሻ',
    value: 'ቦሌ መንገድ፣ አዲስ አበባ፣ ኢትዮጵያ',
  },
  {
    icon: Phone,
    label: 'ስልክ',
    value: '+251 911 000 000',
    tabular: true,
  },
  {
    icon: Mail,
    label: 'ኢሜይል',
    value: 'hello@shemabarber.et',
  },
  {
    icon: Instagram,
    label: 'ማኅበራዊ ገጽ',
    value: '@shemabarber',
  },
] as const;

const FOOTER_LINKS = [
  { label: 'ትዕይንት', href: '#showcase' },
  { label: 'ስታይሎች', href: '#styles' },
  { label: 'ቀጠሮ', href: '#booking' },
  { label: 'አድራሻ', href: '#contact' },
] as const;

export default function HoursContactFooter() {
  const ethiopianYear = useMemo(
    () => gregorianToEthiopian(new Date()).year,
    []
  );

  const handleNavClick = (href: string) => {
    const id = href.replace('#', '');
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <>
      <section
        id="contact"
        aria-label="የስራ ሰዓታት እና አድራሻ"
        className="scroll-mt-24 bg-white px-6 py-24 text-[#111110] sm:px-10 sm:py-32 lg:px-14"
      >
        <div className="mx-auto max-w-[1280px]">
          <ClippedHeadline
            label="መረጃ · ናሙና"
            title="የስራ ሰዓታት እና አድራሻ"
            as="h2"
            tone="dark"
            size="section"
          />

          <div className="mt-14 grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
            {/* Opening Hours */}
            <div className="lg:col-span-6">
              <div className="mb-6 flex items-center gap-2.5 text-sm font-bold text-[#111110]">
                <Clock className="h-4 w-4 text-[#111110]/70" strokeWidth={1.8} />
                <span>የስራ ሰዓታት · ናሙና</span>
              </div>

              <dl className="divide-y divide-[#111110]/10 border-y border-[#111110]/10">
                {OPENING_HOURS.map((row) => (
                  <div
                    key={row.days}
                    className="flex items-center justify-between gap-4 py-5 text-[15px] sm:text-base"
                  >
                    <dt className="font-medium text-[#111110]/75">{row.days}</dt>
                    <dd className="font-bold text-[#111110] tabular-nums">
                      {row.hours}
                    </dd>
                  </div>
                ))}
              </dl>

              <p className="mt-5 text-sm leading-relaxed text-[#111110]/65">
                ያለ ቀጠሮም መምጣት ይችላሉ። ለቅዳሜና ለበዓላት ቀናት ቀድሞ መመዝገብ ይመከራል።
              </p>
            </div>

            {/* Contact Details */}
            <div className="lg:col-span-6">
              <div className="mb-6 text-sm font-bold text-[#111110]">
                አድራሻ እና መገኛ · ናሙና
              </div>

              <dl className="divide-y divide-[#111110]/10 border-y border-[#111110]/10">
                {CONTACT_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.label}
                      className="flex items-center justify-between gap-4 py-5"
                    >
                      <dt className="flex items-center gap-2.5 text-sm font-medium text-[#111110]/65">
                        <Icon
                          className="h-4 w-4 shrink-0 text-[#111110]/55"
                          strokeWidth={1.75}
                        />
                        <span>{item.label}</span>
                      </dt>
                      <dd
                        className={`text-right text-[15px] font-semibold text-[#111110] sm:text-base ${
                          'tabular' in item && item.tabular
                            ? 'tabular-nums'
                            : ''
                        }`}
                      >
                        {item.value}
                      </dd>
                    </div>
                  );
                })}
              </dl>

              <p className="mt-5 text-xs text-[#111110]/55">
                ከላይ የተመለከቱት የስልክ፣ የአድራሻና የሰዓት መረጃዎች የሙከራ ናሙናዎች ናቸው።
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#111110]/10 bg-[#faf9f7] px-6 py-12 text-[#111110] sm:px-10 lg:px-14">
        <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-8 md:flex-row">
          <button
            type="button"
            onClick={() => handleNavClick('#showcase')}
            className="cursor-pointer font-serif text-xl font-bold tracking-[0.02em] text-[#111110] whitespace-nowrap"
          >
            ሸማ ባርበር
          </button>

          <nav
            aria-label="የግርጌ ማውጫ"
            className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm font-medium text-[#111110]/70"
          >
            {FOOTER_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(event) => {
                  event.preventDefault();
                  handleNavClick(link.href);
                }}
                className="whitespace-nowrap transition-colors hover:text-[#111110]"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <p className="text-center text-xs text-[#111110]/55 tabular-nums md:text-right">
            © {ethiopianYear} ዓ.ም. ሸማ ባርበር
          </p>
        </div>
      </footer>
    </>
  );
}
