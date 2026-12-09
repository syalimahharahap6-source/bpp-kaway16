import React, { useState } from 'react';
import {
  LayoutDashboard,
  Users,
  UserCheck,
  ClipboardEdit,
  FileSpreadsheet,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { ScreenId } from '../types';
import { KementanLogo } from './KementanLogo';

interface SystemSidebarLayoutProps {
  activeScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  onLogout: () => Promise<void>;
  pageTitle: string;
  loggedInUser: string;
  userEmail?: string;
  children: React.ReactNode;
}

const SIDEBAR_ITEMS: {
  id: ScreenId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'kelompok-tani', label: 'Data Kelompok Tani', icon: Users },
  { id: 'anggota', label: 'Data Anggota', icon: UserCheck },
  { id: 'kegiatan', label: 'Pencatatan Kegiatan', icon: ClipboardEdit },
  { id: 'laporan', label: 'Laporan Bulanan', icon: FileSpreadsheet },
];

export const SystemSidebarLayout: React.FC<SystemSidebarLayoutProps> = ({
  activeScreen,
  onNavigate,
  onLogout,
  pageTitle,
  loggedInUser,
  userEmail,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (screen: ScreenId) => {
    onNavigate(screen);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-100">
      <div className="no-print flex lg:hidden items-center justify-between px-4 py-3 bg-[#14532D] text-white border-b border-emerald-950">
        <div className="flex items-center gap-2.5">
          <KementanLogo className="w-9 h-9 shrink-0" />
          <div>
            <div className="font-display font-bold text-sm leading-tight">BPP Kaway XVI</div>
            <div className="text-[11px] text-amber-200">Balai Penyuluh Pertanian</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          className="p-2 rounded-lg border border-emerald-800 bg-[#0F3F22] text-emerald-100 hover:bg-emerald-900 shadow-xs cursor-pointer transition-all"
          aria-label="Buka Menu Navigasi"
        >
          {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
        </button>
      </div>

      <aside
        className={`no-print ${
          mobileMenuOpen ? 'flex' : 'hidden'
        } lg:flex flex-col justify-between w-full lg:w-64 shrink-0 bg-[#14532D] text-emerald-50 border-b lg:border-b-0 lg:border-r border-emerald-950`}
      >
        <div>
          <div className="px-5 py-5 border-b border-emerald-900/90 bg-[#0F3F22]/75">
            <div className="flex items-center gap-3">
              <KementanLogo className="w-11 h-11 shrink-0" />
              <div className="min-w-0">
                <div className="font-display text-sm font-bold text-white truncate">
                  BPP Kaway XVI
                </div>
                <div className="text-[11px] text-amber-200 truncate">
                  Balai Penyuluh Pertanian
                </div>
              </div>
            </div>
          </div>

          <nav className="p-3 space-y-1" aria-label="Menu Utama Sistem">
            <div className="px-3 py-1.5 text-[11px] font-mono text-emerald-200/80">
              Navigasi Sistem
            </div>
            {SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeScreen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-left rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-[#166534] text-white border border-amber-300/45 shadow-xs'
                      : 'text-emerald-100/90 hover:bg-[#0F3F22] hover:text-white border border-transparent'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-3.5 border-t border-emerald-900/90 space-y-3 bg-[#0F3F22]/60">
          <div className="px-1 space-y-0.5">
            <div className="text-xs font-semibold text-white truncate">{loggedInUser}</div>
            {userEmail ? (
              <div className="text-[11px] font-mono text-emerald-200/80 truncate">{userEmail}</div>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              void onLogout();
            }}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium rounded-lg text-emerald-50 bg-[#0F3F22] hover:bg-[#0A2F19] border border-emerald-800 shadow-xs active:shadow-inner cursor-pointer transition-all whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>Keluar Akun</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Context Header */}
        <header className="no-print bg-white border-b border-slate-200 px-5 sm:px-8 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-2.5 text-sm min-w-0">
            <span className="text-slate-500 hidden sm:inline whitespace-nowrap">
              Portal Penyuluhan
            </span>
            <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
              /
            </span>
            <h1 className="font-display text-base sm:text-lg font-bold text-slate-900 truncate">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-600 shrink-0">
            <span className="hidden md:inline text-slate-500">Kecamatan Kaway XVI</span>
            <span className="hidden md:inline text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="font-semibold text-slate-900 whitespace-nowrap">{loggedInUser}</span>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-5 sm:p-7 max-w-[1280px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
