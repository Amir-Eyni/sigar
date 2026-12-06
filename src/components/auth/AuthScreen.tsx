import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Cigarette,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  ShieldCheck,
  Store,
  User,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { Button } from '../ui/Button';

type Tab = 'login' | 'register';

const ROLE_OPTIONS = [
  { value: 'CASHIER', label: 'صندوق‌دار', hint: 'فروش، مشتریان و فاکتورها' },
  { value: 'WAREHOUSE', label: 'انباردار', hint: 'موجودی، انبارها و حواله‌ها' },
  { value: 'ADMIN', label: 'مدیر سیستم', hint: 'دسترسی کامل به همه بخش‌ها' },
] as const;

const inputClass =
  'w-full rounded-xl border border-slate-700 bg-slate-800/70 py-2.5 pl-10 pr-9 text-sm text-slate-100 placeholder:text-slate-500 transition focus:border-rose-500 focus:bg-slate-800 focus:outline-none';

export function AuthScreen() {
  const { login, register, isLoading, error, clearError } = useAuth();

  const [tab, setTab] = useState<Tab>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<string>('CASHIER');
  const [showPassword, setShowPassword] = useState(false);
  const [localErr, setLocalErr] = useState<string | null>(null);

  const switchTab = (next: Tab) => {
    setTab(next);
    setLocalErr(null);
    clearError();
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setLocalErr(null);
    clearError();

    const cleanUsername = username.trim();

    if (cleanUsername.length < 3) {
      setLocalErr('نام کاربری باید حداقل ۳ کاراکتر باشد.');
      return;
    }
    if (/\s/.test(cleanUsername)) {
      setLocalErr('نام کاربری نباید فاصله داشته باشد.');
      return;
    }
    if (password.length < 6) {
      setLocalErr('رمز عبور باید حداقل ۶ کاراکتر باشد.');
      return;
    }
    if (tab === 'register' && password !== confirmPassword) {
      setLocalErr('رمز عبور و تکرار آن یکسان نیستند.');
      return;
    }

    if (tab === 'login') {
      await login(cleanUsername, password);
    } else {
      await register(cleanUsername, password, role);
    }
  };

  const message = localErr || error;

  return (
    <div
      dir="rtl"
      className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 px-4 py-10 text-slate-100"
    >
      {/* Ambient background */}
      <div className="pointer-events-none absolute -top-32 -right-24 h-80 w-80 rounded-full bg-rose-600/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-amber-500/15 blur-3xl" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.04),transparent_55%)]" />

      <div className="relative w-full max-w-md">
        {/* Brand */}
        <div className="mb-6 text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-rose-500 to-amber-500 text-white shadow-lg shadow-rose-500/25">
            <Cigarette size={28} />
          </div>
          <h1 className="mt-4 text-xl font-extrabold tracking-tight">سامانه هوشمند سیگار</h1>
          <p className="mt-1 text-xs text-slate-400">حسابداری، انبارداری و فروش — نسخه آنلاین</p>
        </div>

        <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-6 shadow-2xl shadow-black/40 backdrop-blur-xl">
          {/* Tabs */}
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-800/70 p-1">
            <button
              type="button"
              onClick={() => switchTab('login')}
              className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-bold transition ${
                tab === 'login'
                  ? 'bg-rose-500 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <LogIn size={15} />
              ورود
            </button>
            <button
              type="button"
              onClick={() => switchTab('register')}
              className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-bold transition ${
                tab === 'register'
                  ? 'bg-rose-500 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <UserPlus size={15} />
              ساخت حساب جدید
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {message && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 p-3 text-xs font-semibold leading-5 text-rose-300">
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                <span>{message}</span>
              </div>
            )}

            {/* Username */}
            <div>
              <label className="block text-xs font-bold text-slate-300">نام کاربری</label>
              <div className="relative mt-1.5">
                <User
                  size={16}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
                />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="مثلاً admin"
                  autoComplete="username"
                  dir="ltr"
                  className={`${inputClass} text-left`}
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-bold text-slate-300">رمز عبور</label>
              <div className="relative mt-1.5">
                <Lock
                  size={16}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
                />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="حداقل ۶ کاراکتر"
                  autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                  dir="ltr"
                  className={`${inputClass} text-left`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute left-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-500 transition hover:text-slate-300"
                  tabIndex={-1}
                  aria-label={showPassword ? 'پنهان کردن رمز' : 'نمایش رمز'}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {tab === 'register' && (
              <>
                {/* Confirm password */}
                <div>
                  <label className="block text-xs font-bold text-slate-300">تکرار رمز عبور</label>
                  <div className="relative mt-1.5">
                    <Lock
                      size={16}
                      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
                    />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="رمز عبور را دوباره وارد کنید"
                      autoComplete="new-password"
                      dir="ltr"
                      className={`${inputClass} text-left`}
                      required
                    />
                  </div>
                </div>

                {/* Role */}
                <div>
                  <label className="block text-xs font-bold text-slate-300">نقش کاربری</label>
                  <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                    {ROLE_OPTIONS.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setRole(option.value)}
                        title={option.hint}
                        className={`rounded-xl border px-2 py-2 text-center transition ${
                          role === option.value
                            ? 'border-rose-500 bg-rose-500/15 text-rose-200'
                            : 'border-slate-700 bg-slate-800/50 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                        }`}
                      >
                        <span className="block text-[11px] font-bold">{option.label}</span>
                        <span className="mt-0.5 block text-[9px] leading-3 opacity-70">
                          {option.hint}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            <Button
              type="submit"
              disabled={isLoading}
              className="mt-1 h-11 w-full gap-2 bg-rose-500 text-sm text-white shadow-lg shadow-rose-500/20 hover:bg-rose-400"
            >
              {tab === 'login' ? <LogIn size={17} /> : <UserPlus size={17} />}
              <span>
                {isLoading
                  ? 'لطفاً صبر کنید...'
                  : tab === 'login'
                    ? 'ورود به حساب کاربری'
                    : 'ساخت حساب و ورود'}
              </span>
            </Button>
          </form>

          {tab === 'login' ? (
            <div className="mt-5 rounded-xl border border-slate-700/60 bg-slate-800/40 p-3">
              <div className="text-[11px] font-bold text-slate-400">
                حساب ندارید؟{' '}
                <button
                  type="button"
                  onClick={() => switchTab('register')}
                  className="font-bold text-rose-300 underline-offset-4 hover:underline"
                >
                  همین حالا ثبت‌نام کنید
                </button>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setUsername('admin');
                    setPassword('admin123');
                  }}
                  className="rounded-lg border border-purple-500/20 bg-purple-500/10 px-2 py-1 text-[10px] font-bold text-purple-300 hover:bg-purple-500/20"
                >
                  نمونه مدیر: admin / admin123
                </button>
              </div>
            </div>
          ) : (
            <p className="mt-4 flex items-start gap-1.5 text-[11px] leading-5 text-slate-500">
              <ShieldCheck size={13} className="mt-1 shrink-0" />
              با ساخت حساب، بلافاصله وارد سامانه می‌شوید و دسترسی‌ها بر اساس نقش انتخابی تنظیم
              می‌شود.
            </p>
          )}
        </div>

        <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
          <Store size={13} />
          <span>فروشگاه سیگار و دخانیات مرکزی • اطلاعات شما روی سرور ذخیره می‌شود</span>
        </div>
      </div>
    </div>
  );
}
