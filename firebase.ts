
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { 
  getFirestore, 
  collection, 
  addDoc, 
  getDocs, 
  updateDoc, 
  deleteDoc, 
  doc, 
  query,
  orderBy,
  arrayUnion
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { Product, Order, Review } from "./types";
import { INITIAL_PRODUCTS } from "./constants";

// --- Firebase Configuration ---
const firebaseConfig = {
  apiKey: "AIzaSyA7LIuZiKyEI7f9OsRA7kUUIqMcLMQxw8U",
  authDomain: "premium-fashion-store.firebaseapp.com",
  projectId: "premium-fashion-store",
  storageBucket: "premium-fashion-store.firebasestorage.app",
  messagingSenderId: "185442835616",
  appId: "1:185442835616:web:af7dfe65501ff4d6adbdc5",
  measurementId: "G-67GW2XYC71"
};

let db: any = null;
let isConnected = false;

try {
  const app = initializeApp(firebaseConfig);
  db = getFirestore(app);
  isConnected = true;
  console.log("Firebase initialized successfully with Project ID:", firebaseConfig.projectId);
} catch (e) {
  console.error("Firebase initialization failed:", e);
}

// --- LocalStorage Fallback Helper ---
const getLocal = (key: string) => JSON.parse(localStorage.getItem(key) || '[]');
const setLocal = (key: string, data: any) => localStorage.setItem(key, JSON.stringify(data));

// --- Products ---
export const getProductsFromDB = async (): Promise<Product[]> => {
  if (!db) return getLocal('products').length > 0 ? getLocal('products') : INITIAL_PRODUCTS;
  try {
    const querySnapshot = await getDocs(collection(db, "products"));
    const products = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
    return products.length > 0 ? products : INITIAL_PRODUCTS;
  } catch (err) {
    console.warn("Firestore error, using local storage.");
    return getLocal('products').length > 0 ? getLocal('products') : INITIAL_PRODUCTS;
  }
};

export const addProductToDB = async (product: Omit<Product, 'id'>) => {
  if (!db) {
    const products = getLocal('products');
    const newProduct = { ...product, id: Date.now().toString() };
    setLocal('products', [newProduct, ...products]);
    return { id: newProduct.id };
  }
  return await addDoc(collection(db, "products"), product);
};

export const deleteProductFromDB = async (id: string) => {
  if (!db) {
    const products = getLocal('products');
    setLocal('products', products.filter((p: any) => p.id !== id));
    return;
  }
  await deleteDoc(doc(db, "products", id));
};

export const addReviewToDB = async (productId: string, review: Review) => {
  if (!db) {
    const products = getLocal('products');
    const updated = products.map((p: any) => {
      if (p.id === productId) {
        const reviews = [review, ...(p.reviews || [])];
        return { ...p, reviews, reviewsCount: reviews.length };
      }
      return p;
    });
    setLocal('products', updated);
    return;
  }
  const productRef = doc(db, "products", productId);
  await updateDoc(productRef, {
    reviews: arrayUnion(review)
  });
};

// --- Orders ---
export const getOrdersFromDB = async (): Promise<Order[]> => {
  if (!db) return getLocal('orders');
  try {
    const q = query(collection(db, "orders"), orderBy("date", "desc"));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order));
  } catch (err) {
    return getLocal('orders');
  }
};

export const addOrderToDB = async (order: Omit<Order, 'id'>) => {
  if (!db) {
    const orders = getLocal('orders');
    const newOrder = { ...order, id: 'ORD-' + Date.now().toString().slice(-6).toUpperCase() };
    setLocal('orders', [newOrder, ...orders]);
    return { id: newOrder.id };
  }
  return await addDoc(collection(db, "orders"), order);
};

export const updateOrderStatusInDB = async (orderId: string, status: Order['status']) => {
  if (!db) {
    const orders = getLocal('orders');
    setLocal('orders', orders.map((o: any) => o.id === orderId ? { ...o, status } : o));
    return;
  }
  const orderRef = doc(db, "orders", orderId);
  await updateDoc(orderRef, { status });
};

export { db, isConnected };
