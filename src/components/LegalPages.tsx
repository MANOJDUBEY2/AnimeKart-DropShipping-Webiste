/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ShieldCheck, Truck, RotateCcw, ScrollText } from 'lucide-react';

interface LegalPagesProps {
  section: "privacy" | "terms" | "refund" | "shipping";
}

export default function LegalPages({ section }: LegalPagesProps) {
  const getDoc = () => {
    switch (section) {
      case 'privacy':
        return {
          title: "Privacy & PII Policy Regulation",
          icon: <ShieldCheck className="w-8 h-8 text-purple-400" />,
          lastUpdated: "June 2026",
          paragraphs: [
            "We take your shipping, transaction, and personal identity protection extremely seriously. Here is how we safekeep your credential databases.",
            "1. SESSION SAFETY AND SECURITY: Session tokens, password hashes, and checkout tokens are handled on-server. Your active credentials never enter public client localStorage or sessionStorage layers.",
            "2. THIRD PARTY APIS AND PIXELS: Machine learning and cart valuation signals are passed anonymously. Retargeting parameters are strictly encrypted and processed under security compliance.",
            "3. CLIENT RIGHTS: You can request complete revocation of account logs, address rows, or historical files at any support junction."
          ]
        };
      case 'refund':
        return {
          title: "Refunds & Cancelation Contracts",
          icon: <RotateCcw className="w-8 h-8 text-cyan-400" />,
          lastUpdated: "June 2026",
          paragraphs: [
            "We form an instant binding agreement with global dropship manufacturers on payment authorization. As such, read terms carefully.",
            "1. DAMAGE UPON SHIPMENT: If an action figure, LED frame, or keycap set is received cracked or damaged, file a photographic report within 48 hours for immediate 100% refund.",
            "2. CANCELATION DEADLINES: Orders undergo automated supplier dispatch API posts within 30 minutes. Cancelations are strictly prohibited once enqueued successfully.",
            "3. CHANGE OF MIND: Change of mind returns suffer a 15% restocking warehouse tariff fee, with return shipping managed by the buyer."
          ]
        };
      case 'shipping':
        return {
          title: "Dropship Logistics & Delivery",
          icon: <Truck className="w-8 h-8 text-green-400" />,
          lastUpdated: "June 2026",
          paragraphs: [
            "Our automated routing network syncs with Tokyo and Kyoto suppliers. Average shipping timelines fluctuate based on geographic locations.",
            "1. LOGISTICS CHANNELS: We ship via FedEx, DHL, and EMS ninja mail to guarantee safe transit of delicate collectibles.",
            "2. PROCESSING TIMES: Processing takes 1-2 business days. Webhook tracking codes post automatically to customer ledger screens.",
            "3. GEOGRAPHIC COVERAGE: We ship to over 150 countries. Custom clearance regulations and fees are handled automatically by our broker agents upon dispatch. Delivery bounds generally conclude within 4-7 days."
          ]
        };
      case 'terms':
      default:
        return {
          title: "Terms of Service Agreement",
          icon: <ScrollText className="w-8 h-8 text-purple-500" />,
          lastUpdated: "June 2026",
          paragraphs: [
            "Welcome to AnimeKart. By logging in, executing checkouts, or communicating with Saitama AI, you adhere to structural terms.",
            "1. ACCOUNT BOUNDS: Accounts may only be used by single users. Fake transactions, cards, or SQL injections will result in immediate API blockings.",
            "2. COMPLIANCE SPECIFICATIONS: Users are forbidden from using automated scripts to scrap catalog pricing or stress-test supplier dispatch APIs.",
            "3. LIABILITY BOUNDS: AnimeKart serves as a broker portal connecting consumers directly with regional production nodes. Intellectual designs are protected under DMCA copyrights."
          ]
        };
    }
  };

  const doc = getDoc();

  return (
    <div className="max-w-3xl mx-auto bg-[#13131a] rounded-2xl border border-purple-500/10 p-8 glow-purple my-4 font-sans animate-fade-in" id="legal-doc-container">
      <div className="flex items-center space-x-4 mb-6 border-b border-purple-500/10 pb-6">
        <div className="p-3 bg-[#0a0a0f] rounded-xl border border-purple-500/15 shrink-0">
          {doc.icon}
        </div>
        <div>
          <h2 className="text-2xl font-bold font-display text-white tracking-tight">{doc.title}</h2>
          <p className="text-xs text-[#64748b] font-mono uppercase tracking-wider mt-0.5">Last Revised: {doc.lastUpdated}</p>
        </div>
      </div>

      <div className="space-y-6 text-[#a0aec0] text-xs leading-relaxed font-sans" id="legal-text-body">
        {doc.paragraphs.map((p, i) => (
          <p key={i} className="mb-4">
            {p}
          </p>
        ))}
      </div>

      <div className="mt-8 pt-6 border-t border-purple-500/5 text-center">
        <span className="text-[10px] text-[#64748b] font-mono uppercase tracking-widest">AnimeKart Automation Trust Framework</span>
      </div>
    </div>
  );
}
