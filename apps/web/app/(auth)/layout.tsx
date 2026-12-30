import React from 'react';
import Link from 'next/link';
import { AnimatedLogoMark } from '@/components/BrandLogo';

const WEEKLY_ADHERENCE = [
  { label: 'Wk 1', pct: 52, active: false },
  { label: 'Wk 2', pct: 64, active: false },
  { label: 'Wk 3', pct: 76, active: false },
  { label: 'Wk 4', pct: 84, active: true },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen w-full bg-white text-[#12201C]">
      <div className="mx-auto grid min-h-screen w-full max-w-[1440px] grid-cols-1 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        {/* Left column — quiet white form panel with looping brand mark */}
        <section className="flex min-h-screen flex-col justify-between px-6 py-8 sm:px-12 lg:px-16 lg:py-10">
          <header className="flex items-center justify-between">
            <Link href="/sign-in" className="inline-flex items-center gap-3">
              <AnimatedLogoMark
                size={36}
                loop
                className="rounded-lg shadow-none"
              />
              <span className="text-[18px] font-semibold tracking-[-0.02em] text-[#12201C]">
                Upward
              </span>
            </Link>
          </header>

          <main className="my-12 flex w-full flex-1 flex-col items-center justify-center lg:my-8">
            {children}
          </main>

          <footer className="flex items-center justify-between gap-4 border-t border-[#E6ECEA] pt-5 text-[12px] text-[#64746E]">
            <span>Upward</span>
            <span>Training plans, Indian nutrition and coach chat</span>
          </footer>
        </section>

        {/* Right column — solid deep forest surface, one quiet product card */}
        <aside
          aria-label="Upward adherence overview"
          className="hidden flex-col justify-between bg-[#0B1C16] p-12 lg:flex xl:p-16"
        >
          <div className="max-w-[440px]">
            <h2 className="text-[28px] font-medium leading-[1.2] tracking-[-0.02em] text-[#F2F6F4]">
              Keep training plans, daily meals and check-ins in one logbook
            </h2>
            <p className="mt-3 text-[14px] leading-[1.6] text-[#9AB0A8]">
              Built for independent coaches running client rosters and athletes tracking daily
              sessions with IFCT Indian food data.
            </p>
          </div>

          <div className="my-auto w-full max-w-[440px] py-8">
            <div className="rounded-xl border border-white/10 bg-white p-6">
              <div className="flex items-baseline justify-between border-b border-[#EAEFEE] pb-4">
                <div>
                  <div className="text-[12px] font-medium text-[#5E6D68]">
                    Weekly plan adherence
                  </div>
                  <div className="mt-1 text-[32px] font-semibold leading-none tracking-[-0.02em] text-[#12201C] tabular-nums">
                    84%
                  </div>
                </div>
                <div className="text-right font-mono text-[12px] text-[#0D8075] tabular-nums">
                  +8 pts vs last month
                </div>
              </div>

              <div className="mt-6 grid grid-cols-4 items-end gap-4">
                {WEEKLY_ADHERENCE.map((bar) => (
                  <div key={bar.label} className="flex flex-col">
                    <div className="mb-2 text-right font-mono text-[11px] text-[#5E6D68] tabular-nums">
                      {bar.pct}%
                    </div>
                    <div className="flex h-[120px] items-end rounded-md bg-[#F3F6F5]">
                      <div
                        className={
                          bar.active
                            ? 'w-full rounded-md bg-[#0D8075]'
                            : 'w-full rounded-md bg-[#CBD6D2]'
                        }
                        style={{ height: `${bar.pct}%` }}
                      />
                    </div>
                    <span className="mt-2 font-mono text-[11px] text-[#64746E]">
                      {bar.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid max-w-[440px] grid-cols-3 gap-6 border-t border-white/10 pt-5 text-[12px]">
            <div>
              <div className="font-medium text-[#F2F6F4]">Workout splits</div>
              <div className="mt-1 text-[#8CA39B]">Sets, reps and PRs</div>
            </div>
            <div>
              <div className="font-medium text-[#F2F6F4]">IFCT foods</div>
              <div className="mt-1 text-[#8CA39B]">Macros and swaps</div>
            </div>
            <div>
              <div className="font-medium text-[#F2F6F4]">Check-ins</div>
              <div className="mt-1 text-[#8CA39B]">Voice notes and chat</div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
