'use client';

import { useMemo, useState, type FormEvent } from 'react';
import Image from 'next/image';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Phone,
  RotateCcw,
  User,
} from 'lucide-react';
import {
  BARBERSHOP_STYLES,
  type BarbershopStyleId,
} from '@/lib/styles-data';
import {
  ETHIOPIAN_WEEKDAYS_SHORT,
  compareEthiopianDates,
  formatEthiopianDate,
  formatEthiopianMonthYear,
  formatGregorianShort,
  getDaysInEthiopianMonth,
  getFirstWeekdayOffsetMondayFirst,
  shiftEthiopianMonth,
  type EthiopianDate,
} from '@/lib/ethiopian-calendar';
import { useClientEthiopianToday } from '@/hooks/use-ethiopian-today';
import ClippedHeadline from '@/components/ClippedHeadline';

const TIME_SLOTS: readonly string[] = [
  '09:00 ጠዋት',
  '10:00 ጠዋት',
  '11:00 ጠዋት',
  '01:00 ከሰዓት',
  '02:30 ከሰዓት',
  '04:00 ከሰዓት',
  '05:30 ምሽት',
  '07:00 ምሽት',
] as const;

interface BookingSectionProps {
  selectedStyleId: BarbershopStyleId;
  onSelectStyleId: (id: BarbershopStyleId) => void;
}

interface FormErrors {
  name?: string;
  phone?: string;
  timeSlot?: string;
}

export default function BookingSection({
  selectedStyleId,
  onSelectStyleId,
}: BookingSectionProps) {
  const todayEt = useClientEthiopianToday();

  const [viewMonthOverride, setViewMonthOverride] = useState<{
    year: number;
    month: number;
  } | null>(null);
  const [selectedDateOverride, setSelectedDateOverride] =
    useState<EthiopianDate | null>(null);
  const [selectedTime, setSelectedTime] = useState<string>(TIME_SLOTS[1]);
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);

  const viewMonth = useMemo(
    () =>
      viewMonthOverride ??
      (todayEt ? { year: todayEt.year, month: todayEt.month } : null),
    [viewMonthOverride, todayEt]
  );
  const selectedDate = selectedDateOverride ?? todayEt;

  const selectedStyle = useMemo(
    () =>
      BARBERSHOP_STYLES.find((item) => item.id === selectedStyleId) ??
      BARBERSHOP_STYLES[0],
    [selectedStyleId]
  );

  const monthDays = useMemo(() => {
    if (!viewMonth) return null;
    const daysCount = getDaysInEthiopianMonth(viewMonth.year, viewMonth.month);
    const leadingBlanks = getFirstWeekdayOffsetMondayFirst(
      viewMonth.year,
      viewMonth.month
    );
    return { daysCount, leadingBlanks };
  }, [viewMonth]);

  const canGoPrevMonth =
    Boolean(viewMonth && todayEt) &&
    (viewMonth!.year > todayEt!.year ||
      (viewMonth!.year === todayEt!.year &&
        viewMonth!.month > todayEt!.month));

  const handleMonthStep = (delta: number) => {
    if (!viewMonth) return;
    if (delta < 0 && !canGoPrevMonth) return;
    setViewMonthOverride(
      shiftEthiopianMonth(viewMonth.year, viewMonth.month, delta)
    );
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: FormErrors = {};

    const trimmedName = customerName.trim();
    if (trimmedName.length < 2) {
      nextErrors.name = 'እባክዎ ሙሉ ስምዎን ያስገቡ።';
    }

    const digitsOnly = customerPhone.replace(/[^\d+]/g, '');
    const numericCount = digitsOnly.replace(/\D/g, '').length;
    if (numericCount < 9 || numericCount > 13) {
      nextErrors.phone = 'እባክዎ ትክክለኛ ስልክ ቁጥር ያስገቡ (ለምሳሌ +251 911 000 000)።';
    }

    if (!selectedTime) {
      nextErrors.timeSlot = 'እባክዎ ሰዓት ይምረጡ።';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setIsSubmitted(true);
  };

  const handleReset = () => {
    setIsSubmitted(false);
    setCustomerName('');
    setCustomerPhone('');
    setSelectedDateOverride(null);
    setViewMonthOverride(null);
    setSelectedTime(TIME_SLOTS[1]);
    setErrors({});
  };

  return (
    <section
      id="booking"
      aria-labelledby="booking-heading"
      className="scroll-mt-20 border-t border-[#C8994A]/20 bg-[#070707] px-5 py-16 text-[#F1EEE8] [content-visibility:auto] [contain-intrinsic-size:auto_1000px] sm:px-10 sm:py-20 lg:px-14"
    >
      <div className="mx-auto max-w-[1280px]">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <ClippedHeadline
            id="booking-heading"
            label="ቀጠሮ"
            title="ቀጠሮዎን ይያዙ"
            as="h2"
            tone="dark-surface"
            size="section"
          />

          <p className="max-w-md text-base font-bold leading-relaxed text-[#D7CEC3]">
            የሚፈልጉትን ስታይል፣ የኢትዮጵያ ቀን መቁጠሪያ ቀን እና የሚመችዎትን ሰዓት ይምረጡ።
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-10 grid grid-cols-1 items-start gap-7 lg:grid-cols-12 lg:gap-8"
        >
          {/* Left column: Step controls */}
          <div className="space-y-8 lg:col-span-8">
            {/* Step 01: Style selection */}
            <div>
              <h3 className="mb-4 text-xl font-black text-[#F1EEE8] sm:text-2xl">
                01. ስታይል ይምረጡ
              </h3>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {BARBERSHOP_STYLES.map((item) => {
                  const isActive = item.id === selectedStyleId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectStyleId(item.id);
                        if (isSubmitted) setIsSubmitted(false);
                      }}
                      className={`group flex cursor-pointer items-center gap-3.5 rounded-[18px] bg-[#F1EEE8] p-3 text-left text-[#17110D] transition-transform duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8994A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#070707] ${
                        isActive
                          ? 'ring-3 ring-[#C8994A]'
                          : 'hover:-translate-y-0.5'
                      }`}
                    >
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[12px] bg-[#1a1a18]">
                        <Image
                          src={item.image}
                          alt={item.imageAlt}
                          fill
                          loading="lazy"
                          sizes="56px"
                          referrerPolicy="no-referrer"
                          className="object-cover object-top"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-black text-[#17110D]">
                          {item.name}
                        </p>
                        <p className="mt-0.5 text-sm font-black text-[#8A6220] tabular-nums">
                          {item.priceBirr} ብር
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 02: Ethiopian Calendar + Time Slots */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="rounded-[20px] bg-[#F1EEE8] p-5 text-[#17110D] sm:p-6 md:shadow-[0_18px_48px_-18px_rgba(0,0,0,0.55)]">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Calendar
                      className="h-4 w-4 text-[#8A6220]"
                      strokeWidth={2.4}
                    />
                    <h3 className="text-lg font-black text-[#17110D]">
                      02. የኢትዮጵያ ቀን
                    </h3>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleMonthStep(-1)}
                      disabled={!canGoPrevMonth}
                      aria-label="ያለፈው ወር"
                      className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#17110D]/20 text-[#17110D] transition-colors hover:bg-[#17110D]/8 disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <ChevronLeft className="h-4 w-4" strokeWidth={2.4} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMonthStep(1)}
                      aria-label="ቀጣዩ ወር"
                      className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#17110D]/20 text-[#17110D] transition-colors hover:bg-[#17110D]/8"
                    >
                      <ChevronRight className="h-4 w-4" strokeWidth={2.4} />
                    </button>
                  </div>
                </div>

                <p className="mb-4 text-base font-black text-[#17110D]">
                  {viewMonth
                    ? formatEthiopianMonthYear(viewMonth.year, viewMonth.month)
                    : 'የኢትዮጵያ ቀን መቁጠሪያ'}
                </p>

                <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-[#4B3E34]">
                  {ETHIOPIAN_WEEKDAYS_SHORT.map((dayName) => (
                    <span key={dayName} className="py-1.5">
                      {dayName}
                    </span>
                  ))}
                </div>

                {viewMonth && monthDays && todayEt && selectedDate ? (
                  <>
                    <div className="mt-1 grid grid-cols-7 gap-1">
                      {Array.from({ length: monthDays.leadingBlanks }).map(
                        (_, index) => (
                          <span key={`empty-${index}`} aria-hidden="true" />
                        )
                      )}

                      {Array.from({ length: monthDays.daysCount }).map(
                        (_, index) => {
                          const day = index + 1;
                          const candidate: EthiopianDate = {
                            year: viewMonth.year,
                            month: viewMonth.month,
                            day,
                          };
                          const isPast =
                            compareEthiopianDates(candidate, todayEt) < 0;
                          const isToday =
                            compareEthiopianDates(candidate, todayEt) === 0;
                          const isSelected =
                            compareEthiopianDates(candidate, selectedDate) ===
                            0;

                          return (
                            <button
                              key={day}
                              type="button"
                              disabled={isPast}
                              onClick={() => {
                                setSelectedDateOverride(candidate);
                                if (isSubmitted) setIsSubmitted(false);
                              }}
                              aria-label={formatEthiopianDate(candidate)}
                              aria-pressed={isSelected}
                              className={`flex h-10 w-full cursor-pointer items-center justify-center rounded-full text-sm tabular-nums transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17110D] ${
                                isSelected
                                  ? 'bg-[#C8994A] font-black text-[#070707]'
                                  : isPast
                                    ? 'cursor-not-allowed font-bold text-[#17110D]/25'
                                    : isToday
                                      ? 'border-2 border-[#8A6220] font-black text-[#17110D] hover:bg-[#17110D]/8'
                                      : 'font-bold text-[#17110D] hover:bg-[#17110D]/10'
                              }`}
                            >
                              {day}
                            </button>
                          );
                        }
                      )}
                    </div>

                    <p className="mt-4 border-t border-[#17110D]/12 pt-3 text-xs font-bold text-[#4B3E34]">
                      {formatEthiopianDate(selectedDate)}{' '}
                      <span className="tabular-nums">
                        ({formatGregorianShort(selectedDate)})
                      </span>
                    </p>
                  </>
                ) : (
                  <div
                    aria-hidden="true"
                    className="mt-2 h-[236px] w-full rounded-xl bg-[#17110D]/[0.05]"
                  />
                )}
              </div>

              {/* Step 03: Time slots */}
              <div className="rounded-[20px] bg-[#F1EEE8] p-5 text-[#17110D] sm:p-6 md:shadow-[0_18px_48px_-18px_rgba(0,0,0,0.55)]">
                <div className="mb-4 flex items-center gap-2">
                  <Clock
                    className="h-4 w-4 text-[#8A6220]"
                    strokeWidth={2.4}
                  />
                  <h3 className="text-lg font-black text-[#17110D]">
                    03. ሰዓት ይምረጡ
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {TIME_SLOTS.map((slot) => {
                    const isSelected = selectedTime === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => {
                          setSelectedTime(slot);
                          setErrors((prev) => ({ ...prev, timeSlot: undefined }));
                          if (isSubmitted) setIsSubmitted(false);
                        }}
                        aria-pressed={isSelected}
                        className={`flex h-11 cursor-pointer items-center justify-center rounded-xl px-3 text-sm font-bold whitespace-nowrap tabular-nums transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17110D] ${
                          isSelected
                            ? 'bg-[#C8994A] font-black text-[#070707]'
                            : 'border border-[#17110D]/20 bg-white text-[#17110D] hover:border-[#8A6220] hover:bg-[#17110D]/[0.04]'
                        }`}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>

                {errors.timeSlot ? (
                  <p className="mt-3 text-xs font-bold text-red-700">
                    {errors.timeSlot}
                  </p>
                ) : null}

                <p className="mt-5 border-t border-[#17110D]/12 pt-3 text-xs font-bold leading-relaxed text-[#4B3E34]">
                  እባክዎ ከተያዘልዎ ሰዓት 5 ደቂቃ ቀድመው ይገኙ።
                </p>
              </div>
            </div>

            {/* Step 04: Customer details */}
            <div className="rounded-[20px] bg-[#F1EEE8] p-5 text-[#17110D] sm:p-6 md:shadow-[0_18px_48px_-18px_rgba(0,0,0,0.55)]">
              <h3 className="mb-5 text-lg font-black text-[#17110D]">
                04. የእርስዎ መረጃ
              </h3>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="booking-name"
                    className="mb-2 flex items-center gap-1.5 text-sm font-bold text-[#17110D]"
                  >
                    <User className="h-4 w-4 text-[#8A6220]" strokeWidth={2.2} />
                    <span>ሙሉ ስም</span>
                  </label>
                  <input
                    id="booking-name"
                    type="text"
                    value={customerName}
                    onChange={(event) => {
                      setCustomerName(event.target.value);
                      setErrors((prev) => ({ ...prev, name: undefined }));
                      if (isSubmitted) setIsSubmitted(false);
                    }}
                    placeholder="ለምሳሌ ዳዊት ተስፋዬ"
                    className={`h-12 w-full rounded-xl border bg-white px-4 text-sm font-bold text-[#17110D] placeholder:font-bold placeholder:text-[#4B3E34]/50 focus:border-[#C8994A] focus:outline-none focus:ring-2 focus:ring-[#C8994A]/40 ${
                      errors.name ? 'border-red-700' : 'border-[#17110D]/20'
                    }`}
                  />
                  {errors.name ? (
                    <p className="mt-1.5 text-xs font-bold text-red-700">
                      {errors.name}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label
                    htmlFor="booking-phone"
                    className="mb-2 flex items-center gap-1.5 text-sm font-bold text-[#17110D]"
                  >
                    <Phone className="h-4 w-4 text-[#8A6220]" strokeWidth={2.2} />
                    <span>ስልክ ቁጥር</span>
                  </label>
                  <input
                    id="booking-phone"
                    type="tel"
                    value={customerPhone}
                    onChange={(event) => {
                      setCustomerPhone(event.target.value);
                      setErrors((prev) => ({ ...prev, phone: undefined }));
                      if (isSubmitted) setIsSubmitted(false);
                    }}
                    placeholder="+251 911 000 000"
                    className={`h-12 w-full rounded-xl border bg-white px-4 text-sm font-bold text-[#17110D] tabular-nums placeholder:font-bold placeholder:text-[#4B3E34]/50 focus:border-[#C8994A] focus:outline-none focus:ring-2 focus:ring-[#C8994A]/40 ${
                      errors.phone ? 'border-red-700' : 'border-[#17110D]/20'
                    }`}
                  />
                  {errors.phone ? (
                    <p className="mt-1.5 text-xs font-bold text-red-700">
                      {errors.phone}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          </div>

          {/* Right column: Sticky summary card */}
          <div className="lg:sticky lg:top-24 lg:col-span-4">
            <div className="overflow-hidden rounded-[20px] bg-[#F1EEE8] text-[#17110D] md:shadow-[0_28px_68px_-18px_rgba(0,0,0,0.65)]">
              <div className="relative aspect-[16/10] w-full bg-[#1a1a18]">
                <Image
                  src={selectedStyle.image}
                  alt={selectedStyle.imageAlt}
                  fill
                  loading="lazy"
                  sizes="(max-width: 1024px) 100vw, 400px"
                  referrerPolicy="no-referrer"
                  className="object-cover object-top"
                />
              </div>

              <div className="p-6">
                <p className="text-xs font-bold tracking-[0.08em] text-[#4B3E34]">
                  የቀጠሮ ማጠቃለያ
                </p>

                <h3 className="mt-2 text-2xl font-black text-[#17110D]">
                  {selectedStyle.name}
                </h3>

                <dl className="mt-5 space-y-3 border-t border-[#17110D]/12 pt-5 text-sm font-bold">
                  <div className="flex items-start justify-between gap-4">
                    <dt className="text-[#4B3E34]">ቀን</dt>
                    <dd className="text-right font-bold text-[#17110D]">
                      {selectedDate ? (
                        <>
                          {formatEthiopianDate(selectedDate)}
                          <span className="block text-xs font-bold text-[#4B3E34] tabular-nums">
                            {formatGregorianShort(selectedDate)}
                          </span>
                        </>
                      ) : (
                        '—'
                      )}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-[#4B3E34]">ሰዓት</dt>
                    <dd className="font-bold text-[#17110D] tabular-nums">
                      {selectedTime}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-[#4B3E34]">ቆይታ</dt>
                    <dd className="font-bold text-[#17110D] tabular-nums">
                      {selectedStyle.durationMinutes} ደቂቃ
                    </dd>
                  </div>

                  {customerName.trim() ? (
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-[#4B3E34]">ስም</dt>
                      <dd className="truncate font-bold text-[#17110D]">
                        {customerName.trim()}
                      </dd>
                    </div>
                  ) : null}

                  {customerPhone.trim() ? (
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-[#4B3E34]">ስልክ</dt>
                      <dd className="font-bold text-[#17110D] tabular-nums">
                        {customerPhone.trim()}
                      </dd>
                    </div>
                  ) : null}
                </dl>

                {/* High-contrast dark walnut + brass gold total bar */}
                <div className="mt-5 flex items-center justify-between rounded-2xl bg-[#070707] px-4 py-3.5 text-[#F1EEE8]">
                  <span className="text-sm font-bold">ጠቅላላ</span>
                  <span className="text-2xl font-black text-[#C8994A] tabular-nums">
                    {selectedStyle.priceBirr} ብር
                  </span>
                </div>

                {isSubmitted ? (
                  <div className="mt-5 rounded-2xl bg-[#070707] p-4 text-[#F1EEE8]">
                    <div className="flex items-start gap-2.5 text-sm font-bold leading-relaxed">
                      <Check
                        className="mt-0.5 h-5 w-5 shrink-0 text-[#C8994A]"
                        strokeWidth={2.6}
                      />
                      <span>ትዕዛዝዎ በተሳካ ሁኔታ ተመዝግቧል! እናመሰግናለን።</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="mt-4 flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#C8994A] text-sm font-bold text-[#070707] transition-colors hover:bg-[#d6aa5f]"
                    >
                      <RotateCcw className="h-4 w-4" strokeWidth={2.2} />
                      <span>ሌላ ቀጠሮ ይያዙ</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="submit"
                    className="mt-5 flex h-12 w-full cursor-pointer items-center justify-center rounded-full bg-[#C8994A] px-6 text-sm font-bold text-[#070707] transition-colors duration-200 hover:bg-[#d6aa5f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17110D] focus-visible:ring-offset-2"
                  >
                    ቀጠሮ ይያዙ
                  </button>
                )}
              </div>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
