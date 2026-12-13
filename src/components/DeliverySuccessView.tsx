import React from 'react';
import { Check } from 'lucide-react';
import type { CourierOrder } from '../types/courier';
import {
  formatFullAddress,
  formatMissionWindowBadge,
  toPersianDigits,
} from '../lib/courierLogic';

interface DeliverySuccessViewProps {
  completedOrderNumber: string;
  nextOrder: CourierOrder | null;
  onGoToNextOrder: (order: CourierOrder) => void;
  onBackToList: () => void;
}

export const DeliverySuccessView: React.FC<DeliverySuccessViewProps> = ({
  completedOrderNumber,
  nextOrder,
  onGoToNextOrder,
  onBackToList,
}) => {
  return (
    <div
      className="min-h-screen bg-[#F6FAF7] flex flex-col justify-between px-5 pt-12 pb-8 max-w-lg mx-auto"
      style={{
        paddingTop: 'max(3rem, var(--safir-safe-top))',
        paddingBottom: 'max(2rem, var(--safir-safe-bottom))',
      }}
    >
      {/* Center Success Confirmation */}
      <div className="flex-1 flex flex-col items-center justify-center text-center py-8">
        <div className="w-24 h-24 rounded-full bg-[#0F7B33] flex items-center justify-center shadow-lg shadow-[#0F7B33]/20">
          <Check className="w-12 h-12 text-white stroke-[3]" />
        </div>

        <h1 className="mt-6 text-[26px] font-extrabold text-[#14261A]">
          تحویل ثبت شد
        </h1>

        <p className="mt-2.5 text-sm font-medium text-[#55665A] leading-relaxed max-w-xs">
          وضعیت سفارش #{toPersianDigits(completedOrderNumber)} در سایت و اپ مشتری به «تحویل شده» تغییر کرد.
        </p>
      </div>

      {/* Bottom Next Order Card + Actions */}
      <div className="space-y-3">
        {nextOrder && (
          <div className="bg-white rounded-[18px] border border-[#D4E6D9] p-4 text-right">
            <div className="text-xs font-semibold text-[#55665A] tabular-nums">
              سفارش بعدی · {formatMissionWindowBadge(nextOrder)}
            </div>
            <div className="mt-1.5 text-lg font-extrabold text-[#14261A]">
              {nextOrder.customerName}
            </div>
            <div className="mt-1 text-sm text-[#55665A] line-clamp-2">
              {formatFullAddress(nextOrder)}
            </div>
          </div>
        )}

        {nextOrder ? (
          <>
            <button
              type="button"
              onClick={() => onGoToNextOrder(nextOrder)}
              className="w-full h-[56px] rounded-[16px] bg-[#0F7B33] hover:bg-[#0A5F26] active:scale-[0.99] text-white text-base font-bold transition shadow-sm"
            >
              رفتن به سفارش بعدی
            </button>
            <button
              type="button"
              onClick={onBackToList}
              className="w-full h-[56px] rounded-[16px] border-2 border-[#0F7B33] bg-white hover:bg-[#EFF7F1] active:scale-[0.99] text-[#0F7B33] text-base font-bold transition"
            >
              بازگشت به فهرست
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={onBackToList}
            className="w-full h-[56px] rounded-[16px] bg-[#0F7B33] hover:bg-[#0A5F26] active:scale-[0.99] text-white text-base font-bold transition shadow-sm"
          >
            بازگشت به فهرست
          </button>
        )}
      </div>
    </div>
  );
};
