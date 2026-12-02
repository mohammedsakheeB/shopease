import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Boxes,
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ReceiptText,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useCatalog } from '../../context/CatalogContext';
import { useOrders } from '../../context/OrderContext';
import { useSettings } from '../../context/SettingsContext';

export default function AdminLayout({ title, subtitle, actions, children }) {
  const { isAdmin, adminUser, signOutAdmin } = useAdminAuth();
  const { products } = useCatalog();
  const { orders } = useOrders();
  const { settings } = useSettings();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!isAdmin) {
    return <Navigate to="/admin/login" replace />;
  }

  const pendingOrdersCount = orders.filter(
    (o) => o.status === 'placed' || o.status === 'packed' || o.status === 'out_for_delivery'
  ).length;
  const lowStockCount = products.filter(
    (p) => (p.stockQty ?? 0) <= (p.lowStockThreshold ?? 10)
  ).length;

  const navItems = [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard, exact: true },
    { to: '/admin/products', label: 'Products', icon: Package },
    { to: '/admin/categories', label: 'Categories', icon: FolderTree },
    {
      to: '/admin/orders',
      label: 'Orders',
      icon: ReceiptText,
      badge: pendingOrdersCount > 0 ? pendingOrdersCount : null,
    },
    { to: '/admin/customers', label: 'Customers', icon: Users },
    {
      to: '/admin/inventory',
      label: 'Inventory',
      icon: Boxes,
      badge: lowStockCount > 0 ? lowStockCount : null,
      badgeTone: 'warn',
    },
    { to: '/admin/settings', label: 'Settings', icon: Settings },
  ];

  const handleSignOut = () => {
    signOutAdmin();
    navigate('/admin/login', { replace: true });
  };

  const SidebarBody = () => (
    <div className="flex flex-col h-full bg-zinc-950 text-white">
      <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center overflow-hidden shrink-0">
            <img
              src={settings.logoUri || '/logo.png'}
              alt={settings.storeName}
              className="w-9 h-9 object-contain"
            />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-black truncate">{settings.storeName}</p>
            <p className="text-[10.5px] text-zinc-400 font-semibold uppercase tracking-wider">
              Admin Console
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden text-zinc-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = item.exact
            ? pathname === item.to
            : pathname === item.to || pathname.startsWith(`${item.to}/`);
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                active
                  ? 'bg-white text-black font-extrabold'
                  : 'text-zinc-300 hover:bg-zinc-900 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </span>
              {item.badge !== null && item.badge !== undefined && (
                <span
                  className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                    active
                      ? 'bg-black text-white'
                      : item.badgeTone === 'warn'
                      ? 'bg-amber-500 text-black'
                      : 'bg-zinc-800 text-white'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-zinc-800 space-y-3">
        <div className="bg-zinc-900 rounded-xl p-3">
          <p className="text-xs font-extrabold text-white truncate">{adminUser?.name}</p>
          <p className="text-[11px] text-zinc-400 truncate">
            {adminUser?.roleLabel} • {adminUser?.loginId}
          </p>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="w-full flex items-center justify-center gap-2 bg-zinc-900 hover:bg-red-950 text-red-400 text-xs font-extrabold py-2.5 rounded-xl border border-zinc-800 transition"
        >
          <LogOut className="w-3.5 h-3.5" /> Sign Out Admin
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-zinc-100 flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarBody />
      </aside>

      {/* Mobile Drawer Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 h-full">
            <SidebarBody />
          </div>
          <div
            className="flex-1 bg-black/50"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 bg-white border-b border-zinc-200 px-4 lg:px-8 h-16 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden w-9 h-9 rounded-xl bg-zinc-100 flex items-center justify-center"
            >
              <Menu className="w-5 h-5 text-black" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base lg:text-lg font-extrabold text-zinc-950 truncate">{title}</h1>
              {subtitle && <p className="text-xs text-zinc-500 truncate">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {lowStockCount > 0 && (
              <Link
                to="/admin/inventory?filter=low"
                className="hidden sm:flex items-center gap-1.5 bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold px-3 py-1.5 rounded-xl"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                {lowStockCount} Low Stock
              </Link>
            )}
            {actions}
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-zinc-900 text-xs font-bold px-3 py-2 rounded-xl transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Storefront</span>
            </a>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
