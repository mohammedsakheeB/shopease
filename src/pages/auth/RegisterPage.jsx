import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import AppShell from '../../components/AppShell';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { signUp } = useAuth();
  const { settings } = useSettings();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !email.trim() || password.length < 6) {
      toast.error('Enter name, phone, email, and password (min 6 characters).');
      return;
    }
    setLoading(true);
    try {
      await signUp({ name, phone, email, password });
      toast.success('Account created!');
      navigate('/');
    } catch (err) {
      toast.error(err?.message || 'Unable to create account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell showBottomNav={false} showFloatingCart={false}>
      <div className="min-h-screen bg-white px-6 py-8 flex flex-col justify-center">
        <div className="w-24 h-24 rounded-full border-2 border-black mx-auto flex items-center justify-center overflow-hidden mb-3">
          <img
            src={settings.logoUri || '/logo.png'}
            alt={settings.storeName}
            className="w-20 h-20 object-contain"
          />
        </div>
        <h1 className="text-xl font-black text-black text-center">Join {settings.storeName}</h1>
        <p className="text-xs text-zinc-500 text-center mt-1 mb-6">
          Order 100% packed & sealed groceries
        </p>

        <form onSubmit={handleRegister} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-zinc-900 mb-1">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Aarav Sarkar"
              className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3.5 h-11 text-sm outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-zinc-900 mb-1">Mobile Number</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="9876543210"
              className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3.5 h-11 text-sm outline-none"
            />
          </div>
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
              placeholder="Min 6 characters"
              className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3.5 h-11 text-sm outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-black text-white text-sm font-extrabold py-3.5 rounded-xl mt-2 disabled:opacity-60"
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
          <Link to="/login" className="block text-center py-2 text-xs font-bold text-zinc-500">
            Already have an account? Sign In
          </Link>
        </form>
      </div>
    </AppShell>
  );
}
