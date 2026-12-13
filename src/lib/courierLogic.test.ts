import { describe, expect, it } from 'vitest';
import {
  formatMissionWindowBadge,
  formatUtcToTehranTime,
  getFutureDeliveryDateLabel,
  getJalaliMonthLength,
  getJalaliWeekdayAndLabel,
  gregorianToJalali,
  isFutureDeliveryDate,
  jalaliToGregorian,
  normalizeDigitsOnly,
  parseApiErrorMessage,
  shiftGregorianYmd,
  sortMissions,
  toEnglishDigits,
  toPersianDigits,
} from './courierLogic';
import type { CourierOrder, DeliverySlotConfig } from '../types/courier';

function makeOrder(overrides: Partial<CourierOrder>): CourierOrder {
  return {
    missionId: 1,
    orderId: 100,
    orderNumber: '100',
    missionStatus: 'assigned',
    orderStatus: 'processing',
    deliveryDate: '2026-12-13',
    deliveryDateJalali: '1405/09/22',
    deliveryDateLabel: '۲۲ آذر ۱۴۰۵',
    deliveryWindow: 'امروز · ۲۲ آذر ۱۴۰۵ (۱۸:۰۰ - ۲۰:۰۰)',
    slotId: 'today-eve',
    shippingMethod: 'standard',
    customerName: 'مشتری نمونه',
    customerPhone: '09120000000',
    customerNote: '',
    address: {
      city: 'رامسر',
      addressLine: 'خیابان امام',
      postalCode: '',
      lat: 36.9,
      lng: 50.66,
      mapUrl: '',
      neshanUrl: '',
    },
    paymentMethod: 'online',
    paymentMethodTitle: 'پرداخت آنلاین',
    isCod: false,
    orderTotal: 250000,
    amountToCollect: 0,
    collectedAmount: 0,
    paymentCollectedMethod: '',
    startedAt: null,
    deliveredAt: null,
    createdAt: '2026-12-13 10:00:00',
    items: [],
    ...overrides,
  };
}

describe('Digit conversions', () => {
  it('converts Persian and Arabic digits to English', () => {
    expect(toEnglishDigits('۰۹۱۲۳۴۵۶۷۸۹')).toBe('09123456789');
    expect(toEnglishDigits('٠١٢٣٤٥٦٧٨٩')).toBe('0123456789');
    expect(normalizeDigitsOnly('کد: ۱٢3۴')).toBe('1234');
  });

  it('converts English digits to Persian', () => {
    expect(toPersianDigits('1248')).toBe('۱۲۴۸');
    expect(toPersianDigits(42)).toBe('۴۲');
  });
});

describe('Jalali & Tehran date/time conversions', () => {
  it('converts Gregorian 2026-12-13 to Jalali 1405/09/22 (Sunday)', () => {
    const j = gregorianToJalali(2026, 12, 13);
    expect(j).toEqual({ year: 1405, month: 9, day: 22 });

    const g = jalaliToGregorian(1405, 9, 22);
    expect(g).toEqual({ year: 2026, month: 12, day: 13 });

    const label = getJalaliWeekdayAndLabel('2026-12-13');
    expect(label.weekdayName).toBe('یکشنبه');
    expect(label.shortLabel).toBe('یکشنبه ۲۲ آذر');
  });

  it('computes Jalali leap years and month lengths accurately', () => {
    expect(getJalaliMonthLength(1405, 1)).toBe(31);
    expect(getJalaliMonthLength(1405, 9)).toBe(30);
    expect(getJalaliMonthLength(1403, 12)).toBe(30);
    expect(getJalaliMonthLength(1404, 12)).toBe(29);
  });

  it('shifts Gregorian YYYY-MM-DD across day boundaries', () => {
    expect(shiftGregorianYmd('2026-12-13', -1)).toBe('2026-12-12');
    expect(shiftGregorianYmd('2026-12-13', 1)).toBe('2026-12-14');
  });

  it('converts MySQL UTC timestamp to Asia/Tehran (+03:30) HH:MM', () => {
    expect(formatUtcToTehranTime('2026-12-13 14:30:00')).toBe('۱۸:۰۰');
    expect(formatUtcToTehranTime(null)).toBe('');
  });
});

describe('Mission sorting & window formatting', () => {
  const slots: DeliverySlotConfig[] = [
    { id: 'express-2h', startHour: 0 },
    { id: 'today-morn', startHour: 9 },
    { id: 'today-eve', startHour: 18 },
    { id: 'today-night', startHour: 20 },
  ];

  it('sorts on_the_way first, then express, then deliveryDate and startHour', () => {
    const nightOrder = makeOrder({
      orderId: 1,
      missionId: 1,
      missionStatus: 'assigned',
      shippingMethod: 'standard',
      slotId: 'today-night',
      deliveryDate: '2026-12-13',
    });
    const expressOrder = makeOrder({
      orderId: 2,
      missionId: 2,
      missionStatus: 'assigned',
      shippingMethod: 'express',
      slotId: 'express-2h',
      deliveryDate: '2026-12-13',
    });
    const eveOrder = makeOrder({
      orderId: 3,
      missionId: 3,
      missionStatus: 'assigned',
      shippingMethod: 'standard',
      slotId: 'today-eve',
      deliveryDate: '2026-12-13',
    });
    const onWayOrder = makeOrder({
      orderId: 4,
      missionId: 4,
      missionStatus: 'on_the_way',
      shippingMethod: 'standard',
      slotId: 'today-night',
      deliveryDate: '2026-12-14',
    });

    const sorted = sortMissions(
      [nightOrder, eveOrder, expressOrder, onWayOrder],
      slots
    );
    expect(sorted.map((o) => o.orderId)).toEqual([4, 2, 3, 1]);
  });

  it('formats express and standard delivery windows cleanly', () => {
    expect(
      formatMissionWindowBadge(makeOrder({ shippingMethod: 'express', slotId: 'express-2h' }))
    ).toBe('ارسال سریع · تا ۲ ساعت');

    expect(
      formatMissionWindowBadge(
        makeOrder({
          shippingMethod: 'standard',
          deliveryWindow: 'امروز · ۲۲ آذر ۱۴۰۵ (۱۸:۰۰ - ۲۰:۰۰)',
        })
      )
    ).toBe('۱۸:۰۰ تا ۲۰:۰۰');

    expect(
      formatMissionWindowBadge(
        makeOrder({
          deliveryDate: '2026-12-14',
          shippingMethod: 'standard',
          deliveryWindow: 'فردا · ۲۳ آذر ۱۴۰۵ (۱۰:۰۰ - ۱۲:۰۰)',
        }),
        '2026-12-13'
      )
    ).toBe('فردا · ۱۰:۰۰ تا ۱۲:۰۰');
  });

  it('detects future delivery dates accurately against Tehran server date', () => {
    expect(
      isFutureDeliveryDate({ deliveryDate: '2026-12-14' }, '2026-12-13')
    ).toBe(true);
    expect(
      isFutureDeliveryDate({ deliveryDate: '2026-12-13' }, '2026-12-13')
    ).toBe(false);
    expect(
      isFutureDeliveryDate({ deliveryDate: '2026-12-12' }, '2026-12-13')
    ).toBe(false);
    expect(isFutureDeliveryDate({ deliveryDate: '' }, '2026-12-13')).toBe(false);

    expect(
      getFutureDeliveryDateLabel(
        { deliveryDate: '2026-12-14', deliveryDateLabel: '۲۳ آذر ۱۴۰۵' },
        '2026-12-13'
      )
    ).toBe('فردا');
    expect(
      getFutureDeliveryDateLabel(
        { deliveryDate: '2026-12-15', deliveryDateLabel: '۲۴ آذر ۱۴۰۵' },
        '2026-12-13'
      )
    ).toBe('۲۴ آذر ۱۴۰۵');
  });
});

describe('API error message handling', () => {
  it('prefers server Persian message when present', () => {
    expect(
      parseApiErrorMessage(422, { ok: false, message: 'کد تحویل ۴ رقمی مطابقت ندارد.' })
    ).toBe('کد تحویل ۴ رقمی مطابقت ندارد.');
  });

  it('returns clear Persian fallback messages for 401/403/404/429', () => {
    expect(parseApiErrorMessage(401, null)).toContain('منقضی');
    expect(parseApiErrorMessage(403, {})).toContain('مجوز');
    expect(parseApiErrorMessage(429, null)).toContain('بیش از حد');
  });
});
