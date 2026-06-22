/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface User {
  id: string;
  email: string;
  name: string;
  role: "admin" | "customer";
}

export interface Product {
  id: string;
  title: string;
  slug: string;
  description: string;
  price: number;
  compareAtPrice: number;
  image: string; // fallback or main image url
  images: string[];
  tags: string[];
  category: string;
  animeSeries: string;
  supplierId: string;
  inventoryCount: number;
  isActive: boolean;
}

export interface SupplierQueueItem {
  id: string;
  orderId: string;
  payload: any;
  status: "pending" | "processing" | "success" | "failed";
  retryCount: number;
  lastError?: string;
  updatedAt: string;
}

export interface Order {
  id: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  shippingAddress: string;
  products: {
    productId: string;
    title: string;
    price: number;
    quantity: number;
  }[];
  totalAmount: number;
  paymentGateway: "Razorpay" | "Stripe";
  paymentId: string;
  status: "pending" | "paid" | "processing_fulfillment" | "shipped" | "delivered" | "failed";
  supplierStatus: "not_sent" | "sent_success" | "retry_pending" | "failed_max_attempts";
  createdAt: string;
}

export interface LTVData {
  sessionDuration: number;
  pagesViewed: number;
  cartValue: number;
  isReturningUser: boolean;
  score?: number;
  segment?: "cold" | "warm" | "hot";
}

export interface ChatMessage {
  sender: "user" | "ai" | "system";
  text: string;
  timestamp: string;
  productLinks?: { title: string; price: number; slug: string; id: string }[];
}
