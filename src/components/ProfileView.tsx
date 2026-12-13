import React, { useState } from 'react';
import { LogOut, User, Phone, AtSign, ShieldCheck, AlertCircle } from 'lucide-react';
import type { CourierProfile } from '../types/courier';
import { toPersianDigits } from '../lib/courierLogic';
import { SafirBrandMark } from './SafirBrandMark';

interface ProfileViewProps {
  courier: CourierProfile;
  pendingQueueCount: number;
  appVersion: string;
  onLogout: () => Promise<void> | void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  courier,
  pendingQueueCount,
  appVersion,
  onLogout,
}) => {
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <div className="min-h-screen pb-24 bg-[#F6FAF7]">
      <header
        className="bg-[#0F7B33] text-white rounded-b-[28px] shadow-sm"
        style={{ paddingTop: 'max(1.25rem, var(--safir-safe-top))' }}
      >
        <div className="max-w-3xl mx-auto px-4 pb-6 flex items-center gap-4">
          <SafirBrandMark size="md" />
          <div>
            <h1 className="text-[20px] font-extrabold">
              {courier.name || 'پیک زبیلو'}
            </h1>
            <p className="mt-0.5 text-sm font-medium text-white/85">
              حساب کاربری سفیر زبیلو
            </p>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 pt-5 space-y-4">
        {/* Account Details Card */}
        <div className="bg-white rounded-[18px] border border-[#D4E6D9] divide-y divide-[#EFF7F1]">
          <div className="p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-sm font-bold text-[#55665A]">
              <User className="w-5 h-5 text-[#0F7B33]" />
              <span>نام و نام خانوادگی</span>
            </div>
            <span className="text-sm font-extrabold text-[#14261A]">
              {courier.name || '—'}
            </span>
          </div>

          <div className="p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-sm font-bold text-[#55665A]">
              <AtSign className="w-5 h-5 text-[#0F7B33]" />
              <span>نام کاربری</span>
            </div>
            <span dir="ltr" className="text-sm font-bold text-[#14261A]">
              {courier.username || '—'}
            </span>
          </div>

          <div className="p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-sm font-bold text-[#55665A]">
              <Phone className="w-5 h-5 text-[#0F7B33]" />
              <span>شماره موبایل</span>
            </div>
            <span dir="ltr" className="text-sm font-bold text-[#14261A] tabular-nums">
              {courier.phone ? toPersianDigits(courier.phone) : 'ثبت نشده'}
            </span>
          </div>

          <div className="p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-sm font-bold text-[#55665A]">
              <ShieldCheck className="w-5 h-5 text-[#0F7B33]" />
              <span>نسخه اپلیکیشن</span>
            </div>
            <span className="text-sm font-bold text-[#14261A] tabular-nums">
              {toPersianDigits(appVersion)}
            </span>
          </div>
        </div>

        {pendingQueueCount > 0 && (
          <div className="flex items-start gap-2.5 p-4 rounded-[16px] bg-[#FFF9EA] border border-[#F0DDA8] text-[#5C3D00] text-xs font-bold leading-relaxed">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              توجه: {toPersianDigits(pendingQueueCount)} تحویل در صف ارسال آفلاین دارید. قبل از خروج مطمئن شوید به اینترنت متصل شده و ارسال شده‌اند.
            </span>
          </div>
        )}

        {/* Logout Button */}
        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          className="w-full h-[56px] rounded-[16px] border-2 border-red-200 bg-white hover:bg-red-50 active:scale-[0.99] text-red-700 text-base font-bold flex items-center justify-center gap-2 transition"
        >
          <LogOut className="w-5 h-5" />
          <span>خروج از حساب</span>
        </button>
      </main>

      {/* In-App Confirmation Modal */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setConfirmOpen(false)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-[20px] p-5 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-extrabold text-[#14261A]">
              خروج از حساب کاربری
            </h2>
            <p className="text-sm text-[#55665A] leading-relaxed">
              با خروج از حساب، توکن ورود و داده‌های محلی پاک می‌شوند و برای استفاده مجدد باید دوباره وارد شوید.
            </p>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="h-[48px] rounded-[14px] border border-[#D4E6D9] bg-[#F6FAF7] text-[#14261A] text-sm font-bold"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmOpen(false);
                  void onLogout();
                }}
                className="h-[48px] rounded-[14px] bg-red-600 hover:bg-red-700 text-white text-sm font-bold"
              >
                بله، خروج
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
