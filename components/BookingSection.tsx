'use client';

import { useMemo, useState, type FormEvent } from 'react';
import Image from 'next/image';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Info,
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
  gregorianToEthiopian,
  shiftEthiopianMonth,
  type EthiopianDate,
} from '@/lib/ethiopian-calendar';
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
  const todayEt = useMemo<EthiopianDate>(
    () => gregorianToEthiopian(new Date()),
    []
  );

  const [viewMonth, setViewMonth] = useState<{ year: number; month: number }>({
    year: todayEt.year,
    month: todayEt.month,
  });
  const [selectedDate, setSelectedDate] = useState<EthiopianDate>(todayEt);
  const [selectedTime, setSelectedTime] = useState<string>(TIME_SLOTS[1]);
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);

  const selectedStyle = useMemo(
    () =>
      BARBERSHOP_STYLES.find((item) => item.id === selectedStyleId) ??
      BARBERSHOP_STYLES[0],
    [selectedStyleId]
  );

  const monthDays = useMemo(() => {
    const daysCount = getDaysInEthiopianMonth(viewMonth.year, viewMonth.month);
    const leadingBlanks = getFirstWeekdayOffsetMondayFirst(
      viewMonth.year,
      viewMonth.month
    );
    return { daysCount, leadingBlanks };
  }, [viewMonth.year, viewMonth.month]);

  const canGoPrevMonth =
    viewMonth.year > todayEt.year ||
    (viewMonth.year === todayEt.year && viewMonth.month > todayEt.month);

  const handleMonthStep = (delta: number) => {
    if (delta < 0 && !canGoPrevMonth) return;
    setViewMonth((prev) => shiftEthiopianMonth(prev.year, prev.month, delta));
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
    setSelectedDate(todayEt);
    setViewMonth({ year: todayEt.year, month: todayEt.month });
    setSelectedTime(TIME_SLOTS[1]);
    setErrors({});
  };

  return (
    <section
      id="booking"
      aria-labelledby="booking-heading"
      className="scroll-mt-24 bg-[#faf9f7] px-6 py-24 text-[#111110] sm:px-10 sm:py-32 lg:px-14"
    >
      <div className="mx-auto max-w-[1280px]">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <ClippedHeadline
            id="booking-heading"
            label="ቀጠሮ · ናሙና"
            title="ቀጠሮዎን ይያዙ"
            as="h2"
            tone="dark"
            size="section"
          />

          <p className="max-w-md text-[15px] leading-relaxed text-[#111110]/70">
            የሚፈልጉትን ስታይል፣ የኢትዮጵያ ቀን መቁጠሪያ ቀን እና ሰዓት ይምረጡ።
            <span className="mt-1 block font-semibold text-[#111110]">
              ማሳሰቢያ፡ ይህ የሙከራ (ዴሞ) ቅጽ ነው — ምንም መረጃ ወደ የትም አይላክም።
            </span>
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-12 grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10"
        >
          {/* Left column: Step controls */}
          <div className="space-y-10 lg:col-span-8">
            {/* Step 01: Style selection */}
            <div>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-lg font-bold text-[#111110]">
                  01. ስታይል ይምረጡ
                </h3>
                <span className="text-xs text-[#111110]/55">
                  ሁሉም ዋጋዎች ናሙና ናቸው
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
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
                      className={`group flex cursor-pointer items-center gap-3.5 rounded-[16px] bg-white p-3 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111110] focus-visible:ring-offset-2 ${
                        isActive
                          ? 'ring-2 ring-[#111110] shadow-[0_18px_40px_-14px_rgba(17,17,16,0.22)]'
                          : 'border border-[#111110]/10 hover:-translate-y-0.5 hover:border-[#111110]/30 hover:shadow-[0_14px_30px_-14px_rgba(17,17,16,0.14)]'
                      }`}
                    >
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[12px] bg-[#1a1a18]">
                        <Image
                          src={item.image}
                          alt={item.imageAlt}
                          fill
                          sizes="56px"
                          referrerPolicy="no-referrer"
                          className="object-cover object-top"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-[#111110]">
                          {item.name}
                        </p>
                        <p className="mt-0.5 text-xs text-[#111110]/65 tabular-nums">
                          {item.priceBirr} ብር · {item.tag}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 02: Ethiopian Calendar + Time Slots */}
            <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
              <div className="rounded-[20px] bg-white p-5 shadow-[0_18px_48px_-18px_rgba(17,17,16,0.12)] sm:p-6">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Calendar
                      className="h-4 w-4 text-[#111110]/70"
                      strokeWidth={1.8}
                    />
                    <h3 className="text-base font-bold text-[#111110]">
                      02. የኢትዮጵያ ቀን ይምረጡ
                    </h3>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleMonthStep(-1)}
                      disabled={!canGoPrevMonth}
                      aria-label="ያለፈው ወር"
                      className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#111110]/12 text-[#111110] transition-colors hover:bg-[#111110]/5 disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <ChevronLeft className="h-4 w-4" strokeWidth={2} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMonthStep(1)}
                      aria-label="ቀጣዩ ወር"
                      className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#111110]/12 text-[#111110] transition-colors hover:bg-[#111110]/5"
                    >
                      <ChevronRight className="h-4 w-4" strokeWidth={2} />
                    </button>
                  </div>
                </div>

                <p className="mb-4 text-sm font-semibold text-[#111110]">
                  {formatEthiopianMonthYear(viewMonth.year, viewMonth.month)}
                </p>

                <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[#111110]/50">
                  {ETHIOPIAN_WEEKDAYS_SHORT.map((dayName) => (
                    <span key={dayName} className="py-1.5">
                      {dayName}
                    </span>
                  ))}
                </div>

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
                      const isPast = compareEthiopianDates(candidate, todayEt) < 0;
                      const isToday =
                        compareEthiopianDates(candidate, todayEt) === 0;
                      const isSelected =
                        compareEthiopianDates(candidate, selectedDate) === 0;

                      return (
                        <button
                          key={day}
                          type="button"
                          disabled={isPast}
                          onClick={() => {
                            setSelectedDate(candidate);
                            if (isSubmitted) setIsSubmitted(false);
                          }}
                          aria-label={formatEthiopianDate(candidate)}
                          aria-pressed={isSelected}
                          className={`flex h-10 w-full cursor-pointer items-center justify-center rounded-full text-sm font-medium tabular-nums transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111110] ${
                            isSelected
                              ? 'bg-[#111110] font-bold text-white'
                              : isPast
                                ? 'cursor-not-allowed text-[#111110]/25'
                                : isToday
                                  ? 'border border-[#111110]/40 text-[#111110] hover:bg-[#111110]/8'
                                  : 'text-[#111110]/85 hover:bg-[#111110]/8'
                          }`}
                        >
                          {day}
                        </button>
                      );
                    }
                  )}
                </div>

                <p className="mt-4 border-t border-[#111110]/8 pt-3 text-xs text-[#111110]/60">
                  {formatEthiopianDate(selectedDate)} ·{' '}
                  <span className="tabular-nums">
                    ({formatGregorianShort(selectedDate)})
                  </span>
                </p>
              </div>

              {/* Step 03: Time slots */}
              <div className="rounded-[20px] bg-white p-5 shadow-[0_18px_48px_-18px_rgba(17,17,16,0.12)] sm:p-6">
                <div className="mb-4 flex items-center gap-2">
                  <Clock
                    className="h-4 w-4 text-[#111110]/70"
                    strokeWidth={1.8}
                  />
                  <h3 className="text-base font-bold text-[#111110]">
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
                        className={`flex h-11 cursor-pointer items-center justify-center rounded-xl px-3 text-sm font-medium whitespace-nowrap tabular-nums transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111110] ${
                          isSelected
                            ? 'bg-[#111110] font-semibold text-white'
                            : 'border border-[#111110]/12 bg-white text-[#111110] hover:border-[#111110]/35 hover:bg-[#111110]/[0.03]'
                        }`}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>

                {errors.timeSlot ? (
                  <p className="mt-3 text-xs font-medium text-red-700">
                    {errors.timeSlot}
                  </p>
                ) : null}

                <p className="mt-5 border-t border-[#111110]/8 pt-3 text-xs leading-relaxed text-[#111110]/60">
                  የተመረጡት ሰዓታት ለሙከራ (ናሙና) ብቻ ናቸው፤ እውነተኛ የወንበር መያዣ አያካትትም።
                </p>
              </div>
            </div>

            {/* Step 04: Customer details */}
            <div className="rounded-[20px] bg-white p-5 shadow-[0_18px_48px_-18px_rgba(17,17,16,0.12)] sm:p-6">
              <h3 className="mb-5 text-base font-bold text-[#111110]">
                04. የእርስዎ መረጃ
              </h3>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="booking-name"
                    className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-[#111110]"
                  >
                    <User className="h-3.5 w-3.5 text-[#111110]/60" />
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
                    className={`h-12 w-full rounded-xl border bg-[#faf9f7] px-4 text-sm text-[#111110] placeholder:text-[#111110]/40 focus:border-[#111110] focus:bg-white focus:outline-none ${
                      errors.name ? 'border-red-600' : 'border-[#111110]/15'
                    }`}
                  />
                  {errors.name ? (
                    <p className="mt-1.5 text-xs font-medium text-red-700">
                      {errors.name}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label
                    htmlFor="booking-phone"
                    className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-[#111110]"
                  >
                    <Phone className="h-3.5 w-3.5 text-[#111110]/60" />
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
                    className={`h-12 w-full rounded-xl border bg-[#faf9f7] px-4 text-sm text-[#111110] tabular-nums placeholder:text-[#111110]/40 focus:border-[#111110] focus:bg-white focus:outline-none ${
                      errors.phone ? 'border-red-600' : 'border-[#111110]/15'
                    }`}
                  />
                  {errors.phone ? (
                    <p className="mt-1.5 text-xs font-medium text-red-700">
                      {errors.phone}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          </div>

          {/* Right column: Sticky summary card */}
          <div className="lg:sticky lg:top-28 lg:col-span-4">
            <div className="overflow-hidden rounded-[20px] bg-white shadow-[0_28px_72px_-18px_rgba(17,17,16,0.18)]">
              <div className="relative aspect-[16/10] w-full bg-[#1a1a18]">
                <Image
                  src={selectedStyle.image}
                  alt={selectedStyle.imageAlt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 400px"
                  referrerPolicy="no-referrer"
                  className="object-cover object-top"
                />
              </div>

              <div className="p-6">
                <div className="flex items-center justify-between text-xs text-[#111110]/55">
                  <span>የቀጠሮ ማጠቃለያ</span>
                  <span>{selectedStyle.tag}</span>
                </div>

                <h3 className="mt-2 text-2xl font-black text-[#111110]">
                  {selectedStyle.name}
                </h3>

                <dl className="mt-5 space-y-3 border-t border-[#111110]/10 pt-5 text-sm">
                  <div className="flex items-start justify-between gap-4">
                    <dt className="text-[#111110]/60">ቀን</dt>
                    <dd className="text-right font-semibold text-[#111110]">
                      {formatEthiopianDate(selectedDate)}
                      <span className="block text-xs font-normal text-[#111110]/50 tabular-nums">
                        {formatGregorianShort(selectedDate)}
                      </span>
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-[#111110]/60">ሰዓት</dt>
                    <dd className="font-semibold text-[#111110] tabular-nums">
                      {selectedTime}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-[#111110]/60">ቆይታ</dt>
                    <dd className="font-semibold text-[#111110] tabular-nums">
                      {selectedStyle.durationMinutes} ደቂቃ
                    </dd>
                  </div>

                  {customerName.trim() ? (
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-[#111110]/60">ስም</dt>
                      <dd className="truncate font-semibold text-[#111110]">
                        {customerName.trim()}
                      </dd>
                    </div>
                  ) : null}

                  {customerPhone.trim() ? (
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-[#111110]/60">ስልክ</dt>
                      <dd className="font-semibold text-[#111110] tabular-nums">
                        {customerPhone.trim()}
                      </dd>
                    </div>
                  ) : null}

                  <div className="flex items-center justify-between gap-4 border-t border-[#111110]/10 pt-3.5 text-base">
                    <dt className="font-bold text-[#111110]">ጠቅላላ (ናሙና)</dt>
                    <dd className="text-xl font-black text-[#111110] tabular-nums">
                      {selectedStyle.priceBirr} ብር
                    </dd>
                  </div>
                </dl>

                {isSubmitted ? (
                  <div className="mt-6 rounded-2xl bg-[#111110]/[0.04] p-4">
                    <div className="flex items-start gap-2.5 text-sm font-semibold text-[#111110]">
                      <Check
                        className="mt-0.5 h-4 w-4 shrink-0"
                        strokeWidth={2.5}
                      />
                      <span>
                        የሙከራ ቀጠሮዎ ተዘጋጅቷል። ይህ ዴሞ ብቻ ስለሆነ ምንም መረጃ ወደ የትም አልተላከም።
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="mt-4 flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#111110]/20 bg-white text-xs font-semibold text-[#111110] transition-colors hover:bg-[#111110]/5"
                    >
                      <RotateCcw className="h-3.5 w-3.5" strokeWidth={2} />
                      <span>ሌላ ሙከራ ያድርጉ</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="submit"
                    className="mt-6 flex h-12 w-full cursor-pointer items-center justify-center rounded-full bg-[#111110] px-6 text-sm font-semibold text-white transition-all duration-200 hover:bg-[#2a2a28] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111110] focus-visible:ring-offset-2"
                  >
                    ቀጠሮ ይያዙ (ሙከራ)
                  </button>
                )}

                <div className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-[#111110]/60">
                  <Info
                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                    strokeWidth={1.8}
                  />
                  <span>
                    ይህ የቀጠሮ ቅጽ ሙከራ (ዴሞ) ነው፤ ቁልፉን ሲጫኑ ምንም መረጃ አይቀመጥም ወይም አይላክም።
                  </span>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
