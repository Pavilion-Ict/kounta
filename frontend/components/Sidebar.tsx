"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { 
  LayoutDashboard, 
  Package, 
  Box, 
  CircleDollarSign,
  ChevronLeft,
  ChevronRight,
  Menu,
  LogOut,
  Plus,
  Settings,
  Receipt
} from "lucide-react";
import { clearAuthToken } from "@/lib/authCookie";
import { useOrganization } from "@/components/providers/OrganizationProvider";

const navItems = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Fixed Cost Product", href: "/fixed-cost-product", icon: Package },
  { name: "Non-Fixed Cost", href: "/non-fixed-cost-product", icon: Box },
  { name: "Additional Income/Exp", href: "/income-expenses", icon: CircleDollarSign },
  { name: "Unpaid Balances", href: "/unpaid-balances", icon: Receipt },
  { name: "Settings", href: "/settings", icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [showOrgMenu, setShowOrgMenu] = useState(false);
  const { currentOrg, organizations, switchOrganization } = useOrganization();

  const isAuthPage = pathname.startsWith('/login') || 
                     pathname.startsWith('/signup') || 
                     pathname.startsWith('/forgot-password') || 
                     pathname.startsWith('/reset-password') || 
                     pathname.startsWith('/onboarding');

  if (isAuthPage) return null;

  const handleLogout = async () => {
    setIsLoggingOut(true);
    clearAuthToken();
    router.push('/login');
    router.refresh();
  };

  const userInitials = currentOrg?.name?.slice(0, 2).toUpperCase() ?? 'KT';

  return (
    <>
      {/* Mobile Toggle Button */}
      <button 
        className="md:hidden fixed top-4 left-4 z-50 p-2 bg-surface rounded-lg shadow-md border border-line"
        onClick={() => setIsMobileOpen(!isMobileOpen)}
      >
        <Menu className="w-5 h-5 text-ink" />
      </button>

      {/* Overlay for mobile */}
      {isMobileOpen && (
        <div 
          className="md:hidden fixed inset-0 bg-black/50 z-40"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside 
        className={`
          fixed md:sticky top-0 left-0 z-40 h-screen bg-surface border-r border-line 
          transition-all duration-300 ease-in-out flex flex-col shadow-[4px_0_24px_rgba(0,0,0,0.25)]
          ${isCollapsed ? 'w-[80px]' : 'w-[260px]'}
          ${isMobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}
      >
        {/* Header/Logo area */}
        <div className="h-20 flex items-center justify-between px-6 border-b border-line">
          <div className={`flex items-center gap-3 overflow-hidden transition-opacity duration-300 ${isCollapsed ? 'opacity-0 w-0 hidden' : 'opacity-100 w-auto'}`}>
            <img src="/icon.png" alt="Logo" className="w-8 h-8 object-contain" />
            <span className="font-bold text-xl text-primary-text tracking-tight">Kounta</span>
          </div>
          {isCollapsed && (
            <img src="/icon.png" alt="Logo" className="w-8 h-8 object-contain mx-auto" />
          )}
          
          <button 
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="hidden md:flex absolute -right-3 top-6 bg-surface border border-line rounded-full p-1.5 hover:bg-surface-subtle text-muted hover:text-primary-text transition-colors shadow-sm"
          >
            {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>

        {/* Organization Switcher */}
        {!isCollapsed && currentOrg && (
          <div className="px-4 py-3 border-b border-line">
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  if (organizations.length > 1) setShowOrgMenu(!showOrgMenu);
                }}
                className="flex flex-1 items-center gap-2.5 rounded-xl border border-line bg-bg px-3 py-2.5 text-left shadow-sm transition hover:bg-surface-subtle min-w-0"
              >
                {currentOrg.logo_url ? (
                  <img src={currentOrg.logo_url} alt={currentOrg.name} className="h-7 w-7 shrink-0 rounded-lg object-cover" />
                ) : (
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary text-xs font-bold text-white">
                    {currentOrg.name.charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-ink">{currentOrg.name}</span>
                  <span className="block text-[11px] text-muted capitalize">{currentOrg.role}</span>
                </span>
                {organizations.length > 1 && (
                  <ChevronRight size={14} className={`shrink-0 text-muted transition-transform ${showOrgMenu ? 'rotate-90' : ''}`} />
                )}
              </button>
              <Link
                href="/onboarding"
                title="Create new organization"
                className="shrink-0 w-9 h-9 rounded-lg border border-line bg-bg hover:bg-primary-tint flex items-center justify-center text-muted hover:text-primary-text transition-colors shadow-sm"
              >
                <Plus size={14} />
              </Link>
            </div>
            {/* Org dropdown */}
            {showOrgMenu && organizations.length > 1 && (
              <div className="mt-2 rounded-xl border border-line bg-surface shadow-lg overflow-hidden">
                {organizations.map((org) => (
                  <button
                    key={org.id}
                    onClick={() => {
                      switchOrganization(org.id);
                      setShowOrgMenu(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-left text-sm transition hover:bg-surface-subtle ${
                      org.id === currentOrg.id ? 'bg-primary-tint text-primary-text font-semibold' : 'text-ink'
                    }`}
                  >
                    {org.logo_url ? (
                      <img src={org.logo_url} alt={org.name} className="h-6 w-6 shrink-0 rounded-md object-cover" />
                    ) : (
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-surface-subtle text-[10px] font-bold text-muted">
                        {org.name.charAt(0).toUpperCase()}
                      </span>
                    )}
                    <span className="truncate">{org.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        {isCollapsed && (
          <div className="flex flex-col items-center gap-2 py-3 border-b border-line">
            {currentOrg && (
              currentOrg.logo_url ? (
                <img src={currentOrg.logo_url} alt={currentOrg.name} className="w-8 h-8 rounded-lg object-cover" title={currentOrg.name} />
              ) : (
                <div
                  className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-xs font-bold text-white cursor-default"
                  title={currentOrg.name}
                >
                  {currentOrg.name.charAt(0).toUpperCase()}
                </div>
              )
            )}
            <Link
              href="/onboarding"
              title="Create new organization"
              className="w-8 h-8 rounded-lg border border-line bg-bg hover:bg-primary-tint flex items-center justify-center text-muted hover:text-primary-text transition-colors"
            >
              <Plus size={14} />
            </Link>
          </div>
        )}

        {/* Navigation Links */}
        <div className="flex-1 py-6 px-4 overflow-y-auto overflow-x-hidden flex flex-col gap-2">
          <div className={`text-xs font-bold text-muted mb-2 px-2 tracking-wider transition-opacity duration-300 ${isCollapsed ? 'opacity-0 h-0 hidden' : 'opacity-100'}`}>
            MAIN MENU
          </div>
          
          {navItems.map((item) => {
            const isActive = pathname === item.href || (pathname.startsWith(item.href) && item.href !== '/');
            const Icon = item.icon;
            
            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={() => setIsMobileOpen(false)}
                className={`
                  flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 group relative
                  ${isActive 
                    ? 'bg-primary-tint text-primary-text font-semibold' 
                    : 'text-muted hover:bg-surface-subtle hover:text-ink font-medium'
                  }
                  ${isCollapsed ? 'justify-center' : ''}
                `}
                title={isCollapsed ? item.name : undefined}
              >
                {isActive && !isCollapsed && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-primary rounded-r-full" />
                )}
                <Icon className={`w-5 h-5 shrink-0 transition-colors ${isActive ? 'text-primary-text' : 'text-muted group-hover:text-ink'}`} />
                
                <span className={`whitespace-nowrap transition-all duration-300 ${isCollapsed ? 'opacity-0 w-0 hidden' : 'opacity-100'}`}>
                  {item.name}
                </span>
              </Link>
            );
          })}
        </div>
        
        {/* Footer — user info + logout */}
        <div className="p-4 border-t border-line">
          <div className={`flex items-center gap-3 px-2 py-2 rounded-xl ${isCollapsed ? 'justify-center' : 'justify-between'}`}>
            <div className="flex items-center gap-3 min-w-0">
              {currentOrg?.logo_url ? (
                <img src={currentOrg.logo_url} alt="Org" className="w-8 h-8 rounded-full object-cover shrink-0" />
              ) : (
                <div className="w-8 h-8 rounded-full bg-primary-tint flex items-center justify-center shrink-0">
                  <span className="font-bold text-primary-text text-xs">{userInitials}</span>
                </div>
              )}
              <div className={`min-w-0 transition-all duration-300 ${isCollapsed ? 'opacity-0 w-0 hidden' : 'opacity-100'}`}>
                <p className="text-sm font-semibold text-ink truncate">{currentOrg?.name ?? 'Kounta'}</p>
                <p className="text-xs text-muted capitalize">{currentOrg?.role ?? ''}</p>
              </div>
            </div>

            <div className={`flex items-center gap-1 ${isCollapsed ? 'flex-col mx-auto' : ''}`}>
              <button
                onClick={handleLogout}
                disabled={isLoggingOut}
                title="Sign out"
                className={`shrink-0 w-8 h-8 rounded-lg hover:bg-danger-bg flex items-center justify-center text-muted hover:text-danger transition-colors ${isCollapsed ? 'mx-auto' : ''}`}
              >
                <LogOut size={16} />
              </button>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
