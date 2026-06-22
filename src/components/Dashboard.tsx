/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { LayoutDashboard, AlertCircle, Sparkles, TrendingUp, DollarSign, Package, Shuffle, RefreshCw, BarChart2, Plus, Mail, Clock, HelpCircle, Truck, RefreshCcw, Loader2 } from 'lucide-react';
import { Order, Product, SupplierQueueItem } from '../types';

interface DashboardProps {
  products: Product[];
  onReloadProducts: () => void;
}

export default function Dashboard({ products, onReloadProducts }: DashboardProps) {
  const [activeTab, setActiveTab] = useState<'metrics' | 'queue' | 'ltv' | 'inventory'>('metrics');
  const [orders, setOrders] = useState<Order[]>([]);
  const [queue, setQueue] = useState<SupplierQueueItem[]>([]);
  const [loading, setLoading] = useState(false);

  // Stats
  const [revenue, setRevenue] = useState(0);
  const [shippingSummary, setShippingSummary] = useState<Record<string, number>>({});

  // LTV Simulator Form State
  const [ltvDuration, setLtvDuration] = useState(180);
  const [ltvPages, setLtvPages] = useState(5);
  const [ltvCart, setLtvCart] = useState(45.00);
  const [ltvReturning, setLtvReturning] = useState(false);
  const [ltvResult, setLtvResult] = useState<any>(null);
  const [ltvLoading, setLtvLoading] = useState(false);

  // New product form
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newAnime, setNewAnime] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [newImage, setNewImage] = useState('');
  const [newInventory, setNewInventory] = useState('100');
  const [newError, setNewError] = useState('');
  const [prodAdding, setProdAdding] = useState(false);

  // Webhook Simulator state
  const [simOrderId, setSimOrderId] = useState('');
  const [simCarrier, setSimCarrier] = useState('FedEx');
  const [simStatus, setSimStatus] = useState('shipped');
  const [simWebhookLoading, setSimWebhookLoading] = useState(false);

  const fetchAdminReports = async () => {
    setLoading(true);
    try {
      // Fetch admin report lists
      const repRes = await fetch('/api/admin/reports');
      const repData = await repRes.json();
      if (repRes.ok && repData.success) {
        setRevenue(repData.revenue);
        setOrders(repData.ordersList || []);
        setShippingSummary(repData.inventorySummary || {});
      }

      // Fetch queue items
      const qRes = await fetch('/api/dropshipping/queue');
      const qData = await qRes.json();
      if (qRes.ok && qData.success) {
        setQueue(qData.queue || []);
      }
    } catch (err) {
      console.error('Failed to parse admin reports state:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminReports();
  }, []);

  const runLtvPrediction = async () => {
    setLtvLoading(true);
    try {
      const res = await fetch('/api/ml/ltv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionDuration: Number(ltvDuration),
          pagesViewed: Number(ltvPages),
          cartValue: Number(ltvCart),
          isReturningUser: ltvReturning
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setLtvResult(data);
      }
    } catch (err: any) {
      alert(`ML Module Error: ${err.message}`);
    } finally {
      setLtvLoading(false);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewError('');
    setProdAdding(true);
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTitle,
          description: newDesc,
          price: parseFloat(newPrice),
          image: newImage || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&q=80',
          category: newCategory,
          animeSeries: newAnime,
          inventoryCount: parseInt(newInventory)
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to authorize product entry.');
      }

      // Reset
      setNewTitle('');
      setNewDesc('');
      setNewPrice('');
      setNewAnime('');
      setNewCategory('');
      setNewImage('');
      setNewInventory('100');
      
      onReloadProducts();
      fetchAdminReports();
      alert('Product created successfully and live in client showrooms!');
    } catch (err: any) {
      setNewError(err.message);
    } finally {
      setProdAdding(false);
    }
  };

  const handleManualRetry = async (id: string) => {
    try {
      const res = await fetch('/api/dropshipping/retry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        alert('Retry request dispatched background thread successfully!');
        fetchAdminReports();
      } else {
        alert(data.error || 'Retry request pending.');
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleSimulateWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!simOrderId) {
      alert('Must supply matching client order reference.');
      return;
    }
    setSimWebhookLoading(true);

    try {
      const randomSeed = Math.floor(100000 + Math.random() * 900000);
      const res = await fetch('/api/supplier/webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          purchase_reference: simOrderId,
          tracking_code: `TRACK_${simCarrier.toUpperCase()}_${randomSeed}`,
          carrier: simCarrier,
          status: simStatus
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        alert(`Fulfillment webhook simulation complete! Tracking successfully updated.`);
        setSimOrderId('');
        fetchAdminReports();
      } else {
        alert(data.error || 'Webhook simulation error.');
      }
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSimWebhookLoading(false);
    }
  };

  return (
    <div className="space-y-8 font-sans py-4" id="admin-dashboard-container">
      {/* Tab Select Block */}
      <div className="flex border-b border-purple-500/10" id="dash-tabs-bar">
        <button
          onClick={() => { setActiveTab('metrics'); fetchAdminReports(); }}
          className={`flex items-center gap-2 py-4 px-6 text-sm font-semibold tracking-wide border-b-2 transition-all cursor-pointer ${activeTab === 'metrics' ? 'border-purple-500 text-purple-400' : 'border-transparent text-[#64748b] hover:text-white'}`}
        >
          <LayoutDashboard className="w-4 h-4" /> Reports & Metrics
        </button>
        <button
          onClick={() => { setActiveTab('queue'); fetchAdminReports(); }}
          className={`flex items-center gap-2 py-4 px-6 text-sm font-semibold tracking-wide border-b-2 transition-all cursor-pointer ${activeTab === 'queue' ? 'border-purple-500 text-purple-400' : 'border-transparent text-[#64748b] hover:text-white'}`}
          id="tab-supplier-queue-btn"
        >
          <Shuffle className="w-4 h-4 text-cyan-400" /> Supplier Retry Queue
        </button>
        <button
          onClick={() => setActiveTab('ltv')}
          className={`flex items-center gap-2 py-4 px-6 text-sm font-semibold tracking-wide border-b-2 transition-all cursor-pointer ${activeTab === 'ltv' ? 'border-purple-500 text-purple-400' : 'border-transparent text-[#64748b] hover:text-white'}`}
          id="tab-ltv-btn"
        >
          <BarChart2 className="w-4 h-4 text-green-400" /> ML LTV Prediction
        </button>
        <button
          onClick={() => setActiveTab('inventory')}
          className={`flex items-center gap-2 py-4 px-6 text-sm font-semibold tracking-wide border-b-2 transition-all cursor-pointer ${activeTab === 'inventory' ? 'border-purple-500 text-purple-400' : 'border-transparent text-[#64748b] hover:text-white'}`}
        >
          <Plus className="w-4 h-4" /> Add Inventory
        </button>
      </div>

      {loading && activeTab === 'metrics' && (
        <div className="flex items-center justify-center p-8 bg-[#13131a] rounded-xl border border-purple-500/10">
          <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
        </div>
      )}

      {/* TAB 1: REPORTS &METRICS */}
      {activeTab === 'metrics' && (
        <div className="space-y-8 animate-fade-in" id="metrics-tab-content">
          {/* Bento grid sales counts */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="bg-[#13131a] border border-purple-500/10 p-5 rounded-2xl flex items-center justify-between glow-purple">
              <div>
                <span className="text-xs text-[#64748b] font-mono uppercase tracking-wider block">Gross Revenue</span>
                <span className="text-2xl font-bold text-white font-display">${revenue.toFixed(2)}</span>
              </div>
              <div className="p-3 bg-purple-500/10 border border-purple-500/20 rounded-xl text-purple-400">
                <DollarSign className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-[#13131a] border border-purple-500/10 p-5 rounded-2xl flex items-center justify-between glow-purple">
              <div>
                <span className="text-xs text-[#64748b] font-mono uppercase tracking-wider block">Fulfillment Counts</span>
                <span className="text-2xl font-bold text-white font-display">{orders.length} Orders</span>
              </div>
              <div className="p-3 bg-cyan-500/10 border border-cyan-500/20 rounded-xl text-cyan-400">
                <Package className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-[#13131a] border border-purple-500/10 p-5 rounded-2xl flex items-center justify-between glow-purple">
              <div>
                <span className="text-xs text-[#64748b] font-mono uppercase tracking-wider block">Active Products</span>
                <span className="text-2xl font-bold text-white font-display">{products.length} Skus</span>
              </div>
              <div className="p-3 bg-green-500/10 border border-green-500/20 rounded-xl text-green-400">
                <TrendingUp className="w-6 h-6" />
              </div>
            </div>
          </div>

          {/* Active Sales listings and Webhook simulator dual column */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Orders table */}
            <div className="bg-[#13131a] border border-purple-500/10 rounded-2xl p-6 glow-purple lg:col-span-2">
              <h3 className="font-bold font-display text-white text-base mb-4 flex items-center justify-between">
                <span>Completed Purchase Contracts</span>
                <button
                  onClick={fetchAdminReports}
                  className="text-xs text-purple-400 hover:text-white flex items-center gap-1"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Refresh
                </button>
              </h3>
              <div className="overflow-x-auto" id="orders-summary-scroller">
                <table className="w-full text-xs font-mono text-left">
                  <thead>
                    <tr className="border-b border-purple-500/10 text-[#64748b]">
                      <th className="py-2.5">Order ID</th>
                      <th className="py-2.5">Gateway</th>
                      <th className="py-2.5">Total Amount</th>
                      <th className="py-2.5">Workflow Status</th>
                      <th className="py-2.5 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((o) => (
                      <tr key={o.id} className="border-b border-purple-500/5 hover:bg-purple-950/5 text-[#a0aec0]">
                        <td className="py-3 font-semibold text-white">{o.id}</td>
                        <td className="py-3">{o.paymentGateway}</td>
                        <td className="py-3 text-cyan-400 font-bold">${o.totalAmount}</td>
                        <td className="py-3">
                          <span className={`inline-block px-2 py-0.5 rounded text-[10px] uppercase font-semibold ${o.status === 'processing_fulfillment' ? 'bg-orange-500/10 text-orange-400 border border-orange-500/20' : o.status === 'shipped' ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20' : o.status === 'delivered' ? 'bg-green-500/10 text-green-300 border border-green-500/20' : 'bg-gray-500/10 text-[#64748b]'}`}>
                            {o.status}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <button
                            onClick={() => {
                              setSimOrderId(o.id);
                              alert(`Order reference selected: [${o.id}]. Fill in tracking simulation fields to test webhook!`);
                            }}
                            className="bg-purple-500/10 border border-purple-500/20 text-purple-400 hover:text-white text-[10px] px-2 py-1 rounded"
                          >
                            Trigger Hook
                          </button>
                        </td>
                      </tr>
                    ))}
                    {orders.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-[#64748b]">No capture records resolved in ledger records. Open shop and place order to see records live!</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Webhook simulator */}
            <div className="bg-[#13131a] border border-purple-500/10 rounded-2xl p-6 glow-purple flex flex-col justify-between">
              <div>
                <h3 className="font-bold font-display text-white text-base mb-2 flex items-center gap-1.5">
                  <Truck className="w-5 h-5 text-purple-400" /> Supplier Hook Simulator
                </h3>
                <p className="text-xs text-[#64748b] leading-relaxed mb-4">
                  Simulate direct callback REST posts from regional packaging nodes (Tokyo, Taipei, etc.) to trigger automatic shipment and parcel numbers directly.
                </p>

                <form onSubmit={handleSimulateWebhook} className="space-y-4 text-xs font-mono">
                  <div>
                    <label className="block text-[#64748b] mb-1">Client Order Reference ID</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. ord_ax77bz2"
                      value={simOrderId}
                      onChange={(e) => setSimOrderId(e.target.value)}
                      className="w-full bg-[#0a0a0f] border border-purple-500/10 rounded-lg py-2 pl-3 text-white text-xs focus:outline-none focus:border-purple-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[#64748b] mb-1">Simulated Logistics Carrier</label>
                    <select
                      value={simCarrier}
                      onChange={(e) => setSimCarrier(e.target.value)}
                      className="w-full bg-[#0a0a0f] text-white border border-purple-500/10 rounded-lg py-2 px-2 text-xs focus:outline-none"
                    >
                      <option value="FedEx">FedEx International</option>
                      <option value="DHL">DHL Express Tokyo</option>
                      <option value="EMS">EMS Shinobi Mail</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[#64748b] mb-1">Fulfillment Step</label>
                    <div className="flex gap-2">
                      <label className="flex-1 bg-[#0a0a0f] hover:bg-white/5 border border-purple-500/10 rounded p-2 text-center text-[10px] cursor-pointer">
                        <input
                          type="radio"
                          name="hook-step"
                          className="mr-1 shadow-sm"
                          checked={simStatus === 'shipped'}
                          onChange={() => setSimStatus('shipped')}
                        /> Shipped
                      </label>
                      <label className="flex-1 bg-[#0a0a0f] hover:bg-white/5 border border-purple-500/10 rounded p-2 text-center text-[10px] cursor-pointer">
                        <input
                          type="radio"
                          name="hook-step"
                          className="mr-1 shadow-sm"
                          checked={simStatus === 'delivered'}
                          onChange={() => setSimStatus('delivered')}
                        /> Delivered
                      </label>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={simWebhookLoading}
                    className="w-full bg-purple-600 hover:bg-purple-500 text-white font-semibold py-2.5 rounded-lg text-xs transition-colors flex items-center justify-center cursor-pointer font-display"
                  >
                    {simWebhookLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Dispatch Webhook Callback'}
                  </button>
                </form>
              </div>

              <div className="mt-4 pt-4 border-t border-purple-500/5 text-[10px] text-[#64748b] leading-relaxed">
                📢 TIP: Click <span className="font-semibold text-white">"Trigger Hook"</span> on any completed order in the ledger on the left to copy its Order ID directly!
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: DROPSHIPPING AUTOMATED QUEUE TRACKER */}
      {activeTab === 'queue' && (
        <div className="bg-[#13131a] border border-purple-500/10 rounded-2xl p-6 glow-purple animate-fade-in" id="queue-tab-content">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between pb-4 border-b border-purple-500/10 mb-6">
            <div>
              <h3 className="font-bold font-display text-white text-base">Dropship Automation Queue (Retry Engine)</h3>
              <p className="text-xs text-[#64748b] font-sans">
                Real-time tracking of posts sent to foreign warehouse suppliers on order updates. Retries trigger automatically under a secure exponential backoff loop.
              </p>
            </div>
            <button
              onClick={fetchAdminReports}
              className="mt-3 md:mt-0 font-semibold bg-purple-500/10 border border-purple-500/20 text-purple-400 hover:text-white px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCcw className="w-3.5 h-3.5" /> Force Queue Refresh
            </button>
          </div>

          <div className="space-y-4" id="supplier-queue-items-stream">
            {queue.map((item) => (
              <div
                key={item.id}
                className={`border p-4 rounded-xl font-mono text-xs ${item.status === 'success' ? 'bg-green-500/5 border-green-500/10' : item.status === 'failed' ? 'bg-red-500/5 border-red-500/10' : 'bg-[#0a0a0f] border-purple-500/10'}`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-3 text-[11px]">
                  <span className="font-bold text-white uppercase tracking-wide">Queue Node Ref: {item.id}</span>
                  <div className="flex items-center space-x-2 mt-1 sm:mt-0">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${item.status === 'success' ? 'bg-green-500/10 text-green-400' : item.status === 'failed' ? 'bg-red-500/10 text-red-400 animate-pulse' : 'bg-orange-500/10 text-orange-400 animate-pulse'}`}>
                      STATUS: {item.status.toUpperCase()}
                    </span>
                    <span className="text-[#64748b]">Retry Attempts: {item.retryCount}/3</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-black/20 p-2.5 rounded text-[10px] text-gray-400 max-h-24 overflow-y-auto">
                    <strong className="block mb-1 text-[#64748b]">POST JSON Payload (Outer Supplier API):</strong>
                    {JSON.stringify(item.payload)}
                  </div>
                  <div className="space-y-2">
                    <div>
                      <span className="block text-[#64748b] text-[10px]">Client Order Reference:</span>
                      <span className="font-semibold text-white">{item.orderId}</span>
                    </div>
                    {item.lastError && (
                      <div className="flex items-start gap-1 p-2 bg-red-950/10 border border-red-900/30 text-red-400 text-[10px] rounded">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-500 mt-0.5" />
                        <span>Execution log: {item.lastError} (Exponential backoff scheduled retry on client-simulation thread)</span>
                      </div>
                    )}
                    {item.status === 'failed' && (
                      <div className="flex justify-end pt-1">
                        <button
                          onClick={() => handleManualRetry(item.id)}
                          className="bg-purple-600 hover:bg-purple-500 text-white font-bold py-1 px-3 rounded text-[10px] tracking-wide cursor-pointer flex items-center gap-1 font-display uppercase"
                        >
                          <RefreshCcw className="w-3 h-3" /> Execute Manual Push
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {queue.length === 0 && (
              <div className="text-center py-12 bg-[#0a0a0f] rounded-xl border border-purple-500/10" id="queue-empty-state">
                <p className="text-sm text-[#64748b] font-display">Automation pipeline empty. Create shopping transactions to monitor dispatch cycles.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: MACHINE LEARNING - LTV PREDICTION INTERFACE */}
      {activeTab === 'ltv' && (
        <div className="bg-[#13131a] border border-purple-500/10 rounded-2xl p-6 glow-purple animate-fade-in" id="ltv-tab-content">
          <div className="pb-4 border-b border-purple-500/10 mb-6">
            <h3 className="font-bold font-display text-white text-base">Core Feature Module 5: Customer LTV Estimation Model</h3>
            <p className="text-xs text-[#64748b]">
              Runs client browsing signals through our weighted linear classification service. Identify high-value "hot" visitors to activate specialized retargeting pixels and high-retention campaigns automatically.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 font-mono text-xs">
            {/* Input parameters card */}
            <div className="space-y-4 bg-purple-950/5 border border-purple-500/5 p-4 rounded-xl">
              <h4 className="font-bold text-white font-display mb-2 text-sm uppercase text-purple-400">Simulation Signal Bounds</h4>
              
              <div>
                <label className="block text-[#64748b] mb-1.5">Session Length ({ltvDuration} seconds)</label>
                <input
                  type="range"
                  min={10}
                  max={1200}
                  step={10}
                  value={ltvDuration}
                  onChange={(e) => setLtvDuration(Number(e.target.value))}
                  className="w-full bg-[#0a0a0f] accent-purple-500 cursor-pointer"
                />
              </div>

              <div>
                <label className="block text-[#64748b] mb-1.5">Showroom Pages Engaged ({ltvPages} Pages)</label>
                <input
                  type="range"
                  min={1}
                  max={30}
                  step={1}
                  value={ltvPages}
                  onChange={(e) => setLtvPages(Number(e.target.value))}
                  className="w-full bg-[#0a0a0f] accent-purple-500 cursor-pointer"
                />
              </div>

              <div>
                <label className="block text-[#64748b] mb-1.5">Active Basket Gross Value (${ltvCart})</label>
                <input
                  type="number"
                  min={0}
                  max={1500}
                  value={ltvCart}
                  onChange={(e) => setLtvCart(parseFloat(e.target.value) || 0)}
                  className="w-full bg-[#0a0a0f] border border-purple-500/10 rounded-lg p-2 text-white"
                />
              </div>

              <div className="flex items-center space-x-3 bg-indigo-950/10 border border-indigo-900/30 p-2.5 rounded-lg">
                <input
                  type="checkbox"
                  id="ltvReturnBox"
                  checked={ltvReturning}
                  onChange={(e) => setLtvReturning(e.target.checked)}
                  className="w-4 h-4 rounded text-purple-600 bg-[#0a0a0f]"
                />
                <label htmlFor="ltvReturnBox" className="cursor-pointer select-none text-[#a0aec0]">
                  Client Is Returning Customer
                </label>
              </div>

              <button
                onClick={runLtvPrediction}
                disabled={ltvLoading}
                className="w-full bg-purple-600 hover:bg-purple-500 text-white font-bold py-2.5 rounded-lg text-xs transition-colors flex items-center justify-center gap-1 cursor-pointer font-display uppercase tracking-wider"
              >
                {ltvLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Run Linear Inference'}
              </button>
            </div>

            {/* Results score card */}
            <div className="lg:col-span-2 bg-[#0a0a0f] border border-purple-500/10 p-6 rounded-xl flex flex-col justify-between" id="ltv-prediction-results">
              {ltvResult ? (
                <div className="space-y-6">
                  <div className="flex items-center justify-between border-b border-purple-500/10 pb-4">
                    <div>
                      <h4 className="font-bold text-white font-display text-sm">Predicted Valuation Metrics</h4>
                      <span className="text-[10px] text-[#64748b]">Model Source: Linear Scoring Core</span>
                    </div>
                    {ltvResult.segment === 'hot' && (
                      <span className="bg-red-500/10 text-red-400 text-[10px] border border-red-500/25 px-3 py-1 rounded-full uppercase tracking-wider font-bold animate-pulse">
                        🔥 HOT PIXEL ENGAGED
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="text-center bg-black/40 p-4 rounded-xl border border-purple-500/5">
                      <span className="text-[10px] text-[#64748b] block mb-1 uppercase tracking-wider">LTV Score</span>
                      <span className={`text-4xl font-bold font-display ${ltvResult.segment === 'hot' ? 'text-red-400' : ltvResult.segment === 'warm' ? 'text-cyan-400' : 'text-gray-400'}`}>
                        {ltvResult.score}
                      </span>
                      <span className="block text-[9px] text-[#64748b] mt-1 font-mono">Scale Range: 0.0 - 1.0</span>
                    </div>

                    <div className="text-center bg-black/40 p-4 rounded-xl border border-purple-500/5">
                      <span className="text-[10px] text-[#64748b] block mb-1 uppercase tracking-wider">Assigned Segment</span>
                      <span className={`text-2xl font-bold font-display uppercase block mt-1.5 ${ltvResult.segment === 'hot' ? 'text-red-400' : ltvResult.segment === 'warm' ? 'text-cyan-400' : 'text-gray-400'}`}>
                        {ltvResult.segment} Traffic
                      </span>
                    </div>
                  </div>

                  <div className="bg-purple-950/10 border border-purple-500/10 p-4 rounded-lg">
                    <strong className="block text-white mb-1.5 uppercase tracking-wide text-[10px]">🤖 Automated Action Recommendation:</strong>
                    <p className="text-[#a0aec0] text-xs leading-relaxed leading-normal">{ltvResult.recommendation}</p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-16 text-center text-[#64748b] h-full">
                  <BarChart2 className="w-12 h-12 mb-3 text-purple-500 animate-cyber-pulse" />
                  <p className="text-xs font-display">Inference core standing by. Configure telemetry on the left and submit.</p>
                </div>
              )}

              <div className="text-[9px] text-[#64748b] pt-4 border-t border-purple-500/5 leading-relaxed">
                🛡️ Note: Users flagged with Hot coefficients automatically trigger retargeting pixel routines in real-time browsing sessions to maximize checkout LTV campaigns safely.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: ADD PRODUCTS / CATALOG INVENTORY */}
      {activeTab === 'inventory' && (
        <div className="bg-[#13131a] border border-purple-500/10 rounded-2xl p-6 glow-purple animate-fade-in" id="inventory-tab-content">
          <div className="pb-4 border-b border-purple-500/10 mb-6">
            <h3 className="font-bold font-display text-white text-base">Add New Authentic Merchandise</h3>
            <p className="text-xs text-[#64748b]">
              Release a new collectible or gear to AnimeKart showrooms instantly. SKUs automatically inherit default styling, order tracking, and Gemini AI context mapping!
            </p>
          </div>

          {newError && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-xs text-red-400 font-mono mb-4">
              {newError}
            </div>
          )}

          <form onSubmit={handleCreateProduct} className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs font-mono">
            <div className="space-y-4">
              <div>
                <label className="block text-[#64748b] mb-1">Product Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sage Mode Giant Frog Scroll Replica"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full bg-[#0a0a0f] border border-purple-500/10 rounded-lg p-2.5 text-white focus:outline-none focus:border-purple-400"
                />
              </div>

              <div>
                <label className="block text-[#64748b] mb-1">Detailed Description</label>
                <textarea
                  required
                  rows={4}
                  placeholder="Enter specs, dimensions, material quality, and default box accessories included..."
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full bg-[#0a0a0f] border border-purple-500/10 rounded-lg p-2.5 text-white focus:outline-none focus:border-purple-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[#64748b] mb-1">Gross Price ($ USD)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="39.99"
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    className="w-full bg-[#0a0a0f] border border-purple-500/10 rounded-lg p-2.5 text-white focus:outline-none focus:border-purple-400"
                  />
                </div>
                <div>
                  <label className="block text-[#64748b] mb-1">Initial Stock Level</label>
                  <input
                    type="number"
                    required
                    placeholder="100"
                    value={newInventory}
                    onChange={(e) => setNewInventory(e.target.value)}
                    className="w-full bg-[#0a0a0f] border border-purple-500/10 rounded-lg p-2.5 text-white focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-[#64748b] mb-1">Anime / Franchise Series Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Naruto Shippuden"
                  value={newAnime}
                  onChange={(e) => setNewAnime(e.target.value)}
                  className="w-full bg-[#0a0a0f] border border-purple-500/10 rounded-lg p-2.5 text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[#64748b] mb-1">Catalog Category</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Collectibles, Room Decor, Cosplay"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="w-full bg-[#0a0a0f] border border-purple-500/10 rounded-lg p-2.5 text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[#64748b] mb-1">Spec Image URL (Unsplash or direct asset)</label>
                <input
                  type="url"
                  placeholder="e.g. https://images.unsplash.com/photo-..."
                  value={newImage}
                  onChange={(e) => setNewImage(e.target.value)}
                  className="w-full bg-[#0a0a0f] border border-purple-500/10 rounded-lg p-2.5 text-white focus:outline-none focus:border-purple-400"
                />
                <span className="text-[10px] text-[#64748b] mt-1 block leading-normal">
                  Provide an absolute web address. If left blank, represents a standard cyberpunk capsule graphic container.
                </span>
              </div>

              <div className="pt-4 flex justify-end">
                <button
                  type="submit"
                  disabled={prodAdding}
                  className="bg-purple-600 hover:bg-purple-500 text-white font-semibold px-6 py-3 rounded-lg text-xs transition-colors flex items-center justify-center gap-1 cursor-pointer font-display uppercase tracking-wider"
                  id="submit-new-product-btn"
                >
                  {prodAdding ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Release Sku Online'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
