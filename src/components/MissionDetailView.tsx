import React, { useState } from 'react';
import {
  ChevronRight,
  Navigation,
  Phone,
  Snowflake,
  AlertCircle,
  ExternalLink,
  Loader2,
  MapPinOff,
  Check,
  CalendarClock,
} from 'lucide-react';
import type { CourierOrder } from '../types/courier';
import {
  formatFullAddress,
  formatMissionWindowBadge,
  getFutureDeliveryDateLabel,
  getTotalItemsCount,
  isColdChainOrder,
  isExpressOrder,
  isFutureDeliveryDate,
  isOrderReadyForCourierAction,
  toPersianDigits,
} from '../lib/courierLogic';
import { LeafletOrderMap } from './LeafletOrderMap';

interface MissionDetailViewProps {
  order: CourierOrder;
  serverDateTehran: string;
  isPendingSync: boolean;
  departLoading: boolean;
  actionError: string | null;
  onBack: () => void;
  onDepart: (order: CourierOrder) => void;
  onOpenDeliveryCode: (order: CourierOrder) => void;
}

export const MissionDetailView: React.FC<MissionDetailViewProps> = ({
  order,
  serverDateTehran,
  isPendingSync,
  departLoading,
  actionError,
  onBack,
  onDepart,
  onOpenDeliveryCode,
}) => {
  const [showNavOptions, setShowNavOptions] = useState(false);

  const hasCoords =
    typeof order.address.lat === 'number' &&
    typeof order.address.lng === 'number' &&
    Number.isFinite(order.address.lat) &&
    Number.isFinite(order.address.lng);

  const express = isExpressOrder(order);
  const coldChain = isColdChainOrder(order);
  const isFutureDate = isFutureDeliveryDate(order, serverDateTehran);
  const futureDateLabel = getFutureDeliveryDateLabel(order, serverDateTehran);
  const windowLabel = formatMissionWindowBadge(order, serverDateTehran);
  const totalItems = getTotalItemsCount(order);
  const fullAddress = formatFullAddress(order);
  const readyForAction = isOrderReadyForCourierAction(order.orderStatus);

  const canDepart =
    !isFutureDate &&
    readyForAction &&
    order.orderStatus === 'processing' &&
    order.missionStatus === 'assigned' &&
    !isPendingSync;

  const canDeliver =
    !isFutureDate &&
    readyForAction &&
    order.missionStatus === 'on_the_way' &&
    !order.isCod &&
    !isPendingSync;

  const geoUri = hasCoords
    ? `geo:${order.address.lat},${order.address.lng}?q=${order.address.lat},${order.address.lng}`
    : '';

  const fallbackNeshanUrl =
    order.address.neshanUrl ||
    (hasCoords
      ? `https://neshan.org/maps/places/${order.address.lat},${order.address.lng}`
      : '');

  const fallbackGoogleUrl =
    order.address.mapUrl ||
    (hasCoords
      ? `https://maps.google.com/?q=${order.address.lat},${order.address.lng}`
      : '');

  const handleOpenNavigation = () => {
    if (!hasCoords) return;
    setShowNavOptions(true);
    // Try Android/OS geo: intent directly so user gets app chooser (Neshan, Balad, Google Maps)
    try {
      window.location.href = geoUri;
    } catch {
      // Fallback links stay visible below
    }
  };

  return (
    <div className="min-h-screen bg-[#F6FAF7] pb-28 md:pb-12">
      <div className="max-w-5xl mx-auto md:px-4 md:pt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 lg:gap-6 items-start">
          {/* Map Panel */}
          <div className="lg:col-span-5 lg:sticky lg:top-6">
            <div className="relative h-[250px] lg:h-[380px] w-full bg-[#EFF7F1] lg:rounded-[20px] overflow-hidden border-b lg:border border-[#D4E6D9]">
              {hasCoords ? (
                <LeafletOrderMap
                  lat={order.address.lat!}
                  lng={order.address.lng!}
                  customerLabel={order.customerName}
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center px-6 text-center gap-2.5">
                  <div className="w-12 h-12 rounded-2xl bg-white border border-[#D4E6D9] flex items-center justify-center text-[#0F7B33]">
                    <MapPinOff className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-bold text-[#14261A]">
                    لوکیشن ثبت نشده؛ با مشتری تماس بگیرید
                  </p>
                </div>
              )}

              {/* Back Button */}
              <button
                type="button"
                onClick={onBack}
                aria-label="بازگشت به فهرست"
                className="absolute top-3 right-3 z-10 w-[44px] h-[44px] rounded-[14px] bg-white shadow-md border border-[#D4E6D9] flex items-center justify-center text-[#0F7B33] hover:bg-[#EFF7F1] active:scale-95 transition"
                style={{ top: 'max(0.75rem, var(--safir-safe-top))' }}
              >
                <ChevronRight className="w-6 h-6" />
              </button>

              {/* Floating Navigation Button */}
              {hasCoords && (
                <button
                  type="button"
                  onClick={handleOpenNavigation}
                  className="absolute bottom-3 right-3 z-10 h-[44px] px-4 rounded-[14px] bg-[#14261A] hover:bg-black text-white text-xs font-bold flex items-center gap-2 shadow-lg active:scale-95 transition"
                >
                  <Navigation className="w-4 h-4" />
                  <span>مسیریابی (نشان، بلد، گوگل‌مپ)</span>
                </button>
              )}
            </div>

            {/* Direct Fallback Links (Neshan & Google Maps) */}
            {hasCoords && showNavOptions && (
              <div className="mx-4 lg:mx-0 mt-3 p-3 rounded-[16px] bg-white border border-[#D4E6D9] flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-semibold text-[#55665A]">
                  اگر نقشه باز نشد:
                </span>
                <div className="flex items-center gap-2">
                  {fallbackNeshanUrl && (
                    <a
                      href={fallbackNeshanUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-[12px] bg-[#EFF7F1] text-[#0F7B33] text-xs font-bold"
                    >
                      <span>نشان</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  {fallbackGoogleUrl && (
                    <a
                      href={fallbackGoogleUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-[12px] bg-[#EFF7F1] text-[#0F7B33] text-xs font-bold"
                    >
                      <span>گوگل‌مپ</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Order Info & Items */}
          <div className="lg:col-span-7 px-4 lg:px-0 pt-4 lg:pt-0 space-y-4">
            {/* Badges & Order Number */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`inline-flex items-center px-3 py-1 rounded-[10px] text-xs font-bold ${
                    express
                      ? 'bg-[#FFF3D6] text-[#7A4B00]'
                      : 'bg-[#EFF7F1] text-[#0F7B33]'
                  }`}
                >
                  {windowLabel}
                </span>
                {coldChain && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[10px] text-xs font-bold bg-[#E6F1FC] text-[#14528F]">
                    <Snowflake className="w-3.5 h-3.5" />
                    <span>یخچالی</span>
                  </span>
                )}
              </div>

              <span className="text-sm font-bold text-[#55665A] tabular-nums">
                سفارش #{toPersianDigits(order.orderNumber)}
              </span>
            </div>

            {/* Customer Contact & Address */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <h1 className="text-xl font-extrabold text-[#14261A]">
                  {order.customerName}
                </h1>
                <p className="mt-1 text-sm text-[#55665A] leading-relaxed">
                  {fullAddress}
                </p>
                {order.address.postalCode && (
                  <p className="mt-1 text-xs font-medium text-[#55665A] tabular-nums">
                    کد پستی: {toPersianDigits(order.address.postalCode)}
                  </p>
                )}
              </div>

              {order.customerPhone && (
                <a
                  href={`tel:${order.customerPhone}`}
                  aria-label={`تماس با ${order.customerName}`}
                  className="w-[48px] h-[48px] rounded-[16px] bg-[#0F7B33] hover:bg-[#0A5F26] active:scale-95 text-white flex items-center justify-center shrink-0 shadow-sm transition"
                >
                  <Phone className="w-5 h-5" />
                </a>
              )}
            </div>

            {/* Customer Note Box (Only if non-empty) */}
            {order.customerNote.trim() !== '' && (
              <div className="p-3.5 rounded-[16px] bg-[#FFF9EA] border border-[#F0DDA8] text-[#5C3D00] text-sm leading-relaxed">
                <span className="font-extrabold">یادداشت مشتری: </span>
                <span className="font-medium">{order.customerNote}</span>
              </div>
            )}

            {/* Status Warnings */}
            {isFutureDate && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-[16px] bg-[#FFF9EA] border border-[#F0DDA8] text-[#5C3D00] text-sm font-bold leading-relaxed">
                <CalendarClock className="w-5 h-5 shrink-0 mt-0.5 text-[#7A4B00]" />
                <span>
                  این سفارش برای تحویل در تاریخ {futureDateLabel} ثبت شده و امروز امکان شروع حرکت یا تحویل آن وجود ندارد.
                </span>
              </div>
            )}

            {!readyForAction && order.missionStatus !== 'delivered' && (
              <div className="flex items-center gap-2.5 p-3.5 rounded-[16px] bg-amber-50 border border-amber-200 text-amber-900 text-sm font-bold">
                <AlertCircle className="w-5 h-5 shrink-0 text-amber-700" />
                <span>این سفارش هنوز آماده‌ی ارسال نیست</span>
              </div>
            )}

            {order.isCod && (
              <div className="flex items-center gap-2.5 p-3.5 rounded-[16px] bg-[#FFF3D6] border border-[#F0DDA8] text-[#7A4B00] text-sm font-bold">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span>پرداخت درب منزل؛ با مدیر هماهنگ کنید</span>
              </div>
            )}

            {isPendingSync && (
              <div className="flex items-center gap-2.5 p-3.5 rounded-[16px] bg-[#EFF7F1] border border-[#D4E6D9] text-[#0F7B33] text-sm font-bold">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span>کد تحویل ثبت شده و در صف ارسال به سرور است.</span>
              </div>
            )}

            {actionError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 rounded-[16px] bg-red-50 border border-red-200 text-red-800 text-sm font-medium"
              >
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-600" />
                <span>{actionError}</span>
              </div>
            )}

            {/* Order Items Card */}
            <div className="bg-white rounded-[18px] border border-[#D4E6D9] p-4">
              <h2 className="text-sm font-extrabold text-[#14261A] pb-3 border-b border-[#EFF7F1]">
                اقلام سفارش ({toPersianDigits(totalItems)})
              </h2>

              <ul className="divide-y divide-[#EFF7F1]">
                {order.items.map((item, idx) => (
                  <li
                    key={`${item.productId}-${idx}`}
                    className="py-3 flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="font-semibold text-[#14261A] leading-snug">
                      {item.name}
                    </span>
                    <span className="font-bold text-[#55665A] tabular-nums whitespace-nowrap" dir="ltr">
                      {toPersianDigits(item.quantity)}×
                    </span>
                  </li>
                ))}
              </ul>

              <div className="pt-3 mt-1 border-t border-[#D4E6D9] flex items-center justify-between gap-2 text-xs font-bold">
                {order.isCod ? (
                  <>
                    <span className="text-[#7A4B00]">پرداخت درب منزل</span>
                    <span className="text-[#7A4B00]">با مدیر هماهنگ کنید</span>
                  </>
                ) : (
                  <>
                    <span className="text-[#55665A]">پرداخت آنلاین انجام شده</span>
                    <span className="text-[#0F7B33]">چیزی دریافت نکنید</span>
                  </>
                )}
              </div>
            </div>

            {/* Desktop Action Bar (Inline) */}
            <div className="hidden md:grid grid-cols-2 gap-3 pt-2">
              {order.missionStatus === 'assigned' ? (
                <>
                  <button
                    type="button"
                    disabled={!canDepart || departLoading}
                    onClick={() => onDepart(order)}
                    className="h-[56px] rounded-[16px] bg-[#0F7B33] hover:bg-[#0A5F26] disabled:opacity-45 disabled:cursor-not-allowed text-white text-base font-bold flex items-center justify-center gap-2 transition"
                  >
                    {departLoading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>در حال ثبت...</span>
                      </>
                    ) : (
                      <span>حرکت کردم</span>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled
                    className="h-[56px] rounded-[16px] border-2 border-[#D4E6D9] bg-white text-[#55665A] opacity-50 cursor-not-allowed text-base font-bold"
                  >
                    تحویل دادم
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled
                    className="h-[56px] rounded-[16px] border-2 border-[#0F7B33]/30 bg-[#EFF7F1] text-[#0F7B33] text-base font-bold flex items-center justify-center gap-2 cursor-default"
                  >
                    <Check className="w-5 h-5" />
                    <span>حرکت کردم</span>
                  </button>
                  <button
                    type="button"
                    disabled={!canDeliver}
                    onClick={() => onOpenDeliveryCode(order)}
                    className="h-[56px] rounded-[16px] bg-[#0F7B33] hover:bg-[#0A5F26] disabled:opacity-45 disabled:cursor-not-allowed text-white text-base font-bold transition"
                  >
                    تحویل دادم
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Sticky Bottom Action Bar */}
      <div
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#D4E6D9] px-4 pt-3 pb-4"
        style={{ paddingBottom: 'max(1rem, var(--safir-safe-bottom))' }}
      >
        <div className="grid grid-cols-2 gap-3">
          {order.missionStatus === 'assigned' ? (
            <>
              <button
                type="button"
                disabled={!canDepart || departLoading}
                onClick={() => onDepart(order)}
                className="h-[56px] rounded-[16px] bg-[#0F7B33] hover:bg-[#0A5F26] active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed text-white text-base font-bold flex items-center justify-center gap-2 transition"
              >
                {departLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>در حال ثبت...</span>
                  </>
                ) : (
                  <span>حرکت کردم</span>
                )}
              </button>
              <button
                type="button"
                disabled
                className="h-[56px] rounded-[16px] border-2 border-[#D4E6D9] bg-white text-[#55665A] opacity-50 cursor-not-allowed text-base font-bold"
              >
                تحویل دادم
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled
                className="h-[56px] rounded-[16px] border-2 border-[#0F7B33]/35 bg-[#EFF7F1] text-[#0F7B33] text-base font-bold flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>حرکت کردم</span>
              </button>
              <button
                type="button"
                disabled={!canDeliver}
                onClick={() => onOpenDeliveryCode(order)}
                className="h-[56px] rounded-[16px] bg-[#0F7B33] hover:bg-[#0A5F26] active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed text-white text-base font-bold transition"
              >
                تحویل دادم
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
