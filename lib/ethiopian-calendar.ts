export interface EthiopianDate {
  year: number;
  month: number; // 1..13 (13 = Pagume)
  day: number; // 1..30 (or 5/6 in Pagume)
}

export interface GregorianDate {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
}

export const ETHIOPIAN_MONTHS: readonly string[] = [
  'መስከረም',
  'ጥቅምት',
  'ኅዳር',
  'ታኅሣሥ',
  'ጥር',
  'የካቲት',
  'መጋቢት',
  'ሚያዝያ',
  'ግንቦት',
  'ሰኔ',
  'ሐምሌ',
  'ነሐሴ',
  'ጳጉሜን',
] as const;

const GREGORIAN_MONTHS_SHORT: readonly string[] = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

// Monday-first headers matching standard Ethiopian week layout
export const ETHIOPIAN_WEEKDAYS_SHORT: readonly string[] = [
  'ሰኞ',
  'ማክ',
  'ረቡ',
  'ሐሙ',
  'ዓር',
  'ቅዳ',
  'እሑ',
] as const;

export const ETHIOPIAN_WEEKDAYS_FULL: readonly string[] = [
  'እሑድ',
  'ሰኞ',
  'ማክሰኞ',
  'ረቡዕ',
  'ሐሙስ',
  'ዓርብ',
  'ቅዳሜ',
] as const;

const ETHIOPIAN_EPOCH = 1723856; // JDN offset for Ethiopian calendar

export function gregorianToJdn(year: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

export function jdnToGregorian(jdn: number): GregorianDate {
  const f =
    jdn +
    1401 +
    Math.floor((Math.floor((4 * jdn + 274277) / 146097) * 3) / 4) -
    38;
  const e = 4 * f + 3;
  const g = Math.floor((e % 1461) / 4);
  const h = 5 * g + 2;
  const day = Math.floor((h % 153) / 5) + 1;
  const month = ((Math.floor(h / 153) + 2) % 12) + 1;
  const year = Math.floor(e / 1461) - 4716 + Math.floor((12 + 2 - month) / 12);
  return { year, month, day };
}

export function jdnToEthiopian(jdn: number): EthiopianDate {
  const r = (jdn - ETHIOPIAN_EPOCH) % 1461;
  const n = (r % 365) + 365 * Math.floor(r / 1460);
  const year =
    4 * Math.floor((jdn - ETHIOPIAN_EPOCH) / 1461) +
    Math.floor(r / 365) -
    Math.floor(r / 1460);
  const month = Math.floor(n / 30) + 1;
  const day = (n % 30) + 1;
  return { year, month, day };
}

export function ethiopianToJdn(year: number, month: number, day: number): number {
  return (
    ETHIOPIAN_EPOCH +
    365 +
    365 * (year - 1) +
    Math.floor(year / 4) +
    30 * (month - 1) +
    day -
    1
  );
}

export function gregorianToEthiopian(date: Date): EthiopianDate {
  const jdn = gregorianToJdn(
    date.getFullYear(),
    date.getMonth() + 1,
    date.getDate()
  );
  return jdnToEthiopian(jdn);
}

export function getEthiopianWeekdayIndex(et: EthiopianDate): number {
  // Pure integer weekday: Sun=0..Sat=6 (timezone- and locale-independent)
  const jdn = ethiopianToJdn(et.year, et.month, et.day);
  return (jdn + 1) % 7;
}

export function isEthiopianLeapYear(year: number): boolean {
  return year % 4 === 3;
}

export function getDaysInEthiopianMonth(year: number, month: number): number {
  if (month === 13) {
    return isEthiopianLeapYear(year) ? 6 : 5;
  }
  return 30;
}

export function getFirstWeekdayOffsetMondayFirst(
  year: number,
  month: number
): number {
  const jsDay = getEthiopianWeekdayIndex({ year, month, day: 1 });
  // Convert Sun=0..Sat=6 -> Mon=0..Sun=6
  return (jsDay + 6) % 7;
}

export function compareEthiopianDates(a: EthiopianDate, b: EthiopianDate): number {
  if (a.year !== b.year) return a.year - b.year;
  if (a.month !== b.month) return a.month - b.month;
  return a.day - b.day;
}

export function formatEthiopianDate(et: EthiopianDate): string {
  const weekday = ETHIOPIAN_WEEKDAYS_FULL[getEthiopianWeekdayIndex(et)] ?? '';
  const monthName = ETHIOPIAN_MONTHS[et.month - 1] ?? '';
  return `${weekday}፣ ${monthName} ${et.day} ${et.year} ዓ.ም.`;
}

export function formatEthiopianMonthYear(year: number, month: number): string {
  const monthName = ETHIOPIAN_MONTHS[month - 1] ?? '';
  return `${monthName} ${year} ዓ.ም.`;
}

export function formatGregorianShort(et: EthiopianDate): string {
  const g = jdnToGregorian(ethiopianToJdn(et.year, et.month, et.day));
  const monthName = GREGORIAN_MONTHS_SHORT[g.month - 1] ?? '';
  return `${g.day} ${monthName} ${g.year}`;
}

export function shiftEthiopianMonth(
  year: number,
  month: number,
  delta: number
): { year: number; month: number } {
  let nextMonth = month + delta;
  let nextYear = year;

  while (nextMonth > 13) {
    nextMonth -= 13;
    nextYear += 1;
  }
  while (nextMonth < 1) {
    nextMonth += 13;
    nextYear -= 1;
  }
  return { year: nextYear, month: nextMonth };
}
