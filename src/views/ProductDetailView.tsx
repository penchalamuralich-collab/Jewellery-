import { useState } from 'react';
import { ArrowLeft, Heart, Minus, Plus, ShieldCheck, ShoppingBag, Truck } from 'lucide-react';
import type { Product } from '../types';
import { formatINR } from '../utils/format';
import { JewelImage } from '../components/JewelImage';
import { ProductCard } from '../components/ProductCard';

interface ProductDetailViewProps {
  product: Product;
  related: Product[];
  inWishlist: boolean;
  wishlistIds: Set<number>;
  onBack: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onToggleWishlist: (product: Product) => void;
  onViewProduct: (product: Product) => void;
}

export function ProductDetailView({
  product,
  related,
  inWishlist,
  wishlistIds,
  onBack,
  onAddToCart,
  onToggleWishlist,
  onViewProduct,
}: ProductDetailViewProps) {
  const [quantity, setQuantity] = useState(1);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#665053] hover:text-[#5C111E] mb-8 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Collections</span>
      </button>

      {/* Contiguous Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 bg-white border border-[#E6DDD0] p-4">
          <JewelImage
            src={product.image_url}
            alt={product.name}
            className="aspect-[4/3] w-full"
          />
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E6DDD0] p-7 sm:p-8 space-y-6 lg:sticky lg:top-24">
          <div>
            <p className="text-xs text-[#B08332] font-medium mb-1.5">
              {product.category_name} · SKU {product.sku}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#231416] leading-tight">
              {product.name}
            </h1>
          </div>

          <div className="flex items-baseline justify-between border-y border-[#F1EAE0] py-4">
            <span className="text-3xl font-semibold text-[#5C111E] tabular-nums">
              {formatINR(product.price)}
            </span>
            <span className="text-xs text-[#665053]">
              {product.stock > 0 ? `${product.stock} available in vault` : 'Currently sold out'}
            </span>
          </div>

          <p className="text-sm text-[#665053] leading-relaxed">{product.description}</p>

          <dl className="grid grid-cols-2 gap-4 text-sm border-y border-[#F1EAE0] py-4">
            <div>
              <dt className="text-xs text-[#665053]">Purity</dt>
              <dd className="font-medium text-[#231416] mt-0.5">{product.purity}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#665053]">Approx. Weight</dt>
              <dd className="font-medium text-[#231416] mt-0.5 tabular-nums">
                {product.weight_grams.toFixed(1)} grams
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-xs text-[#665053]">Craftsmanship</dt>
              <dd className="font-medium text-[#231416] mt-0.5">{product.craftsmanship}</dd>
            </div>
          </dl>

          <div className="space-y-3">
            <div className="flex items-center gap-4">
              <span className="text-xs font-medium text-[#665053]">Quantity</span>
              <div className="inline-flex items-center border border-[#E6DDD0]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-10 h-10 flex items-center justify-center hover:bg-[#F1EAE0] cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-10 text-center text-sm font-semibold tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  disabled={quantity >= product.stock}
                  onClick={() => setQuantity((q) => Math.min(product.stock || 1, q + 1))}
                  aria-label="Increase quantity"
                  className="w-10 h-10 flex items-center justify-center hover:bg-[#F1EAE0] disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={() => onAddToCart(product, quantity)}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-6 text-sm font-semibold bg-[#5C111E] text-[#FAF7F2] hover:bg-[#3F0B14] disabled:bg-[#E6DDD0] disabled:text-[#665053] transition-colors cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{product.stock > 0 ? 'Add to Bag' : 'Sold Out'}</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleWishlist(product)}
                className={`inline-flex items-center justify-center gap-2 py-3 px-5 text-sm font-semibold border transition-colors cursor-pointer ${
                  inWishlist
                    ? 'border-[#5C111E] bg-[#F5ECD8] text-[#5C111E]'
                    : 'border-[#E6DDD0] text-[#231416] hover:border-[#5C111E] hover:text-[#5C111E]'
                }`}
              >
                <Heart
                  className="w-4 h-4"
                  fill={inWishlist ? 'currentColor' : 'none'}
                />
                <span>{inWishlist ? 'Saved' : 'Wishlist'}</span>
              </button>
            </div>
          </div>

          <div className="pt-2 space-y-2 text-xs text-[#665053]">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#B08332] shrink-0" />
              <span>BIS 916 hallmark certification included with every piece</span>
            </div>
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#B08332] shrink-0" />
              <span>Complimentary insured bridal delivery on orders above ₹50,000</span>
            </div>
          </div>
        </div>
      </div>

      {/* Related Creations */}
      {related.length > 0 && (
        <section className="mt-16 pt-12 border-t border-[#E6DDD0]">
          <h2 className="font-display text-3xl font-semibold text-[#231416] mb-8">
            More from {product.category_name}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {related.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                inWishlist={wishlistIds.has(item.id)}
                onView={onViewProduct}
                onAddToCart={(p) => onAddToCart(p, 1)}
                onToggleWishlist={onToggleWishlist}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
