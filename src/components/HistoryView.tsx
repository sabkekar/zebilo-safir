import React, { useEffect, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  RotateCcw,
  Package,
  X,
} from 'lucide-react';
import type { CourierOrder } from '../types/courier';
import {
  JALALI_MONTHS,
  formatFullAddress,
  formatGregorianYmd,
  formatUtcToTehranTime,
  getJalaliMonthLength,
  getJalaliWeekdayAndLabel,
  getTehranTodayYmd,
  getTotalItemsCount,
  gregorianToJalali,
  jalaliToGregorian,
  parseGregorianYmd,
  shiftGregorianYmd,
  toPersianDigits,
} from '../lib/courierLogic';
import { CourierApiError, fetchCourierOrders } from '../lib/courierApi';
import { MissionCard } from './MissionCard';

interface HistoryViewProps {
  token: string;
  initialDateTehran: string;
  onUnauthorized: () => void;
}

const WEEK_HEADERS = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];

export const HistoryView: React.FC<HistoryViewProps> = ({
  token,
  initialDateTehran,
  onUnauthorized,
}) => {
  const todayYmd = initialDateTehran || getTehranTodayYmd();
  const [selectedDate, setSelectedDate] = useState<string>(todayYmd);
  const [calendarOpen, setCalendarOpen] = useState(false);

  const parsedSelected = parseGregorianYmd(selectedDate) ?? parseGregorianYmd(todayYmd)!;
  const initialJalali = gregorianToJalali(
    parsedSelected.year,
    parsedSelected.month,
    parsedSelected.day
  );
  const [pickerYear, setPickerYear] = useState(initialJalali.year);
  const [pickerMonth, setPickerMonth] = useState(initialJalali.month);

  const [orders, setOrders] = useState<CourierOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [inspectedOrder, setInspectedOrder] = useState<CourierOrder | null>(null);

  const loadHistoryForDate = async (dateYmd: string) => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetchCourierOrders(token, {
        status: 'delivered',
        date: dateYmd,
      });
      setOrders(Array.isArray(res.orders) ? res.orders : []);
    } catch (err) {
      if (err instanceof CourierApiError) {
        if (err.isUnauthorized) {
          onUnauthorized();
          return;
        }
        setErrorMessage(err.message);
      } else {
        setErrorMessage('خطا در دریافت تاریخچه تحویل‌ها.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadHistoryForDate(selectedDate);
  }, [selectedDate, token]);

  const dateLabel = getJalaliWeekdayAndLabel(selectedDate);
  const isToday = selectedDate === todayYmd;

  const handleShiftDay = (delta: number) => {
    const next = shiftGregorianYmd(selectedDate, delta);
    if (next > todayYmd) return;
    setSelectedDate(next);
    const p = parseGregorianYmd(next);
    if (p) {
      const j = gregorianToJalali(p.year, p.month, p.day);
      setPickerYear(j.year);
      setPickerMonth(j.month);
    }
  };

  const handleChangePickerMonth = (delta: number) => {
    let m = pickerMonth + delta;
    let y = pickerYear;
    if (m < 1) {
      m = 12;
      y -= 1;
    } else if (m > 12) {
      m = 1;
      y += 1;
    }
    setPickerMonth(m);
    setPickerYear(y);
  };

  // Compute Jalali calendar month grid
  const monthDays = getJalaliMonthLength(pickerYear, pickerMonth);
  const firstGreg = jalaliToGregorian(pickerYear, pickerMonth, 1);
  const firstWeekdayUtc = new Date(
    Date.UTC(firstGreg.year, firstGreg.month - 1, firstGreg.day)
  ).getUTCDay();
  // Convert JS getUTCDay (0=Sun..6=Sat) to Saturday-start index (0=Sat..6=Fri)
  const leadingEmpty = (firstWeekdayUtc + 1) % 7;

  return (
    <div className="min-h-screen pb-24 bg-[#F6FAF7]">
      {/* Green Header */}
      <header
        className="bg-[#0F7B33] text-white rounded-b-[28px] shadow-sm"
        style={{ paddingTop: 'max(1.25rem, var(--safir-safe-top))' }}
      >
        <div className="max-w-5xl mx-auto px-4 pb-5">
          <h1 className="text-[22px] font-extrabold">تاریخچه تحویل‌ها</h1>
          <p className="mt-1 text-sm font-medium text-white/85">
            سفارش‌های تحویل‌شده به تفکیک روز
          </p>

          {/* Jalali Date Bar */}
          <div className="mt-4 flex items-center justify-between gap-2 bg-black/15 rounded-[16px] p-1.5">
            <button
              type="button"
              onClick={() => handleShiftDay(-1)}
              aria-label="روز قبل"
              className="w-[44px] h-[44px] rounded-[12px] bg-white/10 hover:bg-white/20 flex items-center justify-center transition"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => setCalendarOpen((prev) => !prev)}
              className="flex-1 min-h-[44px] px-3 rounded-[12px] hover:bg-white/10 flex items-center justify-center gap-2 text-sm font-bold transition"
            >
              <Calendar className="w-4 h-4 shrink-0" />
              <span>{dateLabel.fullLabel}</span>
              {isToday && (
                <span className="text-[11px] font-semibold text-white/80">
                  (امروز)
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleShiftDay(1)}
              disabled={isToday}
              aria-label="روز بعد"
              className="w-[44px] h-[44px] rounded-[12px] bg-white/10 hover:bg-white/20 disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center transition"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 pt-4 space-y-4">
        {/* Expandable Jalali Calendar Picker */}
        {calendarOpen && (
          <div className="bg-white rounded-[18px] border border-[#D4E6D9] p-4 max-w-md mx-auto">
            <div className="flex items-center justify-between mb-3">
              <button
                type="button"
                onClick={() => handleChangePickerMonth(-1)}
                aria-label="ماه قبل"
                className="w-[40px] h-[40px] rounded-xl bg-[#EFF7F1] text-[#0F7B33] flex items-center justify-center"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <div className="text-sm font-extrabold text-[#14261A] tabular-nums">
                {JALALI_MONTHS[pickerMonth - 1]} {toPersianDigits(pickerYear)}
              </div>
              <button
                type="button"
                onClick={() => handleChangePickerMonth(1)}
                aria-label="ماه بعد"
                className="w-[40px] h-[40px] rounded-xl bg-[#EFF7F1] text-[#0F7B33] flex items-center justify-center"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold text-[#55665A] mb-2">
              {WEEK_HEADERS.map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: leadingEmpty }).map((_, idx) => (
                <div key={`empty-${idx}`} />
              ))}
              {Array.from({ length: monthDays }).map((_, idx) => {
                const jDay = idx + 1;
                const g = jalaliToGregorian(pickerYear, pickerMonth, jDay);
                const cellYmd = formatGregorianYmd(g.year, g.month, g.day);
                const isSelected = cellYmd === selectedDate;
                const isFuture = cellYmd > todayYmd;

                return (
                  <button
                    key={jDay}
                    type="button"
                    disabled={isFuture}
                    onClick={() => {
                      setSelectedDate(cellYmd);
                      setCalendarOpen(false);
                    }}
                    className={`h-[40px] rounded-[10px] text-xs font-bold tabular-nums transition ${
                      isSelected
                        ? 'bg-[#0F7B33] text-white'
                        : isFuture
                          ? 'text-[#55665A]/30 cursor-not-allowed'
                          : 'hover:bg-[#EFF7F1] text-[#14261A]'
                    }`}
                  >
                    {toPersianDigits(jDay)}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 pt-3 border-t border-[#EFF7F1] flex justify-between items-center">
              <button
                type="button"
                onClick={() => {
                  setSelectedDate(todayYmd);
                  const p = parseGregorianYmd(todayYmd)!;
                  const j = gregorianToJalali(p.year, p.month, p.day);
                  setPickerYear(j.year);
                  setPickerMonth(j.month);
                  setCalendarOpen(false);
                }}
                className="px-3 py-2 rounded-[10px] bg-[#EFF7F1] text-[#0F7B33] text-xs font-bold"
              >
                برو به امروز
              </button>
              <button
                type="button"
                onClick={() => setCalendarOpen(false)}
                className="px-3 py-2 text-xs font-bold text-[#55665A]"
              >
                بستن
              </button>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-[#14261A]">
            تحویل‌های ثبت‌شده
          </h2>
          {!loading && (
            <span className="text-xs font-semibold text-[#55665A] tabular-nums">
              {toPersianDigits(orders.length)} سفارش
            </span>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="bg-white rounded-[18px] border border-[#D4E6D9] p-4 animate-pulse space-y-3"
              >
                <div className="h-5 w-28 bg-[#EFF7F1] rounded-md" />
                <div className="h-5 w-40 bg-[#EFF7F1] rounded-md" />
                <div className="h-4 w-full bg-[#EFF7F1] rounded-md" />
              </div>
            ))}
          </div>
        ) : errorMessage ? (
          <div className="bg-white rounded-[18px] border border-[#D4E6D9] p-6 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-red-50 flex items-center justify-center text-red-600">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <p className="text-sm font-medium text-[#55665A]">{errorMessage}</p>
            <button
              type="button"
              onClick={() => void loadHistoryForDate(selectedDate)}
              className="inline-flex items-center gap-2 h-[44px] px-5 rounded-[14px] bg-[#0F7B33] text-white text-sm font-bold"
            >
              <RotateCcw className="w-4 h-4" />
              <span>تلاش دوباره</span>
            </button>
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-white rounded-[18px] border border-[#D4E6D9] p-8 text-center space-y-2.5">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#EFF7F1] flex items-center justify-center text-[#0F7B33]">
              <Package className="w-7 h-7" />
            </div>
            <h3 className="text-base font-extrabold text-[#14261A]">
              در این تاریخ تحویلی ثبت نشده است
            </h3>
            <p className="text-xs text-[#55665A]">
              می‌توانید روزهای دیگر را از تقویم بالا انتخاب کنید.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {orders.map((order) => (
              <MissionCard
                key={order.orderId}
                order={order}
                deliveredTimeLabel={
                  formatUtcToTehranTime(order.deliveredAt) || 'ثبت‌شده'
                }
                onSelect={(selected) => setInspectedOrder(selected)}
              />
            ))}
          </div>
        )}
      </main>

      {/* Read-only summary modal for a delivered order */}
      {inspectedOrder && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={() => setInspectedOrder(null)}
        >
          <div
            className="w-full md:max-w-md bg-white rounded-t-[24px] md:rounded-[20px] p-5 space-y-4 max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#14261A] tabular-nums">
                سفارش #{toPersianDigits(inspectedOrder.orderNumber)}
              </h3>
              <button
                type="button"
                onClick={() => setInspectedOrder(null)}
                aria-label="بستن"
                className="w-[40px] h-[40px] rounded-xl bg-[#EFF7F1] text-[#14261A] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-1 text-sm">
              <div className="font-bold text-[#14261A]">
                {inspectedOrder.customerName}
              </div>
              <div className="text-[#55665A]">
                {formatFullAddress(inspectedOrder)}
              </div>
              {inspectedOrder.deliveredAt && (
                <div className="text-xs font-bold text-[#0F7B33] pt-1 tabular-nums">
                  زمان تحویل: ساعت {formatUtcToTehranTime(inspectedOrder.deliveredAt)}
                </div>
              )}
            </div>

            <div className="rounded-[16px] border border-[#D4E6D9] p-3.5">
              <div className="text-xs font-extrabold text-[#55665A] mb-2">
                اقلام ({toPersianDigits(getTotalItemsCount(inspectedOrder))})
              </div>
              <ul className="divide-y divide-[#EFF7F1] text-sm">
                {inspectedOrder.items.map((item, idx) => (
                  <li
                    key={`${item.productId}-${idx}`}
                    className="py-2 flex items-center justify-between gap-2"
                  >
                    <span className="font-medium text-[#14261A]">{item.name}</span>
                    <span className="font-bold text-[#55665A] tabular-nums" dir="ltr">
                      {toPersianDigits(item.quantity)}×
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
