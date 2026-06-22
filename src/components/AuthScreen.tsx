/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Mail, Lock, User, Sparkles, Shield, KeyRound, Loader2 } from 'lucide-react';
import { User as UserType } from '../types';

interface AuthProps {
  onAuthSuccess: (user: UserType) => void;
}

export default function AuthScreen({ onAuthSuccess }: AuthProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const url = isLogin ? '/api/auth/login' : '/api/auth/register';
    const payload = isLogin 
      ? { email, password }
      : { email, name, password, role: isAdmin ? 'admin' : 'customer' };

    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Authentication failed.');
      }

      if (isLogin) {
        onAuthSuccess(data.user);
      } else {
        // Automatically switch to login state upon successful registration
        setIsLogin(true);
        setError('Superb! Registration complete. Please sign in now.');
        setPassword('');
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loginAsMock = (role: 'admin' | 'customer') => {
    setEmail(role === 'admin' ? 'admin@animekart.com' : 'goku@animekart.com');
    setPassword(role === 'admin' ? 'admin123' : 'goku123');
    setIsLogin(true);
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-8 relative" id="auth-container">
      {/* Abstract futuristic background decorations */}
      <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-purple-600/10 rounded-full blur-3xl animate-cyber-pulse" />
      <div className="absolute bottom-1/4 right-1/4 w-72 h-72 bg-cyan-600/10 rounded-full blur-3xl animate-cyber-pulse" style={{ animationDelay: '2s' }} />

      <div className="w-full max-w-md bg-[#13131a] rounded-2xl border border-purple-500/15 overflow-hidden shadow-2xl glow-purple relative z-10 p-8" id="auth-card">
        {/* Anime Title Block */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center p-3 rounded-full bg-purple-500/10 border border-purple-500/20 mb-3 text-purple-400">
            <Sparkles className="w-6 h-6 animate-pulse" />
          </div>
          <h2 className="text-3xl font-bold font-display tracking-tight text-white mb-1">
            ANIME<span className="text-purple-400">KART</span>
          </h2>
          <p className="text-xs text-[#64748b] tracking-wider uppercase font-mono">
            Secure Entry Portal
          </p>
        </div>

        {error && (
          <div className={`p-4 rounded-lg text-sm mb-6 border ${error.includes('complete') ? 'bg-green-500/10 border-green-500/20 text-green-400' : 'bg-red-500/10 border-red-500/20 text-red-400'}`} id="auth-error-banner">
            {error}
          </div>
        )}

        <form onSubmit={handleAuth} className="space-y-4">
          {!isLogin && (
            <div>
              <label className="block text-xs font-semibold text-[#64748b] uppercase tracking-wider mb-2">Display Name</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 o-4 text-[#64748b]" />
                <input
                  type="text"
                  required
                  placeholder="e.g. Kakashi Hatake"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-[#0a0a0f] border border-purple-500/10 rounded-lg py-3 pl-10 pr-4 text-white text-sm focus:outline-none focus:border-purple-400 focus:ring-1 focus:ring-purple-400/20 transition-all font-sans"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#64748b] uppercase tracking-wider mb-2">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 o-4 text-[#64748b]" />
              <input
                type="email"
                required
                placeholder="e.g. goku@animekart.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-[#0a0a0f] border border-purple-500/10 rounded-lg py-3 pl-10 pr-4 text-white text-sm focus:outline-none focus:border-purple-400 focus:ring-1 focus:ring-purple-400/20 transition-all font-sans"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#64748b] uppercase tracking-wider mb-2">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 o-4 text-[#64748b]" />
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#0a0a0f] border border-purple-500/10 rounded-lg py-3 pl-10 pr-4 text-white text-sm focus:outline-none focus:border-purple-400 focus:ring-1 focus:ring-purple-400/20 transition-all font-sans"
              />
            </div>
          </div>

          {!isLogin && (
            <div className="flex items-center space-x-3 bg-purple-950/10 border border-purple-900/40 p-3 rounded-lg">
              <input
                type="checkbox"
                id="roleCheckbox"
                checked={isAdmin}
                onChange={(e) => setIsAdmin(e.target.checked)}
                className="w-4 h-4 rounded text-purple-500 bg-[#0a0a0f] border-purple-500/30 focus:ring-purple-500/30 font-sans"
              />
              <label htmlFor="roleCheckbox" className="text-xs text-[#a0aec0] cursor-pointer select-none">
                Assign <span className="text-purple-400 font-semibold font-mono">ADMINISTRATOR</span> role capabilities
              </label>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-purple-600 hover:bg-purple-500 text-white font-medium py-3 rounded-lg text-sm transition-all focus:outline-none focus:ring-2 focus:ring-purple-400/30 shadow-lg glow-btn-purple flex items-center justify-center font-display"
            id="auth-submit-btn"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isLogin ? (
              'Unlock Portal Key'
            ) : (
              'Form Account Contract'
            )}
          </button>
        </form>

        <div className="mt-6 flex justify-center text-xs space-x-1 text-[#64748b]">
          <span>{isLogin ? "New to the hub?" : "Already contracted?"}</span>
          <button
            onClick={() => {
              setIsLogin(!isLogin);
              setError('');
            }}
            className="text-purple-400 font-semibold hover:underline"
            id="auth-toggle-link"
          >
            {isLogin ? 'Register Contract' : 'Login Identity'}
          </button>
        </div>

        {/* Dynamic developer presets section */}
        <div className="mt-8 pt-6 border-t border-purple-500/10">
          <p className="text-[10px] uppercase font-mono tracking-wider text-[#64748b] mb-3 text-center flex items-center justify-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-purple-500" />
            Quick Bypass Credentials (Sandbox Presets)
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => loginAsMock('admin')}
              className="flex flex-col items-center justify-center p-2.5 rounded-lg border border-purple-500/10 bg-purple-500/5 hover:bg-purple-500/10 hover:border-purple-400/30 transition-all group"
              id="preset-admin-btn"
            >
              <Shield className="w-4 h-4 text-purple-400 group-hover:scale-110 transition-transform mb-1" />
              <span className="text-[11px] font-semibold text-white">Saitama Admin</span>
              <span className="text-[9px] text-[#64748b] font-mono">admin123</span>
            </button>
            <button
              onClick={() => loginAsMock('customer')}
              className="flex flex-col items-center justify-center p-2.5 rounded-lg border border-cyan-500/10 bg-cyan-500/5 hover:bg-cyan-500/10 hover:border-cyan-400/30 transition-all group"
              id="preset-cust-btn"
            >
              <KeyRound className="w-4 h-4 text-cyan-400 group-hover:scale-110 transition-transform mb-1" />
              <span className="text-[11px] font-semibold text-white">Son Goku</span>
              <span className="text-[9px] text-[#64748b] font-mono">goku123</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
