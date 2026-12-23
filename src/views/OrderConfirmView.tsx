import { CheckCircle2 } from 'lucide-react';
import type { Order, ViewRoute } from '../types';
import { formatDate, formatINR } from '../utils/format';

interface OrderConfirmViewProps {
  order: Order;
  onNavigate: (route: ViewRoute) => void;
}

export function OrderConfirmView({ order, onNavigate }: OrderConfirmViewProps) {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14">
      <div className="bg-white border border-[#E6DDD0] p-8 sm:p-10 space-y-8">
        <div className="text-center space-y-3 border-b border-[#F1EAE0] pb-8">
          <CheckCircle2 className="w-12 h-12 text-emerald-700 mx-auto" strokeWidth={1.5} />
          <p className="text-xs font-medium text-[#B08332]">Order Confirmed</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#231416]">
            Thank You, {order.customer_name}
          </h1>
          <p className="text-sm text-[#665053] tabular-nums">
            Order #{order.order_number} · Placed on {formatDate(order.created_at)} · Status:{' '}
            <strong className="text-[#5C111E]">{order.status}</strong>
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
          <div>
            <h2 className="text-xs font-semibold text-[#B08332] mb-1.5">Delivery Address</h2>
            <p className="font-medium text-[#231416]">{order.customer_name}</p>
            <p className="text-[#665053]">{order.shipping_address}</p>
            <p className="text-[#665053]">
              {order.shipping_city}, {order.shipping_state} {order.shipping_pincode}
            </p>
            <p className="text-[#665053] mt-1">{order.customer_phone}</p>
          </div>
          <div>
            <h2 className="text-xs font-semibold text-[#B08332] mb-1.5">Payment &amp; Contact</h2>
            <p className="text-[#231416]">{order.payment_method}</p>
            <p className="text-[#665053] mt-1">{order.customer_email}</p>
            {order.coupon_code && (
              <p className="text-xs text-emerald-700 mt-2">
                Coupon applied: <span className="font-mono font-semibold">{order.coupon_code}</span>
              </p>
            )}
          </div>
        </div>

        <div className="border-t border-[#F1EAE0] pt-6">
          <h2 className="font-display text-2xl font-semibold text-[#231416] mb-4">
            Order Receipt
          </h2>
          <ul className="divide-y divide-[#F1EAE0] text-sm">
            {order.items.map((item) => (
              <li key={item.id} className="py-3 flex justify-between gap-4">
                <span>
                  {item.product_name}{' '}
                  <span className="text-[#665053] tabular-nums">× {item.quantity}</span>
                </span>
                <span className="font-medium tabular-nums">
                  {formatINR(item.unit_price * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <div className="border-t border-[#F1EAE0] mt-4 pt-4 space-y-2 text-sm">
            <div className="flex justify-between text-[#665053]">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatINR(order.subtotal)}</span>
            </div>
            {order.discount_amount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount</span>
                <span className="tabular-nums">−{formatINR(order.discount_amount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#665053]">
              <span>Insured shipping</span>
              <span className="tabular-nums">
                {order.shipping_fee === 0 ? 'Free' : formatINR(order.shipping_fee)}
              </span>
            </div>
            <div className="flex justify-between text-lg font-semibold text-[#5C111E] pt-2 border-t border-[#F1EAE0]">
              <span>Total Paid / Due</span>
              <span className="tabular-nums">{formatINR(order.total_amount)}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-3 pt-4">
          <button
            type="button"
            onClick={() => onNavigate('collections')}
            className="px-6 py-3 text-sm font-semibold bg-[#5C111E] text-[#FAF7F2] hover:bg-[#3F0B14] cursor-pointer"
          >
            Continue Shopping
          </button>
          <button
            type="button"
            onClick={() => onNavigate('account')}
            className="px-6 py-3 text-sm font-semibold border border-[#E6DDD0] text-[#231416] hover:border-[#5C111E] cursor-pointer"
          >
            View My Orders
          </button>
        </div>
      </div>
    </div>
  );
}
