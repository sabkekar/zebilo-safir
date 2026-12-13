import type { CourierOrder, DeliverySlotConfig } from '../types/courier';

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export const JALALI_MONTHS = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
] as const;

const PERSIAN_WEEKDAYS = [
  'یکشنبه',
  'دوشنبه',
  'سه‌شنبه',
  'چهارشنبه',
  'پنج‌شنبه',
  'جمعه',
  'شنبه',
] as const;

export function toEnglishDigits(input: string | number): string {
  const str = String(input ?? '');
  return str
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
}

export function toPersianDigits(input: string | number): string {
  const str = String(input ?? '');
  return str.replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d);
}

export function normalizeDigitsOnly(input: string): string {
  return toEnglishDigits(input).replace(/\D+/g, '');
}

export function gregorianToJalali(
  gy: number,
  gm: number,
  gd: number
): { year: number; month: number; day: number } {
  const gdm = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const gy2 = gm > 2 ? gy + 1 : gy;
  let days =
    355666 +
    365 * gy +
    Math.floor((gy2 + 3) / 4) -
    Math.floor((gy2 + 99) / 100) +
    Math.floor((gy2 + 399) / 400) +
    gd +
    gdm[gm - 1];

  let jy = -1595 + 33 * Math.floor(days / 12053);
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;

  if (days > 365) {
    jy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }

  let jm: number;
  let jd: number;
  if (days < 186) {
    jm = 1 + Math.floor(days / 31);
    jd = 1 + (days % 31);
  } else {
    jm = 7 + Math.floor((days - 186) / 30);
    jd = 1 + ((days - 186) % 30);
  }

  return { year: jy, month: jm, day: jd };
}

export function jalaliToGregorian(
  jy: number,
  jm: number,
  jd: number
): { year: number; month: number; day: number } {
  const jyAdj = jy + 1595;
  let days =
    -355668 +
    365 * jyAdj +
    Math.floor(jyAdj / 33) * 8 +
    Math.floor(((jyAdj % 33) + 3) / 4) +
    jd +
    (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);

  let gy = 400 * Math.floor(days / 146097);
  days %= 146097;

  if (days > 36524) {
    gy += 100 * Math.floor(--days / 36524);
    days %= 36524;
    if (days >= 365) days++;
  }

  gy += 4 * Math.floor(days / 1461);
  days %= 1461;

  if (days > 365) {
    gy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }

  let gd = days + 1;
  const salA = [
    0,
    31,
    (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0 ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];

  let gm = 0;
  for (gm = 1; gm <= 12 && gd > salA[gm]; gm++) {
    gd -= salA[gm];
  }

  return { year: gy, month: gm, day: gd };
}

export function isJalaliLeapYear(jy: number): boolean {
  const breaks = [
    -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097,
    2192, 2262, 2324, 2394, 2456, 3178,
  ];
  let bl = breaks.length;
  let jp = breaks[0];
  let jump = 0;
  for (let i = 1; i < bl; i++) {
    const jm = breaks[i];
    jump = jm - jp;
    if (jy < jm) break;
    jp = jm;
  }
  let n = jy - jp;
  if (jump - n < 6) {
    n = n - jump + Math.floor((jump + 4) / 33) * 33;
  }
  let leap = ((n + 1) % 33 - 1) % 4;
  if (leap === -1) leap = 4;
  return leap === 0;
}

export function getJalaliMonthLength(jy: number, jm: number): number {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return isJalaliLeapYear(jy) ? 30 : 29;
}

export function formatGregorianYmd(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function parseGregorianYmd(ymd: string): { year: number; month: number; day: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd.trim());
  if (!m) return null;
  return { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) };
}

export function getTehranTodayYmd(now = new Date()): string {
  try {
    const fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Tehran',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const parts = fmt.formatToParts(now);
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {
    // Fallback below
  }
  const tehranMs = now.getTime() + 3.5 * 60 * 60 * 1000;
  const t = new Date(tehranMs);
  return formatGregorianYmd(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}

export function shiftGregorianYmd(ymd: string, deltaDays: number): string {
  const parsed = parseGregorianYmd(ymd);
  if (!parsed) return ymd;
  const dt = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day + deltaDays));
  return formatGregorianYmd(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function getJalaliWeekdayAndLabel(ymd: string): {
  weekdayName: string;
  jalaliDay: number;
  jalaliMonthName: string;
  jalaliYear: number;
  shortLabel: string;
  fullLabel: string;
} {
  const parsed = parseGregorianYmd(ymd) ?? parseGregorianYmd(getTehranTodayYmd())!;
  const utcDate = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day));
  const weekdayName = PERSIAN_WEEKDAYS[utcDate.getUTCDay()] ?? '';
  const j = gregorianToJalali(parsed.year, parsed.month, parsed.day);
  const monthName = JALALI_MONTHS[j.month - 1] ?? '';
  const dayFa = toPersianDigits(j.day);
  const yearFa = toPersianDigits(j.year);
  return {
    weekdayName,
    jalaliDay: j.day,
    jalaliMonthName: monthName,
    jalaliYear: j.year,
    shortLabel: `${weekdayName} ${dayFa} ${monthName}`.trim(),
    fullLabel: `${weekdayName} ${dayFa} ${monthName} ${yearFa}`.trim(),
  };
}

/**
 * Parses WordPress MySQL UTC datetime strings ("2026-12-13 14:30:00" or ISO)
 * and formats as HH:MM in Asia/Tehran with Persian digits.
 */
export function formatUtcToTehranTime(utcTimestamp: string | null | undefined): string {
  if (!utcTimestamp || !utcTimestamp.trim()) return '';
  const raw = utcTimestamp.trim();
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(raw)
    ? raw.replace(' ', 'T') + 'Z'
    : raw.endsWith('Z') || /[+-]\d{2}:?\d{2}$/.test(raw)
      ? raw
      : raw + 'Z';

  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return '';

  try {
    const fmt = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Tehran',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    return toPersianDigits(fmt.format(date));
  } catch {
    const tehran = new Date(date.getTime() + 3.5 * 60 * 60 * 1000);
    const hh = String(tehran.getUTCHours()).padStart(2, '0');
    const mm = String(tehran.getUTCMinutes()).padStart(2, '0');
    return toPersianDigits(`${hh}:${mm}`);
  }
}

export function isExpressOrder(order: Pick<CourierOrder, 'shippingMethod' | 'slotId'>): boolean {
  return order.shippingMethod === 'express' || order.slotId === 'express-2h';
}

export function isColdChainOrder(order: Pick<CourierOrder, 'shippingMethod'>): boolean {
  return order.shippingMethod === 'cold_chain';
}

export function getSlotStartHour(
  slotId: string,
  slots: DeliverySlotConfig[] = []
): number {
  const matched = slots.find((s) => s.id === slotId);
  if (matched && typeof matched.startHour === 'number') {
    return matched.startHour;
  }
  if (slotId === 'express-2h') return 0;
  if (slotId.includes('morn')) return 9;
  if (slotId.includes('noon') || slotId.includes('mid')) return 13;
  if (slotId.includes('eve')) return 18;
  if (slotId.includes('night')) return 20;
  return 23;
}

/**
 * Spec §5-2:
 * 1. On the way (`on_the_way`) first
 * 2. Then Express (`express`)
 * 3. Then by `deliveryDate` ascending and `startHour` ascending
 */
export function sortMissions(
  orders: CourierOrder[],
  slots: DeliverySlotConfig[] = []
): CourierOrder[] {
  return [...orders].sort((a, b) => {
    const aOnWay = a.missionStatus === 'on_the_way' ? 0 : 1;
    const bOnWay = b.missionStatus === 'on_the_way' ? 0 : 1;
    if (aOnWay !== bOnWay) return aOnWay - bOnWay;

    const aExpress = isExpressOrder(a) ? 0 : 1;
    const bExpress = isExpressOrder(b) ? 0 : 1;
    if (aExpress !== bExpress) return aExpress - bExpress;

    const dateA = a.deliveryDate || '9999-99-99';
    const dateB = b.deliveryDate || '9999-99-99';
    if (dateA !== dateB) return dateA.localeCompare(dateB);

    const hourA = getSlotStartHour(a.slotId, slots);
    const hourB = getSlotStartHour(b.slotId, slots);
    if (hourA !== hourB) return hourA - hourB;

    return a.missionId - b.missionId;
  });
}

export function isFutureDeliveryDate(
  order: Pick<CourierOrder, 'deliveryDate'>,
  serverDateTehran: string
): boolean {
  const orderDate = parseGregorianYmd(order.deliveryDate || '');
  const todayDate = parseGregorianYmd(serverDateTehran || '');
  if (!orderDate || !todayDate) return false;
  const orderYmd = formatGregorianYmd(orderDate.year, orderDate.month, orderDate.day);
  const todayYmd = formatGregorianYmd(todayDate.year, todayDate.month, todayDate.day);
  return orderYmd > todayYmd;
}

export function getFutureDeliveryDateLabel(
  order: Pick<CourierOrder, 'deliveryDate' | 'deliveryDateLabel'>,
  serverDateTehran: string
): string {
  const tomorrowYmd = shiftGregorianYmd(serverDateTehran, 1);
  if (order.deliveryDate === tomorrowYmd) {
    return 'فردا';
  }
  if (order.deliveryDateLabel && order.deliveryDateLabel.trim()) {
    return toPersianDigits(order.deliveryDateLabel.trim());
  }
  if (order.deliveryDate) {
    return getJalaliWeekdayAndLabel(order.deliveryDate).shortLabel;
  }
  return 'روز آینده';
}

export function formatMissionWindowBadge(
  order: CourierOrder,
  serverDateTehran?: string
): string {
  const futurePrefix =
    serverDateTehran && isFutureDeliveryDate(order, serverDateTehran)
      ? `${getFutureDeliveryDateLabel(order, serverDateTehran)} · `
      : '';

  if (isExpressOrder(order)) {
    return `${futurePrefix}ارسال سریع · تا ۲ ساعت`;
  }
  const raw = (order.deliveryWindow || '').trim();
  const parenMatch = /\(([^)]+)\)/.exec(raw);
  if (parenMatch && parenMatch[1]) {
    const cleanRange = parenMatch[1].replace(/\s*-\s*/, ' تا ').trim();
    return `${futurePrefix}${toPersianDigits(cleanRange)}`;
  }
  if (raw) {
    return toPersianDigits(raw);
  }
  return `${futurePrefix}ارسال هماهنگ‌شده`;
}

export function formatFullAddress(order: CourierOrder): string {
  const parts = [order.address.city, order.address.addressLine]
    .map((p) => (p || '').trim())
    .filter(Boolean);
  return parts.join('، ') || 'آدرس ثبت نشده';
}

export function getTotalItemsCount(order: CourierOrder): number {
  return order.items.reduce((sum, item) => sum + Math.max(1, item.quantity || 1), 0);
}

export function isOrderReadyForCourierAction(orderStatus: string): boolean {
  return orderStatus === 'processing' || orderStatus === 'out-for-delivery';
}

export function parseApiErrorMessage(
  status: number,
  payload: unknown,
  fallback = 'خطا در برقراری ارتباط با سرور. لطفاً دوباره تلاش کنید.'
): string {
  if (payload && typeof payload === 'object' && 'message' in payload) {
    const msg = (payload as { message?: unknown }).message;
    if (typeof msg === 'string' && msg.trim().length > 0) {
      return msg.trim();
    }
  }
  if (status === 401) {
    return 'نشست کاربری منقضی شده است. لطفاً دوباره وارد شوید.';
  }
  if (status === 403) {
    return 'حساب کاربری شما مجوز دسترسی ندارد.';
  }
  if (status === 404) {
    return 'مأموریت مورد نظر یافت نشد.';
  }
  if (status === 429) {
    return 'تعداد درخواست‌های ناموفق بیش از حد مجاز است. لطفاً دقایقی صبر کنید.';
  }
  return fallback;
}
