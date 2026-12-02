import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useSettings } from '../../context/SettingsContext';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const { isAdmin, signInAdmin } = useAdminAuth();
  const { settings } = useSettings();
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  if (isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await signInAdmin({ loginId, password });
      toast.success('Welcome to Admin Dashboard');
      navigate('/admin', { replace: true });
    } catch (err) {
      toast.error(err?.message || 'Unauthorized admin credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl p-8 shadow-2xl border border-zinc-200">
        <div className="w-24 h-24 rounded-full border-2 border-black mx-auto flex items-center justify-center overflow-hidden mb-4 bg-white">
          <img
            src={settings.logoUri || '/logo.png'}
            alt={settings.storeName}
            className="w-20 h-20 object-contain"
          />
        </div>

        <div className="flex justify-center mb-3">
          <span className="inline-flex items-center gap-1.5 bg-black text-white text-[10px] font-extrabold tracking-wider px-3 py-1 rounded-full">
            <Lock className="w-3 h-3" /> RESTRICTED ADMIN ACCESS
          </span>
        </div>

        <h1 className="text-2xl font-black text-black text-center">{settings.storeName}</h1>
        <p className="text-xs text-zinc-500 text-center mt-1 mb-7">
          Authorized Admin & Staff Sign-In Portal. Customer accounts cannot access this dashboard.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-zinc-900 mb-1.5">
              Admin Login ID / Email
            </label>
            <input
              type="text"
              value={loginId}
              onChange={(e) => setLoginId(e.target.value)}
              placeholder="owner@sarkarsupermarket.in"
              className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-4 h-11 text-sm outline-none focus:border-black transition"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-zinc-900 mb-1.5">Password</label>
            <div className="flex items-center bg-zinc-100 border border-zinc-200 rounded-xl px-4 h-11 focus-within:border-black transition">
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="flex-1 bg-transparent text-sm outline-none"
              />
              <button type="button" onClick={() => setShowPass(!showPass)}>
                {showPass ? (
                  <EyeOff className="w-4 h-4 text-zinc-500" />
                ) : (
                  <Eye className="w-4 h-4 text-zinc-500" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-black hover:bg-zinc-800 text-white text-sm font-extrabold py-3.5 rounded-xl mt-2 disabled:opacity-60 transition"
          >
            <ShieldCheck className="w-4 h-4" />
            {loading ? 'Authenticating...' : 'Sign In to Admin Dashboard'}
          </button>
        </form>
      </div>
    </div>
  );
}
