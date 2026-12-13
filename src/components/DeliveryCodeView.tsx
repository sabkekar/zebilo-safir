import React, { useEffect, useState } from 'react';
import { ChevronRight, Delete, Loader2, AlertCircle } from 'lucide-react';
import type { CourierOrder } from '../types/courier';
import { normalizeDigitsOnly, toPersianDigits } from '../lib/courierLogic';

interface DeliveryCodeViewProps {
  order: CourierOrder;
  submitting: boolean;
  errorMessage: string | null;
  onBack: () => void;
  onClearError: () => void;
  onSubmitCode: (code: string) => Promise<void>;
}

const KEYPAD_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['CLEAR', '0', 'BACKSPACE'],
] as const;

export const DeliveryCodeView: React.FC<DeliveryCodeViewProps> = ({
  order,
  submitting,
  errorMessage,
  onBack,
  onClearError,
  onSubmitCode,
}) => {
  const [digits, setDigits] = useState('');

  const handleDigit = (d: string) => {
    if (submitting) return;
    if (errorMessage) onClearError();
    setDigits((prev) => (prev.length < 4 ? prev + d : prev));
  };

  const handleBackspace = () => {
    if (submitting) return;
    if (errorMessage) onClearError();
    setDigits((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    if (submitting) return;
    if (errorMessage) onClearError();
    setDigits('');
  };

  const triggerSubmit = async () => {
    if (submitting || digits.length !== 4) return;
    await onSubmitCode(digits);
    // Clear boxes on error so courier can enter again cleanly
  };

  // Clear digits automatically when an error message arrives from server
  useEffect(() => {
    if (errorMessage) {
      setDigits('');
    }
  }, [errorMessage]);

  // Support hardware keyboard entry on desktop/tablet
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (submitting) return;
      const normalized = normalizeDigitsOnly(e.key);
      if (normalized.length === 1) {
        e.preventDefault();
        handleDigit(normalized);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleClear();
      } else if (e.key === 'Enter' && digits.length === 4) {
        e.preventDefault();
        void triggerSubmit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="min-h-screen bg-[#F6FAF7] flex flex-col">
      {/* Top Bar */}
      <header
        className="max-w-lg w-full mx-auto px-4 pt-4 pb-2 flex items-center justify-between"
        style={{ paddingTop: 'max(1rem, var(--safir-safe-top))' }}
      >
        <button
          type="button"
          onClick={onBack}
          disabled={submitting}
          aria-label="بازگشت"
          className="w-[44px] h-[44px] rounded-[14px] bg-[#EFF7F1] border border-[#D4E6D9] flex items-center justify-center text-[#0F7B33] hover:bg-[#E1F0E5] active:scale-95 transition"
        >
          <ChevronRight className="w-6 h-6" />
        </button>

        <h1 className="text-base font-extrabold text-[#14261A] tabular-nums">
          تأیید تحویل سفارش #{toPersianDigits(order.orderNumber)}
        </h1>

        <div className="w-[44px]" aria-hidden="true" />
      </header>

      {/* Main Container */}
      <main
        className="flex-1 max-w-lg w-full mx-auto px-5 pt-6 pb-6 flex flex-col justify-between"
        style={{ paddingBottom: 'max(1.5rem, var(--safir-safe-bottom))' }}
      >
        {/* Title & 4 Digit Boxes */}
        <div className="text-center">
          <h2 className="text-[22px] font-extrabold text-[#14261A]">
            کد ۴ رقمی مشتری
          </h2>
          <p className="mt-1.5 text-sm font-medium text-[#55665A]">
            بعد از دادن بسته، کد را از مشتری بپرسید.
          </p>

          {/* 4 Left-to-Right Digit Boxes */}
          <div
            dir="ltr"
            className="mt-8 grid grid-cols-4 gap-3 max-w-[320px] mx-auto"
            aria-label="کد تحویل چهار رقمی"
          >
            {[0, 1, 2, 3].map((idx) => {
              const char = digits[idx] ?? '';
              const isActive = idx === digits.length && !submitting;
              const isFilled = char !== '';
              return (
                <div
                  key={idx}
                  className={`h-[72px] rounded-[18px] bg-white flex items-center justify-center text-3xl font-extrabold tabular-nums transition-all ${
                    isFilled
                      ? 'border-2 border-[#0F7B33] text-[#14261A] shadow-xs'
                      : isActive
                        ? 'border-2 border-[#0F7B33] bg-[#EFF7F1]/40'
                        : 'border-2 border-[#D4E6D9]'
                  }`}
                >
                  {char ? toPersianDigits(char) : ''}
                </div>
              );
            })}
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 p-3.5 rounded-[14px] bg-red-50 border border-red-200 text-red-800 text-sm font-medium text-right"
            >
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>

        {/* In-App Numeric Keypad + Submit */}
        <div className="mt-8 space-y-4">
          <div dir="ltr" className="grid grid-cols-3 gap-2.5">
            {KEYPAD_ROWS.flat().map((key) => {
              if (key === 'CLEAR') {
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={handleClear}
                    disabled={submitting}
                    className="h-[58px] rounded-[16px] bg-[#EFF7F1] hover:bg-[#E1F0E5] active:scale-[0.97] text-[#14261A] text-base font-bold transition disabled:opacity-50"
                  >
                    پاک
                  </button>
                );
              }
              if (key === 'BACKSPACE') {
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={handleBackspace}
                    disabled={submitting}
                    aria-label="حذف رقم آخر"
                    className="h-[58px] rounded-[16px] bg-[#EFF7F1] hover:bg-[#E1F0E5] active:scale-[0.97] text-[#14261A] flex items-center justify-center transition disabled:opacity-50"
                  >
                    <Delete className="w-6 h-6" />
                  </button>
                );
              }
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleDigit(key)}
                  disabled={submitting}
                  className="h-[58px] rounded-[16px] bg-[#EFF7F1] hover:bg-[#E1F0E5] active:scale-[0.97] text-[#14261A] text-2xl font-extrabold tabular-nums transition disabled:opacity-50"
                >
                  {toPersianDigits(key)}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={digits.length !== 4 || submitting}
            onClick={() => void triggerSubmit()}
            className="w-full h-[56px] rounded-[16px] bg-[#0F7B33] hover:bg-[#0A5F26] active:scale-[0.99] disabled:opacity-45 disabled:cursor-not-allowed text-white text-base font-bold flex items-center justify-center gap-2 transition shadow-sm"
          >
            {submitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>در حال بررسی و ثبت...</span>
              </>
            ) : (
              <span>ثبت تحویل</span>
            )}
          </button>
        </div>
      </main>
    </div>
  );
};
