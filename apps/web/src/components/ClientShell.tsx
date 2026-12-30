'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { UserButton, useUser } from '@clerk/nextjs';
import {
  BookOpen,
  ChefHat,
  ClipboardList,
  Dumbbell,
  Footprints,
  Home,
  Menu,
  MessageSquare,
  Moon,
  PlayCircle,
  ShieldCheck,
  Sun,
  Timer,
  TrendingUp,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { BrandLogoMark } from '@/components/BrandLogo';

const PRIMARY_NAV = [
  { href: '/client', label: 'Home', shortLabel: 'Home', icon: Home, hint: 'Daily overview, calorie ring, meals, workout, activity & weight' },
  { href: '/client/diet', label: 'Meal plan', shortLabel: 'Meals', icon: UtensilsCrossed, hint: 'Track meals, log foods, scan barcodes, micros & water' },
  { href: '/client/workout', label: 'Workout Plan', shortLabel: 'Workout', icon: Dumbbell, hint: 'Follow today’s workout, log sets/reps, or run a quick workout' },
  { href: '/client/plans', label: 'Plans', shortLabel: 'Plans', icon: ClipboardList, hint: 'Create personal workout & diet plans or pick starter programs' },
];

const MENU_SECTIONS = [
  {
    title: 'Tracking & Progress',
    items: [
      { href: '/client/activity', label: 'Activity', icon: Footprints, desc: 'Steps, distance, active min & burn', hint: 'Log daily steps, distance, calories burned & active minutes' },
      { href: '/client/progress', label: 'Progress & PRs', icon: TrendingUp, desc: 'Weight charts, PRs & photos', hint: 'View weight trends, body measurements, personal records & photos' },
    ],
  },
  {
    title: 'Library & Tools',
    items: [
      { href: '/client/exercises', label: 'Exercise Library', icon: BookOpen, desc: 'Demos, cues & custom moves', hint: 'Browse exercise instructions & video demos or add custom exercises' },
      { href: '/client/recipes', label: 'Recipes', icon: ChefHat, desc: 'Healthy meals & quick log', hint: 'Browse recipes or save your own and log them in one click' },
      { href: '/client/classes', label: 'Guided Classes', icon: PlayCircle, desc: 'On-demand & live workouts', hint: 'Follow along with guided workout classes or join live sessions' },
      { href: '/client/timers', label: 'Workout Timers', icon: Timer, desc: 'HIIT, Tabata, rest & stopwatch', hint: 'Use interval, rest countdown & lap stopwatch timers' },
    ],
  },
  {
    title: 'Account & Support',
    items: [
      { href: '/client/messages', label: 'Coach Chat', icon: MessageSquare, desc: 'Message your assigned coach', hint: 'Chat with your coach if connected' },
      { href: '/client/profile', label: 'Goals & Profile', icon: ShieldCheck, desc: 'Targets, reminders & privacy', hint: 'Edit daily goals, reminders, health profile & DPDP data controls' },
    ],
  },
];

export function ClientShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user } = useUser();
  const [menuOpen, setMenuOpen] = useState(false);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains('dark'));
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
  };

  const isActive = (href: string) =>
    href === '/client' ? pathname === '/client' : pathname.startsWith(href);

  const isMenuRouteActive = MENU_SECTIONS.some((s) =>
    s.items.some((it) => pathname.startsWith(it.href))
  );

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#f2f6f9] text-foreground dark:bg-background">
      {/* Desktop Top Floating Pill Navbar */}
      <header className="sticky top-0 z-30 hidden justify-center px-4 pb-2 pt-4 md:flex">
        <nav
          aria-label="Client navigation"
          className="inline-flex items-center gap-1 rounded-full border border-slate-200/80 bg-white/95 p-1.5 shadow-[0_8px_24px_-8px_rgba(15,23,42,0.12)] backdrop-blur dark:border-border dark:bg-card/95"
        >
          <Link
            href="/client"
            title="Upward — Home"
            className="ml-1 mr-1.5 inline-flex items-center rounded-full"
          >
            <BrandLogoMark size={30} className="rounded-full" />
          </Link>
          {PRIMARY_NAV.map((item) => {
            const active = isActive(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.hint}
                className={cn(
                  'inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all',
                  active
                    ? 'bg-[#101828] text-white shadow-sm dark:bg-primary dark:text-primary-foreground'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-muted-foreground dark:hover:bg-muted dark:hover:text-foreground'
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          <button
            type="button"
            title="Open full menu: Activity, Progress & PRs, Exercises, Recipes, Classes, Timers, Goals & Account"
            onClick={() => setMenuOpen(true)}
            className={cn(
              'inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all',
              isMenuRouteActive
                ? 'bg-[#101828] text-white shadow-sm dark:bg-primary dark:text-primary-foreground'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-muted-foreground dark:hover:bg-muted dark:hover:text-foreground'
            )}
          >
            <Menu className="h-4 w-4" />
            <span>Menu</span>
          </button>
        </nav>
      </header>

      {/* Slide-Over Menu Drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-950/35 backdrop-blur-[2px]"
            onClick={() => setMenuOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-full max-w-xs flex-col bg-white p-5 shadow-2xl dark:bg-card">
            <div className="flex items-center justify-between border-b pb-4">
              <div className="flex items-center gap-2.5">
                <UserButton />
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-foreground">
                    {user?.fullName || user?.firstName || 'Upward Member'}
                  </div>
                  <div className="truncate text-xs text-muted-foreground">
                    {user?.primaryEmailAddress?.emailAddress || 'Personal Dashboard'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                title="Close menu"
                onClick={() => setMenuOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex-1 space-y-5 overflow-y-auto pr-1">
              {MENU_SECTIONS.map((section) => (
                <div key={section.title} className="space-y-1.5">
                  <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {section.title}
                  </p>
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    const active = pathname.startsWith(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        title={item.hint}
                        className={cn(
                          'flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors',
                          active
                            ? 'bg-[#4ea854]/10 text-[#2e7d32] dark:bg-primary/15 dark:text-primary'
                            : 'hover:bg-slate-100 dark:hover:bg-muted'
                        )}
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-muted dark:text-foreground">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-foreground">{item.label}</div>
                          <div className="truncate text-xs text-muted-foreground">{item.desc}</div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              ))}
            </div>

            <div className="mt-4 border-t pt-3">
              <button
                type="button"
                onClick={toggleTheme}
                title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
                className="flex w-full items-center justify-between rounded-2xl bg-slate-100 px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-200 dark:bg-muted dark:text-foreground"
              >
                <span className="flex items-center gap-2">
                  {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                  {dark ? 'Light Mode' : 'Dark Mode'}
                </span>
                <span className="text-xs text-muted-foreground">Toggle</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1160px] px-3.5 pb-[calc(env(safe-area-inset-bottom)+6.5rem)] pt-3 sm:px-6 md:pb-12 md:pt-5">
        <div className="mb-2 flex items-center justify-between md:hidden">
          <Link
            href="/client"
            title="Go to Today dashboard"
            className="inline-flex items-center gap-2 text-sm font-extrabold tracking-tight text-slate-900/85 dark:text-foreground/90"
          >
            <BrandLogoMark size={24} className="rounded-md" />
            Upward
          </Link>
          <UserButton />
        </div>
        {children}
      </main>

      {/* Mobile Fixed Bottom Pill Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 flex items-center justify-between rounded-full border border-slate-200/80 bg-white/95 px-2 py-1.5 shadow-[0_10px_30px_-8px_rgba(15,23,42,0.2)] backdrop-blur md:hidden dark:border-border dark:bg-card/95"
      >
        {PRIMARY_NAV.map((item) => {
          const active = isActive(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              title={item.hint}
              className={cn(
                'flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-1.5 text-[10px] font-semibold transition-colors',
                active
                  ? 'bg-[#101828] text-white dark:bg-primary dark:text-primary-foreground'
                  : 'text-slate-500 dark:text-muted-foreground'
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{item.shortLabel}</span>
            </Link>
          );
        })}
        <button
          type="button"
          title="Open full menu"
          onClick={() => setMenuOpen(true)}
          className={cn(
            'flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-1.5 text-[10px] font-semibold transition-colors',
            isMenuRouteActive
              ? 'bg-[#101828] text-white dark:bg-primary dark:text-primary-foreground'
              : 'text-slate-500 dark:text-muted-foreground'
          )}
        >
          <Menu className="h-4 w-4" />
          <span>Menu</span>
        </button>
      </nav>
    </div>
  );
}
