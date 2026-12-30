import React, { useEffect, useMemo, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { UserButton, useUser } from '@clerk/clerk-react';
import {
  Apple,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  LayoutDashboard,
  Menu,
  Moon,
  PanelLeft,
  PlaySquare,
  Search,
  Shield,
  Sun,
  UserCheck,
  UserCog,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button, Input, Modal } from '@/components/ui/primitives';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ADMIN_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Overview',
    items: [{ to: '/', label: 'Platform Overview', icon: LayoutDashboard }],
  },
  {
    title: 'Directory',
    items: [
      { to: '/users', label: 'All Users', icon: Users },
      { to: '/trainers', label: 'Trainers & Clients', icon: UserCheck },
      { to: '/clients', label: 'All Clients', icon: UserCog },
    ],
  },
  {
    title: 'Media & Catalog',
    items: [
      { to: '/foods', label: 'Food Database', icon: Apple },
      { to: '/exercises', label: 'Workout Exercises', icon: Dumbbell },
      { to: '/diets', label: 'Diets & Recipes', icon: UtensilsCrossed },
      { to: '/workouts', label: 'Programs & Classes', icon: PlaySquare },
    ],
  },
];

const SEGMENT_LABELS: Record<string, string> = {
  users: 'All Users',
  trainers: 'Trainers & Clients',
  clients: 'All Clients',
  foods: 'Food Database',
  exercises: 'Workout Exercises',
  diets: 'Diets & Recipes',
  workouts: 'Programs & Classes',
};

const COMMAND_ITEMS = ADMIN_GROUPS.flatMap((g) => g.items.map((it) => ({ ...it, group: g.title })));

export function AdminShell() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user } = useUser();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [dark, setDark] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState('');

  useEffect(() => {
    setDark(document.documentElement.classList.contains('dark'));
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const setTheme = (nextDark: boolean) => {
    setDark(nextDark);
    document.documentElement.classList.toggle('dark', nextDark);
  };

  const displayName =
    user?.fullName || user?.firstName || user?.primaryEmailAddress?.emailAddress || 'Admin';
  const email = user?.primaryEmailAddress?.emailAddress || 'admin@fitpro.com';

  const segments = pathname.split('/').filter(Boolean);
  const breadcrumbs =
    segments.length === 0
      ? [{ label: 'Platform Overview', to: '/' }]
      : segments.map((seg, idx) => ({
          label:
            SEGMENT_LABELS[seg] ||
            (/^[a-f0-9]{24}$/i.test(seg)
              ? 'Trainer Clients'
              : seg.charAt(0).toUpperCase() + seg.slice(1)),
          to: '/' + segments.slice(0, idx + 1).join('/'),
        }));
  const currentTitle = breadcrumbs[breadcrumbs.length - 1]?.label || 'Admin OS';

  const filteredCommands = useMemo(() => {
    const q = commandQuery.trim().toLowerCase();
    if (!q) return COMMAND_ITEMS;
    return COMMAND_ITEMS.filter(
      (c) => c.label.toLowerCase().includes(q) || c.group.toLowerCase().includes(q)
    );
  }, [commandQuery]);

  const renderSidebar = (isCollapsed: boolean) => (
    <div className="flex h-full flex-col justify-between px-3 py-4 text-slate-100">
      <div className="space-y-4">
        <div
          className={cn(
            'flex items-center',
            isCollapsed ? 'justify-center' : 'justify-between px-1.5'
          )}
        >
          <Link to="/" className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0D8075] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
              <Shield className="h-4 w-4" />
            </div>
            {!isCollapsed && (
              <div className="min-w-0 leading-tight">
                <div className="text-[14px] font-semibold tracking-tight text-white">FitPro</div>
                <div className="text-[11px] text-[#7E968F]">Admin OS</div>
              </div>
            )}
          </Link>

          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-[#90A59E] hover:bg-white/10 hover:text-white lg:hidden"
            onClick={() => setMobileOpen(false)}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {isCollapsed ? (
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            title="Search (⌘K)"
            className="mx-auto flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-[#8BA19A] hover:bg-white/[0.08] hover:text-white"
          >
            <Search className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="flex h-9 w-full items-center justify-between gap-2 rounded-lg border border-white/[0.08] bg-white/[0.04] px-2.5 text-left text-xs text-[#8BA19A] transition-colors hover:border-white/[0.14] hover:bg-white/[0.07] hover:text-white"
          >
            <span className="flex min-w-0 items-center gap-2">
              <Search className="h-3.5 w-3.5 shrink-0 text-[#6F877F]" />
              <span className="truncate">Jump to module...</span>
            </span>
            <kbd className="shrink-0 rounded border border-white/[0.1] bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#A8BEB7]">
              ⌘K
            </kbd>
          </button>
        )}

        <div className="space-y-5 pt-1">
          {ADMIN_GROUPS.map((group) => (
            <div key={group.title} className="space-y-1">
              {!isCollapsed && (
                <div className="px-2.5 pb-1 text-[11px] font-medium text-[#667F77]">
                  {group.title}
                </div>
              )}
              <nav className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    item.to === '/' ? pathname === '/' : pathname.startsWith(item.to);

                  return (
                    <Link
                      key={item.to}
                      to={item.to}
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
                          'h-4 w-4 shrink-0',
                          isActive ? 'text-[#2DD4BF]' : 'text-[#738A82] group-hover:text-white'
                        )}
                      />
                      {!isCollapsed && <span className="truncate">{item.label}</span>}
                    </Link>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>
      </div>

      <div className="pt-3">
        <div
          className={cn(
            'rounded-xl border border-white/[0.08] bg-white/[0.03]',
            isCollapsed ? 'flex flex-col items-center gap-2 p-2' : 'flex items-center gap-2.5 p-2.5'
          )}
        >
          <UserButton />
          {!isCollapsed && (
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-xs font-semibold text-white">{displayName}</p>
              <p className="truncate text-[11px] text-[#7E968F]">{email}</p>
            </div>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden h-7 w-7 items-center justify-center rounded-md text-[#7E968F] hover:bg-white/10 hover:text-white lg:flex"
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
  );

  return (
    <div className="flex min-h-screen bg-[#0B1915] dark:bg-[#060E0C] lg:p-2 lg:pl-0">
      <aside
        className={cn(
          'hidden shrink-0 transition-[width] duration-200 lg:block',
          collapsed ? 'w-[72px]' : 'w-[252px]'
        )}
      >
        <div className="sticky top-0 h-[calc(100vh-16px)]">{renderSidebar(collapsed)}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-[264px] border-r border-white/[0.08] bg-[#0B1915]">
            {renderSidebar(false)}
          </aside>
        </div>
      )}

      <div className="flex min-h-screen min-w-0 flex-1 flex-col bg-background lg:min-h-[calc(100vh-16px)] lg:rounded-[14px] lg:border lg:border-white/[0.09] lg:shadow-[0_24px_60px_-24px_rgba(0,0,0,0.5)]">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b bg-card/90 px-4 backdrop-blur-md sm:px-6 lg:rounded-t-[14px]">
          <div className="flex min-w-0 items-center gap-2.5">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 lg:hidden"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-4 w-4" />
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="hidden h-8 w-8 text-muted-foreground hover:text-foreground lg:inline-flex"
              onClick={() => setCollapsed((c) => !c)}
            >
              <PanelLeft className="h-4 w-4" />
            </Button>

            <div className="hidden h-5 w-px bg-border sm:block" />

            <div className="min-w-0 leading-tight">
              <nav className="hidden items-center gap-1 text-[11px] text-muted-foreground sm:flex">
                <Link to="/" className="hover:text-foreground">
                  FitPro Admin
                </Link>
                {breadcrumbs.map((c, idx) => (
                  <React.Fragment key={c.to}>
                    <span className="text-muted-foreground/50">/</span>
                    <Link
                      to={c.to}
                      className={cn(
                        'truncate hover:text-foreground',
                        idx === breadcrumbs.length - 1 && 'text-foreground/80'
                      )}
                    >
                      {c.label}
                    </Link>
                  </React.Fragment>
                ))}
              </nav>
              <div className="flex items-center gap-1.5 text-[13px] font-semibold text-foreground">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0D8075]" />
                <span className="truncate">{currentTitle}</span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="hidden h-8 w-48 items-center justify-between gap-2 rounded-lg border bg-muted/40 px-2.5 text-xs text-muted-foreground hover:bg-muted/80 hover:text-foreground md:flex"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="h-3.5 w-3.5" />
                <span className="truncate">Search modules...</span>
              </span>
              <kbd className="rounded border bg-card px-1.5 py-0.5 font-mono text-[10px]">⌘K</kbd>
            </button>

            <div className="hidden h-8 items-center rounded-lg border bg-muted/40 p-0.5 sm:inline-flex">
              <button
                type="button"
                onClick={() => setTheme(false)}
                className={cn(
                  'flex h-full w-7 items-center justify-center rounded-md',
                  !dark ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
                )}
                aria-label="Light mode"
              >
                <Sun className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setTheme(true)}
                className={cn(
                  'flex h-full w-7 items-center justify-center rounded-md',
                  dark ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
                )}
                aria-label="Dark mode"
              >
                <Moon className="h-3.5 w-3.5" />
              </button>
            </div>

            <span className="hidden items-center gap-1.5 rounded-md border border-primary/30 bg-primary/10 px-2 py-1 font-mono text-[10px] font-semibold uppercase text-primary sm:inline-flex">
              <Shield className="h-3 w-3" />
              Admin
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>

      <Modal
        open={commandOpen}
        onClose={() => {
          setCommandOpen(false);
          setCommandQuery('');
        }}
        title="Admin Quick Jump"
        maxWidth="max-w-lg"
      >
        <div className="space-y-3">
          <Input
            autoFocus
            value={commandQuery}
            onChange={(e) => setCommandQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && filteredCommands.length > 0) {
                e.preventDefault();
                setCommandOpen(false);
                setCommandQuery('');
                navigate(filteredCommands[0].to);
              }
            }}
            placeholder="Jump to users, trainers, foods, exercises..."
          />
          <div className="max-h-72 divide-y overflow-y-auto rounded-md border">
            {filteredCommands.map((cmd) => {
              const Icon = cmd.icon;
              return (
                <button
                  key={cmd.to}
                  type="button"
                  onClick={() => {
                    setCommandOpen(false);
                    setCommandQuery('');
                    navigate(cmd.to);
                  }}
                  className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-sm hover:bg-muted/50"
                >
                  <span className="flex items-center gap-2.5 font-medium text-foreground">
                    <Icon className="h-4 w-4 text-muted-foreground" />
                    {cmd.label}
                  </span>
                  <span className="text-[11px] text-muted-foreground">{cmd.group}</span>
                </button>
              );
            })}
          </div>
        </div>
      </Modal>
    </div>
  );
}
