'use client';

import { motion } from 'motion/react';
import { Clock, Instagram, Mail, MapPin, Phone } from 'lucide-react';
import ClippedHeadline, {
  CLIPPED_REVEAL_EASE,
} from '@/components/ClippedHeadline';
import { useClientEthiopianToday } from '@/hooks/use-ethiopian-today';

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

interface SocialItem {
  id: 'telegram' | 'tiktok' | 'facebook' | 'instagram';
  label: string;
  href?: string;
  icon: React.ReactNode;
}

const SOCIAL_ITEMS: readonly SocialItem[] = [
  {
    id: 'telegram',
    label: 'Telegram',
    href: 'https://t.me/guess0770',
    icon: (
      <svg
        viewBox="0 0 72 72"
        fill="none"
        aria-hidden="true"
        className="h-[72px] w-[72px]"
      >
        <path
          d="M57.5 17.8L12.6 35.1c-2.6 1-2.5 2.5-.5 3.1l11.5 3.6 26.7-16.8c1.3-.8 2.4-.4 1.5.5L30.2 44.9l-.8 12.1c1.2 0 1.7-.5 2.4-1.2l5.7-5.6 11.9 8.8c2.2 1.2 3.8.6 4.3-2l7.8-36.7c.8-3.2-1.2-4.7-4-3.5Z"
          fill="currentColor"
        />
      </svg>
    ),
  },
  {
    id: 'tiktok',
    label: 'TikTok',
    icon: (
      <svg
        viewBox="0 0 72 72"
        fill="none"
        aria-hidden="true"
        className="h-[72px] w-[72px]"
      >
        <path
          d="M46.2 14h-7.8v30.4c0 3.9-3.1 7.1-7 7.1s-7-3.2-7-7.1 3.1-7.1 7-7.1c.7 0 1.4.1 2.1.3v-8c-.7-.1-1.4-.2-2.1-.2-8.3 0-15 6.8-15 15.1S23.1 59.5 31.4 59.5s15-6.8 15-15.1V28.7c3 2.2 6.7 3.5 10.7 3.5v-7.8c-5.9 0-10.9-4.5-10.9-10.4Z"
          fill="currentColor"
        />
      </svg>
    ),
  },
  {
    id: 'facebook',
    label: 'Facebook',
    icon: (
      <svg
        viewBox="0 0 72 72"
        fill="none"
        aria-hidden="true"
        className="h-[72px] w-[72px]"
      >
        <path
          d="M42.6 59V39.2h6.7l1-7.8h-7.7v-5c0-2.3.6-3.8 3.9-3.8h4.1v-7c-.7-.1-3.2-.3-6-.3-5.9 0-10 3.6-10 10.3v5.8h-6.7v7.8h6.7V59h8Z"
          fill="currentColor"
        />
      </svg>
    ),
  },
  {
    id: 'instagram',
    label: 'Instagram',
    icon: (
      <svg
        viewBox="0 0 72 72"
        fill="none"
        aria-hidden="true"
        className="h-[72px] w-[72px]"
      >
        <rect
          x="15"
          y="15"
          width="42"
          height="42"
          rx="12"
          stroke="currentColor"
          strokeWidth="4.6"
        />
        <circle
          cx="36"
          cy="36"
          r="10"
          stroke="currentColor"
          strokeWidth="4.6"
        />
        <circle cx="48.5" cy="23.5" r="3.2" fill="currentColor" />
      </svg>
    ),
  },
] as const;

export default function HoursContactFooter() {
  const todayEt = useClientEthiopianToday();
  const ethiopianYear = todayEt ? todayEt.year : 2019;

  const handleNavClick = (href: string) => {
    const id = href.replace('#', '');
    if (id === 'showcase') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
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
        className="scroll-mt-20 border-t border-[#C8994A]/20 bg-[#070707] px-5 pt-16 pb-14 text-[#F1EEE8] [content-visibility:auto] [contain-intrinsic-size:auto_640px] sm:px-10 sm:pt-20 sm:pb-16 lg:px-14"
      >
        <div className="mx-auto max-w-[1280px]">
          <ClippedHeadline
            label="መረጃ"
            title="የስራ ሰዓታት እና አድራሻ"
            as="h2"
            tone="dark-surface"
            size="section"
          />

          <div className="mt-10 grid grid-cols-1 gap-7 lg:grid-cols-12 lg:gap-8">
            {/* Opening Hours warm bone card */}
            <div className="rounded-[20px] bg-[#F1EEE8] p-6 text-[#17110D] sm:p-8 lg:col-span-6 md:shadow-[0_20px_48px_-18px_rgba(0,0,0,0.55)]">
              <div className="mb-5 flex items-center gap-2.5 text-base font-black text-[#17110D]">
                <Clock className="h-5 w-5 text-[#8A6220]" strokeWidth={2.3} />
                <span>የስራ ሰዓታት</span>
              </div>

              <dl className="divide-y divide-[#17110D]/12 border-y border-[#17110D]/12">
                {OPENING_HOURS.map((row) => (
                  <div
                    key={row.days}
                    className="flex items-center justify-between gap-4 py-4 text-base"
                  >
                    <dt className="font-bold text-[#4B3E34]">{row.days}</dt>
                    <dd className="text-lg font-black text-[#8A6220] tabular-nums">
                      {row.hours}
                    </dd>
                  </div>
                ))}
              </dl>

              <p className="mt-4 text-sm font-bold leading-relaxed text-[#4B3E34]">
                ያለ ቀጠሮም መምጣት ይችላሉ። ለቅዳሜና ለበዓላት ቀናት ቀድሞ መመዝገብ ይመከራል።
              </p>
            </div>

            {/* Contact Details warm bone card */}
            <div className="rounded-[20px] bg-[#F1EEE8] p-6 text-[#17110D] sm:p-8 lg:col-span-6 md:shadow-[0_20px_48px_-18px_rgba(0,0,0,0.55)]">
              <h3 className="mb-5 text-base font-black text-[#17110D]">
                አድራሻ እና መገኛ
              </h3>

              <dl className="divide-y divide-[#17110D]/12 border-y border-[#17110D]/12">
                {CONTACT_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.label}
                      className="flex items-center justify-between gap-4 py-4"
                    >
                      <dt className="flex items-center gap-2.5 text-sm font-bold text-[#4B3E34]">
                        <Icon
                          className="h-4 w-4 shrink-0 text-[#8A6220]"
                          strokeWidth={2.2}
                        />
                        <span>{item.label}</span>
                      </dt>
                      <dd
                        className={`text-right text-sm font-bold text-[#17110D] sm:text-base ${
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
            </div>
          </div>
        </div>
      </section>

      {/* Luxury Black Footer with thin gold divider & 4 LARGE social circles (72px SVG inside 96px circles) */}
      <footer className="bg-[#070707] px-5 pt-2 pb-20 text-[#F1EEE8] sm:px-10 sm:pb-16 lg:px-14">
        <div className="mx-auto max-w-[1280px]">
          <div
            aria-hidden="true"
            className="h-px w-full bg-gradient-to-r from-transparent via-[#C8994A]/70 to-transparent"
          />

          {/* Large social icon showcase (2x2 on phones, 1x4 row on desktop) */}
          <div className="py-12 sm:py-14">
            <div className="mx-auto grid max-w-[260px] grid-cols-2 place-items-center gap-6 sm:flex sm:max-w-none sm:items-center sm:justify-center sm:gap-10 lg:gap-14">
              {SOCIAL_ITEMS.map((item, idx) => {
                const circleClasses =
                  'group relative flex h-24 w-24 items-center justify-center rounded-full border border-[#C8994A]/80 bg-[#0d0d0d]/90 text-[#C8994A] transition-transform duration-300 ease-out hover:-translate-y-2 active:-translate-y-1';

                const innerContent = (
                  <>
                    {/* Soft glow layer animated via opacity only */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-2 rounded-full bg-[radial-gradient(circle,rgba(200,153,74,0.34)_0%,rgba(200,153,74,0)_70%)] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    />
                    {/* Gold fill layer animated via opacity only */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-full bg-[#C8994A] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    />
                    <span className="relative z-10 flex items-center justify-center transition-colors duration-300 group-hover:text-[#070707]">
                      {item.icon}
                    </span>
                  </>
                );

                return (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 20, scale: 0.94 }}
                    whileInView={{ opacity: 1, y: 0, scale: 1 }}
                    viewport={{ once: true, amount: 'some' }}
                    transition={{
                      duration: 0.55,
                      delay: idx * 0.09,
                      ease: CLIPPED_REVEAL_EASE,
                    }}
                  >
                    {item.href ? (
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noopener"
                        aria-label={item.label}
                        className={`${circleClasses} cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8994A] focus-visible:ring-offset-4 focus-visible:ring-offset-[#070707]`}
                      >
                        {innerContent}
                      </a>
                    ) : (
                      <div
                        aria-label={item.label}
                        className={circleClasses}
                      >
                        {innerContent}
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>
          </div>

          <div
            aria-hidden="true"
            className="h-px w-full bg-[#C8994A]/20"
          />

          <div className="flex flex-col items-center justify-between gap-6 pt-8 md:flex-row">
            <button
              type="button"
              onClick={() => handleNavClick('#showcase')}
              className="cursor-pointer whitespace-nowrap font-black text-xl tracking-[-0.01em] text-[#C8994A]"
            >
              ሸማ ባርበር
            </button>

            <nav
              aria-label="የግርጌ ማውጫ"
              className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm font-bold text-[#D7CEC3]"
            >
              {FOOTER_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(event) => {
                    event.preventDefault();
                    handleNavClick(link.href);
                  }}
                  className="whitespace-nowrap transition-colors hover:text-[#C8994A]"
                >
                  {link.label}
                </a>
              ))}
            </nav>

            <div className="flex flex-col items-center gap-1 text-center text-xs font-bold text-[#D7CEC3]/80 md:items-end md:text-right">
              <p className="tabular-nums">© {ethiopianYear} ዓ.ም. ሸማ ባርበር</p>
              <p className="text-[11px] font-bold text-[#C8994A]/85">ዴሞ ዌብሳይት</p>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
