'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { UserButton, useUser } from '@clerk/nextjs';
import {
  Activity,
  Bell,
  BookOpen,
  ChefHat,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Dumbbell,
  ExternalLink,
  Footprints,
  Globe,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Moon,
  PanelLeft,
  PlayCircle,
  Plus,
  PlusCircle,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  Target,
  Timer,
  TrendingUp,
  UserPlus,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { BrandLogoMark } from '@/components/BrandLogo';
import { useApiClient } from '@/hooks/useApiClient';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  external?: boolean;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const TRAINER_GROUPS: NavGroup[] = [
  {
    title: 'Workspace',
    items: [
      { href: '/', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/clients', label: 'Clients', icon: Users },
      { href: '/plans', label: 'Plans & Library', icon: ClipboardList },
      { href: '/leads', label: 'Leads', icon: Target },
      { href: '/messages', label: 'Messages', icon: MessageSquare },
    ],
  },
  {
    title: 'Brand & Growth',
    items: [
      { href: '/settings/website', label: 'Brand Website', icon: Globe },
      { href: '/site/preview', label: 'Public Preview', icon: ExternalLink },
    ],
  },
];

const CLIENT_GROUPS: NavGroup[] = [
  {
    title: 'Daily Flow',
    items: [
      { href: '/client', label: 'Today', icon: LayoutDashboard },
      { href: '/client/workout', label: 'Workout', icon: Dumbbell },
      { href: '/client/diet', label: 'Diet & Water', icon: Utensils },
      { href: '/client/activity', label: 'Activity', icon: Footprints },
      { href: '/client/progress', label: 'Progress & PRs', icon: TrendingUp },
    ],
  },
  {
    title: 'Library & Tools',
    items: [
      { href: '/client/plans', label: 'Plans & Programs', icon: ClipboardList },
      { href: '/client/exercises', label: 'Exercises', icon: BookOpen },
      { href: '/client/recipes', label: 'Recipes', icon: ChefHat },
      { href: '/client/classes', label: 'Guided Classes', icon: PlayCircle },
      { href: '/client/timers', label: 'Timers', icon: Timer },
    ],
  },
  {
    title: 'Account',
    items: [
      { href: '/client/messages', label: 'Coach Chat', icon: MessageSquare },
      { href: '/client/profile', label: 'Goals & Profile', icon: ShieldCheck },
    ],
  },
];

const SEGMENT_LABELS: Record<string, string> = {
  clients: 'Clients',
  plans: 'Plans & Library',
  new: 'New Template',
  edit: 'Edit Plan',
  leads: 'Leads',
  messages: 'Messages',
  settings: 'Settings',
  website: 'Brand Website',
  client: 'Client Portal',
  workout: 'Workout Logger',
  diet: 'Diet & Macros',
  progress: 'Progress & PRs',
  activity: 'Activity',
  exercises: 'Exercise Library',
  recipes: 'Recipes',
  classes: 'Guided Classes',
  timers: 'Timers',
  profile: 'Goals & Profile',
};

const QUICK_COMMANDS = [
  { label: 'Dashboard Overview', hint: 'Roster KPIs & attention queue', href: '/', group: 'Navigate', icon: LayoutDashboard },
  { label: 'Clients & Invites', hint: 'Manage active, paused, invited clients', href: '/clients', group: 'Navigate', icon: Users },
  { label: 'Plans & Library', hint: 'Templates, exercises, IFCT foods', href: '/plans', group: 'Navigate', icon: ClipboardList },
  { label: 'Leads Pipeline', hint: 'Website inquiries', href: '/leads', group: 'Navigate', icon: Target },
  { label: 'Messages Inbox', hint: '1-on-1 client chat', href: '/messages', group: 'Navigate', icon: MessageSquare },
  { label: 'Brand Website', hint: 'Edit public subdomain & bio', href: '/settings/website', group: 'Navigate', icon: Globe },
  { label: 'Public Site Preview', hint: 'Open live landing page', href: '/site/preview', group: 'Navigate', icon: ExternalLink },
  { label: 'Create Plan Template', hint: 'Workout or IFCT diet builder', href: '/plans/new', group: 'Actions', icon: PlusCircle },
  { label: 'Invite or Add Client', hint: 'Open client onboarding roster', href: '/clients', group: 'Actions', icon: UserPlus },
];

interface DashboardShellProps {
  children: React.ReactNode;
  mode?: 'trainer' | 'client';
}

export function DashboardShell({ children, mode = 'trainer' }: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useUser();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [dark, setDark] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState('');
  const api = useApiClient();
  const [createMenuOpen, setCreateMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const createMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .getUnreadMessagesCount()
      .then((res) => {
        if (!cancelled) setUnreadCount(res.data?.unreadCount || 0);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [api, pathname]);

  useEffect(() => {
    setDark(document.documentElement.classList.contains('dark'));
  }, []);

  // Global Cmd+K / Ctrl+K shortcut for trainer Command Palette
  useEffect(() => {
    if (mode !== 'trainer') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((open) => !open);
      }
      if (e.key === 'Escape') {
        setCreateMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode]);

  // Close Quick Create dropdown on outside click
  useEffect(() => {
    if (!createMenuOpen) return;
    const onClickOutside = (e: MouseEvent) => {
      if (createMenuRef.current && !createMenuRef.current.contains(e.target as Node)) {
        setCreateMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [createMenuOpen]);

  const setTheme = (nextDark: boolean) => {
    setDark(nextDark);
    document.documentElement.classList.toggle('dark', nextDark);
  };

  const navGroups = mode === 'client' ? CLIENT_GROUPS : TRAINER_GROUPS;
  const displayName =
    user?.fullName ||
    user?.firstName ||
    user?.primaryPhoneNumber?.phoneNumber ||
    (mode === 'client' ? 'Client' : 'Coach');
  const emailOrPhone =
    user?.primaryEmailAddress?.emailAddress ||
    user?.primaryPhoneNumber?.phoneNumber ||
    (mode === 'client' ? 'Client Portal' : 'coach@fitpro.com');

  const segments = pathname.split('/').filter(Boolean);
  const formatSegmentLabel = (seg: string, idx: number): string => {
    if (SEGMENT_LABELS[seg]) return SEGMENT_LABELS[seg];
    if (/^[a-f0-9]{24}$/i.test(seg) || seg.length > 16) {
      const prev = segments[idx - 1];
      if (prev === 'clients') return 'Client Profile';
      if (prev === 'plans') return 'Plan Details';
      return 'Details';
    }
    return seg.charAt(0).toUpperCase() + seg.slice(1);
  };

  const breadcrumbs =
    segments.length === 0
      ? [{ label: 'Dashboard', href: '/' }]
      : segments.map((seg, idx) => ({
          label: formatSegmentLabel(seg, idx),
          href: '/' + segments.slice(0, idx + 1).join('/'),
        }));

  const currentPageLabel =
    pathname === '/'
      ? 'Coach Overview'
      : breadcrumbs[breadcrumbs.length - 1]?.label || 'Dashboard';

  const filteredCommands = useMemo(() => {
    const q = commandQuery.trim().toLowerCase();
    if (!q) return QUICK_COMMANDS;
    return QUICK_COMMANDS.filter(
      (cmd) =>
        cmd.label.toLowerCase().includes(q) ||
        cmd.hint.toLowerCase().includes(q) ||
        cmd.group.toLowerCase().includes(q)
    );
  }, [commandQuery]);

  const navigateFromCommand = (href: string) => {
    setCommandOpen(false);
    setCommandQuery('');
    router.push(href);
  };

  const renderSidebarInner = (isCollapsed: boolean) => (
    <div className="flex h-full flex-col justify-between px-3 py-4 text-sidebar-foreground">
      <div className="space-y-4">
        {/* Brand Workspace Header */}
        <div
          className={cn(
            'flex items-center',
            isCollapsed ? 'justify-center' : 'justify-between px-1.5'
          )}
        >
          <Link
            href={mode === 'client' ? '/client' : '/'}
            className="flex items-center gap-2.5 overflow-hidden"
          >
            <BrandLogoMark size={32} />
            {!isCollapsed && (
              <div className="min-w-0 leading-tight">
                <div className="text-[14px] font-semibold tracking-tight text-white">Upward</div>
                <div className="text-[11px] text-[#7E968F]">
                  {mode === 'trainer' ? 'Coach OS' : 'Client Portal'}
                </div>
              </div>
            )}
          </Link>

          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-[#90A59E] hover:bg-white/10 hover:text-white lg:hidden"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Recessed Command Search Trigger */}
        {mode === 'trainer' && (
          isCollapsed ? (
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              title="Search (⌘K)"
              aria-label="Open command search"
              className="mx-auto flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-[#8BA19A] transition-colors hover:bg-white/[0.08] hover:text-white"
            >
              <Search className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="flex h-9 w-full items-center justify-between gap-2 rounded-lg border border-white/[0.08] bg-white/[0.04] px-2.5 text-left text-xs text-[#8BA19A] transition-colors hover:border-white/[0.14] hover:bg-white/[0.07] hover:text-[#D5E3DE]"
            >
              <span className="flex min-w-0 items-center gap-2">
                <Search className="h-3.5 w-3.5 shrink-0 text-[#6F877F]" />
                <span className="truncate">Search clients, plans...</span>
              </span>
              <kbd className="shrink-0 rounded border border-white/[0.1] bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#A8BEB7]">
                ⌘K
              </kbd>
            </button>
          )
        )}

        {/* Grouped Navigation */}
        <div className="space-y-5 pt-1">
          {navGroups.map((group) => (
            <div key={group.title} className="space-y-1">
              {!isCollapsed && (
                <div className="px-2.5 pb-1 text-[11px] font-medium text-[#667F77]">
                  {group.title}
                </div>
              )}
              <nav className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isRoot = item.href === '/' || item.href === '/client';
                  const isActive = isRoot ? pathname === item.href : pathname.startsWith(item.href);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      title={isCollapsed ? item.label : undefined}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        'group relative flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[13px] font-medium transition-colors',
                        isCollapsed && 'justify-center px-0',
                        isActive
                          ? 'border border-white/[0.08] bg-[#16312A] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                          : 'border border-transparent text-[#90A59E] hover:bg-white/[0.05] hover:text-white'
                      )}
                    >
                      {isActive && !isCollapsed && (
                        <span className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-[#14B8A6]" />
                      )}
                      <Icon
                        className={cn(
                          'h-4 w-4 shrink-0 transition-colors',
                          isActive ? 'text-[#2DD4BF]' : 'text-[#738A82] group-hover:text-white'
                        )}
                      />
                      {!isCollapsed && <span className="truncate">{item.label}</span>}
                      {!isCollapsed &&
                        unreadCount > 0 &&
                        (item.href === '/messages' || item.href === '/client/messages') && (
                          <span className="ml-auto inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#14B8A6] px-1.5 text-[10px] font-bold text-[#042420]">
                            {unreadCount > 99 ? '99+' : unreadCount}
                          </span>
                        )}
                    </Link>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Coach Profile Card */}
      <div className="space-y-2 pt-3">
        <div
          className={cn(
            'rounded-xl border border-white/[0.08] bg-white/[0.03] transition-colors',
            isCollapsed ? 'flex flex-col items-center gap-2 p-2' : 'flex items-center gap-2.5 p-2.5'
          )}
        >
          <UserButton />
          {!isCollapsed && (
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-xs font-semibold text-white">{displayName}</p>
              <p className="truncate text-[11px] text-[#7E968F]">{emailOrPhone}</p>
            </div>
          )}

          <div className={cn('flex items-center', isCollapsed ? 'flex-col gap-1' : 'gap-0.5')}>
            {mode === 'trainer' && (
              <Link
                href="/settings/website"
                title="Settings"
                aria-label="Workspace settings"
                className="flex h-7 w-7 items-center justify-center rounded-md text-[#7E968F] transition-colors hover:bg-white/10 hover:text-white"
              >
                <Settings className="h-3.5 w-3.5" />
              </Link>
            )}
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden h-7 w-7 items-center justify-center rounded-md text-[#7E968F] transition-colors hover:bg-white/10 hover:text-white lg:flex"
            >
              {isCollapsed ? (
                <ChevronRight className="h-3.5 w-3.5" />
              ) : (
                <ChevronLeft className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#0B1915] dark:bg-[#060E0C] lg:p-2 lg:pl-0">
      {/* Desktop Obsidian-Forest Sidebar */}
      <aside
        className={cn(
          'hidden shrink-0 transition-[width] duration-200 lg:block',
          collapsed ? 'w-[72px]' : 'w-[252px]'
        )}
      >
        <div className="sticky top-0 h-[calc(100vh-16px)]">
          {renderSidebarInner(collapsed)}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-[264px] border-r border-white/[0.08] bg-[#0B1915]">
            {renderSidebarInner(false)}
          </aside>
        </div>
      )}

      {/* Inset Architectural Workspace Canvas */}
      <div className="flex min-h-screen min-w-0 flex-1 flex-col bg-background lg:min-h-[calc(100vh-16px)] lg:rounded-[14px] lg:border lg:border-white/[0.09] lg:shadow-[0_24px_60px_-24px_rgba(0,0,0,0.5)]">
        {/* Refined Translucent Top Header Bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b bg-card/90 px-4 backdrop-blur-md sm:px-6 lg:rounded-t-[14px]">
          <div className="flex min-w-0 items-center gap-2.5">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="hidden h-8 w-8 text-muted-foreground hover:text-foreground lg:inline-flex"
              onClick={() => setCollapsed((c) => !c)}
              aria-label="Toggle sidebar"
              title="Toggle sidebar"
            >
              <PanelLeft className="h-4 w-4" />
            </Button>

            <div className="hidden h-5 w-px bg-border sm:block" />

            {/* Two-Line Context Breadcrumb */}
            <div className="min-w-0 leading-tight">
              <nav
                aria-label="Breadcrumb"
                className="hidden items-center gap-1 text-[11px] text-muted-foreground sm:flex"
              >
                <Link href={mode === 'client' ? '/client' : '/'} className="hover:text-foreground">
                  Upward
                </Link>
                {breadcrumbs.map((crumb, idx) => (
                  <React.Fragment key={crumb.href}>
                    <span className="text-muted-foreground/50">/</span>
                    <Link
                      href={crumb.href}
                      className={cn(
                        'truncate transition-colors hover:text-foreground',
                        idx === breadcrumbs.length - 1 && 'text-foreground/80'
                      )}
                    >
                      {crumb.label}
                    </Link>
                  </React.Fragment>
                ))}
              </nav>
              <div className="flex items-center gap-1.5 text-[13px] font-semibold text-foreground">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#0D8075]" />
                <span className="truncate">{currentPageLabel}</span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Desktop Command Palette Trigger */}
            {mode === 'trainer' && (
              <button
                type="button"
                onClick={() => setCommandOpen(true)}
                className="hidden h-8 w-48 items-center justify-between gap-2 rounded-lg border bg-muted/40 px-2.5 text-xs text-muted-foreground transition-colors hover:bg-muted/80 hover:text-foreground md:flex lg:w-56"
              >
                <span className="flex items-center gap-2 truncate">
                  <Search className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Search anything...</span>
                </span>
                <kbd className="shrink-0 rounded border bg-card px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
                  ⌘K
                </kbd>
              </button>
            )}

            {/* Segmented Light / Dark Toggle */}
            <div
              className="hidden h-8 items-center rounded-lg border bg-muted/40 p-0.5 sm:inline-flex"
              role="group"
              aria-label="Theme switcher"
            >
              <button
                type="button"
                onClick={() => setTheme(false)}
                title="Light mode"
                aria-label="Light mode"
                className={cn(
                  'flex h-full w-7 items-center justify-center rounded-md transition-colors',
                  !dark
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Sun className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setTheme(true)}
                title="Dark mode"
                aria-label="Dark mode"
                className={cn(
                  'flex h-full w-7 items-center justify-center rounded-md transition-colors',
                  dark
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Moon className="h-3.5 w-3.5" />
              </button>
            </div>

            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 sm:hidden"
              onClick={() => setTheme(!dark)}
              aria-label="Toggle theme"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>

            {mode === 'trainer' && (
              <Link
                href="/messages"
                title="Messages inbox"
                aria-label="Messages inbox"
                className="flex h-8 w-8 items-center justify-center rounded-lg border bg-card text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
              >
                <Bell className="h-3.5 w-3.5" />
              </Link>
            )}

            <div className="hidden h-5 w-px bg-border sm:block" />

            {/* High-Contrast Quick Create Dropdown */}
            {mode === 'trainer' ? (
              <div className="relative" ref={createMenuRef}>
                <button
                  type="button"
                  onClick={() => setCreateMenuOpen((o) => !o)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#0B1915] px-3 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#152E27] dark:bg-[#0D8075] dark:hover:bg-[#0F766E]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Quick Create</span>
                  <ChevronDown className="h-3 w-3 opacity-80" />
                </button>

                {createMenuOpen && (
                  <div className="absolute right-0 top-10 z-50 w-56 overflow-hidden rounded-xl border bg-popover p-1.5 text-popover-foreground shadow-lg">
                    <div className="px-2.5 py-1.5 text-[11px] font-medium text-muted-foreground">
                      Quick actions
                    </div>
                    <Link
                      href="/plans/new"
                      onClick={() => setCreateMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors hover:bg-muted"
                    >
                      <ClipboardList className="h-3.5 w-3.5 text-primary" />
                      <div>
                        <div>New plan template</div>
                        <div className="text-[11px] font-normal text-muted-foreground">
                          Workout or IFCT diet
                        </div>
                      </div>
                    </Link>
                    <Link
                      href="/clients"
                      onClick={() => setCreateMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors hover:bg-muted"
                    >
                      <UserPlus className="h-3.5 w-3.5 text-primary" />
                      <div>
                        <div>Add or invite client</div>
                        <div className="text-[11px] font-normal text-muted-foreground">
                          Phone, email, or CSV
                        </div>
                      </div>
                    </Link>
                    <div className="my-1 border-t" />
                    <Link
                      href="/settings/website"
                      onClick={() => setCreateMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors hover:bg-muted"
                    >
                      <Globe className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>Brand website settings</span>
                    </Link>
                  </div>
                )}
              </div>
            ) : (
              <Button asChild size="sm" className="h-8 rounded-lg">
                <Link href="/client/workout">Start Workout</Link>
              </Button>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6">{children}</main>
      </div>

      {/* Real Command Palette Modal (⌘K / Ctrl+K) */}
      {mode === 'trainer' && (
        <Dialog
          open={commandOpen}
          onOpenChange={(open) => {
            setCommandOpen(open);
            if (!open) setCommandQuery('');
          }}
        >
          <DialogContent className="max-w-lg overflow-hidden p-0">
            <DialogHeader className="sr-only">
              <DialogTitle>Quick navigation</DialogTitle>
              <DialogDescription>Jump to any trainer page or quick action.</DialogDescription>
            </DialogHeader>
            <div className="flex items-center gap-2.5 border-b px-4 py-3">
              <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
              <Input
                autoFocus
                value={commandQuery}
                onChange={(e) => setCommandQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && filteredCommands.length > 0) {
                    e.preventDefault();
                    navigateFromCommand(filteredCommands[0].href);
                  }
                }}
                placeholder="Jump to clients, plans, leads, messages..."
                className="h-8 border-0 bg-transparent px-0 text-sm shadow-none focus-visible:ring-0"
              />
              <kbd className="rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                Esc
              </kbd>
            </div>
            <div className="max-h-72 overflow-y-auto p-2">
              {filteredCommands.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  No matching pages or actions.
                </div>
              ) : (
                ['Navigate', 'Actions'].map((groupName) => {
                  const groupItems = filteredCommands.filter((c) => c.group === groupName);
                  if (groupItems.length === 0) return null;
                  return (
                    <div key={groupName} className="mb-2 last:mb-0">
                      <div className="px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                        {groupName}
                      </div>
                      {groupItems.map((cmd) => {
                        const Icon = cmd.icon;
                        return (
                          <button
                            key={cmd.label}
                            type="button"
                            onClick={() => navigateFromCommand(cmd.href)}
                            className="flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-muted"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                              <div className="min-w-0">
                                <div className="truncate text-sm font-medium text-foreground">
                                  {cmd.label}
                                </div>
                                <div className="truncate text-xs text-muted-foreground">
                                  {cmd.hint}
                                </div>
                              </div>
                            </div>
                            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60" />
                          </button>
                        );
                      })}
                    </div>
                  );
                })
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
