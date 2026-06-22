/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, X, Send, Bot, Sparkles, ShoppingBag, Loader2 } from 'lucide-react';
import { ChatMessage, Product } from '../types';

interface AIWidgetProps {
  products: Product[];
  onSelectProduct: (product: Product) => void;
}

export default function AIWidget({ products, onSelectProduct }: AIWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Initialize with initial assistant introductory card
  useEffect(() => {
    if (messages.length === 0) {
      setMessages([
        {
          sender: 'ai',
          text: `Konnichiwa! I am Saitama, your high-spirited AI Smart Broker and advisor at AnimeKart! 💥

I track our latest cyberpunk katana steels, custom shinobi mechanical setup keycaps, and neon LED frames! Tell me relative series interest or what you're decorating, and let me supply the premium armor you need!`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    }
  }, []);

  // Scroll to bottom helper
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, isOpen]);

  const handleSendMessage = async (customText?: string) => {
    const textToSend = customText || input;
    if (!textToSend.trim() || loading) return;

    if (!customText) setInput('');

    const userMsg: ChatMessage = {
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: textToSend,
          history: messages
        })
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Connection pipeline failed.');
      }

      const aiMsg: ChatMessage = {
        sender: 'ai',
        text: data.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        productLinks: data.productLinks
      };

      setMessages(prev => [...prev, aiMsg]);
    } catch (err: any) {
      setMessages(prev => [
        ...prev,
        {
          sender: 'system',
          text: `Communication disrupted: ${err.message}. Please verify settings.`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const selectSuggestedProduct = (prodId: string) => {
    const p = products.find(x => x.id === prodId);
    if (p) {
      onSelectProduct(p);
    }
  };

  const suggestions = [
    "⚡ Show recommended LED Frames",
    "🗡️ Any katanas available?",
    "🦊 Keyboard items?"
  ];

  return (
    <div className="fixed bottom-6 right-6 z-50 font-sans" id="ai-assistant-widget">
      {/* Floating Toggle Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="bg-purple-600 hover:bg-purple-500 text-white rounded-full p-4 shadow-2xl transition-all hover:scale-110 active:scale-95 duration-200 border border-purple-400/20 relative group glow-purple"
          id="ai-widget-toggle"
        >
          <span className="absolute -top-1 -right-1 flex h-4 w-4">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-4 w-4 bg-cyan-500 text-[9px] font-bold text-black items-center justify-center">1</span>
          </span>
          <MessageSquare className="w-6 h-6" />
          <span className="absolute right-14 bg-[#13131a] border border-purple-500/25 text-white text-[11px] py-1.5 px-3 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300 font-display font-medium pointer-events-none whitespace-nowrap shadow-lg">
            Chat with Saitama AI
          </span>
        </button>
      )}

      {/* Expanded Chat Drawer */}
      {isOpen && (
        <div className="w-[380px] sm:w-[400px] h-[550px] bg-[#13131a] border border-purple-500/20 rounded-2xl shadow-2xl flex flex-col overflow-hidden glow-purple animate-fade-in" id="ai-chat-drawer">
          {/* Header */}
          <div className="bg-purple-950/40 border-b border-purple-500/15 p-4 flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <div className="p-1.5 rounded-lg bg-purple-500/10 border border-purple-500/25 text-purple-400">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold font-display text-white flex items-center gap-1.5">
                  Saitama Smart Broker
                  <span className="inline-block w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                </h3>
                <span className="text-[10px] text-[#64748b] font-mono uppercase tracking-wider">AI Shopping Assistant</span>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-[#64748b] hover:text-white p-1 rounded-lg hover:bg-white/5 transition-colors"
              id="ai-widget-close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages Stream */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-4 space-y-4"
            id="ai-messages-scroll"
          >
            {messages.map((msg, index) => {
              const isAi = msg.sender === 'ai';
              const isSystem = msg.sender === 'system';

              if (isSystem) {
                return (
                  <div key={index} className="text-center">
                    <span className="inline-block bg-red-950/20 border border-red-500/20 text-red-400 text-[10px] uppercase font-mono px-3 py-1 rounded-full">
                      {msg.text}
                    </span>
                  </div>
                );
              }

              return (
                <div key={index} className={`flex ${isAi ? 'justify-start' : 'justify-end'}`}>
                  <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${isAi ? 'bg-[#0a0a0f] text-[#f1f5f9] border border-purple-500/5' : 'bg-purple-600 text-white shadow-md'}`}>
                    <div className="whitespace-pre-line">{msg.text}</div>

                    {/* Meta Timestamp */}
                    <div className={`text-[9px] mt-1.5 font-mono ${isAi ? 'text-[#64748b]' : 'text-purple-200'} text-right`}>
                      {msg.timestamp}
                    </div>

                    {/* Associated recommendations displayed alongside AI response */}
                    {isAi && msg.productLinks && msg.productLinks.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-purple-500/10 space-y-2">
                        <p className="text-[10px] font-mono text-purple-400 font-semibold uppercase flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5" /> Found matching catalog gear:
                        </p>
                        <div className="grid gap-1.5" id="ai-product-recommendations">
                          {msg.productLinks.map((link) => (
                            <button
                              key={link.id}
                              onClick={() => selectSuggestedProduct(link.id)}
                              className="w-full bg-purple-950/20 hover:bg-purple-500/10 border border-purple-500/15 rounded-lg p-2 text-left transition-colors flex items-center justify-between text-white group cursor-pointer"
                            >
                              <div className="truncate">
                                <span className="font-semibold block truncate group-hover:text-purple-300 transition-colors text-[11px]">
                                  {link.title}
                                </span>
                                <span className="text-[10px] font-mono text-[#64748b]">
                                  Code: {link.id}
                                </span>
                              </div>
                              <div className="flex items-center space-x-1 pl-2 text-cyan-400 text-[11px] font-mono font-bold shrink-0">
                                <span>${link.price}</span>
                                <ShoppingBag className="w-3.5 h-3.5 ml-1 text-purple-400" />
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {loading && (
              <div className="flex justify-start">
                <div className="bg-[#0a0a0f] border border-purple-500/5 rounded-2xl px-4 py-3 flex items-center space-x-2 text-xs text-[#64748b]">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-400" />
                  <span>Saitama is browsing scrolls...</span>
                </div>
              </div>
            )}
          </div>

          {/* Quick Shortcuts */}
          {messages.length < 5 && (
            <div className="px-4 py-2 border-t border-purple-500/10 flex flex-wrap gap-1.5 bg-black/10">
              {suggestions.map((sug, i) => (
                <button
                  key={i}
                  disabled={loading}
                  onClick={() => handleSendMessage(sug.slice(3))}
                  className="text-[10px] border border-purple-500/10 bg-[#0a0a0f] hover:border-purple-400 text-[#a0aec0] hover:text-white px-2.5 py-1.5 rounded-full transition-colors font-sans"
                >
                  {sug}
                </button>
              ))}
            </div>
          )}

          {/* Message Input Box */}
          <div className="p-4 border-t border-purple-500/10 bg-[#0a0a0f]">
            <div className="flex items-center space-x-2">
              <input
                type="text"
                placeholder="Ask e.g. recommended LED frames..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                className="flex-1 bg-[#13131a] text-white text-xs border border-purple-500/10 rounded-lg py-2.5 px-3 focus:outline-none focus:border-purple-400 transition-colors font-sans"
              />
              <button
                disabled={!input.trim() || loading}
                onClick={() => handleSendMessage()}
                className="bg-purple-600 hover:bg-purple-500 text-white rounded-lg p-2.5 text-center transition-colors disabled:opacity-40 disabled:hover:bg-purple-600 glow-btn-purple cursor-pointer shrink-0"
                id="ai-message-send"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
