import { type FormEvent, useEffect, useState } from 'react';
import { LogOut, Package, Shield, Tag, User as UserIcon } from 'lucide-react';
import type { Coupon, Order, QuizResult, User, ViewRoute } from '../types';
import { apiRequest } from '../utils/api';
import { formatDate, formatINR } from '../utils/format';

interface AccountViewProps {
  user: User | null;
  token: string | null;
  onAuthSuccess: (token: string, user: User) => void;
  onUserUpdate: (user: User) => void;
  onLogout: () => void;
  onUseCoupon: (code: string) => void;
  onNavigate: (route: ViewRoute) => void;
}

export function AccountView({
  user,
  token,
  onAuthSuccess,
  onUserUpdate,
  onLogout,
  onUseCoupon,
  onNavigate,
}: AccountViewProps) {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<'profile' | 'orders' | 'coupons'>('profile');
  const [orders, setOrders] = useState<Order[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [quizHistory, setQuizHistory] = useState<QuizResult[]>([]);

  // Profile form state
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [address, setAddress] = useState(user?.address ?? '');
  const [city, setCity] = useState(user?.city ?? '');
  const [stateName, setStateName] = useState(user?.state ?? '');
  const [pincode, setPincode] = useState(user?.pincode ?? '');
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');

  useEffect(() => {
    if (user) {
      setName(user.name);
      setPhone(user.phone);
      setAddress(user.address);
      setCity(user.city);
      setStateName(user.state);
      setPincode(user.pincode);
    }
  }, [user]);

  useEffect(() => {
    if (!token || !user) return;
    apiRequest<{ orders: Order[] }>('/api/orders/my', { token })
      .then((res) => setOrders(res.orders))
      .catch(() => setOrders([]));
    apiRequest<{ coupons: Coupon[]; results: QuizResult[] }>('/api/coupons/my', { token })
      .then((res) => {
        setCoupons(res.coupons);
        setQuizHistory(res.results);
      })
      .catch(() => {
        setCoupons([]);
        setQuizHistory([]);
      });
  }, [token, user]);

  const handleAuth = async (e: FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');
    try {
      const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body =
        authMode === 'login'
          ? { email: authEmail, password: authPassword }
          : { name: authName, email: authEmail, phone: authPhone, password: authPassword };
      const res = await apiRequest<{ token: string; user: User }>(endpoint, {
        method: 'POST',
        body,
      });
      setAuthPassword('');
      onAuthSuccess(res.token, res.user);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleProfileSave = async (e: FormEvent) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');
    try {
      const res = await apiRequest<{ user: User }>('/api/auth/profile', {
        method: 'PUT',
        token,
        body: { name, phone, address, city, state: stateName, pincode },
      });
      onUserUpdate(res.user);
      setProfileMsg('Profile details saved successfully.');
    } catch (err) {
      setProfileErr(err instanceof Error ? err.message : 'Could not update profile.');
    }
  };

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    setPwMsg('');
    setPwErr('');
    try {
      await apiRequest('/api/auth/password', {
        method: 'PUT',
        token,
        body: { currentPassword, newPassword },
      });
      setCurrentPassword('');
      setNewPassword('');
      setPwMsg('Password updated securely.');
    } catch (err) {
      setPwErr(err instanceof Error ? err.message : 'Could not update password.');
    }
  };

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-[#E6DDD0] p-8 sm:p-10 space-y-6">
          <div className="text-center space-y-1.5">
            <p className="text-xs font-medium text-[#B08332]">Customer Portal</p>
            <h1 className="font-display text-3xl font-semibold text-[#231416]">
              {authMode === 'login' ? 'Welcome Back' : 'Create Your Account'}
            </h1>
            <p className="text-sm text-[#665053]">
              {authMode === 'login'
                ? 'Sign in to access your wishlist, orders, and quiz coupons.'
                : 'Register to save favourite bridal pieces and track orders.'}
            </p>
          </div>

          <div className="grid grid-cols-2 border border-[#E6DDD0] bg-[#FAF7F2] p-1">
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setAuthError('');
              }}
              className={`py-2 text-xs font-semibold transition-colors cursor-pointer ${
                authMode === 'login'
                  ? 'bg-[#5C111E] text-[#FAF7F2]'
                  : 'text-[#665053] hover:text-[#5C111E]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('register');
                setAuthError('');
              }}
              className={`py-2 text-xs font-semibold transition-colors cursor-pointer ${
                authMode === 'register'
                  ? 'bg-[#5C111E] text-[#FAF7F2]'
                  : 'text-[#665053] hover:text-[#5C111E]'
              }`}
            >
              Register
            </button>
          </div>

          {authError && (
            <div className="bg-[#FDF2F2] border border-[#C98A8A] text-[#5C111E] px-3.5 py-2.5 text-xs">
              {authError}
            </div>
          )}

          <form onSubmit={handleAuth} className="space-y-4">
            {authMode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-[#665053] mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF7F2] border border-[#E6DDD0] focus:outline-none focus:border-[#B08332]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#665053] mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={authPhone}
                    onChange={(e) => setAuthPhone(e.target.value)}
                    placeholder="+91 98400 00000"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF7F2] border border-[#E6DDD0] focus:outline-none focus:border-[#B08332]"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-[#665053] mb-1">
                Email Address *
              </label>
              <input
                type="email"
                required
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF7F2] border border-[#E6DDD0] focus:outline-none focus:border-[#B08332]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#665053] mb-1">
                Password *
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder={authMode === 'register' ? 'Minimum 6 characters' : ''}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF7F2] border border-[#E6DDD0] focus:outline-none focus:border-[#B08332]"
              />
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 px-6 text-sm font-semibold bg-[#5C111E] text-[#FAF7F2] hover:bg-[#3F0B14] disabled:bg-[#E6DDD0] transition-colors cursor-pointer"
            >
              {authLoading
                ? 'Please wait…'
                : authMode === 'login'
                ? 'Sign In'
                : 'Create Account'}
            </button>
          </form>

          <div className="pt-4 border-t border-[#F1EAE0] text-center">
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="text-xs font-medium text-[#5C111E] hover:text-[#B08332] cursor-pointer"
            >
              Store administrator? Open Admin Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E6DDD0] pb-6 mb-8">
        <div>
          <p className="text-xs font-medium text-[#B08332] mb-1">
            {user.role === 'admin' ? 'Administrator Account' : 'Customer Account'} · {user.email}
          </p>
          <h1 className="font-display text-4xl font-semibold text-[#231416]">
            {user.name}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {user.role === 'admin' && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#5C111E] text-[#FAF7F2] hover:bg-[#3F0B14] cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Admin Dashboard</span>
            </button>
          )}
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold border border-[#E6DDD0] text-[#665053] hover:text-[#5C111E] hover:border-[#5C111E] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 mb-8">
        {(
          [
            { id: 'profile', label: 'Profile & Password', icon: UserIcon },
            { id: 'orders', label: `My Orders (${orders.length})`, icon: Package },
            { id: 'coupons', label: `Coupons & Quiz (${coupons.length})`, icon: Tag },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#5C111E] text-[#FAF7F2] border-[#5C111E]'
                  : 'bg-white text-[#665053] border-[#E6DDD0] hover:border-[#B08332] hover:text-[#5C111E]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form
            onSubmit={handleProfileSave}
            className="lg:col-span-7 bg-white border border-[#E6DDD0] p-6 sm:p-8 space-y-4"
          >
            <h2 className="font-display text-2xl font-semibold text-[#231416] mb-2">
              Personal &amp; Delivery Information
            </h2>
            {profileMsg && <p className="text-xs text-emerald-700 font-medium">{profileMsg}</p>}
            {profileErr && <p className="text-xs text-[#9B1C1C]">{profileErr}</p>}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#665053] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-[#FAF7F2] border border-[#E6DDD0] focus:outline-none focus:border-[#B08332]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#665053] mb-1">Phone</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-[#FAF7F2] border border-[#E6DDD0] focus:outline-none focus:border-[#B08332]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#665053] mb-1">Address</label>
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-[#FAF7F2] border border-[#E6DDD0] focus:outline-none focus:border-[#B08332]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#665053] mb-1">City</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-[#FAF7F2] border border-[#E6DDD0] focus:outline-none focus:border-[#B08332]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#665053] mb-1">State</label>
                <input
                  type="text"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-[#FAF7F2] border border-[#E6DDD0] focus:outline-none focus:border-[#B08332]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#665053] mb-1">Pincode</label>
                <input
                  type="text"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-[#FAF7F2] border border-[#E6DDD0] focus:outline-none focus:border-[#B08332] tabular-nums"
                />
              </div>
            </div>

            <button
              type="submit"
              className="px-6 py-2.5 text-xs font-semibold bg-[#5C111E] text-[#FAF7F2] hover:bg-[#3F0B14] cursor-pointer"
            >
              Save Changes
            </button>
          </form>

          <form
            onSubmit={handlePasswordChange}
            className="lg:col-span-5 bg-white border border-[#E6DDD0] p-6 sm:p-8 space-y-4 self-start"
          >
            <h2 className="font-display text-2xl font-semibold text-[#231416]">
              Change Password
            </h2>
            {pwMsg && <p className="text-xs text-emerald-700 font-medium">{pwMsg}</p>}
            {pwErr && <p className="text-xs text-[#9B1C1C]">{pwErr}</p>}

            <div>
              <label className="block text-xs font-medium text-[#665053] mb-1">
                Current Password
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-[#FAF7F2] border border-[#E6DDD0] focus:outline-none focus:border-[#B08332]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#665053] mb-1">
                New Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-[#FAF7F2] border border-[#E6DDD0] focus:outline-none focus:border-[#B08332]"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 text-xs font-semibold border border-[#5C111E] text-[#5C111E] hover:bg-[#5C111E] hover:text-[#FAF7F2] cursor-pointer"
            >
              Update Password
            </button>
          </form>
        </div>
      )}

      {activeTab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-white border border-[#E6DDD0] py-16 text-center space-y-3">
              <p className="font-display text-2xl text-[#231416]">No orders yet</p>
              <p className="text-sm text-[#665053]">
                Your placed bridal jewellery orders will appear here.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('collections')}
                className="px-5 py-2.5 text-xs font-semibold bg-[#5C111E] text-[#FAF7F2] hover:bg-[#3F0B14] cursor-pointer"
              >
                Explore Collections
              </button>
            </div>
          ) : (
            orders.map((order) => (
              <div key={order.id} className="bg-white border border-[#E6DDD0] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F1EAE0] pb-3">
                  <div>
                    <p className="font-semibold text-[#231416] tabular-nums">
                      Order #{order.order_number}
                    </p>
                    <p className="text-xs text-[#665053]">
                      {formatDate(order.created_at)} · {order.payment_method} · Status:{' '}
                      <strong className="text-[#5C111E]">{order.status}</strong>
                    </p>
                  </div>
                  <p className="text-lg font-semibold text-[#5C111E] tabular-nums">
                    {formatINR(order.total_amount)}
                  </p>
                </div>
                <ul className="space-y-1.5 text-sm">
                  {order.items.map((item) => (
                    <li key={item.id} className="flex justify-between gap-4">
                      <span className="text-[#231416]">
                        {item.product_name} × {item.quantity}
                      </span>
                      <span className="tabular-nums text-[#665053]">
                        {formatINR(item.unit_price * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'coupons' && (
        <div className="space-y-6">
          {coupons.length === 0 ? (
            <div className="bg-white border border-[#E6DDD0] py-16 text-center space-y-3">
              <p className="font-display text-2xl text-[#231416]">No quiz coupons earned yet</p>
              <p className="text-sm text-[#665053]">
                Play our bridal heritage quiz to earn 5% to 20% discount coupons.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('quiz')}
                className="px-5 py-2.5 text-xs font-semibold bg-[#5C111E] text-[#FAF7F2] hover:bg-[#3F0B14] cursor-pointer"
              >
                Take Bridal Quiz
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {coupons.map((c) => (
                <div
                  key={c.id}
                  className="bg-white border border-[#E6DDD0] p-5 flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="font-mono text-lg font-bold text-[#5C111E] tabular-nums">
                      {c.code}
                    </p>
                    <p className="text-xs text-[#665053] mt-0.5 tabular-nums">
                      {c.discount_percent}% off · Min order {formatINR(c.min_order_amount)} ·{' '}
                      {c.is_used ? 'Redeemed' : `Valid until ${formatDate(c.expires_at)}`}
                    </p>
                  </div>
                  {!c.is_used && (
                    <button
                      type="button"
                      onClick={() => onUseCoupon(c.code)}
                      className="px-3.5 py-2 text-xs font-semibold bg-[#5C111E] text-[#FAF7F2] hover:bg-[#3F0B14] whitespace-nowrap cursor-pointer"
                    >
                      Use Coupon
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {quizHistory.length > 0 && (
            <div className="bg-white border border-[#E6DDD0] p-6">
              <h3 className="font-display text-2xl font-semibold text-[#231416] mb-4">
                Quiz History
              </h3>
              <div className="divide-y divide-[#F1EAE0] text-sm">
                {quizHistory.map((q) => (
                  <div key={q.id} className="py-2.5 flex justify-between gap-4">
                    <span className="text-[#665053]">{formatDate(q.created_at)}</span>
                    <span className="tabular-nums text-[#231416]">
                      Score {q.score}/{q.total_questions} · {q.discount_percent}% off (
                      <span className="font-mono">{q.coupon_code}</span>)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
