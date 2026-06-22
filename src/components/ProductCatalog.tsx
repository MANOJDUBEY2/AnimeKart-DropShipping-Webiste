/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Search, SlidersHorizontal, Eye, ShoppingCart, Tag, Globe, Truck, ShieldAlert, Sparkles, CreditCard, ChevronRight, X, Loader2, CheckCircle2 } from 'lucide-react';
import { Product, User } from '../types';

interface ProductCatalogProps {
  products: Product[];
  currentUser: User | null;
  onLoginRequest: () => void;
  selectedActiveProduct?: Product | null;
  onClearActiveProduct?: () => void;
}

export default function ProductCatalog({ products, currentUser, onLoginRequest, selectedActiveProduct, onClearActiveProduct }: ProductCatalogProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSeries, setSelectedSeries] = useState('All');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState('featured');
  
  // Dialog controls
  const [detailedProduct, setDetailedProduct] = useState<Product | null>(null);
  const [checkoutProduct, setCheckoutProduct] = useState<Product | null>(null);
  
  // Checkout Form State
  const [gateway, setGateway] = useState<'Stripe' | 'Razorpay'>('Stripe');
  const [customerName, setCustomerName] = useState(currentUser?.name || '');
  const [customerEmail, setCustomerEmail] = useState(currentUser?.email || '');
  const [address, setAddress] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  
  // Webhook and confirmation feedback states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState<'idle' | 'authorizing' | 'completing' | 'receipt'>('idle');
  const [createdOrderRef, setCreatedOrderRef] = useState<any>(null);

  // Sync details if selected from AI chat recommendation
  useEffect(() => {
    if (selectedActiveProduct) {
      setDetailedProduct(selectedActiveProduct);
    }
  }, [selectedActiveProduct]);

  useEffect(() => {
    if (currentUser) {
      setCustomerName(currentUser.name);
      setCustomerEmail(currentUser.email);
    }
  }, [currentUser]);

  // Extract metadata unique to products
  const seriesList = ['All', ...Array.from(new Set(products.map(p => p.animeSeries)))];
  const categoriesList = ['All', ...Array.from(new Set(products.map(p => p.category)))];

  // Filtering products list
  const filteredProducts = products.filter(p => {
    const matchesSearch = p.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          p.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          p.tags.some(t => t.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesSeries = selectedSeries === 'All' || p.animeSeries === selectedSeries;
    const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;

    return matchesSearch && matchesSeries && matchesCategory;
  });

  // Ordering products
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    if (sortBy === 'price-low') return a.price - b.price;
    if (sortBy === 'price-high') return b.price - a.price;
    if (sortBy === 'stock') return a.inventoryCount - b.inventoryCount;
    return 0; // Featured preset
  });

  const triggerCheckout = (prod: Product) => {
    if (!currentUser) {
      onLoginRequest();
      return;
    }
    setDetailedProduct(null);
    setCheckoutProduct(prod);
    setCheckoutStep('idle');
  };

  const handleSimulatedCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutProduct) return;

    setIsSubmitting(true);
    setCheckoutStep('authorizing');

    try {
      // Step 1: Create pending order in DB
      const createRes = await fetch('/api/order/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          products: [{ productId: checkoutProduct.id, quantity: 1 }],
          shippingAddress: address,
          customerName,
          customerEmail,
          paymentGateway: gateway
        })
      });
      const orderData = await createRes.json();
      if (!createRes.ok || !orderData.success) {
        throw new Error(orderData.error || 'Failed to create simulated basket.');
      }

      // Step 2: Simulate payment gateway auth network round-trip delays (1.2s)
      await new Promise(resolve => setTimeout(resolve, 1500));
      setCheckoutStep('completing');

      // Step 3: Trigger real-time backend confirmation with transaction identifiers
      const confirmRes = await fetch('/api/payment/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: orderData.orderId,
          paymentId: orderData.mockPaymentId
        })
      });
      const confirmData = await confirmRes.json();
      if (!confirmRes.ok || !confirmData.success) {
        throw new Error(confirmData.error || 'Failed to confirm transactional balance.');
      }

      setCreatedOrderRef(confirmData.order);
      setCheckoutStep('receipt');
    } catch (err: any) {
      alert(`Simulation Error: ${err.message}`);
      setCheckoutStep('idle');
    } finally {
      setIsSubmitting(false);
    }
  };

  const closeDialogs = () => {
    setDetailedProduct(null);
    setCheckoutProduct(null);
    if (onClearActiveProduct) onClearActiveProduct();
  };

  return (
    <div className="space-y-8 py-4 font-sans" id="storefront-root">
      {/* Search and filter controls panel */}
      <div className="bg-[#13131a] rounded-xl border border-purple-500/10 p-5 glow-purple" id="search-controls-card">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative md:col-span-2">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#64748b]" />
            <input
              type="text"
              placeholder="Search collectible katanas, glowing sorcerer signs, custom setup keycaps..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-[#0a0a0f] border border-purple-500/10 rounded-lg py-3 pl-10 pr-4 text-white text-xs focus:outline-none focus:border-purple-400 transition-colors font-sans"
            />
          </div>
          <div>
            <select
              value={selectedSeries}
              onChange={(e) => setSelectedSeries(e.target.value)}
              className="w-full bg-[#0a0a0f] text-white border border-purple-500/10 rounded-lg py-3 px-3 text-xs focus:outline-none focus:border-purple-500 font-sans cursor-pointer"
            >
              <option value="All">All Serials/Anime</option>
              {seriesList.filter(s => s !== 'All').map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full bg-[#0a0a0f] text-white border border-purple-500/10 rounded-lg py-3 px-3 text-xs focus:outline-none focus:border-purple-500 font-sans cursor-pointer"
            >
              <option value="featured">Featured / Trending</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="stock">Low Stock Alerts</option>
            </select>
          </div>
        </div>

        {/* Tab Selection */}
        <div className="mt-4 pt-4 border-t border-purple-500/5 flex items-center justify-between">
          <div className="flex items-center space-x-2 overflow-x-auto pb-1" id="category-scroller">
            <SlidersHorizontal className="w-4 h-4 text-[#64748b] shrink-0" />
            {categoriesList.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`py-1.5 px-3 rounded-lg text-xs font-medium cursor-pointer transition-colors ${selectedCategory === cat ? 'bg-purple-600 border border-purple-500/20 text-white' : 'bg-[#0a0a0f] hover:border-purple-500/20 border border-purple-500/10 text-[#64748b]'}`}
              >
                {cat}
              </button>
            ))}
          </div>
          <span className="text-[10px] text-[#64748b] font-mono whitespace-nowrap hidden sm:inline">
            Matches Loaded: {sortedProducts.length} Items
          </span>
        </div>
      </div>

      {/* Main product showcase grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6" id="product-showcase-grid">
        {sortedProducts.map((prod) => (
          <div
            key={prod.id}
            className="bg-[#13131a] rounded-xl border border-purple-500/10 hover:border-purple-500/35 overflow-hidden transition-all duration-350 flex flex-col group glow-purple hover:-translate-y-1"
          >
            {/* Visual Header */}
            <div className="h-48 overflow-hidden relative bg-[#0a0a0f]">
              <img
                src={prod.image}
                alt={prod.title}
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                referrerPolicy="no-referrer"
              />
              <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1">
                <span className="bg-purple-950/80 backdrop-blur-md text-purple-400 text-[10px] font-mono px-2 py-0.5 rounded border border-purple-500/20">
                  {prod.animeSeries}
                </span>
              </div>
              <div className="absolute bottom-2.5 right-2.5 bg-black/60 backdrop-blur-md px-2 py-0.5 rounded text-[11px] font-mono text-cyan-400 border border-cyan-500/15">
                ${prod.price}
              </div>
            </div>

            {/* Content body */}
            <div className="p-4 flex-1 flex flex-col justify-between">
              <div className="space-y-1.5 mb-4">
                <h3 className="text-sm font-bold font-display text-white group-hover:text-purple-400 transition-colors line-clamp-1">
                  {prod.title}
                </h3>
                <p className="text-xs text-[#a0aec0] line-clamp-2">
                  {prod.description}
                </p>
              </div>

              <div className="pt-4 border-t border-purple-500/5 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-mono text-[#64748b] uppercase block">Inventory count</span>
                  <span className={`text-[11px] font-semibold font-mono ${prod.inventoryCount < 20 ? 'text-orange-400 animate-pulse' : 'text-green-400'}`}>
                    {prod.inventoryCount} Available
                  </span>
                </div>
                <div className="flex items-center space-x-1">
                  <button
                    onClick={() => setDetailedProduct(prod)}
                    className="p-2 border border-purple-500/10 bg-[#0a0a0f] hover:border-purple-400 text-[#a0aec0] hover:text-white rounded-lg transition-colors cursor-pointer"
                    title="Examine Specs"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => triggerCheckout(prod)}
                    className="bg-purple-600 hover:bg-purple-500 text-white rounded-lg px-3.5 py-2 text-xs font-semibold flex items-center gap-1.5 transition-all glow-btn-purple cursor-pointer font-display"
                  >
                    <ShoppingCart className="w-4 h-4" /> Instant Buy
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}

        {sortedProducts.length === 0 && (
          <div className="col-span-full bg-[#13131a] rounded-xl border border-red-500/10 p-12 text-center" id="search-empty-state">
            <p className="text-sm text-[#64748b] font-display">No anime merchandise matching parameters located in repository vaults.</p>
          </div>
        )}
      </div>

      {/* DIALOG 1: PRODUCT DETAILS CAROUSEL OVERLAY */}
      {detailedProduct && (
        <div className="fixed inset-0 z-50 bg-[#0a0a0f]/80 backdrop-blur-md flex items-center justify-center p-4" id="details-overlay">
          <div className="w-full max-w-2xl bg-[#13131a] border border-purple-500/25 rounded-2xl overflow-hidden shadow-2xl relative glow-purple flex flex-col md:flex-row max-h-[90vh]">
            {/* Visual Panel */}
            <div className="w-full md:w-1/2 bg-[#0a0a0f] relative min-h-[250px] md:h-auto">
              <img
                src={detailedProduct.image}
                alt={detailedProduct.title}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
              <span className="absolute top-4 left-4 bg-purple-600 text-white text-[10px] font-mono px-2.5 py-1 rounded-full uppercase">
                {detailedProduct.category}
              </span>
            </div>

            {/* Text Panel */}
            <div className="w-full md:w-1/2 p-6 flex flex-col justify-between overflow-y-auto">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-orange-400 text-xs font-mono font-semibold flex items-center gap-1">
                    <Tag className="w-3.5 h-3.5" /> Series: {detailedProduct.animeSeries}
                  </span>
                  <button
                    onClick={closeDialogs}
                    className="text-[#64748b] hover:text-white p-1 rounded-lg hover:bg-white/5 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-1">
                  <h3 className="text-xl font-bold font-display text-white">
                    {detailedProduct.title}
                  </h3>
                  <div className="flex items-center space-x-2 font-mono">
                    <span className="text-cyan-400 font-bold text-lg">${detailedProduct.price}</span>
                    <span className="text-xs text-[#64748b] line-through">${detailedProduct.compareAtPrice}</span>
                    <span className="text-[10px] text-green-400 bg-green-500/10 px-1.5 py-0.5 rounded border border-green-500/15">
                      Save {Math.round((1 - detailedProduct.price / detailedProduct.compareAtPrice) * 100)}%
                    </span>
                  </div>
                </div>

                <p className="text-xs text-[#a0aec0] leading-relaxed">
                  {detailedProduct.description}
                </p>

                {/* Logistics details */}
                <div className="bg-[#0a0a0f] border border-purple-500/5 rounded-lg p-3 space-y-2 text-[11px] font-mono">
                  <div className="flex items-center justify-between text-[#64748b]">
                    <span className="flex items-center gap-1"><Truck className="w-4 h-4 text-purple-400" /> Free Shipping Tracking</span>
                    <span className="text-[#a0aec0]">4 - 7 Business Days</span>
                  </div>
                  <div className="flex items-center justify-between text-[#64748b]">
                    <span className="flex items-center gap-1"><Globe className="w-4 h-4 text-purple-400" /> Dispatch Fulfillment</span>
                    <span className="text-[#a0aec0]">Auto-Dropshipped (SKU: {detailedProduct.id})</span>
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-purple-500/5 mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={() => triggerCheckout(detailedProduct)}
                  className="flex-1 bg-purple-600 hover:bg-purple-500 text-white py-3 rounded-lg text-sm font-semibold text-center hover:shadow-lg glow-btn-purple transition-all font-display cursor-pointer"
                >
                  Confirm Purchase Contract
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DIALOG 2: SECURE CREDIT CARD SIMULATED CHECKOUT MODAL */}
      {checkoutProduct && (
        <div className="fixed inset-0 z-50 bg-[#0a0a0f]/80 backdrop-blur-md flex items-center justify-center p-4 lg:p-12 overflow-y-auto" id="checkout-panel">
          <div className="w-full max-w-lg bg-[#13131a] border border-purple-500/25 rounded-2xl overflow-hidden shadow-2xl relative glow-purple flex flex-col p-6 max-h-[95vh] scrollbar">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-purple-500/10 mb-6">
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-purple-400" />
                <h3 className="text-base font-bold font-display text-white">Dropship Purchase Contract</h3>
              </div>
              <button
                disabled={isSubmitting}
                onClick={closeDialogs}
                className="text-[#64748b] hover:text-white p-1 rounded-lg hover:bg-white/5 transition-colors disabled:opacity-30"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* CHECKOUT FLOW VIEWER */}
            {checkoutStep === 'idle' && (
              <form onSubmit={handleSimulatedCheckout} className="space-y-4 text-xs font-sans">
                {/* Product Summary */}
                <div className="bg-[#0a0a0f] border border-purple-500/5 p-3 rounded-lg flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-3 truncate">
                    <img
                      src={checkoutProduct.image}
                      alt={checkoutProduct.title}
                      className="w-11 h-11 object-cover rounded-md border border-purple-500/10 shrink-0"
                      referrerPolicy="no-referrer"
                    />
                    <div className="truncate">
                      <span className="font-semibold text-white block truncate">{checkoutProduct.title}</span>
                      <span className="text-[10px] text-[#64748b] font-mono">CODE: {checkoutProduct.id} | Supplier: {checkoutProduct.supplierId}</span>
                    </div>
                  </div>
                  <span className="text-cyan-400 font-bold font-mono shrink-0 pl-2">${checkoutProduct.price}</span>
                </div>

                {/* Gateway selection */}
                <div>
                  <label className="block text-xs font-semibold text-[#64748b] uppercase tracking-wider mb-2">Fulfillment Merchant</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setGateway('Stripe')}
                      className={`p-3 rounded-lg border text-left font-semibold cursor-pointer ${gateway === 'Stripe' ? 'border-purple-500 bg-purple-500/10 text-white' : 'border-purple-500/10 bg-[#0a0a0f] text-[#64748b]'}`}
                    >
                      <span className="block text-sm">Stripe Card</span>
                      <span className="text-[9px] font-mono">International Routing</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setGateway('Razorpay')}
                      className={`p-3 rounded-lg border text-left font-semibold cursor-pointer ${gateway === 'Razorpay' ? 'border-cyan-500 bg-cyan-500/10 text-white' : 'border-purple-500/10 bg-[#0a0a0f] text-[#64748b]'}`}
                    >
                      <span className="block text-sm">Razorpay Checkout</span>
                      <span className="text-[9px] font-mono">Indian Domestic Routing</span>
                    </button>
                  </div>
                </div>

                {/* Fields info */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#64748b] uppercase tracking-wider mb-1.5">Recipient Full Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Kakashi Hatake"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full bg-[#0a0a0f] border border-purple-500/10 rounded-lg py-2.5 px-3 text-white focus:outline-none focus:border-purple-400 font-sans"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#64748b] uppercase tracking-wider mb-1.5">Recipient Email Address</label>
                    <input
                      type="email"
                      required
                      placeholder="e.g. hokage@ninja.com"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      className="w-full bg-[#0a0a0f] border border-purple-500/10 rounded-lg py-2.5 px-3 text-white focus:outline-none focus:border-purple-400 font-sans"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#64748b] uppercase tracking-wider mb-1.5">Destination Shipping Address</label>
                  <textarea
                    required
                    placeholder="Enter precise postal street address, state, and country code."
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full bg-[#0a0a0f] border border-purple-500/10 rounded-lg py-2.5 px-3 text-white focus:outline-none focus:border-purple-400 font-sans"
                  />
                </div>

                {/* Simulated payment card fields */}
                <div className="border-t border-purple-500/5 pt-4 space-y-3">
                  <p className="text-[10px] font-mono text-[#64748b] uppercase tracking-wider">Simulated Mastercard/Visa Credentials</p>
                  <div>
                    <label className="block text-xs font-semibold text-[#64748b] uppercase tracking-wider mb-1.5">Debit Card Number</label>
                    <input
                      type="text"
                      required
                      placeholder="4111 2222 3333 4444"
                      maxLength={19}
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      className="w-full bg-[#0a0a0f] border border-purple-500/10 rounded-lg py-2.5 px-3 text-white focus:outline-none focus:border-purple-400 font-mono"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#64748b] uppercase tracking-wider mb-1.5">Expiration Slate</label>
                      <input
                        type="text"
                        required
                        placeholder="MM/YY"
                        maxLength={5}
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        className="w-full bg-[#0a0a0f] border border-purple-500/10 rounded-lg py-2.5 px-3 text-white focus:outline-none focus:border-purple-400 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#64748b] uppercase tracking-wider mb-1.5">Secure CVC Code</label>
                      <input
                        type="password"
                        required
                        placeholder="***"
                        maxLength={4}
                        value={cardCvc}
                        onChange={(e) => setCardCvc(e.target.value)}
                        className="w-full bg-[#0a0a0f] border border-purple-500/10 rounded-lg py-2.5 px-3 text-white focus:outline-none focus:border-purple-400 font-mono"
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-purple-600 hover:bg-purple-500 text-white py-3 rounded-lg text-sm font-semibold font-display shadow-lg glow-btn-purple transition-all pt-4 block cursor-pointer text-center"
                >
                  Pay Now & Dispatch Order (${checkoutProduct.price})
                </button>
              </form>
            )}

            {/* Simulated verification stages */}
            {checkoutStep === 'authorizing' && (
              <div className="flex flex-col items-center justify-center py-16 space-y-4" id="checkout-auth-screen">
                <Loader2 className="w-12 h-12 text-purple-500 animate-spin" />
                <h3 className="text-sm font-bold font-display text-white">Communicating merchant node...</h3>
                <p className="text-xs text-[#64748b] text-center max-w-sm font-mono">
                  Checking credit balance via secure parameters...
                </p>
              </div>
            )}

            {checkoutStep === 'completing' && (
              <div className="flex flex-col items-center justify-center py-16 space-y-4" id="checkout-completing-screen">
                <Loader2 className="w-12 h-12 text-cyan-400 animate-spin" />
                <h3 className="text-sm font-bold font-display text-white">Completing automated supply contract...</h3>
                <p className="text-xs text-[#64748b] text-center max-w-sm font-mono">
                  Triggering secure supplier dropship API payloads and parsing telemetry parameters...
                </p>
              </div>
            )}

            {/* FINAL GREEN RECEIPT SCREEN */}
            {checkoutStep === 'receipt' && createdOrderRef && (
              <div className="space-y-6 py-6 scrollbar overflow-y-auto max-h-[75vh]" id="checkout-receipt-screen">
                <div className="text-center space-y-2">
                  <div className="inline-flex items-center justify-center p-3 rounded-full bg-green-500/10 border border-green-500/20 text-green-400 mb-2">
                    <CheckCircle2 className="w-10 h-10 animate-bounce" />
                  </div>
                  <h3 className="text-lg font-bold font-display text-white">Fulfillment Contract Complete!</h3>
                  <p className="text-xs text-[#64748b] tracking-wide font-mono">ORDER ID: {createdOrderRef.id}</p>
                </div>

                {/* Dispatch Details */}
                <div className="bg-[#0a0a0f] border border-purple-500/10 p-4 rounded-xl space-y-3 font-mono text-xs">
                  <div className="flex justify-between border-b border-purple-500/5 pb-2 text-[#64748b]">
                    <span>Transaction Reference</span>
                    <span className="text-white font-semibold">{createdOrderRef.paymentId}</span>
                  </div>
                  <div className="flex justify-between border-b border-purple-500/5 pb-2 text-[#64748b]">
                    <span>Selected Gateway</span>
                    <span className="text-white font-semibold">{createdOrderRef.paymentGateway}</span>
                  </div>
                  <div className="flex justify-between border-b border-purple-500/5 pb-2 text-[#64748b]">
                    <span>Automated Dropship Status</span>
                    <span className="text-green-400 font-semibold uppercase flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-cyan-400 shrink-0" /> Dispatch Enqueued
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-purple-500/10 font-bold text-white uppercase tracking-wider">
                    <span>Total Capture</span>
                    <span className="text-cyan-400">${createdOrderRef.totalAmount}</span>
                  </div>
                </div>

                <div className="bg-[#1c1a24]/30 border border-purple-500/15 p-4 rounded-xl text-[11px] font-sans text-purple-300 leading-relaxed">
                  <span className="font-bold text-white block mb-1">📬 Dropshipping Update Triggered:</span>
                  Our automated fulfillment system has posted purchase schedules directly to supplier nodes. Tracking updates from <span className="font-semibold text-white">[{checkoutProduct.supplierId}]</span> warehouse will update in your console momentarily.
                </div>

                <button
                  type="button"
                  onClick={closeDialogs}
                  className="w-full bg-purple-600 hover:bg-purple-500 text-white py-3 rounded-lg text-sm font-semibold font-display shadow-lg text-center cursor-pointer"
                >
                  Return To Showrooms
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
