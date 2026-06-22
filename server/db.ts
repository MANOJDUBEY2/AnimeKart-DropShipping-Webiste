/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { User, Product, Order, SupplierQueueItem } from '../src/types';

const DB_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DB_DIR, 'db.json');

// Helper to hash password safely without third-party dependencies with native binaries
export function hashPassword(password: string, salt = 'animekart_secret_salt'): string {
  return crypto.createHmac('sha256', salt).update(password).digest('hex');
}

// Interface for DB state
interface DBState {
  users: Array<User & { passwordHash: string }>;
  products: Array<Product>;
  orders: Array<Order>;
  supplierQueue: Array<SupplierQueueItem>;
  sessions: Record<string, string>; // sessionToken -> userId
}

// Premium visual assets from Unsplash related to cool anime aesthetics
const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'prod_1',
    title: 'Neon Violet Jujutsu Sorcerer LED Frame',
    slug: 'jujutsu-sorcerer-led-frame',
    description: 'A beautiful acrylic crystal LED light frame showcasing mystical anime sorcerer sigils in premium high-contrast neon shades. Comes with USB controller and multi-shade dimmer.',
    price: 34.99,
    compareAtPrice: 59.99,
    image: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=600&auto=format&fit=crop&q=80',
    images: [
      'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=600&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80'
    ],
    tags: ['LED', 'Jujutsu Kaisen', 'Room Decor', 'Neon'],
    category: 'Home Decor',
    animeSeries: 'Jujutsu Kaisen',
    supplierId: 'sup_tokyo_merch',
    inventoryCount: 85,
    isActive: true
  },
  {
    id: 'prod_2',
    title: 'Exquisite Demon Slayer Crimson Blade Replica',
    slug: 'demon-slayer-crimson-katana',
    description: 'Expertly stylized high-density carbon steel katana sword replica featuring the fiery emblem. Ideal as an aesthetic mantelpiece ornament or direct collectors item.',
    price: 119.99,
    compareAtPrice: 199.99,
    image: 'https://images.unsplash.com/photo-1614036417651-efe5912149d8?w=600&auto=format&fit=crop&q=80',
    images: [
      'https://images.unsplash.com/photo-1614036417651-efe5912149d8?w=600&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1510519138101-570d1dca3d66?w=600&auto=format&fit=crop&q=80'
    ],
    tags: ['Swords', 'Cosplay', 'Demon Slayer', 'Collector'],
    category: 'Cosplay Gear',
    animeSeries: 'Demon Slayer',
    supplierId: 'sup_kyoto_replicas',
    inventoryCount: 14,
    isActive: true
  },
  {
    id: 'prod_3',
    title: 'Shinobi Cloud Cyberpunk Mech Keyboard Keycaps',
    slug: 'shinobi-cloud-keycaps',
    description: 'Premium PBT sublimation mechanical keyboard keycaps custom painted in signature crimson-on-slate shinobi red clouds. Cherry MX compatible profile wrapper.',
    price: 45.00,
    compareAtPrice: 75.00,
    image: 'https://images.unsplash.com/photo-1595225476474-87563907a212?w=600&auto=format&fit=crop&q=80',
    images: [
      'https://images.unsplash.com/photo-1595225476474-87563907a212?w=600&auto=format&fit=crop&q=80'
    ],
    tags: ['Keycaps', 'Naruto', 'PC Setup', 'Cyberpunk'],
    category: 'Gaming Accessories',
    animeSeries: 'Naruto',
    supplierId: 'sup_asia_tech',
    inventoryCount: 150,
    isActive: true
  },
  {
    id: 'prod_4',
    title: 'Limited Edition Shogun Ronin Vinyl Action Statue',
    slug: 'shogun-ronin-vinyl-figure',
    description: 'Meticulously crafted heavy vinyl art figurine standing at 12 inches, showcasing fine hand-painted decals, sleek carbon armor, and battle-ready pose.',
    price: 89.99,
    compareAtPrice: 149.99,
    image: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=600&auto=format&fit=crop&q=80',
    images: [
      'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=600&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=600&auto=format&fit=crop&q=80'
    ],
    tags: ['Figurine', 'Collector', 'Samurai', 'Cyberpunk'],
    category: 'Collectibles',
    animeSeries: 'Cyberpunk Ronin',
    supplierId: 'sup_tokyo_merch',
    inventoryCount: 22,
    isActive: true
  },
  {
    id: 'prod_5',
    title: 'Ancient forest Forest Guardian Plushie',
    slug: 'ancient-forest-guardian-plush',
    description: 'Woven entirely with ultra-soft organic hypoallergenic memory cotton. This double-shaded giant plush friend resembles the classic, warm forest spirit guardian.',
    price: 24.99,
    compareAtPrice: 39.99,
    image: 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=600&auto=format&fit=crop&q=80',
    images: [
      'https://images.unsplash.com/photo-1544816155-12df9643f363?w=600&auto=format&fit=crop&q=80'
    ],
    tags: ['Plushie', 'My Neighbor Totoro', 'Comfort', 'Cute'],
    category: 'Collectibles',
    animeSeries: 'Studio Ghibli',
    supplierId: 'sup_asia_tech',
    inventoryCount: 300,
    isActive: true
  }
];

class Database {
  private data: DBState = {
    users: [],
    products: [],
    orders: [],
    supplierQueue: [],
    sessions: {},
  };

  constructor() {
    this.init();
  }

  private init() {
    try {
      if (!fs.existsSync(DB_DIR)) {
        fs.mkdirSync(DB_DIR, { recursive: true });
      }

      if (fs.existsSync(DB_FILE)) {
        const fileContent = fs.readFileSync(DB_FILE, 'utf-8');
        this.data = JSON.parse(fileContent);

        // Ensure structures exist
        if (!this.data.users) this.data.users = [];
        if (!this.data.products) this.data.products = [];
        if (!this.data.orders) this.data.orders = [];
        if (!this.data.supplierQueue) this.data.supplierQueue = [];
        if (!this.data.sessions) this.data.sessions = {};
      } else {
        // Bootstrap standard initial mock configuration
        this.data = {
          users: [
            {
              id: 'user_admin',
              email: 'admin@animekart.com',
              name: 'Saitama Admin',
              role: 'admin',
              passwordHash: hashPassword('admin123')
            },
            {
              id: 'user_cust',
              email: 'goku@animekart.com',
              name: 'Son Goku',
              role: 'customer',
              passwordHash: hashPassword('goku123')
            }
          ],
          products: INITIAL_PRODUCTS,
          orders: [],
          supplierQueue: [],
          sessions: {}
        };
        this.save();
      }
    } catch (e) {
      console.error('Failed to initialize database, falling back to memory store:', e);
    }
  }

  public save() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (e) {
      console.error('Error saving database state:', e);
    }
  }

  // Users Repositories
  public getUsers() {
    return this.data.users;
  }

  public getUserByEmail(email: string) {
    return this.data.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  }

  public getUserById(id: string) {
    return this.data.users.find(u => u.id === id);
  }

  public createUser(user: User & { passwordHash: string }) {
    this.data.users.push(user);
    this.save();
    return user;
  }

  // Products Repositories
  public getProducts() {
    return this.data.products;
  }

  public getProductById(id: string) {
    return this.data.products.find(p => p.id === id);
  }

  public updateProduct(updated: Product) {
    const idx = this.data.products.findIndex(p => p.id === updated.id);
    if (idx !== -1) {
      this.data.products[idx] = updated;
      this.save();
      return true;
    }
    return false;
  }

  // Orders Repositories
  public getOrders() {
    return this.data.orders;
  }

  public getOrderById(id: string) {
    return this.data.orders.find(o => o.id === id);
  }

  public createOrder(order: Order) {
    this.data.orders.push(order);
    this.save();
    return order;
  }

  public updateOrder(updated: Order) {
    const idx = this.data.orders.findIndex(o => o.id === updated.id);
    if (idx !== -1) {
      this.data.orders[idx] = updated;
      this.save();
      return true;
    }
    return false;
  }

  // Queue Repositories
  public getQueue() {
    return this.data.supplierQueue;
  }

  public getQueueItemById(id: string) {
    return this.data.supplierQueue.find(q => q.id === id);
  }

  public addToQueue(item: SupplierQueueItem) {
    this.data.supplierQueue.push(item);
    this.save();
    return item;
  }

  public updateQueueItem(updated: SupplierQueueItem) {
    const idx = this.data.supplierQueue.findIndex(q => q.id === updated.id);
    if (idx !== -1) {
      this.data.supplierQueue[idx] = updated;
      this.save();
      return true;
    }
    return false;
  }

  // Session token manager
  public createSession(userId: string): string {
    const token = crypto.randomBytes(32).toString('hex');
    this.data.sessions[token] = userId;
    this.save();
    return token;
  }

  public getUserIdBySession(token: string): string | undefined {
    return this.data.sessions[token];
  }

  public revokeSession(token: string) {
    delete this.data.sessions[token];
    this.save();
  }
}

export const db = new Database();
