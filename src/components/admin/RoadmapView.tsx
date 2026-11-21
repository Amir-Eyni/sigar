import { CheckCircle2, Circle, Download, FileJson, Rocket } from 'lucide-react';
import { PHASES, UI_SCHEMA_FILE, phaseDownloadUrl } from '../../lib/roadmap';
import { faNum } from '../../lib/format';

export function RoadmapView() {
  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
              <Rocket size={18} />
            </span>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                نقشه راه ۴ فاز پروژه
              </h3>
              <p className="mt-1 max-w-2xl text-[11px] leading-5 text-slate-500 dark:text-slate-400">
                فاز ۱ همین اپلیکیشن است. هر فاز یک فایل JSON مستقل دارد که می‌توانید آن را دانلود
                کنید و به‌عنوان ورودی به ایجنت کدنویسی بدهید.
              </p>
            </div>
          </div>
          <a
            href={phaseDownloadUrl(UI_SCHEMA_FILE)}
            download
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <FileJson size={14} />
            دانلود UI Schema
          </a>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {PHASES.map((phase) => {
          const active = phase.status === 'active';
          return (
            <section
              key={phase.code}
              className={`flex flex-col rounded-2xl border bg-white p-4 shadow-sm transition dark:bg-slate-900 ${
                active
                  ? 'border-amber-500/50 ring-1 ring-amber-500/20'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`grid h-8 w-8 place-items-center rounded-xl text-xs font-extrabold ${
                      active
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {faNum(phase.number)}
                  </span>
                  <div>
                    <p className="font-mono text-[9px] text-slate-400">{phase.code}</p>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      فاز {faNum(phase.number)}
                    </h4>
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    active
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {active ? <CheckCircle2 size={11} /> : <Circle size={11} />}
                  {active ? 'در حال اجرا' : 'برنامه‌ریزی‌شده'}
                </span>
              </div>

              <h3 className="mt-3 text-[13px] font-extrabold leading-6 text-slate-900 dark:text-slate-100">
                {phase.title}
              </h3>
              <p className="mt-1 flex-1 text-[11px] leading-5 text-slate-500 dark:text-slate-400">
                {phase.summary}
              </p>

              <div className="mt-3 flex flex-wrap gap-1">
                {phase.tech.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-lg bg-slate-100 px-2 py-1 text-[9px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                  >
                    {tech}
                  </span>
                ))}
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                  <p>مدت تقریبی: {phase.duration}</p>
                  <p className="text-slate-400">{phase.priority}</p>
                </div>
                <a
                  href={phaseDownloadUrl(phase.fileName)}
                  download
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-slate-900 px-2.5 text-[10px] font-bold text-white transition hover:bg-slate-700 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-300"
                >
                  <Download size={12} />
                  دانلود JSON
                </a>
              </div>
            </section>
          );
        })}
      </div>

      <p className="text-center text-[10px] leading-5 text-slate-400">
        فایل‌های JSON در مسیر <span className="font-mono">/phases/</span> قرار دارند و مستقیماً از
        همان مشخصات پروژه تولید شده‌اند.
      </p>
    </div>
  );
}
