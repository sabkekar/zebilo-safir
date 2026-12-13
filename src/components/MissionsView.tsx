import React, { useRef, useState } from 'react';
import { RefreshCw, WifiOff, AlertTriangle, PackageCheck, RotateCcw, X } from 'lucide-react';
import type {
  CourierOrder,
  CourierProfile,
  QueuedDeliverySubmission,
  RejectedQueueNotice,
} from '../types/courier';
import {
  getJalaliWeekdayAndLabel,
  isFutureDeliveryDate,
  toPersianDigits,
} from '../lib/courierLogic';
import { MissionCard } from './MissionCard';

interface MissionsViewProps {
  courier: CourierProfile;
  orders: CourierOrder[];
  todayDeliveredCount: number;
  serverDateTehran: string;
  loading: boolean;
  refreshing: boolean;
  isOffline: boolean;
  errorMessage: string | null;
  offlineQueue: QueuedDeliverySubmission[];
  rejectedNotices: RejectedQueueNotice[];
  onRefresh: () => Promise<void> | void;
  onSelectOrder: (order: CourierOrder) => void;
  onDismissRejectedNotice: (orderId: number) => void;
}

export const MissionsView: React.FC<MissionsViewProps> = ({
  courier,
  orders,
  todayDeliveredCount,
  serverDateTehran,
  loading,
  refreshing,
  isOffline,
  errorMessage,
  offlineQueue,
  rejectedNotices,
  onRefresh,
  onSelectOrder,
  onDismissRejectedNotice,
}) => {
  const [pullOffset, setPullOffset] = useState(0);
  const touchStartYRef = useRef<number | null>(null);

  const dateInfo = getJalaliWeekdayAndLabel(serverDateTehran);
  const assignedCount = orders.filter((o) => o.missionStatus === 'assigned').length;
  const onTheWayCount = orders.filter((o) => o.missionStatus === 'on_the_way').length;
  const pendingOrderIds = new Set(offlineQueue.map((q) => q.orderId));

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (window.scrollY <= 4 && e.touches.length === 1) {
      touchStartYRef.current = e.touches[0].clientY;
    } else {
      touchStartYRef.current = null;
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartYRef.current === null) return;
    const delta = e.touches[0].clientY - touchStartYRef.current;
    if (delta > 0 && window.scrollY <= 4) {
      setPullOffset(Math.min(72, delta * 0.45));
    } else {
      setPullOffset(0);
    }
  };

  const handleTouchEnd = () => {
    if (pullOffset >= 48 && !refreshing) {
      void onRefresh();
    }
    touchStartYRef.current = null;
    setPullOffset(0);
  };

  return (
    <div
      className="min-h-screen pb-24 bg-[#F6FAF7]"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Green Header */}
      <header
        className="bg-[#0F7B33] text-white rounded-b-[28px] shadow-sm"
        style={{ paddingTop: 'max(1.25rem, var(--safir-safe-top))' }}
      >
        <div className="max-w-5xl mx-auto px-4 pb-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="text-[22px] font-extrabold tracking-tight">
                سفیر زبیلو
              </h1>
              <p className="mt-0.5 text-sm font-medium text-white/85">
                سلام {courier.name || courier.username} · {dateInfo.shortLabel}
              </p>
            </div>

            <button
              type="button"
              onClick={() => void onRefresh()}
              disabled={refreshing}
              aria-label="بروزرسانی مأموریت‌ها"
              className="w-[46px] h-[46px] rounded-[14px] bg-white/15 hover:bg-white/25 active:scale-95 flex items-center justify-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <RefreshCw
                className={`w-5 h-5 text-white ${refreshing ? 'animate-spin' : ''}`}
              />
            </button>
          </div>

          {/* 3 Stat Counters */}
          <div className="mt-5 grid grid-cols-3 gap-2.5">
            <div className="rounded-[16px] bg-black/15 px-3 py-3 text-center">
              <div className="text-[24px] font-extrabold tabular-nums leading-none">
                {toPersianDigits(assignedCount)}
              </div>
              <div className="mt-1.5 text-[11px] font-semibold text-white/90">
                در انتظار حرکت
              </div>
            </div>

            <div className="rounded-[16px] bg-black/15 px-3 py-3 text-center">
              <div className="text-[24px] font-extrabold tabular-nums leading-none">
                {toPersianDigits(onTheWayCount)}
              </div>
              <div className="mt-1.5 text-[11px] font-semibold text-white/90">
                در مسیر
              </div>
            </div>

            <div className="rounded-[16px] bg-black/15 px-3 py-3 text-center">
              <div className="text-[24px] font-extrabold tabular-nums leading-none">
                {toPersianDigits(todayDeliveredCount)}
              </div>
              <div className="mt-1.5 text-[11px] font-semibold text-white/90">
                تحویل‌شده
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Pull-to-refresh indicator */}
      {pullOffset > 10 && (
        <div
          className="flex items-center justify-center text-xs font-bold text-[#0F7B33] py-2 transition-transform"
          style={{ transform: `translateY(${Math.min(16, pullOffset / 4)}px)` }}
        >
          {pullOffset >= 48 ? 'رها کنید تا بروزرسانی شود' : 'برای بروزرسانی به پایین بکشید'}
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 pt-5 space-y-4">
        {/* Offline Status Notice */}
        {isOffline && (
          <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-[16px] bg-[#FFF9EA] border border-[#F0DDA8] text-[#5C3D00]">
            <div className="flex items-center gap-2.5 text-sm font-bold">
              <WifiOff className="w-4 h-4 shrink-0" />
              <span>حالت آفلاین · آخرین فهرست ذخیره‌شده نمایش داده می‌شود</span>
            </div>
            <span className="px-2.5 py-0.5 rounded-[8px] bg-[#FFF3D6] text-[#7A4B00] text-xs font-extrabold whitespace-nowrap">
              آفلاین
            </span>
          </div>
        )}

        {/* Queued Submissions Banner */}
        {offlineQueue.length > 0 && (
          <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-[16px] bg-[#EFF7F1] border border-[#D4E6D9] text-[#14261A]">
            <p className="text-xs font-bold leading-relaxed">
              {toPersianDigits(offlineQueue.length)} تحویل ثبت‌شده در انتظار ارسال به سرور است و پس از اتصال خودکار ارسال می‌شود.
            </p>
            {!isOffline && (
              <button
                type="button"
                onClick={() => void onRefresh()}
                className="px-3 py-2 min-h-[40px] rounded-[12px] bg-[#0F7B33] text-white text-xs font-bold whitespace-nowrap"
              >
                ارسال اکنون
              </button>
            )}
          </div>
        )}

        {/* Rejected Offline Submissions Alert */}
        {rejectedNotices.map((notice) => (
          <div
            key={notice.orderId}
            role="alert"
            className="flex items-start justify-between gap-3 p-4 rounded-[16px] bg-red-50 border border-red-200 text-red-900"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div className="text-sm leading-relaxed">
                <div className="font-extrabold">
                  ثبت تحویل سفارش #{toPersianDigits(notice.orderNumber)} توسط سرور رد شد
                </div>
                <div className="mt-0.5 text-xs font-medium text-red-800">
                  {notice.message}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onDismissRejectedNotice(notice.orderId)}
              aria-label="بستن هشدار"
              className="w-[40px] h-[40px] rounded-xl flex items-center justify-center text-red-700 hover:bg-red-100 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}

        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-[#14261A]">
            به ترتیب بازه‌ی تحویل
          </h2>
          {orders.length > 0 && (
            <span className="text-xs font-semibold text-[#55665A] tabular-nums">
              {toPersianDigits(orders.length)} مأموریت فعال
            </span>
          )}
        </div>

        {/* Loading State */}
        {loading && orders.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="bg-white rounded-[18px] border border-[#D4E6D9] p-4 animate-pulse space-y-3"
              >
                <div className="flex justify-between">
                  <div className="h-6 w-28 bg-[#EFF7F1] rounded-[10px]" />
                  <div className="h-5 w-20 bg-[#EFF7F1] rounded-md" />
                </div>
                <div className="h-5 w-40 bg-[#EFF7F1] rounded-md" />
                <div className="h-4 w-full bg-[#EFF7F1] rounded-md" />
                <div className="h-4 w-28 bg-[#EFF7F1] rounded-md" />
              </div>
            ))}
          </div>
        ) : errorMessage && orders.length === 0 ? (
          /* Error State */
          <div className="bg-white rounded-[18px] border border-[#D4E6D9] p-6 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-red-50 flex items-center justify-center text-red-600">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#14261A]">
                دریافت مأموریت‌ها ناموفق بود
              </h3>
              <p className="mt-1.5 text-sm text-[#55665A] leading-relaxed">
                {errorMessage}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void onRefresh()}
              className="inline-flex items-center justify-center gap-2 h-[48px] px-6 rounded-[16px] bg-[#0F7B33] hover:bg-[#0A5F26] text-white text-sm font-bold transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>تلاش دوباره</span>
            </button>
          </div>
        ) : orders.length === 0 ? (
          /* Empty State */
          <div className="bg-white rounded-[18px] border border-[#D4E6D9] p-8 text-center space-y-3">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-[#EFF7F1] flex items-center justify-center text-[#0F7B33]">
              <PackageCheck className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-extrabold text-[#14261A]">
              فعلاً مأموریتی نداری
            </h3>
            <p className="text-sm text-[#55665A]">
              وقتی سفارش جدیدی به شما محول شود، حداکثر تا یک دقیقه اینجا نمایش داده می‌شود.
            </p>
          </div>
        ) : (
          /* Missions List */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {orders.map((order, index) => (
              <MissionCard
                key={order.orderId}
                order={order}
                serverDateTehran={serverDateTehran}
                isFirstPriority={
                  index === 0 && !isFutureDeliveryDate(order, serverDateTehran)
                }
                isPendingSync={pendingOrderIds.has(order.orderId)}
                onSelect={onSelectOrder}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
};
