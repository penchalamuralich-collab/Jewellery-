import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import type { CartItem, Product, ViewRoute } from '../types';
import { formatINR } from '../utils/format';
import { JewelImage } from '../components/JewelImage';

interface CartViewProps {
  items: CartItem[];
  onNavigate: (route: ViewRoute) => void;
  onViewProduct: (product: Product) => void;
  onUpdateQty: (productId: number, qty: number) => void;
  onRemove: (productId: number) => void;
}

export function CartView({
  items,
  onNavigate,
  onViewProduct,
  onUpdateQty,
  onRemove,
}: CartViewProps) {
  const subtotal = items.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
  const shipping = subtotal >= 50000 || subtotal === 0 ? 0 : 750;
  const total = subtotal + shipping;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="border-b border-[#E6DDD0] pb-6 mb-8">
        <p className="text-xs font-medium text-[#B08332] mb-1">
          Shopping Bag · {items.reduce((s, i) => s + i.quantity, 0)} items
        </p>
        <h1 className="font-display text-4xl font-semibold text-[#231416]">
          Your Jewellery Bag
        </h1>
      </div>

      {items.length === 0 ? (
        <div className="bg-white border border-[#E6DDD0] py-20 text-center space-y-4">
          <ShoppingBag className="w-10 h-10 text-[#B08332]/60 mx-auto" strokeWidth={1.3} />
          <p className="font-display text-2xl text-[#231416]">Your shopping bag is empty</p>
          <p className="text-sm text-[#665053]">
            Add heirloom pieces from our nine traditional collections to proceed to checkout.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('collections')}
            className="px-6 py-2.5 text-xs font-semibold bg-[#5C111E] text-[#FAF7F2] hover:bg-[#3F0B14] cursor-pointer"
          >
            Shop Collections
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-4">
            {items.map((item) => (
              <div
                key={item.product_id}
                className="flex flex-col sm:flex-row gap-5 bg-white border border-[#E6DDD0] p-5"
              >
                <button
                  type="button"
                  onClick={() => onViewProduct(item.product)}
                  className="shrink-0 cursor-pointer"
                >
                  <JewelImage
                    src={item.product.image_url}
                    alt={item.product.name}
                    className="w-full sm:w-32 h-32 sm:h-28"
                  />
                </button>
                <div className="flex-1 flex flex-col justify-between gap-3">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs text-[#665053]">
                        {item.product.category_name} · {item.product.weight_grams.toFixed(1)} g ·{' '}
                        {item.product.purity}
                      </p>
                      <button
                        type="button"
                        onClick={() => onViewProduct(item.product)}
                        className="font-display text-2xl font-semibold text-[#231416] hover:text-[#5C111E] text-left cursor-pointer"
                      >
                        {item.product.name}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemove(item.product_id)}
                      aria-label={`Remove ${item.product.name}`}
                      className="text-[#665053] hover:text-[#5C111E] p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-[#F1EAE0]">
                    <div className="inline-flex items-center border border-[#E6DDD0]">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.product_id, item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="w-9 h-9 flex items-center justify-center hover:bg-[#F1EAE0] cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-10 text-center text-sm font-medium tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={item.quantity >= item.product.stock}
                        onClick={() => onUpdateQty(item.product_id, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="w-9 h-9 flex items-center justify-center hover:bg-[#F1EAE0] disabled:opacity-40 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-right">
                      <p className="text-xs text-[#665053] tabular-nums">
                        {formatINR(item.product.price)} each
                      </p>
                      <p className="text-lg font-semibold text-[#5C111E] tabular-nums">
                        {formatINR(item.product.price * item.quantity)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <aside className="lg:col-span-4 bg-white border border-[#E6DDD0] p-6 space-y-5 lg:sticky lg:top-24">
            <h2 className="font-display text-2xl font-semibold text-[#231416]">
              Order Summary
            </h2>
            <div className="space-y-3 text-sm border-y border-[#F1EAE0] py-4">
              <div className="flex justify-between text-[#665053]">
                <span>Subtotal</span>
                <span className="font-medium text-[#231416] tabular-nums">
                  {formatINR(subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-[#665053]">
                <span>Insured delivery</span>
                <span className="tabular-nums">
                  {shipping === 0 ? 'Free' : formatINR(shipping)}
                </span>
              </div>
              <div className="flex justify-between text-base font-semibold text-[#231416] pt-2 border-t border-[#F1EAE0]">
                <span>Total before coupon</span>
                <span className="tabular-nums text-[#5C111E]">{formatINR(total)}</span>
              </div>
            </div>

            <p className="text-xs text-[#665053] leading-relaxed">
              Have a Bridal Quiz coupon? Apply it during checkout for up to 20% off.
            </p>

            <button
              type="button"
              onClick={() => onNavigate('checkout')}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-6 text-sm font-semibold bg-[#5C111E] text-[#FAF7F2] hover:bg-[#3F0B14] transition-colors cursor-pointer"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('quiz')}
              className="w-full py-2.5 px-4 text-xs font-semibold border border-[#B08332] text-[#5C111E] hover:bg-[#F5ECD8] transition-colors cursor-pointer"
            >
              Take Quiz to Earn a Discount Coupon
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
