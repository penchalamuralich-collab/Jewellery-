import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import {
  type AdminCustomer,
  type AdminStats,
  type Category,
  type Coupon,
  type Order,
  type Product,
  STUDIO_IMAGES,
  type User,
} from '../types';
import { apiRequest } from '../utils/api';
import { formatDate, formatINR } from '../utils/format';

interface AdminViewProps {
  user: User | null;
  token: string | null;
  onAuthSuccess: (token: string, user: User) => void;
  onCatalogChange: () => void;
}

interface CouponWithUser extends Coupon {
  user_name?: string | null;
  user_email?: string | null;
}

export function AdminView({ user, token, onAuthSuccess, onCatalogChange }: AdminViewProps) {
  const [adminStatus, setAdminStatus] = useState<{ configured: boolean; envPasscodeSet: boolean } | null>(null);
  const [setupName, setSetupName] = useState('');
  const [setupEmail, setSetupEmail] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState('');

  const [tab, setTab] = useState<'products' | 'categories' | 'orders' | 'customers' | 'coupons'>('products');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [coupons, setCoupons] = useState<CouponWithUser[]>([]);
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Product form
  const [editingProductId, setEditingProductId] = useState<number | null>(null);
  const [prodFormOpen, setProdFormOpen] = useState(false);
  const [pName, setPName] = useState('');
  const [pSku, setPSku] = useState('');
  const [pCatId, setPCatId] = useState<number>(1);
  const [pPrice, setPPrice] = useState('125000');
  const [pWeight, setPWeight] = useState('24.0');
  const [pPurity, setPPurity] = useState('22K BIS Hallmarked');
  const [pStock, setPStock] = useState('5');
  const [pDesc, setPDesc] = useState('');
  const [pCraft, setPCraft] = useState('Handcrafted temple Nakshi work');
  const [pImage, setPImage] = useState(STUDIO_IMAGES[1].url);
  const [pNew, setPNew] = useState(false);
  const [pBest, setPBest] = useState(false);

  // Category form
  const [cName, setCName] = useState('');
  const [cDesc, setCDesc] = useState('');
  const [cImage, setCImage] = useState(STUDIO_IMAGES[1].url);

  const isAdmin = user?.role === 'admin' && Boolean(token);

  useEffect(() => {
    apiRequest<{ configured: boolean; envPasscodeSet: boolean }>('/api/auth/admin-status')
      .then((res) => setAdminStatus(res))
      .catch(() => setAdminStatus({ configured: true, envPasscodeSet: false }));
  }, []);

  const loadAdminData = useCallback(async () => {
    if (!token || user?.role !== 'admin') return;
    try {
      const [sRes, pRes, cRes, oRes, uRes, qRes] = await Promise.all([
        apiRequest<{ stats: AdminStats }>('/api/admin/stats', { token }),
        apiRequest<{ products: Product[] }>('/api/products'),
        apiRequest<{ categories: Category[] }>('/api/categories'),
        apiRequest<{ orders: Order[] }>('/api/admin/orders', { token }),
        apiRequest<{ customers: AdminCustomer[] }>('/api/admin/customers', { token }),
        apiRequest<{ coupons: CouponWithUser[] }>('/api/admin/coupons', { token }),
      ]);
      setStats(sRes.stats);
      setProducts(pRes.products);
      setCategories(cRes.categories);
      if (cRes.categories.length > 0 && !editingProductId) {
        setPCatId(cRes.categories[0].id);
      }
      setOrders(oRes.orders);
      setCustomers(uRes.customers);
      setCoupons(qRes.coupons);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load admin dashboard.');
    }
  }, [token, user?.role, editingProductId]);

  useEffect(() => {
    if (isAdmin) loadAdminData();
  }, [isAdmin, loadAdminData]);

  const handleClaimAdmin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/claim-admin', {
        method: 'POST',
        body: { name: setupName, email: setupEmail, password: setupPassword },
      });
      setSetupPassword('');
      onAuthSuccess(res.token, res.user);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Could not set up admin.');
    }
  };

  const handleAdminLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/login', {
        method: 'POST',
        body: { email: loginEmail, password: loginPassword },
      });
      if (res.user.role !== 'admin') {
        setAuthError('This account does not have administrator privileges.');
        return;
      }
      setLoginPassword('');
      onAuthSuccess(res.token, res.user);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Admin login failed.');
    }
  };

  const handlePasscodeLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await apiRequest<{ token: string; user: User }>(
        '/api/auth/admin-passcode-login',
        {
          method: 'POST',
          body: { passcode },
        }
      );
      setPasscode('');
      onAuthSuccess(res.token, res.user);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Invalid passcode.');
    }
  };

  const openNewProductForm = () => {
    setEditingProductId(null);
    setPName('');
    setPSku(`KJ-${Math.floor(100 + Math.random() * 899)}`);
    setPCatId(categories[0]?.id ?? 1);
    setPPrice('125000');
    setPWeight('24.0');
    setPPurity('22K BIS Hallmarked');
    setPStock('5');
    setPDesc('');
    setPCraft('Handcrafted South Indian temple goldsmithing.');
    setPImage(STUDIO_IMAGES[1].url);
    setPNew(true);
    setPBest(false);
    setProdFormOpen(true);
    setFeedback('');
    setErrorMsg('');
  };

  const openEditProductForm = (p: Product) => {
    setEditingProductId(p.id);
    setPName(p.name);
    setPSku(p.sku);
    setPCatId(p.category_id);
    setPPrice(String(p.price));
    setPWeight(String(p.weight_grams));
    setPPurity(p.purity);
    setPStock(String(p.stock));
    setPDesc(p.description);
    setPCraft(p.craftsmanship);
    setPImage(p.image_url);
    setPNew(p.is_new_arrival === 1);
    setPBest(p.is_best_seller === 1);
    setProdFormOpen(true);
    setFeedback('');
    setErrorMsg('');
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback('');
    setErrorMsg('');
    const payload = {
      category_id: pCatId,
      name: pName,
      sku: pSku,
      price: Number(pPrice),
      weight_grams: Number(pWeight),
      purity: pPurity,
      stock: Number(pStock),
      description: pDesc,
      craftsmanship: pCraft,
      image_url: pImage,
      is_new_arrival: pNew,
      is_best_seller: pBest,
    };

    try {
      if (editingProductId) {
        await apiRequest(`/api/admin/products/${editingProductId}`, {
          method: 'PUT',
          token,
          body: payload,
        });
        setFeedback('Product updated successfully.');
      } else {
        await apiRequest('/api/admin/products', {
          method: 'POST',
          token,
          body: payload,
        });
        setFeedback('New jewellery product added.');
      }
      setProdFormOpen(false);
      await loadAdminData();
      onCatalogChange();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save product.');
    }
  };

  const handleDeleteProduct = async (id: number, name: string) => {
    setFeedback('');
    setErrorMsg('');
    try {
      await apiRequest(`/api/admin/products/${id}`, { method: 'DELETE', token });
      setFeedback(`Removed "${name}" from catalogue.`);
      await loadAdminData();
      onCatalogChange();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to delete product.');
    }
  };

  const handleAddCategory = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback('');
    setErrorMsg('');
    try {
      await apiRequest('/api/admin/categories', {
        method: 'POST',
        token,
        body: { name: cName, description: cDesc, image_url: cImage },
      });
      setCName('');
      setCDesc('');
      setFeedback('Category added.');
      await loadAdminData();
      onCatalogChange();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to add category.');
    }
  };

  const handleDeleteCategory = async (id: number) => {
    setFeedback('');
    setErrorMsg('');
    try {
      await apiRequest(`/api/admin/categories/${id}`, { method: 'DELETE', token });
      setFeedback('Category deleted.');
      await loadAdminData();
      onCatalogChange();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not delete category.');
    }
  };

  const handleOrderStatus = async (orderId: number, status: string) => {
    setFeedback('');
    setErrorMsg('');
    try {
      await apiRequest(`/api/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        token,
        body: { status },
      });
      setFeedback('Order status updated.');
      await loadAdminData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update order.');
    }
  };

  if (!isAdmin) {
    if (!adminStatus) {
      return (
        <div className="max-w-lg mx-auto px-4 py-20 text-center text-sm text-[#665053]">
          Checking admin configuration…
        </div>
      );
    }

    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-[#E6DDD0] p-8 sm:p-10 space-y-6">
          <div className="text-center space-y-1.5">
            <p className="text-xs font-medium text-[#B08332]">Store Administration</p>
            <h1 className="font-display text-3xl font-semibold text-[#231416]">
              {!adminStatus.configured ? 'First-Run Admin Setup' : 'Admin Dashboard Sign In'}
            </h1>
            <p className="text-sm text-[#665053]">
              {!adminStatus.configured
                ? 'No administrator account exists yet. Create your store owner credentials below to lock and manage this dashboard.'
                : 'Sign in with your administrator credentials to manage products, categories, customers, and orders.'}
            </p>
          </div>

          {authError && (
            <div className="bg-[#FDF2F2] border border-[#C98A8A] text-[#5C111E] px-3.5 py-2.5 text-xs">
              {authError}
            </div>
          )}

          {!adminStatus.configured ? (
            <form onSubmit={handleClaimAdmin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#665053] mb-1">
                  Admin Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={setupName}
                  onChange={(e) => setSetupName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF7F2] border border-[#E6DDD0] focus:outline-none focus:border-[#B08332]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#665053] mb-1">
                  Admin Email *
                </label>
                <input
                  type="email"
                  required
                  value={setupEmail}
                  onChange={(e) => setSetupEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF7F2] border border-[#E6DDD0] focus:outline-none focus:border-[#B08332]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#665053] mb-1">
                  Admin Password (min 8 characters) *
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={setupPassword}
                  onChange={(e) => setSetupPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF7F2] border border-[#E6DDD0] focus:outline-none focus:border-[#B08332]"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 text-sm font-semibold bg-[#5C111E] text-[#FAF7F2] hover:bg-[#3F0B14] cursor-pointer"
              >
                Create Admin Account &amp; Enter
              </button>
            </form>
          ) : (
            <div className="space-y-6">
              {adminStatus.envPasscodeSet && (
                <form
                  onSubmit={handlePasscodeLogin}
                  className="space-y-3 pb-6 border-b border-[#F1EAE0]"
                >
                  <label className="block text-xs font-medium text-[#665053]">
                    Environment Admin Passcode
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="password"
                      required
                      value={passcode}
                      onChange={(e) => setPasscode(e.target.value)}
                      className="flex-1 px-3.5 py-2 text-sm bg-[#FAF7F2] border border-[#E6DDD0] focus:outline-none focus:border-[#B08332]"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-semibold bg-[#5C111E] text-[#FAF7F2] hover:bg-[#3F0B14] cursor-pointer"
                    >
                      Unlock
                    </button>
                  </div>
                </form>
              )}

              <form onSubmit={handleAdminLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#665053] mb-1">
                    Admin Email
                  </label>
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF7F2] border border-[#E6DDD0] focus:outline-none focus:border-[#B08332]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#665053] mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF7F2] border border-[#E6DDD0] focus:outline-none focus:border-[#B08332]"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-3 text-sm font-semibold bg-[#5C111E] text-[#FAF7F2] hover:bg-[#3F0B14] cursor-pointer"
                >
                  Sign In as Admin
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="border-b border-[#E6DDD0] pb-6 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#B08332] mb-1">
            Store Management · SQLite Database
          </p>
          <h1 className="font-display text-4xl font-semibold text-[#231416]">
            Admin Dashboard
          </h1>
        </div>
        <button
          type="button"
          onClick={openNewProductForm}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold bg-[#5C111E] text-[#FAF7F2] hover:bg-[#3F0B14] cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Product</span>
        </button>
      </div>

      {/* KPI Strip */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          <div className="bg-white border border-[#E6DDD0] p-4">
            <p className="text-xs text-[#665053]">Revenue</p>
            <p className="font-display text-2xl font-semibold text-[#5C111E] tabular-nums mt-1">
              {formatINR(stats.totalRevenue)}
            </p>
          </div>
          <div className="bg-white border border-[#E6DDD0] p-4">
            <p className="text-xs text-[#665053]">Orders</p>
            <p className="font-display text-2xl font-semibold text-[#231416] tabular-nums mt-1">
              {stats.totalOrders}
            </p>
          </div>
          <div className="bg-white border border-[#E6DDD0] p-4">
            <p className="text-xs text-[#665053]">Customers</p>
            <p className="font-display text-2xl font-semibold text-[#231416] tabular-nums mt-1">
              {stats.totalCustomers}
            </p>
          </div>
          <div className="bg-white border border-[#E6DDD0] p-4">
            <p className="text-xs text-[#665053]">Products</p>
            <p className="font-display text-2xl font-semibold text-[#231416] tabular-nums mt-1">
              {stats.totalProducts}
            </p>
          </div>
          <div className="bg-white border border-[#E6DDD0] p-4">
            <p className="text-xs text-[#665053]">Unused Coupons</p>
            <p className="font-display text-2xl font-semibold text-[#231416] tabular-nums mt-1">
              {stats.activeCoupons}
            </p>
          </div>
        </div>
      )}

      {feedback && (
        <div className="mb-6 bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 text-sm">
          {feedback}
        </div>
      )}
      {errorMsg && (
        <div className="mb-6 bg-[#FDF2F2] border border-[#C98A8A] text-[#5C111E] px-4 py-3 text-sm">
          {errorMsg}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 mb-6">
        {(
          [
            { id: 'products', label: `Products (${products.length})` },
            { id: 'categories', label: `Categories (${categories.length})` },
            { id: 'orders', label: `Orders (${orders.length})` },
            { id: 'customers', label: `Customers (${customers.length})` },
            { id: 'coupons', label: `Coupons (${coupons.length})` },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 text-xs font-semibold border transition-colors cursor-pointer ${
              tab === t.id
                ? 'bg-[#5C111E] text-[#FAF7F2] border-[#5C111E]'
                : 'bg-white text-[#665053] border-[#E6DDD0] hover:border-[#B08332] hover:text-[#5C111E]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Add / Edit Product Form */}
      {prodFormOpen && (
        <form
          onSubmit={handleSaveProduct}
          className="bg-white border border-[#B08332] p-6 sm:p-8 mb-8 space-y-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-[#231416]">
              {editingProductId ? 'Edit Jewellery Product' : 'Add New Jewellery Product'}
            </h2>
            <button
              type="button"
              onClick={() => setProdFormOpen(false)}
              className="text-xs text-[#665053] hover:text-[#5C111E] cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#665053] mb-1">Product Name *</label>
              <input
                type="text"
                required
                value={pName}
                onChange={(e) => setPName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E6DDD0]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#665053] mb-1">SKU *</label>
              <input
                type="text"
                required
                value={pSku}
                onChange={(e) => setPSku(e.target.value.toUpperCase())}
                className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E6DDD0] font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#665053] mb-1">Category *</label>
              <select
                value={pCatId}
                onChange={(e) => setPCatId(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E6DDD0]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#665053] mb-1">Price (INR) *</label>
              <input
                type="number"
                required
                min={1}
                value={pPrice}
                onChange={(e) => setPPrice(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E6DDD0] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#665053] mb-1">Weight (grams)</label>
              <input
                type="number"
                step="0.1"
                min={0}
                value={pWeight}
                onChange={(e) => setPWeight(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E6DDD0] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#665053] mb-1">Stock Count</label>
              <input
                type="number"
                min={0}
                value={pStock}
                onChange={(e) => setPStock(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E6DDD0] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#665053] mb-1">Purity</label>
              <input
                type="text"
                value={pPurity}
                onChange={(e) => setPPurity(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E6DDD0]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#665053] mb-1">
                Product Image (studio gallery or HTTPS URL) *
              </label>
              <div className="flex gap-2">
                <select
                  value={STUDIO_IMAGES.some((i) => i.url === pImage) ? pImage : ''}
                  onChange={(e) => {
                    if (e.target.value) setPImage(e.target.value);
                  }}
                  className="px-3 py-2 text-xs bg-[#FAF7F2] border border-[#E6DDD0]"
                >
                  <option value="">Studio presets</option>
                  {STUDIO_IMAGES.map((img) => (
                    <option key={img.url} value={img.url}>
                      {img.label}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  value={pImage}
                  onChange={(e) => setPImage(e.target.value)}
                  className="flex-1 px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E6DDD0]"
                />
              </div>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-medium text-[#665053] mb-1">Description *</label>
              <textarea
                rows={2}
                required
                value={pDesc}
                onChange={(e) => setPDesc(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E6DDD0]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#665053] mb-1">Craftsmanship Notes</label>
              <input
                type="text"
                value={pCraft}
                onChange={(e) => setPCraft(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E6DDD0]"
              />
            </div>
            <div className="flex items-center gap-5 pt-5 text-sm">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pNew}
                  onChange={(e) => setPNew(e.target.checked)}
                />
                <span>New Arrival</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pBest}
                  onChange={(e) => setPBest(e.target.checked)}
                />
                <span>Best Seller</span>
              </label>
            </div>
          </div>

          <button
            type="submit"
            className="px-6 py-2.5 text-xs font-semibold bg-[#5C111E] text-[#FAF7F2] hover:bg-[#3F0B14] cursor-pointer"
          >
            {editingProductId ? 'Update Product' : 'Save Product'}
          </button>
        </form>
      )}

      {/* PRODUCTS TAB */}
      {tab === 'products' && (
        <div className="bg-white border border-[#E6DDD0] overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#FAF7F2] border-b border-[#E6DDD0] text-xs text-[#665053]">
              <tr>
                <th className="py-3 px-4 font-semibold">Product</th>
                <th className="py-3 px-4 font-semibold">Category</th>
                <th className="py-3 px-4 font-semibold">SKU</th>
                <th className="py-3 px-4 font-semibold text-right">Price</th>
                <th className="py-3 px-4 font-semibold text-right">Stock</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1EAE0]">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-[#FAF7F2]/60">
                  <td className="py-3 px-4 font-medium text-[#231416]">{p.name}</td>
                  <td className="py-3 px-4 text-[#665053]">{p.category_name}</td>
                  <td className="py-3 px-4 font-mono text-xs text-[#665053]">{p.sku}</td>
                  <td className="py-3 px-4 text-right tabular-nums text-[#5C111E] font-medium">
                    {formatINR(p.price)}
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums">{p.stock}</td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditProductForm(p)}
                        aria-label={`Edit ${p.name}`}
                        className="p-1.5 text-[#665053] hover:text-[#5C111E] cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(p.id, p.name)}
                        aria-label={`Delete ${p.name}`}
                        className="p-1.5 text-[#665053] hover:text-[#9B1C1C] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* CATEGORIES TAB */}
      {tab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 bg-white border border-[#E6DDD0] divide-y divide-[#F1EAE0]">
            {categories.map((c) => (
              <div key={c.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-xl font-semibold text-[#231416]">{c.name}</h3>
                  <p className="text-xs text-[#665053]">
                    {c.description} · {c.product_count ?? 0} product(s)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteCategory(c.id)}
                  className="text-xs text-[#665053] hover:text-[#9B1C1C] px-2 py-1 cursor-pointer"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddCategory}
            className="lg:col-span-5 bg-white border border-[#E6DDD0] p-6 space-y-4"
          >
            <h3 className="font-display text-2xl font-semibold text-[#231416]">
              Add Category
            </h3>
            <div>
              <label className="block text-xs font-medium text-[#665053] mb-1">Name *</label>
              <input
                type="text"
                required
                value={cName}
                onChange={(e) => setCName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E6DDD0]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#665053] mb-1">Description</label>
              <textarea
                rows={2}
                value={cDesc}
                onChange={(e) => setCDesc(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E6DDD0]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#665053] mb-1">Cover Image</label>
              <select
                value={cImage}
                onChange={(e) => setCImage(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E6DDD0]"
              >
                {STUDIO_IMAGES.map((i) => (
                  <option key={i.url} value={i.url}>
                    {i.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 text-xs font-semibold bg-[#5C111E] text-[#FAF7F2] hover:bg-[#3F0B14] cursor-pointer"
            >
              Add Category
            </button>
          </form>
        </div>
      )}

      {/* ORDERS TAB */}
      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-white border border-[#E6DDD0] p-12 text-center text-sm text-[#665053]">
              No customer orders placed yet.
            </div>
          ) : (
            orders.map((order) => (
              <div key={order.id} className="bg-white border border-[#E6DDD0] p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F1EAE0] pb-3">
                  <div>
                    <p className="font-semibold text-[#231416] tabular-nums">
                      #{order.order_number} · {order.customer_name}
                    </p>
                    <p className="text-xs text-[#665053]">
                      {order.customer_email} · {order.customer_phone} · {formatDate(order.created_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-semibold text-[#5C111E] tabular-nums">
                      {formatINR(order.total_amount)}
                    </span>
                    <select
                      value={order.status}
                      onChange={(e) => handleOrderStatus(order.id, e.target.value)}
                      className="px-3 py-1.5 text-xs bg-[#FAF7F2] border border-[#E6DDD0]"
                    >
                      <option value="Confirmed">Confirmed</option>
                      <option value="Preparing">Preparing</option>
                      <option value="Shipped">Shipped</option>
                      <option value="Delivered">Delivered</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </div>
                </div>
                <p className="text-xs text-[#665053]">
                  Ship to: {order.shipping_address}, {order.shipping_city}, {order.shipping_state}{' '}
                  {order.shipping_pincode} ({order.payment_method}
                  {order.coupon_code ? ` · Coupon ${order.coupon_code}` : ''})
                </p>
                <div className="text-xs text-[#231416]">
                  {order.items.map((i) => `${i.product_name} × ${i.quantity}`).join(', ')}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* CUSTOMERS TAB */}
      {tab === 'customers' && (
        <div className="bg-white border border-[#E6DDD0] overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#FAF7F2] border-b border-[#E6DDD0] text-xs text-[#665053]">
              <tr>
                <th className="py-3 px-4 font-semibold">Name</th>
                <th className="py-3 px-4 font-semibold">Email</th>
                <th className="py-3 px-4 font-semibold">Role</th>
                <th className="py-3 px-4 font-semibold text-right">Orders</th>
                <th className="py-3 px-4 font-semibold text-right">Total Spent</th>
                <th className="py-3 px-4 font-semibold text-right">Quizzes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1EAE0]">
              {customers.map((c) => (
                <tr key={c.id}>
                  <td className="py-3 px-4 font-medium text-[#231416]">{c.name}</td>
                  <td className="py-3 px-4 text-[#665053]">{c.email}</td>
                  <td className="py-3 px-4 capitalize text-[#665053]">{c.role}</td>
                  <td className="py-3 px-4 text-right tabular-nums">{c.order_count}</td>
                  <td className="py-3 px-4 text-right tabular-nums font-medium text-[#5C111E]">
                    {formatINR(c.total_spent)}
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums">{c.quiz_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* COUPONS TAB */}
      {tab === 'coupons' && (
        <div className="bg-white border border-[#E6DDD0] overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#FAF7F2] border-b border-[#E6DDD0] text-xs text-[#665053]">
              <tr>
                <th className="py-3 px-4 font-semibold">Code</th>
                <th className="py-3 px-4 font-semibold">Discount</th>
                <th className="py-3 px-4 font-semibold">Min Order</th>
                <th className="py-3 px-4 font-semibold">Owner</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold">Expires</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1EAE0]">
              {coupons.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#665053]">
                    No quiz coupons generated yet.
                  </td>
                </tr>
              ) : (
                coupons.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 px-4 font-mono font-semibold text-[#5C111E]">{c.code}</td>
                    <td className="py-3 px-4 tabular-nums">{c.discount_percent}%</td>
                    <td className="py-3 px-4 tabular-nums">{formatINR(c.min_order_amount)}</td>
                    <td className="py-3 px-4 text-[#665053]">{c.user_email || 'Guest quiz'}</td>
                    <td className="py-3 px-4 text-[#665053]">{c.is_used ? 'Redeemed' : 'Active'}</td>
                    <td className="py-3 px-4 text-[#665053]">{formatDate(c.expires_at)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
