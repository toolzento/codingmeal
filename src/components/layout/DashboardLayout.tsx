import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  Code2,
  Compass,
  FolderGit2,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Search,
  Settings,
  Shield,
  Sun,
  Trophy,
  User,
  Calendar,
  GraduationCap,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../contexts/ThemeContext';
import { GlobalSearchModal } from '../common/GlobalSearchModal';

interface DashboardLayoutProps {
  title: string;
  children: React.ReactNode;
}

export function DashboardLayout({ title, children }: DashboardLayoutProps) {
  const { profile, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const handleShortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  const navItems = [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/courses', label: 'Courses', icon: BookOpen },
    { to: '/paths', label: 'Learning Paths', icon: Compass },
    { to: '/playground', label: 'Playground', icon: Code2 },
    { to: '/projects', label: 'Project Hub', icon: FolderGit2 },
    { to: '/events', label: 'Events', icon: Calendar },
    { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
    { to: '/community', label: 'Community', icon: MessageSquare },
    { to: '/notifications', label: 'Notifications', icon: Bell },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  const linkStyle = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
      isActive
        ? 'bg-orange-500/10 text-orange-600 dark:text-orange-400'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
    }`;

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-[#0B0F17] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex h-16 items-center border-b border-slate-200 px-5 dark:border-slate-800">
          <Link to="/" className="font-display text-lg font-extrabold tracking-tight">
            CODING<span className="text-orange-500">MEAL</span>
          </Link>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Workspace navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink key={item.to} to={item.to} className={linkStyle}>
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}

          {(profile?.role === 'teacher' || profile?.role === 'admin') && (
            <div className="pt-3 mt-3 border-t border-slate-200 dark:border-slate-800 space-y-1">
              <NavLink to="/teacher" className={linkStyle}>
                <GraduationCap className="h-4 w-4 shrink-0 text-orange-500" />
                <span>Teacher Studio</span>
              </NavLink>
              {profile?.role === 'admin' && (
                <NavLink to="/admin" className={linkStyle}>
                  <Shield className="h-4 w-4 shrink-0 text-orange-500" />
                  <span>Admin Panel</span>
                </NavLink>
              )}
            </div>
          )}
        </nav>

        <div className="border-t border-slate-200 p-3 dark:border-slate-800">
          {profile && (
            <Link
              to={`/profile/${profile.username || 'me'}`}
              className="mb-2 flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-500/15 text-xs font-bold text-orange-600 dark:text-orange-400">
                {(profile.name || profile.username || 'CM').slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{profile.name || profile.username || 'Learner'}</p>
                <p className="truncate text-xs text-slate-500 tabular-nums dark:text-slate-400">
                  Lv.{profile.level ?? 1} · {Number(profile.total_xp ?? profile.points ?? 0).toLocaleString()} XP
                </p>
              </div>
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/50" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 flex w-64 flex-col bg-white dark:bg-[#111827]">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800">
              <Link to="/" className="font-display text-lg font-extrabold">
                CODING<span className="text-orange-500">MEAL</span>
              </Link>
              <button type="button" onClick={() => setSidebarOpen(false)} aria-label="Close sidebar">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto p-3">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setSidebarOpen(false)}
                    className={linkStyle}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
              {(profile?.role === 'teacher' || profile?.role === 'admin') && (
                <NavLink to="/teacher" onClick={() => setSidebarOpen(false)} className={linkStyle}>
                  <GraduationCap className="h-4 w-4 text-orange-500" />
                  <span>Teacher Studio</span>
                </NavLink>
              )}
              {profile?.role === 'admin' && (
                <NavLink to="/admin" onClick={() => setSidebarOpen(false)} className={linkStyle}>
                  <Shield className="h-4 w-4 text-orange-500" />
                  <span>Admin Panel</span>
                </NavLink>
              )}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Viewport */}
      <div className="flex min-w-0 flex-1 flex-col pb-16 lg:pb-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm sm:px-6 dark:border-slate-800 dark:bg-[#0B0F17]/95">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg border border-slate-200 p-2 lg:hidden dark:border-slate-800"
            >
              <Menu className="h-4 w-4" />
            </button>
            <h1 className="truncate text-base font-semibold text-slate-900 sm:text-lg dark:text-slate-100">
              {title}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Global search"
              className="flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Search className="h-4 w-4" />
              <span className="hidden md:inline">Search</span>
              <kbd className="hidden lg:inline rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                Ctrl K
              </kbd>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link
              to="/notifications"
              aria-label="Notifications"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Bell className="h-4 w-4" />
            </Link>
            {profile && (
              <Link
                to={`/profile/${profile.username}`}
                className="flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-semibold hover:bg-slate-100 dark:border-slate-800 dark:hover:bg-slate-800"
              >
                <User className="h-3.5 w-3.5 text-orange-500" />
                <span className="hidden sm:inline">{profile.username}</span>
              </Link>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation (within 15% mobile sticky cap) */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed bottom-0 left-0 right-0 z-30 flex h-14 items-center justify-around border-t border-slate-200 bg-white lg:hidden dark:border-slate-800 dark:bg-[#111827]"
      >
        <Link to="/dashboard" className="flex flex-col items-center gap-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
          <LayoutDashboard className="h-4 w-4" />
          <span>Home</span>
        </Link>
        <Link to="/courses" className="flex flex-col items-center gap-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
          <BookOpen className="h-4 w-4" />
          <span>Courses</span>
        </Link>
        <Link to="/playground" className="flex flex-col items-center gap-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
          <Code2 className="h-4 w-4" />
          <span>Practice</span>
        </Link>
        <Link to="/leaderboard" className="flex flex-col items-center gap-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
          <Trophy className="h-4 w-4" />
          <span>Ranks</span>
        </Link>
        <Link to="/settings" className="flex flex-col items-center gap-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
          <Settings className="h-4 w-4" />
          <span>Settings</span>
        </Link>
      </nav>
      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
