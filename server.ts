/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import { db, hashPassword } from './server/db';
import { Order, Product, SupplierQueueItem, LTVData, ChatMessage } from './src/types';

const app = express();
const PORT = 3000;

app.use(express.json());

// Secure Cookie / Token parser helper
function getSessionToken(req: express.Request): string | null {
  const cookies = req.headers.cookie;
  if (!cookies) return null;
  const match = cookies.match(/(?:^|; )SESS_ID=([^;]*)/);
  return match ? match[1] : null;
}

// Auth Middleware
function requireAuth(req: express.Request, res: express.Response, next: express.NextFunction) {
  const token = getSessionToken(req);
  if (!token) {
    return res.status(401).json({ success: false, error: 'Unauthorized: login required.' });
  }
  const userId = db.getUserIdBySession(token);
  if (!userId) {
    return res.status(401).json({ success: false, error: 'Unauthorized: invalid or expired session.' });
  }
  (req as any).userId = userId;
  next();
}

function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  const token = getSessionToken(req);
  if (!token) {
    return res.status(401).json({ success: false, error: 'Unauthorized: admin access required.' });
  }
  const userId = db.getUserIdBySession(token);
  if (!userId) {
    return res.status(401).json({ success: false, error: 'Unauthorized: expired session.' });
  }
  const user = db.getUserById(userId);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ success: false, error: 'Forbidden: admin privilege required.' });
  }
  (req as any).userId = userId;
  next();
}

// ==========================================
// MODULE 1: AUTHENTICATION ENDPOINTS
// ==========================================

app.post('/api/auth/register', (req, res) => {
  try {
    const { email, name, password, role } = req.body;
    if (!email || !name || !password) {
      return res.status(400).json({ success: false, error: 'Missing registration details.' });
    }

    const existing = db.getUserByEmail(email);
    if (existing) {
      return res.status(400).json({ success: false, error: 'An account with this email already exists.' });
    }

    const userId = 'user_' + Math.random().toString(36).substring(2, 11);
    const passwordHash = hashPassword(password);

    db.createUser({
      id: userId,
      email,
      name,
      role: role === 'admin' ? 'admin' : 'customer',
      passwordHash
    });

    res.json({ success: true, message: 'Account registered successfully. Please login.' });
  } catch (e: any) {
    res.status(500).json({ success: false, error: e.message });
  }
});

app.post('/api/auth/login', (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password required.' });
    }

    const user = db.getUserByEmail(email);
    if (!user) {
      return res.status(400).json({ success: false, error: 'Invalid email or password.' });
    }

    const hash = hashPassword(password);
    if (hash !== user.passwordHash) {
      return res.status(400).json({ success: false, error: 'Invalid email or password.' });
    }

    // Stateful safe session
    const sessionToken = db.createSession(user.id);

    // Secure HttpOnly session set
    res.setHeader(
      'Set-Cookie',
      `SESS_ID=${sessionToken}; Path=/; HttpOnly; SameSite=Strict; Max-Age=86400;`
    );

    res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role
      }
    });
  } catch (e: any) {
    res.status(500).json({ success: false, error: e.message });
  }
});

app.post('/api/auth/logout', (req, res) => {
  const token = getSessionToken(req);
  if (token) {
    db.revokeSession(token);
  }
  res.setHeader('Set-Cookie', 'SESS_ID=; Path=/; HttpOnly; Max-Age=0;');
  res.json({ success: true });
});

app.get('/api/auth/me', (req, res) => {
  const token = getSessionToken(req);
  if (!token) {
    return res.json({ success: false, user: null });
  }
  const userId = db.getUserIdBySession(token);
  if (!userId) {
    return res.json({ success: false, user: null });
  }
  const user = db.getUserById(userId);
  if (!user) {
    return res.json({ success: false, user: null });
  }
  res.json({
    success: true,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role
    }
  });
});

// ==========================================
// MODULE 2: PRODUCT CATALOG ENDPOINTS
// ==========================================

app.get('/api/products', (req, res) => {
  try {
    const products = db.getProducts();
    res.json({ success: true, products });
  } catch (e: any) {
    res.status(500).json({ success: false, error: e.message });
  }
});

app.get('/api/products/:id', (req, res) => {
  const product = db.getProductById(req.params.id);
  if (!product) {
    return res.status(404).json({ success: false, error: 'Product not found.' });
  }
  res.json({ success: true, product });
});

app.put('/api/products/:id', requireAdmin, (req, res) => {
  try {
    const target = db.getProductById(req.params.id);
    if (!target) {
      return res.status(404).json({ success: false, error: 'Product not found.' });
    }
    const updated: Product = { ...target, ...req.body };
    db.updateProduct(updated);
    res.json({ success: true, product: updated });
  } catch (e: any) {
    res.status(500).json({ success: false, error: e.message });
  }
});

app.post('/api/products', requireAdmin, (req, res) => {
  try {
    const { title, description, price, compareAtPrice, image, category, animeSeries, supplierId, inventoryCount } = req.body;
    if (!title || !price || !image) {
      return res.status(400).json({ success: false, error: 'Title, price, and image are required.' });
    }

    const nProd: Product = {
      id: 'prod_' + Math.random().toString(36).substring(2, 9),
      title,
      slug: title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      description: description || '',
      price: Number(price),
      compareAtPrice: Number(compareAtPrice || price * 1.5),
      image,
      images: [image],
      tags: [animeSeries || 'Anime', category || 'Goods'],
      category: category || 'General',
      animeSeries: animeSeries || 'Anime',
      supplierId: supplierId || 'sup_generic_asia',
      inventoryCount: Number(inventoryCount || 100),
      isActive: true
    };

    db.getProducts().push(nProd);
    db.save();
    res.json({ success: true, product: nProd });
  } catch (e: any) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// ==========================================
// MODULE 3: AI SHOPPING ASSISTANT
// ==========================================

// Lazy initializer for Google GenAI Client to prevent crashes on startup
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY environment variable is not defined in settings.');
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

app.post('/api/ai/chat', async (req, res) => {
  try {
    const { message, history } = req.body;
    if (!message) {
      return res.status(400).json({ success: false, error: 'No message provided.' });
    }

    const catalog = db.getProducts();

    // Context formatting
    const catalogString = catalog
      .map(p => `- [ID: ${p.id}] "${p.title}" | Anime: ${p.animeSeries} | Price: $${p.price} | Tags: ${p.tags.join(', ')}`)
      .join('\n');

    const systemPrompt = `You are "Saitama Smart Broker", the high-energy conversational AI Shopping Assistant for AnimeKart.
AnimeKart is a premier anime dropshipping superstore containing action figurines, cosplay tools, neon LED bedroom setups, and custom Shinobi mechanical setup widgets.

YOUR CATALOG:
${catalogString}

GUIDELINES:
1. Always maintain a delightful, friendly anime persona (you are passionate about anime show trivia and merchandise!). Use lighthearted energy.
2. Directly recommend the exact names of items from the catalog above! Recommend products based on user interests.
3. VERY IMPORTANT: Include product IDs in brackets like "[prod_1]" or "[prod_2]" whenever you recommend them so our front-end portal can identify them dynamically and display beautiful active click-to-buy banner panels next to your messages!
4. Keep replies concise, helpful, and highly contextual. Ensure your recommended product matches their style preference.`;

    try {
      const ai = getGeminiClient();

      // Transcribe history format
      const genAIHistory = (history || [])
        .filter((msg: ChatMessage) => msg.sender !== 'system')
        .map((msg: ChatMessage) => ({
          role: msg.sender === 'user' ? 'user' : 'model',
          parts: [{ text: msg.text }]
        }));

      const chat = ai.chats.create({
        model: 'gemini-3.5-flash',
        config: {
          systemInstruction: systemPrompt,
          temperature: 0.9,
        },
        history: genAIHistory
      });

      const result = await chat.sendMessage({ message: message });
      const reply = result.text || 'I am sorry, my internal spiritual energy failed to synthesize a response. Try asking again!';

      // Identify which product IDs were named in response to supply links
      const matchedLinks = catalog.filter(p => reply.includes(p.id) || reply.toLowerCase().includes(p.title.toLowerCase())).map(p => ({
        id: p.id,
        title: p.title,
        price: p.price,
        slug: p.slug
      }));

      res.json({
        success: true,
        reply,
        productLinks: matchedLinks
      });
    } catch (aiErr: any) {
      console.warn('Gemini failure or missing key. Falling back to local catalog helper:', aiErr.message);

      // Creative local search/trivia fallback so user can still test features without API keys defined
      const query = message.toLowerCase();
      let reply = `[LOCAL OFFLINE ADVISOR (Gemini API key is not yet configured or was throttled)]\n\n`;
      let matchedLinks: any[] = [];

      if (query.includes('light') || query.includes('led') || query.includes('room') || query.includes('decor') || query.includes('jujutsu')) {
        reply += `Aha! You are seeking to brighten your anime domain! I highly recommend checking out our "Neon Violet Jujutsu Sorcerer LED Frame" [prod_1]. It displays spectacular purple occult shadows that will protect your lair from curses!`;
        const p = catalog.find(x => x.id === 'prod_1');
        if (p) matchedLinks.push({ id: p.id, title: p.title, price: p.price, slug: p.slug });
      } else if (query.includes('blade') || query.includes('sword') || query.includes('katana') || query.includes('demon') || query.includes('cosplay')) {
        reply += `Ah, an aspiring swordsman of high honor! The crimson heat of our "Demon Slayer Crimson Blade Replica" [prod_2] is second to none! Formed for display with heavy carbon styling.`;
        const p = catalog.find(x => x.id === 'prod_2');
        if (p) matchedLinks.push({ id: p.id, title: p.title, price: p.price, slug: p.slug });
      } else if (query.includes('keycaps') || query.includes('keyboard') || query.includes('setup') || query.includes('naruto')) {
        reply += `Prepare your shinobi keys! The "Shinobi Cloud Cyberpunk Mech Keyboard Keycaps" [prod_3] adds the legendary crimson red clouds of the rogue group directly beneath your fingertips.`;
        const p = catalog.find(x => x.id === 'prod_3');
        if (p) matchedLinks.push({ id: p.id, title: p.title, price: p.price, slug: p.slug });
      } else if (query.includes('figure') || query.includes('statue') || query.includes('shogun')) {
        reply += `I hear you loud and clear, character collector! Our heavy premium 12-inch "Shogun Ronin Vinyl Action Statue" [prod_4] looks absolutely spectacular standing above standard models. Check it out!`;
        const p = catalog.find(x => x.id === 'prod_4');
        if (p) matchedLinks.push({ id: p.id, title: p.title, price: p.price, slug: p.slug });
      } else {
        reply += `Greetings anime traveler! I highly recommend checking out our top collection:
1. Shinobi Cloud Keycaps [prod_3] (Perfect keyboard setup)
2. Demon Slayer Crimson Katana [prod_2]
3. Ancient forest Forest Guardian Cute Plushie [prod_5]

What series or character is your absolute ultimate preference? Let me assist you!`;
        matchedLinks = catalog.slice(0, 3).map(p => ({ id: p.id, title: p.title, price: p.price, slug: p.slug }));
      }

      res.json({
        success: true,
        reply,
        productLinks: matchedLinks
      });
    }
  } catch (e: any) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// ==========================================
// MODULE 4: DROPSHIPPING AUTOMATION ENGINE & PAYMENTS
// ==========================================

// Create Order endpoint
app.post('/api/order/create', requireAuth, (req, res) => {
  try {
    const { products, shippingAddress, customerName, customerEmail, paymentGateway } = req.body;
    if (!products || !products.length || !shippingAddress || !customerName || !customerEmail || !paymentGateway) {
      return res.status(400).json({ success: false, error: 'Incomplete order checkout details.' });
    }

    const items: any[] = [];
    let totalAmount = 0;

    for (const item of products) {
      const prod = db.getProductById(item.productId);
      if (!prod) {
        return res.status(400).json({ success: false, error: `Product ${item.productId} not found.` });
      }
      if (prod.inventoryCount < item.quantity) {
        return res.status(400).json({ success: false, error: `Inadequate stock for ${prod.title}. Only ${prod.inventoryCount} left!` });
      }
      items.push({
        productId: prod.id,
        title: prod.title,
        price: prod.price,
        quantity: item.quantity
      });
      totalAmount += prod.price * item.quantity;
    }

    const orderId = 'ord_' + Math.random().toString(36).substring(2, 9);
    const mockPaymentId = (paymentGateway === 'Razorpay' ? 'rzp_' : 'ch_') + Math.random().toString(36).substring(2, 11);

    const order: Order = {
      id: orderId,
      userId: (req as any).userId,
      customerName,
      customerEmail,
      shippingAddress,
      products: items,
      totalAmount: parseFloat(totalAmount.toFixed(2)),
      paymentGateway,
      paymentId: '', // Blank until payment simulation succeeds
      status: 'pending',
      supplierStatus: 'not_sent',
      createdAt: new Date().toISOString()
    };

    // Store in pending state
    db.createOrder(order);

    res.json({
      success: true,
      orderId,
      totalAmount: order.totalAmount,
      mockPaymentId
    });
  } catch (e: any) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// Confirm Payment simulation webhook/trigger (this acts as instant verification)
app.post('/api/payment/confirm', requireAuth, (req, res) => {
  try {
    const { orderId, paymentId } = req.body;
    if (!orderId || !paymentId) {
      return res.status(400).json({ success: false, error: 'Missing payment confirmation parameters.' });
    }

    const order = db.getOrderById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, error: 'Order not found.' });
    }

    // Capture payment and adjust inventory
    order.paymentId = paymentId;
    order.status = 'paid';
    db.updateOrder(order);

    // Adjust physical product inventory count based on purchase count
    for (const item of order.products) {
      const p = db.getProductById(item.productId);
      if (p) {
        p.inventoryCount = Math.max(0, p.inventoryCount - item.quantity);
        db.updateProduct(p);
      }
    }

    // Trigger Automated Dropship Supplier Dispatch Engine
    const queueId = 'qitem_' + Math.random().toString(36).substring(2, 10);
    const mockSupplierPayload = {
      purchase_reference: order.id,
      buyer_name: order.customerName,
      buyer_email: order.customerEmail,
      destination_address: order.shippingAddress,
      items: order.products.map(p => ({ sku_id: p.productId, count: p.quantity }))
    };

    const queueItem: SupplierQueueItem = {
      id: queueId,
      orderId: order.id,
      payload: mockSupplierPayload,
      status: 'pending',
      retryCount: 0,
      updatedAt: new Date().toISOString()
    };

    db.addToQueue(queueItem);

    // Run process task instantly backgrounded asynchronously
    processDropshipItem(queueItem.id);

    res.json({
      success: true,
      message: 'Payment confirmed. Dropshipping order successfully scheduled for dispatch!',
      order
    });
  } catch (e: any) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// Asymmetric Mock Supplier processing loop with random fails to demonstrate auto-retry queuing mechanics
async function processDropshipItem(qitemId: string) {
  const item = db.getQueueItemById(qitemId);
  if (!item) return;

  item.status = 'processing';
  item.updatedAt = new Date().toISOString();
  db.updateQueueItem(item);

  // 1.5 seconds simulated outer round-trip
  setTimeout(() => {
    try {
      // 25% failure chance on retry 0 to showcase automated retry queue dashboard in real-time action!
      const shouldFail = Math.random() < 0.25 && item.retryCount < 1;

      if (shouldFail) {
        throw new Error('504 Gateway Timeout: Remote Supplier DB did not acknowledge hook.');
      }

      // Success branch
      item.status = 'success';
      item.updatedAt = new Date().toISOString();
      db.updateQueueItem(item);

      const order = db.getOrderById(item.orderId);
      if (order) {
        order.status = 'processing_fulfillment';
        order.supplierStatus = 'sent_success';
        db.updateOrder(order);
      }
    } catch (err: any) {
      item.retryCount += 1;
      item.lastError = err.message;
      item.status = 'failed';
      item.updatedAt = new Date().toISOString();
      db.updateQueueItem(item);

      const order = db.getOrderById(item.orderId);
      if (order) {
        order.supplierStatus = item.retryCount >= 3 ? 'failed_max_attempts' : 'retry_pending';
        db.updateOrder(order);
      }

      // Automatically schedule a retry with exponential backoff if below threshold
      if (item.retryCount < 3) {
        const backoffMs = Math.pow(2, item.retryCount) * 1500;
        console.log(`Scheduling automated retry for dropship item ${item.id} in ${backoffMs}ms...`);
        setTimeout(() => {
          processDropshipItem(item.id);
        }, backoffMs);
      }
    }
  }, 1200);
}

app.get('/api/dropshipping/queue', requireAdmin, (req, res) => {
  res.json({ success: true, queue: db.getQueue() });
});

app.post('/api/dropshipping/retry', requireAdmin, (req, res) => {
  const { id } = req.body;
  const item = db.getQueueItemById(id);
  if (!item) {
    return res.status(404).json({ success: false, error: 'Queue item not found.' });
  }
  processDropshipItem(item.id);
  res.json({ success: true, message: 'Fulfillment retry re-queued successfully!' });
});

// Automated webhook simulation callback from suppliers to simulate direct package tracking notifications
app.post('/api/supplier/webhook', (req, res) => {
  try {
    const { purchase_reference, tracking_code, carrier, status } = req.body;
    if (!purchase_reference || !tracking_code) {
      return res.status(400).json({ success: false, error: 'Missing webhook matching parameters.' });
    }

    const order = db.getOrderById(purchase_reference);
    if (!order) {
      return res.status(404).json({ success: false, error: 'Order reference matches no database rows.' });
    }

    if (status === 'shipped') {
      order.status = 'shipped';
    } else if (status === 'delivered') {
      order.status = 'delivered';
    }

    order.shippingAddress = `${order.shippingAddress} (CARRIER: ${carrier || 'FedEx'} | TRACKING: ${tracking_code})`;
    db.updateOrder(order);

    res.json({ success: true, message: 'Purchase tracking updated successfully via supplier webhook!' });
  } catch (e: any) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// Admin dashboard summary reporting endpoint
app.get('/api/admin/reports', requireAdmin, (req, res) => {
  try {
    const orders = db.getOrders();
    const products = db.getProducts();

    const totalOrders = orders.length;
    const paidOrders = orders.filter(o => o.status !== 'pending' && o.status !== 'failed');
    const revenue = paidOrders.reduce((sum, o) => sum + o.totalAmount, 0);

    const metricsByCategory: Record<string, number> = {};
    for (const prod of products) {
      metricsByCategory[prod.category] = (metricsByCategory[prod.category] || 0) + prod.inventoryCount;
    }

    res.json({
      success: true,
      revenue: parseFloat(revenue.toFixed(2)),
      totalOrders,
      shippedOrders: orders.filter(o => o.status === 'shipped' || o.status === 'delivered').length,
      inventorySummary: metricsByCategory,
      ordersList: orders
    });
  } catch (e: any) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// User orders list
app.get('/api/orders/my-orders', requireAuth, (req, res) => {
  try {
    const userId = (req as any).userId;
    const orders = db.getOrders().filter(o => o.userId === userId);
    res.json({ success: true, orders });
  } catch (e: any) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// ==========================================
// MODULE 5: LTV PREDICTION SERVICE (TS PREDICTIVE MODEL)
// ==========================================

app.post('/api/ml/ltv', (req, res) => {
  try {
    const { sessionDuration, pagesViewed, cartValue, isReturningUser } = req.body as LTVData;

    if (sessionDuration === undefined || pagesViewed === undefined || cartValue === undefined) {
      return res.status(400).json({ success: false, error: 'Session parameters missing for prediction.' });
    }

    // Solutions-Architect high fidelity predictive ML scorer
    // Scoring scale 0.0 - 1.0 based on real weighted coefficients
    const normDuration = Math.min(sessionDuration / 600, 1.0); // caps at 10 minutes
    const normPages = Math.min(pagesViewed / 12, 1.0); // caps at 12 pages
    const normCart = Math.min(cartValue / 150, 1.0); // caps at $150

    // Linear coefficient weights:
    const score = (normDuration * 0.2) + (normPages * 0.3) + (normCart * 0.35) + (isReturningUser ? 0.15 : 0.0);
    const scoreFixed = parseFloat(Math.min(0.99, Math.max(0.01, score)).toFixed(2));

    let segment: "cold" | "warm" | "hot" = "cold";
    if (scoreFixed >= 0.7) {
      segment = "hot";
    } else if (scoreFixed >= 0.35) {
      segment = "warm";
    }

    res.json({
      success: true,
      score: scoreFixed,
      segment,
      recommendation: segment === 'hot'
        ? 'ACTIVATE PIXEL RETARGETING: Active High LTV customer engaged in high-value cart simulation.'
        : 'CONTINUE NURTURING: Standard traffic pattern.'
    });
  } catch (e: any) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// ==========================================
// VITE CLIENT INTEGRATION MIDDLEWARE
// ==========================================
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }
  
  const PORT = 3000;
  app.listen(PORT, 'localhost', () => {
    console.log(`Backend is live at http://localhost:${PORT}`);
  });
} // <-- BHAI, YEH WALA BRACKET MISSING THA!

startServer();