
import React, { useState, useMemo, useEffect } from 'react';
import { Product, CartItem, AppView, PaymentMethod, Order, CustomerDetails, Review } from './types';
import { CATEGORIES, INITIAL_PRODUCTS } from './constants';
import Navbar from './components/Navbar';
import ProductCard from './components/ProductCard';
import AdminPanel from './components/AdminPanel';
import Cart from './components/Cart';
import Checkout from './components/Checkout';
import ProductDetail from './components/ProductDetail';
import { 
  getProductsFromDB, 
  getOrdersFromDB, 
  addOrderToDB, 
  addProductToDB, 
  deleteProductFromDB, 
  updateOrderStatusInDB,
  addReviewToDB,
  isConnected
} from './firebase';

const App: React.FC = () => {
  const [view, setView] = useState<AppView>(AppView.STOREFRONT);
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [bannerIndex, setBannerIndex] = useState(0);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);

  const banners = [
    {
      img: 'https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?auto=format&fit=crop&w=1200&h=400&q=80',
      title: 'New Collection',
      sub: 'Up to 60% Off'
    },
    {
      img: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&h=400&q=80',
      title: 'Premium Formals',
      sub: 'Starts at ₹999'
    }
  ];

  useEffect(() => {
    const loadData = async () => {
      try {
        const [dbProducts, dbOrders] = await Promise.all([
          getProductsFromDB(),
          getOrdersFromDB()
        ]);
        setProducts(dbProducts.length > 0 ? dbProducts : INITIAL_PRODUCTS);
        setOrders(dbOrders);
      } catch (err) {
        console.error("Database connection failed, using local fallback.");
        setProducts(INITIAL_PRODUCTS);
      } finally {
        setLoading(false);
      }
    };
    loadData();

    const timer = setInterval(() => {
      setBannerIndex(prev => (prev + 1) % banners.length);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchesSearch = p.title.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = activeCategory === 'All' || p.category === activeCategory;
      return matchesSearch && matchesCategory;
    });
  }, [products, searchQuery, activeCategory]);

  const addToCart = (product: Product, size?: string, price?: number, originalPrice?: number) => {
    const finalSize = size || product.sizes[0];
    const finalPrice = price || product.price;
    const finalOriginal = originalPrice || product.originalPrice;

    setCart(prev => {
      const existing = prev.find(item => item.id === product.id && item.selectedSize === finalSize);
      if (existing) {
        return prev.map(item => (item.id === product.id && item.selectedSize === finalSize) ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { 
        ...product, 
        quantity: 1, 
        selectedSize: finalSize, 
        selectedPrice: finalPrice,
        selectedOriginalPrice: finalOriginal 
      }];
    });
  };

  const buyNow = (product: Product, size?: string, price?: number, originalPrice?: number) => {
    addToCart(product, size, price, originalPrice);
    setSelectedProduct(null);
    setView(AppView.CART);
  };

  const updateCartQty = (id: string, size: string, delta: number) => {
    setCart(prev => prev.map(item => (item.id === id && item.selectedSize === size) ? { ...item, quantity: Math.max(1, item.quantity + delta) } : item));
  };

  const removeFromCart = (id: string, size: string) => {
    setCart(prev => prev.filter(item => !(item.id === id && item.selectedSize === size)));
  };

  const handleProductClick = (product: Product) => {
    setSelectedProduct(product);
    setView(AppView.PRODUCT_DETAIL);
  };

  const handleAddReview = async (productId: string, review: Review) => {
    try {
      await addReviewToDB(productId, review);
      setProducts(prev => prev.map(p => {
        if (p.id === productId) {
          const updatedReviews = [review, ...(p.reviews || [])];
          const avgRating = updatedReviews.reduce((sum, r) => sum + r.rating, 0) / updatedReviews.length;
          return { ...p, reviews: updatedReviews, reviewsCount: updatedReviews.length, rating: Number(avgRating.toFixed(1)) };
        }
        return p;
      }));
    } catch (err) {
      alert("Error adding review. Please try again.");
    }
  };

  const handleAddProduct = async (productData: Product) => {
    try {
      const { id, ...data } = productData;
      const res = await addProductToDB(data);
      setProducts([{ ...productData, id: res.id }, ...products]);
    } catch (err) {
      alert("Error adding product. Please check your Firestore rules.");
    }
  };

  const handleDeleteProduct = async (id: string) => {
    try {
      await deleteProductFromDB(id);
      setProducts(products.filter(p => p.id !== id));
    } catch (err) {
      alert("Error deleting product.");
    }
  };

  const handleUpdateOrderStatus = async (id: string, status: Order['status']) => {
    try {
      await updateOrderStatusInDB(id, status);
      setOrders(prev => prev.map(o => o.id === id ? { ...o, status } : o));
    } catch (err) {
      alert("Error updating order status.");
    }
  };

  const completeOrder = async (method: PaymentMethod, customer: CustomerDetails, txnId?: string) => {
    const orderData = {
      items: [...cart],
      totalAmount: cart.reduce((sum, item) => sum + (item.selectedPrice * item.quantity), 0),
      paymentMethod: method,
      transactionId: txnId || "",
      status: 'Pending' as const,
      date: new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
      customer: customer
    };
    
    try {
      const res = await addOrderToDB(orderData);
      setOrders([{ ...orderData, id: res.id }, ...orders]);
      setCart([]);
      setView(AppView.ORDER_SUCCESS);
    } catch (err) {
      alert("Error placing order. Please try again later.");
    }
  };

  const totalAmount = cart.reduce((sum, item) => sum + (item.selectedPrice * item.quantity), 0);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="font-black text-blue-600 animate-pulse">EliteThreads Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f1f3f6]">
      <div className={`${isConnected ? 'bg-green-600' : 'bg-red-500'} text-white text-[9px] py-1 text-center font-black tracking-widest uppercase`}>
        {isConnected ? (
          <><i className="fa-solid fa-cloud-check mr-2"></i> Connected to Cloud (Live Mode)</>
        ) : (
          <><i className="fa-solid fa-triangle-exclamation mr-2"></i> Offline Mode: Connection Failed</>
        )}
      </div>
      
      {(view !== AppView.ADMIN && view !== AppView.PRODUCT_DETAIL) && (
        <Navbar currentView={view} setView={setView} cartCount={cart.length} onSearch={setSearchQuery} />
      )}

      <main className="flex-1">
        {view === AppView.STOREFRONT && (
          <div className="max-w-7xl mx-auto px-2 md:px-4 lg:px-8 py-4">
            <div className="bg-white shadow-sm mb-4 flex overflow-x-auto p-4 gap-6 scrollbar-hide rounded-sm justify-center md:justify-around border-b border-gray-100">
              {CATEGORIES.map(cat => (
                <button key={cat} onClick={() => setActiveCategory(cat)} className="flex flex-col items-center gap-1 group whitespace-nowrap px-4">
                  <div className={`h-10 w-10 md:h-14 md:w-14 rounded-full flex items-center justify-center transition-all ${activeCategory === cat ? 'bg-blue-600 scale-110 shadow-lg' : 'bg-gray-50'}`}>
                    <i className={`fa-solid ${
                      cat === 'Men' ? 'fa-user-tie' : 
                      cat === 'Women' ? 'fa-person-dress' : 
                      cat === 'Kids' ? 'fa-child' : 
                      cat === 'Electronics' ? 'fa-laptop' :
                      cat === 'Home' ? 'fa-house-chimney' :
                      cat === 'Beauty' ? 'fa-wand-sparkles' : 'fa-list'
                    } ${activeCategory === cat ? 'text-white' : 'text-blue-600'}`}></i>
                  </div>
                  <span className={`text-[10px] md:text-xs font-black transition-colors ${activeCategory === cat ? 'text-blue-600' : 'text-gray-600'}`}>{cat}</span>
                </button>
              ))}
            </div>

            <div className="mb-6 rounded-lg overflow-hidden shadow-sm relative h-36 md:h-72 lg:h-80 transition-all duration-1000">
                <img src={banners[bannerIndex].img} className="w-full h-full object-cover" alt="Banner" />
                <div className="absolute inset-0 bg-gradient-to-r from-black/60 to-transparent flex flex-col justify-center px-8 md:px-16 text-white">
                    <h2 className="text-xl md:text-5xl font-black mb-2 tracking-tight">{banners[bannerIndex].title}</h2>
                    <p className="text-xs md:text-2xl font-bold opacity-90">{banners[bannerIndex].sub}</p>
                </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2 md:gap-4">
              {filteredProducts.map(product => (
                <div key={product.id} onClick={() => handleProductClick(product)}>
                  <ProductCard product={product} onAddToCart={(p) => { addToCart(p); window.event?.stopPropagation(); }} />
                </div>
              ))}
              {filteredProducts.length === 0 && (
                <div className="col-span-full py-20 text-center">
                  <i className="fa-solid fa-magnifying-glass text-4xl text-gray-200 mb-4"></i>
                  <p className="text-gray-400 font-bold">No products found for your search.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {view === AppView.PRODUCT_DETAIL && selectedProduct && (
          <ProductDetail 
            product={selectedProduct} 
            onAddToCart={addToCart} 
            onBuyNow={buyNow}
            onAddLocalReview={(review) => handleAddReview(selectedProduct.id, review)}
            onClose={() => { setSelectedProduct(null); setView(AppView.STOREFRONT); }} 
          />
        )}

        {view === AppView.ADMIN && (
          <AdminPanel 
            products={products} 
            orders={orders} 
            onUpdateOrderStatus={handleUpdateOrderStatus} 
            onAddProduct={handleAddProduct} 
            onDeleteProduct={handleDeleteProduct} 
            onAddReview={handleAddReview}
            onClose={() => setView(AppView.STOREFRONT)} 
          />
        )}

        {view === AppView.CART && (
          <Cart items={cart} onUpdateQty={updateCartQty} onRemove={removeFromCart} onCheckout={() => setView(AppView.CHECKOUT)} setView={setView} />
        )}

        {view === AppView.CHECKOUT && (
          <Checkout totalAmount={totalAmount} onComplete={completeOrder} />
        )}

        {view === AppView.ORDER_SUCCESS && (
          <div className="max-w-md mx-auto mt-20 p-10 bg-white rounded-3xl shadow-2xl text-center border border-gray-100">
            <div className="h-20 w-20 bg-green-50 text-green-500 rounded-full flex items-center justify-center mx-auto mb-6 text-3xl">
              <i className="fa-solid fa-check"></i>
            </div>
            <h1 className="text-3xl font-black text-gray-800 mb-4">Success!</h1>
            <p className="text-gray-500 mb-10 font-medium">Your order has been placed successfully!</p>
            <button onClick={() => setView(AppView.STOREFRONT)} className="w-full bg-blue-600 text-white py-4 rounded-2xl font-black shadow-xl hover:bg-blue-700 transition">Back to Store</button>
          </div>
        )}
      </main>

      {view === AppView.STOREFRONT && (
        <footer className="bg-[#172337] text-white pt-16 pb-8 mt-16 text-sm">
          <div className="max-w-7xl mx-auto px-8 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-y-12 gap-x-8 border-b border-gray-700 pb-16">
            <div className="space-y-4">
              <h4 className="text-gray-400 uppercase text-[12px] font-black tracking-widest">Help</h4>
              <ul className="space-y-2 text-xs font-bold text-gray-300">
                <li>Payments</li>
                <li>Shipping</li>
                <li>Returns</li>
                <li>FAQ</li>
              </ul>
            </div>
            <div className="space-y-4">
              <h4 className="text-gray-400 uppercase text-[12px] font-black tracking-widest">Policy</h4>
              <ul className="space-y-2 text-xs font-bold text-gray-300">
                <li>Return Policy</li>
                <li>Terms Of Use</li>
                <li>Security</li>
                <li>Privacy</li>
              </ul>
            </div>
            <div className="space-y-4">
              <h4 className="text-gray-400 uppercase text-[12px] font-black tracking-widest">Social</h4>
              <ul className="space-y-3 text-xs font-bold text-gray-300">
                <li className="flex items-center gap-2 hover:text-blue-400 transition cursor-pointer"><i className="fa-brands fa-facebook"></i> Facebook</li>
                <li className="flex items-center gap-2 hover:text-blue-400 transition cursor-pointer"><i className="fa-brands fa-instagram"></i> Instagram</li>
                <li className="flex items-center gap-2 hover:text-blue-400 transition cursor-pointer"><i className="fa-brands fa-youtube"></i> YouTube</li>
              </ul>
            </div>
            <div className="col-span-2 space-y-4 border-l border-gray-700 pl-10 hidden lg:block">
              <h4 className="text-gray-400 uppercase text-[12px] font-black tracking-widest">Contact Us:</h4>
              <p className="text-xs text-gray-400 leading-relaxed font-medium">
                EliteThreads Digital Fashion<br/>
                Global Operations Center<br/>
                <span className="block mt-4 text-blue-400 font-black">Email: support@elitethreads.com</span>
              </p>
            </div>
          </div>
          <div className="max-w-7xl mx-auto px-8 pt-10 flex flex-col md:flex-row justify-between items-center gap-6 text-[11px] font-black">
            <p className="text-gray-500">© 2024 EliteThreads.com - All Rights Reserved</p>
            <div className="flex gap-6 items-center">
              <button onClick={() => setView(AppView.ADMIN)} className="text-gray-600 hover:text-blue-400 transition-colors uppercase text-[9px]">Seller Hub</button>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
};

export default App;
