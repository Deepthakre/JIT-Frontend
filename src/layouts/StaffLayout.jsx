import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChefHat,
  QrCode,
  PackageCheck,
  Receipt,
  BarChart3,
  Radio,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { APP_NAME } from '../utils/constants';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

const STAFF_TABS = [
  { id: 'queue', label: 'Live Queue', icon: ChefHat },
  { id: 'scanner', label: 'QR Verification', icon: QrCode },
  { id: 'stock', label: 'Stock Control', icon: PackageCheck },
  { id: 'counter', label: 'Counter Sale', icon: Receipt },
  { id: 'summary', label: 'Daily Summary', icon: BarChart3 },
];

export default function StaffLayout({ activeTab = 'queue', onTabChange, children }) {
  const { user, logout } = useAuth();
  const { connected } = useSocket();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-800 bg-slate-900 px-4 text-white lg:hidden">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600">
            <ChefHat className="h-5 w-5" />
          </div>
          <div>
            <p className="font-display text-sm font-bold leading-tight">Staff Kitchen Desk</p>
            <p className="text-[11px] text-slate-400">{APP_NAME}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen((v) => !v)}
          className="rounded-xl p-2 text-slate-300 hover:bg-slate-800"
          aria-label="Toggle staff menu"
        >
          {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 transform bg-slate-900 text-slate-100 transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-full flex-col justify-between p-4">
          <div>
            <Link to="/" className="hidden lg:flex items-center gap-3 px-2 py-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white">
                <ChefHat className="h-5 w-5" />
              </div>
              <div>
                <p className="font-display text-sm font-bold text-white">Staff Counter</p>
                <p className="text-xs text-slate-400">JIT Smart Canteen</p>
              </div>
            </Link>

            <div className="mt-4 rounded-xl border border-slate-800 bg-slate-800/60 px-3 py-2.5">
              <div className={`flex items-center gap-2 text-xs font-medium ${connected ? 'text-emerald-400' : 'text-amber-400'}`}>
                <Radio className="h-3.5 w-3.5 animate-pulse" />
                <span>{connected ? 'Live Queue Connected' : 'Reconnecting...'}</span>
              </div>
              <p className="mt-0.5 text-[11px] text-slate-400 truncate">
                {user?.name || 'Canteen Staff'}
              </p>
            </div>

            <nav className="mt-6 space-y-1">
              {STAFF_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      onTabChange?.(tab.id);
                      setSidebarOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                      active
                        ? 'bg-brand-600 text-white shadow-sm'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={logout}
              className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Backdrop on mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Area */}
      <div className="flex-1 overflow-x-hidden">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}</div>
      </div>
    </div>
  );
}
