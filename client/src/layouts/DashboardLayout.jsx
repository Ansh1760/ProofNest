import { useState, useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  LayoutDashboard,
  FolderLock,
  Scale,
  Clock,
  Bell,
  Share2,
  Trash2,
  Settings,
  Search,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  User as UserIcon,
  Plus,
} from 'lucide-react';
import { Logo } from '../components/Logo';
import { ThemeToggle } from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/records', label: 'My Records', icon: FolderLock },
  { to: '/disputes', label: 'Disputes', icon: Scale },
  { to: '/reminders', label: 'Reminders', icon: Clock },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/shared-links', label: 'Shared Links', icon: Share2 },
  { to: '/trash', label: 'Trash', icon: Trash2 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(searchQuery.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const { data: notifData } = useQuery({
    queryKey: ['notifications-badge'],
    queryFn: async () => (await api.get('/notifications?unreadOnly=true')).data,
    refetchInterval: 60000,
  });

  const { data: searchResults } = useQuery({
    queryKey: ['global-search', debouncedQuery],
    queryFn: async () => (await api.get(`/search?q=${encodeURIComponent(debouncedQuery)}`)).data,
    enabled: debouncedQuery.length >= 2,
  });

  const unreadCount = notifData?.unreadCount || 0;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const renderNavLinks = (onClickItem) => (
    <nav className="flex-1 space-y-0.5 px-2.5 py-3" aria-label="Main Navigation">
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={onClickItem}
          className={({ isActive }) =>
            `group flex items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-[13px] font-medium transition-all duration-150 min-h-[36px] ${
              isActive
                ? 'bg-[#5E6AD2]/10 text-[#5E6AD2] dark:bg-[#5E6AD2]/15 dark:text-indigo-300'
                : 'text-zinc-600 hover:bg-zinc-200/60 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/60 dark:hover:text-zinc-100'
            } ${collapsed ? 'lg:justify-center lg:px-2' : ''}`
          }
          title={collapsed ? label : undefined}
        >
          <Icon className="h-4 w-4 shrink-0" />
          <span className={collapsed ? 'lg:hidden' : ''}>{label}</span>
          {to === '/notifications' && unreadCount > 0 && (
            <span
              className={`ml-auto rounded-full bg-[#5E6AD2] px-1.5 py-0.5 text-[10px] font-semibold text-white ${
                collapsed ? 'lg:hidden' : ''
              }`}
            >
              {unreadCount}
            </span>
          )}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-[#FAFAFA] text-zinc-900 dark:bg-[#09090B] dark:text-zinc-100">
      {/* Minimal Light Desktop Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col border-r border-zinc-200/80 bg-[#F4F4F5]/80 dark:border-zinc-800/80 dark:bg-[#111114] transition-all duration-200 shrink-0 ${
          collapsed ? 'w-[64px]' : 'w-60'
        }`}
      >
        <div className="flex h-14 items-center justify-between px-3.5 border-b border-zinc-200/70 dark:border-zinc-800/80">
          {!collapsed && (
            <Link to="/dashboard" className="focus:outline-none">
              <Logo size="md" />
            </Link>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className={`rounded-[8px] p-1.5 text-zinc-500 hover:bg-zinc-200/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 ${
              collapsed ? 'mx-auto' : ''
            }`}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        <div className="px-2.5 pt-3">
          <Link
            to="/records/new"
            className={`pn-btn-primary w-full text-[13px] min-h-[36px] ${
              collapsed ? 'px-0' : ''
            }`}
            title="Add New Record"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span className={collapsed ? 'lg:hidden' : ''}>New Record</span>
          </Link>
        </div>

        {renderNavLinks()}

        {!collapsed && (
          <div className="p-3 border-t border-zinc-200/70 dark:border-zinc-800/80">
            <div className="rounded-[10px] bg-white/80 border border-zinc-200/70 px-3 py-2 dark:bg-zinc-900/70 dark:border-zinc-800">
              <p className="text-[11px] font-medium text-zinc-700 dark:text-zinc-300 truncate">
                {user?.name}
              </p>
              <p className="text-[10px] text-zinc-400 truncate">{user?.email}</p>
            </div>
          </div>
        )}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-zinc-950/30 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 max-w-[82vw] flex-col border-r border-zinc-200 bg-[#FAFAFA] dark:border-zinc-800 dark:bg-[#111114] h-full shadow-2xl">
            <div className="flex h-14 items-center justify-between px-4 border-b border-zinc-200/80 dark:border-zinc-800">
              <Logo size="md" />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-[8px] p-1.5 text-zinc-500 hover:bg-zinc-200/70 dark:text-zinc-400 dark:hover:bg-zinc-800"
                aria-label="Close navigation menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="px-2.5 pt-3">
              <Link
                to="/records/new"
                onClick={() => setMobileOpen(false)}
                className="pn-btn-primary w-full text-[13px]"
              >
                <Plus className="h-4 w-4" />
                <span>New Record</span>
              </Link>
            </div>
            {renderNavLinks(() => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b pn-glass px-4 sm:px-6">
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-[10px] border border-zinc-200 bg-white p-2 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 min-h-[38px] min-w-[38px] flex items-center justify-center"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            {/* Compact Global Search */}
            <div ref={searchRef} className="relative flex-1 max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
              <input
                type="search"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder="Search records, docs, disputes..."
                aria-label="Global search"
                className="w-full rounded-[10px] border border-zinc-200/90 bg-zinc-100/70 pl-8.5 pr-3 py-1.5 text-[13px] text-zinc-900 placeholder:text-zinc-400 transition focus:border-[#5E6AD2] focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900/80 dark:text-zinc-100 dark:focus:bg-zinc-900 min-h-[36px]"
              />

              {searchOpen && debouncedQuery.length >= 2 && (
                <div className="absolute left-0 right-0 mt-1.5 rounded-[12px] border border-zinc-200 bg-white/95 backdrop-blur-md shadow-xl z-40 max-h-80 overflow-y-auto p-2 dark:border-zinc-800 dark:bg-zinc-900/95">
                  {!searchResults ? (
                    <p className="p-3 text-xs text-zinc-500">Searching...</p>
                  ) : searchResults.records?.length === 0 &&
                    searchResults.documents?.length === 0 &&
                    searchResults.disputes?.length === 0 ? (
                    <p className="p-3 text-xs text-zinc-500">No matching results found.</p>
                  ) : (
                    <div className="space-y-2 text-sm">
                      {searchResults.records?.length > 0 && (
                        <div>
                          <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                            Records
                          </p>
                          {searchResults.records.map((r) => (
                            <button
                              key={r._id}
                              type="button"
                              onClick={() => {
                                setSearchOpen(false);
                                navigate(`/records/${r._id}`);
                              }}
                              className="w-full text-left px-2.5 py-1.5 rounded-[8px] hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-between text-[13px]"
                            >
                              <span className="truncate font-medium">{r.title}</span>
                              <span className="text-[11px] text-zinc-400 capitalize ml-2">{r.category}</span>
                            </button>
                          ))}
                        </div>
                      )}
                      {searchResults.documents?.length > 0 && (
                        <div>
                          <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                            Documents
                          </p>
                          {searchResults.documents.map((d) => (
                            <button
                              key={d._id}
                              type="button"
                              onClick={() => {
                                setSearchOpen(false);
                                navigate(`/records/${d.recordId?._id || d.recordId}`);
                              }}
                              className="w-full text-left px-2.5 py-1.5 rounded-[8px] hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-between text-[13px]"
                            >
                              <span className="truncate">{d.displayName}</span>
                              <span className="text-[11px] text-zinc-400 ml-2">Doc</span>
                            </button>
                          ))}
                        </div>
                      )}
                      {searchResults.disputes?.length > 0 && (
                        <div>
                          <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                            Disputes
                          </p>
                          {searchResults.disputes.map((disp) => (
                            <button
                              key={disp._id}
                              type="button"
                              onClick={() => {
                                setSearchOpen(false);
                                navigate(`/disputes/${disp._id}`);
                              }}
                              className="w-full text-left px-2.5 py-1.5 rounded-[8px] hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-between text-[13px]"
                            >
                              <span className="truncate">{disp.title}</span>
                              <span className="text-[11px] text-zinc-400 ml-2">Dispute</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle />

            <Link
              to="/notifications"
              className="relative inline-flex items-center justify-center rounded-[10px] border border-zinc-200 bg-white p-2 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 min-h-[38px] min-w-[38px]"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#5E6AD2] ring-2 ring-white dark:ring-zinc-900" />
              )}
            </Link>

            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((o) => !o)}
                className="flex items-center gap-2 rounded-[10px] border border-zinc-200 bg-white px-2.5 py-1.5 text-[13px] hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:bg-zinc-800 min-h-[38px]"
                aria-expanded={profileOpen}
                aria-haspopup="menu"
              >
                <div className="h-6 w-6 rounded-full bg-[#5E6AD2]/15 text-[#5E6AD2] dark:text-indigo-300 flex items-center justify-center text-xs font-semibold">
                  {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                </div>
                <span className="hidden sm:inline font-medium text-zinc-700 dark:text-zinc-200 max-w-[110px] truncate">
                  {user?.name}
                </span>
              </button>

              {profileOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 rounded-[12px] border border-zinc-200 bg-white/95 backdrop-blur-md py-1.5 shadow-xl z-40 dark:border-zinc-800 dark:bg-zinc-900/95"
                >
                  <div className="px-3.5 py-2 border-b border-zinc-100 dark:border-zinc-800">
                    <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                      {user?.name}
                    </p>
                    <p className="text-[11px] text-zinc-500 truncate">{user?.email}</p>
                  </div>
                  <Link
                    to="/settings"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 px-3.5 py-2 text-[13px] text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  >
                    <UserIcon className="h-3.5 w-3.5 text-zinc-400" />
                    Profile & Security
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-3.5 py-2 text-[13px] text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40 text-left"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
