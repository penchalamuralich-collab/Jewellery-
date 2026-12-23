import { type FormEvent, useState } from 'react';
import { ShieldCheck, Tag } from 'lucide-react';
import type { CartItem, Order, User, ViewRoute } from '../types';
import { apiRequest } from '../utils/api';
import { formatINR } from '../utils/format';

interface CheckoutViewProps {
  user: User | null;
  token: string | null;
  items: CartItem[];
  suggestedCoupon: string;
  onOrderComplete: (order: Order) => void;
  onNavigate: (route: ViewRoute) => void;
}

export function CheckoutView({
  user,
  token,
  items,
  suggestedCoupon,
  onOrderComplete,
  onNavigate,
}: CheckoutViewProps) {
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [address, setAddress] = useState(user?.address ?? '');
  const [city, setCity] = useState(user?.city ?? '');
  const [stateName, setStateName] = useState(user?.state ?? 'Tamil Nadu');
  const [pincode, setPincode] = useState(user?.pincode ?? '');
  const [paymentMethod, setPaymentMethod] = useState<'Cash on Delivery' | 'UPI Transfer' | 'Bank Card'>('Cash on Delivery');

  const [couponInput, setCouponInput] = useState(suggestedCoupon);
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; percent: number; discount: number } | null>(null);
  const [couponMsg, setCouponMsg] = useState('');
  const [couponError, setCouponError] = useState('');
  const [validatingCoupon, setValidatingCoupon] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const subtotal = items.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
  const shippingFee = subtotal >= 50000 || subtotal === 0 ? 0 : 750;
  const discountAmount = appliedCoupon ? appliedCoupon.discount : 0;
  const finalTotal = Math.max(0, subtotal - discountAmount + shippingFee);

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setValidatingCoupon(true);
    setCouponError('');
    setCouponMsg('');
    try {
      const res = await apiRequest<{
        valid: boolean;
        coupon: { code: string; discount_percent: number };
        discount_amount: number;
      }>('/api/coupons/validate', {
        method: 'POST',
        body: { code, subtotal },
        token,
      });
      setAppliedCoupon({
        code: res.coupon.code,
        percent: res.coupon.discount_percent,
        discount: res.discount_amount,
      });
      setCouponMsg(`Applied ${res.coupon.code} — ${res.coupon.discount_percent}% off.`);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err instanceof Error ? err.message : 'Coupon could not be applied.');
    } finally {
      setValidatingCoupon(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await apiRequest<{ order: Order }>('/api/orders', {
        method: 'POST',
        token,
        body: {
          customer_name: name,
          customer_email: email,
          customer_phone: phone,
          shipping_address: address,
          shipping_city: city,
          shipping_state: stateName,
          shipping_pincode: pincode,
          payment_method: paymentMethod,
          coupon_code: appliedCoupon ? appliedCoupon.code : '',
          items: items.map((i) => ({ product_id: i.product_id, quantity: i.quantity })),
        },
      });
      onOrderComplete(res.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <div className="bg-white border border-[#E6DDD0] p-12 space-y-4">
          <h1 className="font-display text-3xl font-semibold text-[#231416]">
            Your bag is empty
          </h1>
          <p className="text-sm text-[#665053]">
            Add bridal jewellery pieces before checking out.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('collections')}
            className="px-6 py-3 text-sm font-semibold bg-[#5C111E] text-[#FAF7F2] hover:bg-[#3F0B14] cursor-pointer"
          >
            Browse Collections
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="border-b border-[#E6DDD0] pb-6 mb-8">
        <p className="text-xs font-medium text-[#B08332] mb-1">Insured Bridal Checkout</p>
        <h1 className="font-display text-4xl font-semibold text-[#231416]">
          Delivery &amp; Order Summary
        </h1>
      </div>

      {error && (
        <div className="mb-6 bg-[#FDF2F2] border border-[#C98A8A] text-[#5C111E] px-4 py-3 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Delivery Details */}
        <div className="lg:col-span-7 space-y-6 bg-white border border-[#E6DDD0] p-6 sm:p-8">
          <h2 className="font-display text-2xl font-semibold text-[#231416]">
            Customer &amp; Delivery Details
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#665053] mb-1.5">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF7F2] border border-[#E6DDD0] focus:outline-none focus:border-[#B08332]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#665053] mb-1.5">
                Phone Number *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98400 00000"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF7F2] border border-[#E6DDD0] focus:outline-none focus:border-[#B08332]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#665053] mb-1.5">
                Email Address *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF7F2] border border-[#E6DDD0] focus:outline-none focus:border-[#B08332]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#665053] mb-1.5">
                Street Address *
              </label>
              <textarea
                rows={2}
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House number, street, landmark"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF7F2] border border-[#E6DDD0] focus:outline-none focus:border-[#B08332]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#665053] mb-1.5">City *</label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF7F2] border border-[#E6DDD0] focus:outline-none focus:border-[#B08332]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#665053] mb-1.5">State *</label>
              <input
                type="text"
                required
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF7F2] border border-[#E6DDD0] focus:outline-none focus:border-[#B08332]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#665053] mb-1.5">
                Pincode *
              </label>
              <input
                type="text"
                required
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="600001"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF7F2] border border-[#E6DDD0] focus:outline-none focus:border-[#B08332] tabular-nums"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#F1EAE0]">
            <h3 className="font-display text-xl font-semibold text-[#231416] mb-3">
              Payment Method
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(['Cash on Delivery', 'UPI Transfer', 'Bank Card'] as const).map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setPaymentMethod(method)}
                  className={`py-3 px-4 text-xs font-semibold border transition-colors cursor-pointer ${
                    paymentMethod === method
                      ? 'bg-[#F5ECD8] border-[#5C111E] text-[#5C111E]'
                      : 'bg-[#FAF7F2] border-[#E6DDD0] text-[#665053] hover:border-[#B08332]'
                  }`}
                >
                  {method}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Coupon & Order Summary */}
        <aside className="lg:col-span-5 bg-white border border-[#E6DDD0] p-6 sm:p-8 space-y-6 lg:sticky lg:top-24">
          <h2 className="font-display text-2xl font-semibold text-[#231416]">
            Order Summary
          </h2>

          <ul className="divide-y divide-[#F1EAE0] max-h-64 overflow-y-auto">
            {items.map((item) => (
              <li key={item.product_id} className="py-3 flex justify-between gap-4 text-sm">
                <div className="min-w-0">
                  <p className="font-medium text-[#231416] truncate">{item.product.name}</p>
                  <p className="text-xs text-[#665053] tabular-nums">
                    Qty {item.quantity} × {formatINR(item.product.price)}
                  </p>
                </div>
                <span className="font-semibold text-[#5C111E] tabular-nums shrink-0">
                  {formatINR(item.product.price * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <div className="pt-4 border-t border-[#F1EAE0] space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-medium text-[#665053]">
              <Tag className="w-3.5 h-3.5 text-[#B08332]" />
              <span>Discount Coupon Code</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="e.g. KANCHI20-AB12"
                className="flex-1 px-3 py-2 text-xs font-mono bg-[#FAF7F2] border border-[#E6DDD0] uppercase focus:outline-none focus:border-[#B08332]"
              />
              <button
                type="button"
                disabled={validatingCoupon}
                onClick={handleApplyCoupon}
                className="px-4 py-2 text-xs font-semibold border border-[#5C111E] text-[#5C111E] hover:bg-[#5C111E] hover:text-[#FAF7F2] transition-colors cursor-pointer whitespace-nowrap"
              >
                {validatingCoupon ? 'Checking…' : 'Apply'}
              </button>
            </div>
            {couponMsg && <p className="text-xs text-emerald-700 font-medium">{couponMsg}</p>}
            {couponError && <p className="text-xs text-[#9B1C1C]">{couponError}</p>}
          </div>

          <div className="space-y-2.5 text-sm border-y border-[#F1EAE0] py-4">
            <div className="flex justify-between text-[#665053]">
              <span>Subtotal</span>
              <span className="tabular-nums text-[#231416]">{formatINR(subtotal)}</span>
            </div>
            {appliedCoupon && (
              <div className="flex justify-between text-emerald-700">
                <span>Coupon ({appliedCoupon.code})</span>
                <span className="tabular-nums">−{formatINR(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#665053]">
              <span>Insured shipping</span>
              <span className="tabular-nums">
                {shippingFee === 0 ? 'Free' : formatINR(shippingFee)}
              </span>
            </div>
            <div className="flex justify-between text-lg font-semibold text-[#231416] pt-2 border-t border-[#F1EAE0]">
              <span>Final Amount</span>
              <span className="tabular-nums text-[#5C111E]">{formatINR(finalTotal)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 px-6 text-sm font-semibold bg-[#5C111E] text-[#FAF7F2] hover:bg-[#3F0B14] disabled:bg-[#E6DDD0] transition-colors cursor-pointer"
          >
            {submitting ? 'Placing Order…' : `Place Order · ${formatINR(finalTotal)}`}
          </button>

          <p className="flex items-center justify-center gap-1.5 text-xs text-[#665053]">
            <ShieldCheck className="w-4 h-4 text-[#B08332]" />
            <span>Final totals and discounts are verified on the server</span>
          </p>
        </aside>
      </form>
    </div>
  );
}
