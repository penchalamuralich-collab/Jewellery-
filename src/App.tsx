import { useCallback, useEffect, useMemo, useState } from 'react';
import { CartDrawer } from './components/CartDrawer';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import type {
  CartItem,
  Category,
  Order,
  Product,
  User,
  ViewRoute,
  WishlistItem,
} from './types';
import { apiRequest } from './utils/api';
import { AccountView } from './views/AccountView';
import { AdminView } from './views/AdminView';
import { CartView } from './views/CartView';
import { CheckoutView } from './views/CheckoutView';
import { CollectionsView } from './views/CollectionsView';
import { HomeView } from './views/HomeView';
import { OrderConfirmView } from './views/OrderConfirmView';
import { ProductDetailView } from './views/ProductDetailView';
import { QuizView } from './views/QuizView';
import { WishlistView } from './views/WishlistView';

export default function App() {
  const [route, setRoute] = useState<ViewRoute>('home');
  const [categorySlug, setCategorySlug] = useState('all');

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  // In-memory auth token & user (never persisted to localStorage)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);

  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [wishlistItems, setWishlistItems] = useState<WishlistItem[]>([]);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);

  const [suggestedCoupon, setSuggestedCoupon] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [toast, setToast] = useState<string>('');

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((curr) => (curr === message ? '' : curr));
    }, 2800);
  }, []);

  const loadCatalog = useCallback(async () => {
    try {
      const [cRes, pRes] = await Promise.all([
        apiRequest<{ categories: Category[] }>('/api/categories'),
        apiRequest<{ products: Product[] }>('/api/products'),
      ]);
      setCategories(cRes.categories);
      setProducts(pRes.products);
    } catch (err) {
      console.error('Failed to load catalogue:', err);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const loadUserCollections = useCallback(async (activeToken: string) => {
    try {
      const [cartRes, wishRes] = await Promise.all([
        apiRequest<{ items: CartItem[] }>('/api/cart', { token: activeToken }),
        apiRequest<{ items: WishlistItem[] }>('/api/wishlist', { token: activeToken }),
      ]);
      setCartItems(cartRes.items);
      setWishlistItems(wishRes.items);
    } catch {
      // ignore
    }
  }, []);

  const handleAuthSuccess = async (newToken: string, newUser: User) => {
    // Sync any guest cart items into SQLite upon sign-in
    if (cartItems.length > 0) {
      try {
        await apiRequest('/api/cart/sync', {
          method: 'POST',
          token: newToken,
          body: {
            items: cartItems.map((i) => ({
              product_id: i.product_id,
              quantity: i.quantity,
            })),
          },
        });
      } catch {
        // continue
      }
    }
    setToken(newToken);
    setUser(newUser);
    await loadUserCollections(newToken);
    showToast(`Welcome, ${newUser.name}`);
  };

  const handleLogout = async () => {
    if (token) {
      await apiRequest('/api/auth/logout', { method: 'POST', token }).catch(() => {});
    }
    setToken(null);
    setUser(null);
    setCartItems([]);
    setWishlistItems([]);
    setRoute('home');
    showToast('Signed out successfully');
  };

  const navigate = (target: ViewRoute, slug?: string) => {
    if (slug !== undefined) setCategorySlug(slug);
    else if (target === 'collections' && route !== 'product') setCategorySlug('all');
    setRoute(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleViewProduct = async (product: Product) => {
    setSelectedProduct(product);
    setRelatedProducts(
      products
        .filter((p) => p.category_id === product.category_id && p.id !== product.id)
        .slice(0, 3)
    );
    setRoute('product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    try {
      const res = await apiRequest<{ product: Product; related: Product[] }>(
        `/api/products/${product.id}`
      );
      setSelectedProduct(res.product);
      setRelatedProducts(res.related);
    } catch {
      // keep existing local product details
    }
  };

  const handleAddToCart = async (product: Product, quantity = 1) => {
    if (token) {
      try {
        await apiRequest('/api/cart', {
          method: 'POST',
          token,
          body: { productId: product.id, quantity },
        });
        const cartRes = await apiRequest<{ items: CartItem[] }>('/api/cart', { token });
        setCartItems(cartRes.items);
        showToast(`Added ${product.name} to bag`);
        setCartDrawerOpen(true);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to add item');
      }
      return;
    }

    setCartItems((prev) => {
      const existing = prev.find((i) => i.product_id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product_id === product.id
            ? { ...i, quantity: Math.min(product.stock, i.quantity + quantity) }
            : i
        );
      }
      return [...prev, { product_id: product.id, quantity: Math.min(product.stock, quantity), product }];
    });
    showToast(`Added ${product.name} to bag`);
    setCartDrawerOpen(true);
  };

  const handleUpdateCartQty = async (productId: number, quantity: number) => {
    if (quantity <= 0) {
      await handleRemoveFromCart(productId);
      return;
    }
    if (token) {
      try {
        await apiRequest(`/api/cart/${productId}`, {
          method: 'PUT',
          token,
          body: { quantity },
        });
        const cartRes = await apiRequest<{ items: CartItem[] }>('/api/cart', { token });
        setCartItems(cartRes.items);
      } catch {
        // ignore
      }
      return;
    }

    setCartItems((prev) =>
      prev.map((i) =>
        i.product_id === productId
          ? { ...i, quantity: Math.min(i.product.stock, quantity) }
          : i
      )
    );
  };

  const handleRemoveFromCart = async (productId: number) => {
    if (token) {
      try {
        await apiRequest(`/api/cart/${productId}`, { method: 'DELETE', token });
        const cartRes = await apiRequest<{ items: CartItem[] }>('/api/cart', { token });
        setCartItems(cartRes.items);
      } catch {
        // ignore
      }
      return;
    }
    setCartItems((prev) => prev.filter((i) => i.product_id !== productId));
  };

  const wishlistIds = useMemo(
    () => new Set(wishlistItems.map((w) => w.product_id)),
    [wishlistItems]
  );

  const handleToggleWishlist = async (product: Product) => {
    if (!token || !user) {
      showToast('Sign in to save items to your wishlist');
      navigate('account');
      return;
    }
    const alreadySaved = wishlistIds.has(product.id);
    try {
      if (alreadySaved) {
        await apiRequest(`/api/wishlist/${product.id}`, { method: 'DELETE', token });
        setWishlistItems((prev) => prev.filter((w) => w.product_id !== product.id));
        showToast(`Removed ${product.name} from wishlist`);
      } else {
        await apiRequest('/api/wishlist', {
          method: 'POST',
          token,
          body: { productId: product.id },
        });
        const res = await apiRequest<{ items: WishlistItem[] }>('/api/wishlist', { token });
        setWishlistItems(res.items);
        showToast(`Saved ${product.name} to wishlist`);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update wishlist');
    }
  };

  const handleOrderComplete = async (order: Order) => {
    setConfirmedOrder(order);
    setCartItems([]);
    setSuggestedCoupon('');
    setRoute('order-confirm');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    await loadCatalog();
  };

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#231416]">
      <Navbar
        route={route}
        cartCount={cartCount}
        wishlistCount={wishlistItems.length}
        onNavigate={navigate}
        onOpenCart={() => setCartDrawerOpen(true)}
      />

      <main className="flex-1">
        {loadingCatalog ? (
          <div className="max-w-7xl mx-auto px-4 py-28 text-center text-sm text-[#665053]">
            Loading Kanchana bridal collections…
          </div>
        ) : (
          <>
            {route === 'home' && (
              <HomeView
                categories={categories}
                products={products}
                wishlistIds={wishlistIds}
                onNavigate={navigate}
                onViewProduct={handleViewProduct}
                onAddToCart={(p) => handleAddToCart(p, 1)}
                onToggleWishlist={handleToggleWishlist}
              />
            )}

            {route === 'collections' && (
              <CollectionsView
                categories={categories}
                products={products}
                initialCategorySlug={categorySlug}
                wishlistIds={wishlistIds}
                onCategoryChange={setCategorySlug}
                onViewProduct={handleViewProduct}
                onAddToCart={(p) => handleAddToCart(p, 1)}
                onToggleWishlist={handleToggleWishlist}
              />
            )}

            {route === 'product' && selectedProduct && (
              <ProductDetailView
                product={selectedProduct}
                related={relatedProducts}
                inWishlist={wishlistIds.has(selectedProduct.id)}
                wishlistIds={wishlistIds}
                onBack={() => navigate('collections', selectedProduct.category_slug)}
                onAddToCart={handleAddToCart}
                onToggleWishlist={handleToggleWishlist}
                onViewProduct={handleViewProduct}
              />
            )}

            {route === 'wishlist' && (
              <WishlistView
                user={user}
                items={wishlistItems}
                onNavigate={navigate}
                onViewProduct={handleViewProduct}
                onMoveToCart={(p) => handleAddToCart(p, 1)}
                onRemove={(id) => {
                  const item = wishlistItems.find((w) => w.product_id === id);
                  if (item) handleToggleWishlist(item.product);
                }}
              />
            )}

            {route === 'cart' && (
              <CartView
                items={cartItems}
                onNavigate={navigate}
                onViewProduct={handleViewProduct}
                onUpdateQty={handleUpdateCartQty}
                onRemove={handleRemoveFromCart}
              />
            )}

            {route === 'quiz' && (
              <QuizView
                token={token}
                onCouponEarned={(code) => setSuggestedCoupon(code)}
                onNavigate={navigate}
              />
            )}

            {route === 'checkout' && (
              <CheckoutView
                user={user}
                token={token}
                items={cartItems}
                suggestedCoupon={suggestedCoupon}
                onOrderComplete={handleOrderComplete}
                onNavigate={navigate}
              />
            )}

            {route === 'order-confirm' && confirmedOrder && (
              <OrderConfirmView order={confirmedOrder} onNavigate={navigate} />
            )}

            {route === 'account' && (
              <AccountView
                user={user}
                token={token}
                onAuthSuccess={handleAuthSuccess}
                onUserUpdate={setUser}
                onLogout={handleLogout}
                onUseCoupon={(code) => {
                  setSuggestedCoupon(code);
                  navigate('checkout');
                }}
                onNavigate={navigate}
              />
            )}

            {route === 'admin' && (
              <AdminView
                user={user}
                token={token}
                onAuthSuccess={handleAuthSuccess}
                onCatalogChange={loadCatalog}
              />
            )}
          </>
        )}
      </main>

      <Footer categories={categories} onNavigate={navigate} />

      <CartDrawer
        open={cartDrawerOpen}
        items={cartItems}
        onClose={() => setCartDrawerOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemove={handleRemoveFromCart}
        onViewCart={() => navigate('cart')}
        onCheckout={() => navigate('checkout')}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-[#3F0B14] text-[#FAF7F2] border border-[#D4AF63] px-5 py-3 text-xs font-medium shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
