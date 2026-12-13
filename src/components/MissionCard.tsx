import React from 'react';
import { Snowflake, Truck, Clock, CalendarClock } from 'lucide-react';
import type { CourierOrder } from '../types/courier';
import {
  formatFullAddress,
  formatMissionWindowBadge,
  getFutureDeliveryDateLabel,
  getTotalItemsCount,
  isColdChainOrder,
  isExpressOrder,
  isFutureDeliveryDate,
  toPersianDigits,
} from '../lib/courierLogic';

interface MissionCardProps {
  order: CourierOrder;
  serverDateTehran?: string;
  isFirstPriority?: boolean;
  isPendingSync?: boolean;
  deliveredTimeLabel?: string;
  onSelect: (order: CourierOrder) => void;
}

export const MissionCard: React.FC<MissionCardProps> = ({
  order,
  serverDateTehran,
  isFirstPriority = false,
  isPendingSync = false,
  deliveredTimeLabel,
  onSelect,
}) => {
  const express = isExpressOrder(order);
  const coldChain = isColdChainOrder(order);
  const isFutureDate =
    !deliveredTimeLabel &&
    Boolean(serverDateTehran && isFutureDeliveryDate(order, serverDateTehran));
  const windowLabel = formatMissionWindowBadge(order, serverDateTehran);
  const itemsCount = getTotalItemsCount(order);
  const addressText = formatFullAddress(order);

  return (
    <button
      type="button"
      onClick={() => onSelect(order)}
      className={`w-full text-right bg-white rounded-[18px] p-4 transition-all active:scale-[0.99] hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F7B33] ${
        isFirstPriority && !isFutureDate
          ? 'border-2 border-[#0F7B33]'
          : 'border border-[#D4E6D9]'
      }`}
    >
      {/* Top Row: Delivery Window + Cold Chain + Order Number */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[10px] text-xs font-bold whitespace-nowrap ${
              isFutureDate
                ? 'bg-[#EFF7F1] text-[#55665A]'
                : express
                  ? 'bg-[#FFF3D6] text-[#7A4B00]'
                  : 'bg-[#EFF7F1] text-[#0F7B33]'
            }`}
          >
            {windowLabel}
          </span>

          {coldChain && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[10px] text-xs font-bold bg-[#E6F1FC] text-[#14528F] whitespace-nowrap">
              <Snowflake className="w-3.5 h-3.5" />
              <span>یخچالی</span>
            </span>
          )}

          {order.missionStatus === 'on_the_way' && !isPendingSync && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[10px] text-xs font-bold bg-[#0F7B33] text-white whitespace-nowrap">
              <Truck className="w-3.5 h-3.5" />
              <span>در مسیر</span>
            </span>
          )}

          {isPendingSync && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[10px] text-xs font-bold bg-[#FFF3D6] text-[#7A4B00] whitespace-nowrap">
              <Clock className="w-3.5 h-3.5" />
              <span>در انتظار ارسال</span>
            </span>
          )}
        </div>

        <span className="text-xs font-semibold text-[#55665A] tabular-nums whitespace-nowrap">
          سفارش #{toPersianDigits(order.orderNumber)}
        </span>
      </div>

      {/* Customer Name & Address */}
      <div className="mt-3">
        <h3 className="text-[17px] font-extrabold text-[#14261A] leading-snug">
          {order.customerName}
        </h3>
        <p className="mt-1 text-sm text-[#55665A] leading-relaxed line-clamp-2">
          {addressText}
        </p>
      </div>

      {/* Bottom Metadata Row */}
      <div className="mt-3.5 pt-2.5 border-t border-[#EFF7F1] flex items-center justify-between gap-2">
        <div className="text-xs font-semibold text-[#55665A] tabular-nums">
          <span>{toPersianDigits(itemsCount)} قلم</span>
          <span className="mx-1.5 text-[#D4E6D9]">·</span>
          {order.isCod ? (
            <span className="text-[#7A4B00] font-bold">
              پرداخت درب منزل؛ با مدیر هماهنگ کنید
            </span>
          ) : (
            <span>پرداخت‌شده</span>
          )}
        </div>

        {deliveredTimeLabel ? (
          <span className="text-xs font-bold text-[#0F7B33] tabular-nums whitespace-nowrap">
            تحویل ساعت {deliveredTimeLabel}
          </span>
        ) : isFutureDate && serverDateTehran ? (
          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#55665A] whitespace-nowrap">
            <CalendarClock className="w-3.5 h-3.5" />
            <span>تحویل {getFutureDeliveryDateLabel(order, serverDateTehran)}</span>
          </span>
        ) : isFirstPriority ? (
          <span className="text-sm font-bold text-[#0F7B33] whitespace-nowrap">
            مشاهده ←
          </span>
        ) : null}
      </div>
    </button>
  );
};
