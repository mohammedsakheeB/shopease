import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import AppShell from '../../components/AppShell';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';

export default function LoginPage() {
  const navigate = useNavigate();
  const { signIn, continueAsGuest } = useAuth();
  const { settings } = useSettings();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      toast.error('Please enter your email and password.');
      return;
    }
    setLoading(true);
    try {
      await signIn({ email, password });
      toast.success('Signed in!');
      navigate('/account');
    } catch (err) {
      toast.error(err?.message || 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  const handleGuest = async () => {
    await continueAsGuest();
    navigate('/');
  };

  return (
    <AppShell showBottomNav={false} showFloatingCart={false}>
      <div className="min-h-screen bg-white px-6 py-10 flex flex-col justify-center">
        <div className="w-28 h-28 rounded-full border-2 border-black mx-auto flex items-center justify-center overflow-hidden mb-4">
          <img
            src={settings.logoUri || '/logo.png'}
            alt={settings.storeName}
            className="w-24 h-24 object-contain"
          />
        </div>
        <h1 className="text-xl font-black text-black text-center">{settings.storeName}</h1>
        <p className="text-xs text-zinc-500 text-center mt-1 mb-8">{settings.tagline}</p>

        <form onSubmit={handleLogin} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-zinc-900 mb-1">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3.5 h-11 text-sm outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-zinc-900 mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3.5 h-11 text-sm outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-black text-white text-sm font-extrabold py-3.5 rounded-xl mt-2 disabled:opacity-60"
          >
            {loading ? 'Signing In...' : 'Sign In'}
          </button>

          <Link
            to="/register"
            className="block w-full text-center border-[1.5px] border-black text-black text-sm font-extrabold py-3 rounded-xl"
          >
            Create New Account
          </Link>

          <button
            type="button"
            onClick={handleGuest}
            className="w-full py-2.5 text-xs font-bold text-zinc-500"
          >
            Continue as Guest
          </button>
        </form>
      </div>
    </AppShell>
  );
}
