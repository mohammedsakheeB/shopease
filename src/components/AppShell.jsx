import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, LayoutGrid, Search, ShoppingBag, User } from 'lucide-react';
import { useCart } from '../context/CartContext';
import FloatingCartBar from './FloatingCartBar';

export default function AppShell({ children, showBottomNav = true, showFloatingCart = true }) {
  const { pathname } = useLocation();
  const { summary } = useCart();

  const navItems = [
    { to: '/', label: 'Home', icon: Home },
    { to: '/categories', label: 'Categories', icon: LayoutGrid },
    { to: '/search', label: 'Search', icon: Search },
    { to: '/cart', label: 'Cart', icon: ShoppingBag, badge: summary.totalCount },
    { to: '/account', label: 'Account', icon: User },
  ];

  return (
    <div className="min-h-screen bg-zinc-100 flex justify-center">
      <div className="w-full max-w-md min-h-screen bg-zinc-50 shadow-2xl border-x border-zinc-200 flex flex-col relative">
        <main className={`flex-1 ${showBottomNav ? 'pb-20' : 'pb-6'}`}>{children}</main>

        {showFloatingCart && pathname !== '/cart' && pathname !== '/checkout' && (
          <FloatingCartBar hasBottomNav={showBottomNav} />
        )}

        {showBottomNav && (
          <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white border-t border-zinc-200 z-40">
            <div className="grid grid-cols-5 h-16">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active =
                  item.to === '/' ? pathname === '/' : pathname.startsWith(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`flex flex-col items-center justify-center gap-1 relative transition ${
                      active ? 'text-black' : 'text-zinc-400 hover:text-zinc-700'
                    }`}
                  >
                    <div className="relative">
                      <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.8} />
                      {item.badge > 0 && (
                        <span className="absolute -top-1.5 -right-2.5 bg-black text-white text-[10px] font-extrabold rounded-full min-w-[17px] h-[17px] px-1 flex items-center justify-center">
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <span className={`text-[11px] ${active ? 'font-extrabold' : 'font-semibold'}`}>
                      {item.label}
                    </span>
                  </Link>
                );
              })}
            </div>
          </nav>
        )}
      </div>
    </div>
  );
}
