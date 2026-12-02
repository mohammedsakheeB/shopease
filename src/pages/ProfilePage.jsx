import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight, LogOut, MapPin, ReceiptText, ShoppingBag } from 'lucide-react';
import AppShell from '../components/AppShell';
import { useAuth } from '../context/AuthContext';
import { useOrders } from '../context/OrderContext';
import { useSettings } from '../context/SettingsContext';
import { isSupabaseConfigured } from '../lib/supabase';

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { orders, addresses } = useOrders();
  const { settings } = useSettings();

  const socials = settings.socialLinks || {};
  const hasSocials = socials.instagram || socials.facebook || socials.whatsapp || socials.website;

  return (
    <AppShell>
      <header className="sticky top-0 z-20 bg-white border-b border-zinc-200 px-4 py-3.5">
        <h1 className="text-xl font-extrabold text-black">Account & Store</h1>
      </header>

      <div className="p-4 space-y-4">
        {/* Branded User Card */}
        <div className="bg-black text-white rounded-2xl p-4 flex items-center gap-3.5">
          <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center overflow-hidden shrink-0">
            <img
              src={settings.logoUri || '/logo.png'}
              alt={settings.storeName}
              className="w-14 h-14 object-contain"
            />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-extrabold truncate">{user?.name || 'Guest Shopper'}</h2>
            <p className="text-xs text-zinc-300 truncate">{user?.email || settings.email}</p>
            <span className="inline-block bg-zinc-800 text-[10.5px] font-bold px-2 py-0.5 rounded-md mt-2">
              {user?.isGuest ? 'Guest Mode' : 'Verified Member'} •{' '}
              {isSupabaseConfigured ? 'Cloud Synced' : 'Local Mode'}
            </span>
          </div>
        </div>

        {/* Navigation Menu (Customer-only) */}
        <div className="bg-white rounded-2xl border border-zinc-200 divide-y divide-zinc-200 px-4">
          <Link to="/orders" className="flex items-center gap-3 py-3.5">
            <ReceiptText className="w-5 h-5 text-black shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-bold text-zinc-950">My Orders</p>
              <p className="text-xs text-zinc-500">{orders.length} total orders</p>
            </div>
            <ChevronRight className="w-4 h-4 text-zinc-400" />
          </Link>

          <Link to="/cart" className="flex items-center gap-3 py-3.5">
            <ShoppingBag className="w-5 h-5 text-black shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-bold text-zinc-950">My Cart</p>
              <p className="text-xs text-zinc-500">View items & apply coupons</p>
            </div>
            <ChevronRight className="w-4 h-4 text-zinc-400" />
          </Link>

          <div className="flex items-center gap-3 py-3.5">
            <MapPin className="w-5 h-5 text-black shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-bold text-zinc-950">Saved Delivery Addresses</p>
              <p className="text-xs text-zinc-500">{addresses.length} saved address(es)</p>
            </div>
          </div>
        </div>

        {/* Store Info */}
        <div className="bg-white rounded-2xl border border-zinc-200 p-4 space-y-1 text-xs text-zinc-600">
          <h3 className="text-sm font-extrabold text-black mb-1.5">{settings.storeName}</h3>
          <p>• {settings.tagline}</p>
          {settings.freeDeliveryThreshold > 0 && (
            <p>
              • Free delivery on orders above {settings.currencySymbol}
              {settings.freeDeliveryThreshold}
            </p>
          )}
          <p>• Store Hours: {settings.storeHours}</p>
          <p>• Helpline: {settings.phone}</p>
          <p>• Address: {settings.address}</p>
          {hasSocials && (
            <div className="flex flex-wrap gap-2 pt-2">
              {socials.instagram && (
                <a
                  href={socials.instagram}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-zinc-100 px-2.5 py-1 rounded-lg font-bold text-black"
                >
                  Instagram
                </a>
              )}
              {socials.facebook && (
                <a
                  href={socials.facebook}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-zinc-100 px-2.5 py-1 rounded-lg font-bold text-black"
                >
                  Facebook
                </a>
              )}
              {socials.whatsapp && (
                <a
                  href={socials.whatsapp}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-zinc-100 px-2.5 py-1 rounded-lg font-bold text-black"
                >
                  WhatsApp
                </a>
              )}
              {socials.website && (
                <a
                  href={socials.website}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-zinc-100 px-2.5 py-1 rounded-lg font-bold text-black"
                >
                  Website
                </a>
              )}
            </div>
          )}
        </div>

        {user?.isGuest ? (
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="w-full bg-black text-white text-sm font-extrabold py-3.5 rounded-xl"
          >
            Sign In / Create Account
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              if (window.confirm(`Sign out from ${settings.storeName}?`)) signOut();
            }}
            className="w-full flex items-center justify-center gap-2 bg-red-50 text-red-600 text-sm font-extrabold py-3.5 rounded-xl"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        )}
      </div>
    </AppShell>
  );
}
