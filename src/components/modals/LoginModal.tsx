import React, { useState } from 'react';
import { LogIn, User, Lock, Wifi, WifiOff, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { Button } from '../ui/Button';
import { useUi } from '../../store/useUi';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function LoginModal({ isOpen, onClose }: LoginModalProps) {
  const { user, isAuthenticated, login, logout, isLoading, error } = useAuth();
  const openLogoutConfirm = useUi((s) => s.openLogoutConfirm);
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [localErr, setLocalErr] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalErr(null);
    const success = await login(username, password);
    if (success) {
      onClose();
    }
  };

  const handleQuickFill = (u: string, p: string) => {
    setUsername(u);
    setPassword(p);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
              <ShieldCheck size={22} />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {isAuthenticated ? 'حساب کاربری سرور' : 'ورود به سامانه آنلاین'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                مدیریت حساب کاربری و اتصال امن به سرور
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X size={18} />
          </button>
        </div>

        {isAuthenticated && user ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                <Wifi size={18} />
                <span className="font-bold text-sm">متصل به سرور ابری</span>
              </div>
              <div className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                <div>
                  نام کاربری: <strong className="font-semibold">{user.username}</strong>
                </div>
                <div>
                  نقش امنیتی (RBAC):{' '}
                  <strong className="font-semibold text-rose-600 dark:text-rose-400">
                    {user.role}
                  </strong>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={onClose}>
                بستن
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  openLogoutConfirm();
                }}
              >
                خروج از حساب
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {(error || localErr) && (
              <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-xs font-semibold text-rose-600 dark:text-rose-400">
                {error || localErr}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                نام کاربری
              </label>
              <div className="relative mt-1.5">
                <User
                  size={16}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-3 pr-9 text-sm text-slate-900 transition focus:border-rose-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-100"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                رمز عبور
              </label>
              <div className="relative mt-1.5">
                <Lock
                  size={16}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-3 pr-9 text-sm text-slate-900 transition focus:border-rose-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-100"
                  required
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200/60 bg-slate-50/50 p-3 dark:border-slate-800/60 dark:bg-slate-800/30">
              <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                ورود سریع پیش‌فرض (تست نقش‌ها):
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => handleQuickFill('admin', 'admin123')}
                  className="rounded-lg border border-purple-500/20 bg-purple-500/10 px-2 py-1 text-[11px] font-bold text-purple-700 hover:bg-purple-500/20 dark:text-purple-300"
                >
                  مدیر (admin)
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickFill('cashier', 'cashier123')}
                  className="rounded-lg border border-amber-500/20 bg-amber-500/10 px-2 py-1 text-[11px] font-bold text-amber-700 hover:bg-amber-500/20 dark:text-amber-300"
                >
                  صندوق‌دار (cashier)
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickFill('warehouse', 'warehouse123')}
                  className="rounded-lg border border-blue-500/20 bg-blue-500/10 px-2 py-1 text-[11px] font-bold text-blue-700 hover:bg-blue-500/20 dark:text-blue-300"
                >
                  انباردار (warehouse)
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <Button type="button" variant="outline" onClick={onClose}>
                بستن
              </Button>
              <Button type="submit" disabled={isLoading} className="gap-1.5">
                <LogIn size={16} />
                <span>{isLoading ? 'در حال ورود...' : 'ورود آنلاین'}</span>
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
