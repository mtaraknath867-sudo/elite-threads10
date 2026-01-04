
export interface SizePrice {
  size: string;
  price: number;
  originalPrice: number;
}

export interface Review {
  id: string;
  userName: string;
  rating: number;
  comment: string;
  date: string;
}

export interface Product {
  id: string;
  title: string;
  description: string;
  price: number; // Base/Starting price for list view
  originalPrice: number; // Base MRP
  category: string;
  image: string;
  images?: string[];
  rating: number;
  reviewsCount: number;
  sizes: string[];
  sizePrices: SizePrice[]; // Prices for each specific size
  reviews?: Review[]; // Customer reviews
}

export interface CartItem extends Product {
  quantity: number;
  selectedSize: string;
  selectedPrice: number;
  selectedOriginalPrice: number;
}

export type PaymentMethod = 'COD' | 'CARD' | 'UPI';

export interface CustomerDetails {
  name: string;
  phone: string;
  pincode: string;
  address: string;
}

export interface Order {
  id: string;
  items: CartItem[];
  totalAmount: number;
  paymentMethod: PaymentMethod;
  transactionId?: string;
  status: 'Pending' | 'Confirmed' | 'Shipped' | 'Delivered';
  date: string;
  customer: CustomerDetails;
}

export enum AppView {
  STOREFRONT = 'storefront',
  ADMIN = 'admin',
  CART = 'cart',
  CHECKOUT = 'checkout',
  ORDER_SUCCESS = 'order_success',
  PRODUCT_DETAIL = 'product_detail'
}

export enum AdminTab {
  DASHBOARD = 'dashboard',
  PRODUCTS = 'products',
  ORDERS = 'orders'
}
