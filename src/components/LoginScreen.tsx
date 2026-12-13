import React, { useState } from 'react';
import { Eye, EyeOff, Loader2, AlertCircle } from 'lucide-react';
import { SafirBrandMark } from './SafirBrandMark';
import { CourierApiError, loginCourier } from '../lib/courierApi';
import type { CourierSession } from '../types/courier';

interface LoginScreenProps {
  onLoginSuccess: (session: CourierSession) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const cleanUser = username.trim();
    if (!cleanUser || !password) {
      setErrorMessage('نام کاربری (یا شماره موبایل) و رمز عبور الزامی است.');
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);

    try {
      const res = await loginCourier(cleanUser, password);
      if (res.ok && res.token && res.courier) {
        onLoginSuccess({
          token: res.token,
          courier: res.courier,
        });
      } else {
        setErrorMessage(res.message || 'ورود ناموفق بود. لطفاً اطلاعات را بررسی کنید.');
      }
    } catch (err) {
      if (err instanceof CourierApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('خطا در برقراری ارتباط با سرور. لطفاً دوباره تلاش کنید.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0F7B33] md:items-center md:justify-center md:p-8">
      <div className="flex-1 md:flex-none w-full md:max-w-[440px] flex flex-col md:rounded-[28px] md:overflow-hidden md:shadow-2xl md:border md:border-white/15">
        {/* Top Green Brand Area */}
        <div
          className="flex flex-col items-center justify-center px-6 pt-14 pb-10 text-center bg-[#0F7B33]"
          style={{ paddingTop: 'max(3.5rem, var(--safir-safe-top))' }}
        >
          <SafirBrandMark size="lg" />
          <h1 className="mt-5 text-[28px] font-extrabold text-white tracking-tight">
            سفیر زبیلو
          </h1>
          <p className="mt-1.5 text-sm font-medium text-white/85">
            اپلیکیشن پیک‌های زبیلو
          </p>
        </div>

        {/* Bottom White Login Sheet */}
        <div
          className="flex-1 md:flex-none bg-white rounded-t-[28px] md:rounded-t-[24px] px-6 pt-7 pb-8 flex flex-col justify-between"
          style={{ paddingBottom: 'max(2rem, var(--safir-safe-bottom))' }}
        >
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="courier-username"
                className="block text-sm font-bold text-[#14261A] mb-2"
              >
                نام کاربری یا موبایل
              </label>
              <input
                id="courier-username"
                type="text"
                dir="ltr"
                autoComplete="username"
                inputMode="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="09120000000"
                disabled={submitting}
                className="w-full h-[52px] px-4 rounded-[16px] border border-[#D4E6D9] bg-[#F6FAF7] text-[#14261A] text-base font-medium placeholder:text-[#55665A]/60 focus:outline-none focus:border-[#0F7B33] focus:bg-white transition-colors tabular-nums text-left"
              />
            </div>

            <div>
              <label
                htmlFor="courier-password"
                className="block text-sm font-bold text-[#14261A] mb-2"
              >
                رمز عبور
              </label>
              <div className="relative">
                <input
                  id="courier-password"
                  type={showPassword ? 'text' : 'password'}
                  dir="ltr"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••"
                  disabled={submitting}
                  className="w-full h-[52px] pl-12 pr-4 rounded-[16px] border border-[#D4E6D9] bg-[#F6FAF7] text-[#14261A] text-base font-medium placeholder:text-[#55665A]/60 focus:outline-none focus:border-[#0F7B33] focus:bg-white transition-colors text-left"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'پنهان کردن رمز عبور' : 'نمایش رمز عبور'}
                  className="absolute left-1.5 top-1/2 -translate-y-1/2 w-[44px] h-[44px] flex items-center justify-center text-[#55665A] hover:text-[#14261A] rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F7B33]"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 rounded-[14px] bg-red-50 border border-red-200 text-red-800 text-sm font-medium leading-relaxed"
              >
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-600" />
                <span>{errorMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-[56px] mt-2 rounded-[16px] bg-[#0F7B33] hover:bg-[#0A5F26] active:scale-[0.99] disabled:opacity-60 text-white text-base font-bold flex items-center justify-center gap-2 transition-all shadow-sm"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>در حال ورود...</span>
                </>
              ) : (
                <span>ورود</span>
              )}
            </button>

            <p className="pt-2 text-center text-xs font-medium text-[#55665A]">
              حساب پیک را مدیر فروشگاه می‌سازد.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
};
