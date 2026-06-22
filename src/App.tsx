/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { ShoppingBag, LayoutDashboard, Shield, AlertCircle, LogOut, Loader2, Sparkles, User, FileText, Clock, HelpCircle } from 'lucide-react';
import { Product, User as UserType, Order } from './types';
import AuthScreen from './components/AuthScreen';
import ProductCatalog from './components/ProductCatalog';
import Dashboard from './components/Dashboard';
import AIWidget from './components/AIWidget';
import LegalPages from './components/LegalPages';

export default function App() {
  const [currentUser, setCurrentUser] = useState<UserType | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [myOrders, setMyOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Custom router state
  const [view, setView] = useState<'catalog' | 'dashboard' | 'my-orders' | 'legal'>('catalog');
  const [legalSection, setLegalSection] = useState<'privacy' | 'terms' | 'refund' | 'shipping'>('terms');
  
  // Triggered active product from AI chatbot recommendation
  const [recommendedProduct, setRecommendedProduct] = useState<Product | null>(null);

  // Visitor telemetry states for predictive LTV
  const [pagesViewed, setPagesViewed] = useState(1);
  const [startTime] = useState(Date.now());
  const [sessionSecs, setSessionSecs] = useState(0);

  // Telemetry track ticking loop
  useEffect(() => {
    const timer = setInterval(() => {
      setSessionSecs(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, [startTime]);

  const incrementPageTelemetry = () => {
    setPagesViewed(prev => prev + 1);
  };

  // Auth me check and Products loader
  const checkAuthAndLoad = async () => {
    try {
      const authRes = await fetch('/api/auth/me');
      const authData = await authRes.json();
      if (authRes.ok && authData.success) {
        setCurrentUser(authData.user);
      }
    } catch (e) {
      console.warn('Authentication checker offline.');
    }

    try {
      const prodRes = await fetch('/api/products');
      const prodData = await prodRes.json();
      if (prodRes.ok && prodData.success) {
        setProducts(prodData.products || []);
      }
    } catch (e) {
      console.error('Products catalog loading failed.');
    }
    setLoading(false);
  };

  const loadMyOrders = async () => {
    if (!currentUser) return;
    try {
      const res = await fetch('/api/orders/my-orders');
      const data = await res.json();
      if (res.ok && data.success) {
        setMyOrders(data.orders || []);
      }
    } catch (err) {
      console.error('Failed to parse my orders ledger.');
    }
  };

  useEffect(() => {
    checkAuthAndLoad();
  }, []);

  useEffect(() => {
    if (currentUser) {
      loadMyOrders();
    } else {
      setMyOrders([]);
    }
  }, [currentUser, view]);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (e) {
      // Ignored
    }
    setCurrentUser(null);
    setView('catalog');
  };

  const handleSelectRecommended = (p: Product) => {
    setRecommendedProduct(p);
    setView('catalog');
  };

  const handleOpenLegal = (section: 'privacy' | 'terms' | 'refund' | 'shipping') => {
    setLegalSection(section);
    setView('legal');
    incrementPageTelemetry();
  };

  const switchView = (target: 'catalog' | 'dashboard' | 'my-orders') => {
    setView(target);
    incrementPageTelemetry();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center font-mono">
        <div className="text-center space-y-3">
          <Loader2 className="w-10 h-10 text-purple-500 animate-spin mx-auto" />
          <p className="text-xs text-[#a0aec0] uppercase tracking-wider">Unlocking Animekart Vaults...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-[#f1f5f9] flex flex-col justify-between selection:bg-purple-600/30 font-sans" id="app-root">
      <div>
        {/* Navigation Bar */}
        <header className="bg-[#13131a] border-b border-purple-500/10 sticky top-0 z-50 py-4 px-6 relative glow-purple" id="glob-header">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            {/* Logo */}
            <button
              onClick={() => switchView('catalog')}
              className="flex items-center space-x-2.5 font-display font-medium text-lg cursor-pointer"
            >
              <div className="p-1.5 rounded-lg bg-purple-500/10 border border-purple-500/20 text-purple-400">
                <ShoppingBag className="w-5 h-5 animate-pulse" />
              </div>
              <span className="font-bold tracking-tight text-white hover:text-purple-400 transition-colors">
                ANIME<span className="text-purple-400">KART</span>
              </span>
            </button>

            {/* Menu options */}
            <nav className="flex items-center space-x-1 sm:space-x-3 text-xs font-semibold" id="main-nav">
              <button
                onClick={() => switchView('catalog')}
                className={`px-3 py-2 rounded-lg transition-colors cursor-pointer ${view === 'catalog' ? 'bg-purple-600/10 text-purple-400 border border-purple-500/15' : 'text-[#a0aec0] hover:text-white'}`}
              >
                Catalog Showrooms
              </button>

              {currentUser && (
                <button
                  onClick={() => switchView('my-orders')}
                  className={`px-3 py-2 rounded-lg transition-colors cursor-pointer ${view === 'my-orders' ? 'bg-purple-600/10 text-purple-400 border border-purple-500/15' : 'text-[#a0aec0] hover:text-white'}`}
                >
                  My Orders Log
                </button>
              )}

              {currentUser && currentUser.role === 'admin' && (
                <button
                  onClick={() => switchView('dashboard')}
                  className={`px-3 py-2 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${view === 'dashboard' ? 'bg-purple-600/10 text-purple-400 border border-purple-500/15' : 'text-[#a0aec0] hover:text-white'}`}
                  id="nav-admin-btn"
                >
                  <Shield className="w-3.5 h-3.5 text-purple-400" /> Administrative Hub
                </button>
              )}
            </nav>

            {/* User credentials corner */}
            <div className="flex items-center space-x-3">
              {currentUser ? (
                <div className="flex items-center space-x-2 bg-purple-950/20 border border-purple-500/10 rounded-lg py-1.5 px-3">
                  <User className="w-3.5 h-3.5 text-purple-400" />
                  <span className="text-[11px] font-mono font-medium text-white max-w-[80px] sm:max-w-none truncate">{currentUser.name}</span>
                  <button
                    onClick={handleLogout}
                    className="text-[#64748b] hover:text-red-400 transition-colors ml-1"
                    title="Logs Out of Hub"
                    id="glob-logout"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => null} // handled implicitly inside Catalog dialog triggers
                  className="hidden md:inline-flex bg-purple-600 hover:bg-purple-500 text-white font-semibold py-1.5 px-4 rounded-lg text-xs transition-all glow-btn-purple cursor-pointer"
                >
                  Connect Access Key
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Sales Prompter & Telemetry Status Overlay */}
        <div className="max-w-7xl mx-auto px-6 pt-6 flex flex-col md:flex-row md:items-center justify-between text-xs border-b border-purple-500/5 pb-4" id="banner-section">
          <div>
            <h1 className="text-xl md:text-2xl font-bold font-display text-white tracking-tight flex items-center gap-2">
              Anime Dropship Automation Console <Sparkles className="w-5 h-5 text-purple-400 animate-pulse" />
            </h1>
            <p className="text-[#a0aec0] text-xs">
              Automated high-speed dropshipping fulfillment linked directly with premium Tokyo workshops.
            </p>
          </div>

          {/* Visitor telemetry info box */}
          <div className="flex items-center space-x-4 bg-purple-950/5 border border-purple-500/5 px-4 py-2.5 rounded-lg font-mono text-[10px] text-[#64748b] mt-4 md:mt-0 shadow-inner">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#10b981]" /> Time Engaged: {sessionSecs}s
            </span>
            <span className="flex items-center gap-1">
              <User className="w-3.5 h-3.5 text-purple-400" /> Showrooms Viewed: {pagesViewed}
            </span>
          </div>
        </div>

        {/* Content Wrapper */}
        <main className="max-w-7xl mx-auto px-6 py-6 flex-1">
          {/* CATALOG DISPLAY */}
          {view === 'catalog' && (
            <div className="space-y-4">
              <ProductCatalog
                products={products}
                currentUser={currentUser}
                onLoginRequest={() => {}} // custom overlay logic below
                selectedActiveProduct={recommendedProduct}
                onClearActiveProduct={() => setRecommendedProduct(null)}
              />
            </div>
          )}

          {/* MY ORDERS TIMELINE (CUSTOMER PROFILE View) */}
          {view === 'my-orders' && currentUser && (
            <div className="bg-[#13131a] border border-purple-500/10 rounded-2xl p-6 glow-purple space-y-6 max-w-4xl mx-auto animate-fade-in" id="client-orders-container">
              <div className="pb-4 border-b border-purple-500/10">
                <h3 className="font-bold font-display text-white text-base">Your Purchase Agreement Log</h3>
                <p className="text-xs text-[#64748b] font-sans">
                  Monitor live updates of your shipping katanas and LED setups dispatched directly from suppliers.
                </p>
              </div>

              <div className="space-y-4" id="my-orders-log-list">
                {myOrders.map((o) => (
                  <div key={o.id} className="bg-[#0a0a0f] border border-purple-500/10 rounded-xl p-4 font-mono text-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-purple-500/5 pb-3">
                      <div>
                        <span className="font-bold text-white block uppercase text-[11px]">Transaction ID: {o.id}</span>
                        <span className="text-[10px] text-[#64748b]">Drawn Date: {new Date(o.createdAt).toLocaleDateString()}</span>
                      </div>
                      <div className="flex items-center space-x-2 mt-2 sm:mt-0">
                        <span className="text-cyan-400 font-bold">${o.totalAmount}</span>
                        <span className="bg-purple-950/30 text-purple-400 border border-purple-500/20 px-2 py-0.5 rounded text-[10px]">
                          Fulfillment: {o.status.toUpperCase()}
                        </span>
                      </div>
                    </div>

                    <div className="pt-3 grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <span className="block text-[#64748b] text-[10px] mb-1">Purchased Itemization:</span>
                        <div className="space-y-1">
                          {o.products.map((p, idx) => (
                            <span key={idx} className="text-white block font-sans text-xs">
                              🎁 {p.title} <span className="font-mono text-[10px] text-cyan-400">({p.quantity}x @ ${p.price})</span>
                            </span>
                          ))}
                        </div>
                      </div>
                      <div>
                        <span className="block text-[#64748b] text-[10px] mb-1">Destination Address & Carrier details</span>
                        <p className="text-gray-400 text-[11px] font-sans leading-normal leading-relaxed">{o.shippingAddress}</p>
                      </div>
                    </div>
                  </div>
                ))}

                {myOrders.length === 0 && (
                  <div className="text-center py-12" id="client-orders-empty-state">
                    <p className="text-sm text-[#64748b] font-display">No completed contracts found in ledger vaults.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SYSTEM DASHBOARD FOR ADMINS */}
          {view === 'dashboard' && currentUser && currentUser.role === 'admin' && (
            <Dashboard
              products={products}
              onReloadProducts={checkAuthAndLoad}
            />
          )}

          {/* LEGAL TERMS SECTION DOCUMENT */}
          {view === 'legal' && (
            <LegalPages section={legalSection} />
          )}
        </main>
      </div>

      {/* FOOTER SECTION REGULATED ACCORDING TO MODULE 7 */}
      <footer className="bg-[#13131a] border-t border-purple-500/10 py-8 px-6 mt-16 glow-purple" id="app-footer">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between text-xs space-y-4 md:space-y-0 text-[#64748b]">
          <div className="text-center md:text-left">
            <span className="font-bold text-white uppercase tracking-wider block font-display text-sm">ANIME<span className="text-purple-400">KART</span></span>
            <p className="text-[11px] mt-1 text-[#64748b]">Automated Dropshipping Retail Engine © 2026. Custom encrypted server persistence.</p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 text-[11px]" id="legal-footer-links">
            <button onClick={() => handleOpenLegal('terms')} className="hover:text-purple-400 font-semibold transition-colors cursor-pointer">Terms & Conditions</button>
            <button onClick={() => handleOpenLegal('privacy')} className="hover:text-purple-400 font-semibold transition-colors cursor-pointer">Privacy Protocol</button>
            <button onClick={() => handleOpenLegal('refund')} className="hover:text-purple-400 font-semibold transition-colors cursor-pointer">Refund Policies</button>
            <button onClick={() => handleOpenLegal('shipping')} className="hover:text-purple-400 font-semibold transition-colors cursor-pointer">Shipping & Dispatch</button>
          </div>
        </div>
      </footer>

      {/* FLOAT BAR 1: FLOATING CREDENTIAL ENTRANCE CARD OVERLAY */}
      {!currentUser && (
        <div className="fixed inset-0 z-50 bg-[#0a0a0f]/80 backdrop-blur-md flex items-center justify-center p-4">
          <AuthScreen onAuthSuccess={(user) => { setCurrentUser(user); loadMyOrders(); }} />
        </div>
      )}

      {/* CORE MODULE 3: FLOATING DEEP-AI HELPER WIDGET */}
      {currentUser && (
        <AIWidget
          products={products}
          onSelectProduct={handleSelectRecommended}
        />
      )}
    </div>
  );
}
