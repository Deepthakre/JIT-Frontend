import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Utensils,
  Tags,
  History,
  Clock,
  ShieldAlert,
  MessageSquareWarning,
  ClipboardList,
  FileSpreadsheet,
  Users,
  ScrollText,
  Settings,
  Menu,
  X,
  LogOut,
  ExternalLink,
} from 'lucide-react';
import { INSTITUTION_NAME } from '../utils/constants';
import { useAuth } from '../context/AuthContext';

const ADMIN_GROUPS = [
  {
    title: 'Overview',
    items: [{ id: 'overview', label: 'Analytics Dashboard', icon: LayoutDashboard }],
  },
  {
    title: 'Menu & Pricing',
    items: [
      { id: 'menu', label: 'Menu Management', icon: Utensils },
      { id: 'categories', label: 'Categories', icon: Tags },
      { id: 'price-history', label: 'Price History', icon: History },
    ],
  },
  {
    title: 'Operations',
    items: [
      { id: 'slots', label: 'Time Slots & Holidays', icon: Clock },
      { id: 'orders', label: 'Orders Management', icon: ClipboardList },
    ],
  },
  {
    title: 'Quality & Feedback',
    items: [
      { id: 'quality', label: 'Quality Monitoring', icon: ShieldAlert },
      { id: 'complaints', label: 'Complaints', icon: MessageSquareWarning },
    ],
  },
  {
    title: 'Governance & Reports',
    items: [
      { id: 'ledger', label: 'Sales Ledger & Exports', icon: FileSpreadsheet },
      { id: 'users', label: 'Staff & Students', icon: Users },
      { id: 'audit', label: 'Audit Logs', icon: ScrollText },
      { id: 'settings', label: 'System Settings', icon: Settings },
    ],
  },
];

export default function AdminLayout({ activeSection = 'overview', onSectionChange, children }) {
  const { user, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:w-64 lg:translate-x-0 ${
          drawerOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white font-display text-sm font-bold">
              JIT
            </div>
            <div>
              <p className="font-display text-sm font-bold text-slate-900 leading-tight">
                Committee Admin
              </p>
              <p className="text-[11px] text-slate-500 leading-tight">Quality & Operations</p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5 scrollbar-thin">
          {ADMIN_GROUPS.map((group) => (
            <div key={group.title}>
              <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {group.title}
              </p>
              <div className="mt-1.5 space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSectionChange?.(item.id);
                        setDrawerOpen(false);
                      }}
                      className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                        active
                          ? 'bg-brand-50 text-brand-700 font-semibold'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          active ? 'text-brand-600' : 'text-slate-400'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-slate-100 p-3 space-y-1">
          <Link
            to="/price-list"
            className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
          >
            <span>Public Price List</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out ({user?.name?.split(' ')[0] || 'Admin'})
          </button>
        </div>
      </aside>

      {drawerOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      {/* Main Workspace */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="font-display text-base font-bold text-slate-900 sm:text-lg">
                {INSTITUTION_NAME}
              </h1>
              <p className="hidden text-xs text-slate-500 sm:block">
                Smart Canteen Management & Food Quality Committee Console
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
              Admin Workspace
            </span>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
