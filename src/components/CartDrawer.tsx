import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import type { CartItem } from '../types';
import { formatINR } from '../utils/format';
import { JewelImage } from './JewelImage';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (productId: number, qty: number) => void;
  onRemove: (productId: number) => void;
  onViewCart: () => void;
  onCheckout: () => void;
}

export function CartDrawer({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemove,
  onViewCart,
  onCheckout,
}: CartDrawerProps) {
  if (!open) return null;

  const subtotal = items.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
  const shipping = subtotal >= 50000 || subtotal === 0 ? 0 : 750;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-[#231416]/50 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        aria-label="Shopping bag"
        className="relative z-10 w-full max-w-md bg-[#FAF7F2] h-full flex flex-col border-l border-[#E6DDD0] shadow-2xl"
      >
        <div className="px-6 py-5 border-b border-[#E6DDD0] flex items-center justify-between bg-white">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-4 h-4 text-[#5C111E]" strokeWidth={1.75} />
            <h2 className="font-display text-2xl font-semibold text-[#231416]">
              Shopping Bag
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bag"
            className="w-9 h-9 flex items-center justify-center text-[#665053] hover:text-[#5C111E] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {items.length === 0 ? (
            <div className="text-center py-16 space-y-3">
              <ShoppingBag className="w-10 h-10 text-[#B08332]/60 mx-auto" strokeWidth={1.25} />
              <p className="font-display text-xl text-[#231416]">Your bag is empty</p>
              <p className="text-sm text-[#665053]">
                Explore our temple harams, chokers, and bridal sets to begin your trousseau.
              </p>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.product_id}
                className="flex gap-4 bg-white p-3.5 border border-[#E6DDD0]"
              >
                <JewelImage
                  src={item.product.image_url}
                  alt={item.product.name}
                  className="w-20 h-20 shrink-0"
                />
                <div className="flex-1 min-w-0 flex flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-lg font-semibold text-[#231416] leading-tight truncate">
                      {item.product.name}
                    </h3>
                    <button
                      type="button"
                      onClick={() => onRemove(item.product_id)}
                      aria-label={`Remove ${item.product.name}`}
                      className="text-[#665053] hover:text-[#5C111E] shrink-0 cursor-pointer p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-[#665053] mt-0.5">
                    {item.product.category_name} · {item.product.weight_grams.toFixed(1)} g
                  </p>
                  <div className="mt-auto pt-2 flex items-center justify-between gap-2">
                    <div className="inline-flex items-center border border-[#E6DDD0]">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.product_id, item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="w-7 h-7 flex items-center justify-center text-[#231416] hover:bg-[#F1EAE0] cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-8 text-center text-xs font-medium tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={item.quantity >= item.product.stock}
                        onClick={() => onUpdateQty(item.product_id, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="w-7 h-7 flex items-center justify-center text-[#231416] hover:bg-[#F1EAE0] disabled:opacity-40 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="text-sm font-semibold text-[#5C111E] tabular-nums">
                      {formatINR(item.product.price * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="p-6 border-t border-[#E6DDD0] bg-white space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#665053]">
                <span>Subtotal</span>
                <span className="tabular-nums text-[#231416] font-medium">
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
                <span>Estimated total</span>
                <span className="tabular-nums text-[#5C111E]">
                  {formatINR(subtotal + shipping)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onViewCart();
                }}
                className="py-2.5 px-4 text-xs font-semibold border border-[#5C111E] text-[#5C111E] hover:bg-[#F1EAE0] transition-colors cursor-pointer"
              >
                View Full Bag
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onCheckout();
                }}
                className="py-2.5 px-4 text-xs font-semibold bg-[#5C111E] text-[#FAF7F2] hover:bg-[#3F0B14] transition-colors cursor-pointer"
              >
                Proceed to Checkout
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
