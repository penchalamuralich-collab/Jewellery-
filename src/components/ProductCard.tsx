import { Heart, ShoppingBag } from 'lucide-react';
import type { Product } from '../types';
import { formatINR } from '../utils/format';
import { JewelImage } from './JewelImage';

interface ProductCardProps {
  product: Product;
  inWishlist: boolean;
  onView: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onToggleWishlist: (product: Product) => void;
}

export function ProductCard({
  product,
  inWishlist,
  onView,
  onAddToCart,
  onToggleWishlist,
}: ProductCardProps) {
  const tagText = product.is_best_seller
    ? 'Best Seller'
    : product.is_new_arrival
    ? 'New Arrival'
    : product.stock <= 2
    ? 'Limited Piece'
    : '';

  return (
    <article className="group flex flex-col bg-white border border-[#E6DDD0] transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative">
        <button
          type="button"
          onClick={() => onView(product)}
          className="block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B08332]"
          aria-label={`View details for ${product.name}`}
        >
          <JewelImage
            src={product.image_url}
            alt={product.name}
            className="aspect-[4/3] w-full"
            imgClassName="transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </button>

        <button
          type="button"
          onClick={() => onToggleWishlist(product)}
          aria-label={inWishlist ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className={`absolute top-3 right-3 w-9 h-9 flex items-center justify-center bg-white/95 border border-[#E6DDD0] transition-colors cursor-pointer ${
            inWishlist
              ? 'text-[#5C111E]'
              : 'text-[#665053] hover:text-[#5C111E]'
          }`}
        >
          <Heart
            className="w-4 h-4"
            strokeWidth={1.75}
            fill={inWishlist ? 'currentColor' : 'none'}
          />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-[#665053] mb-1.5">
          <span className="truncate">
            {product.category_name}
            {tagText ? ` · ${tagText}` : ''}
          </span>
          <span className="tabular-nums shrink-0">{product.weight_grams.toFixed(1)} g</span>
        </div>

        <button
          type="button"
          onClick={() => onView(product)}
          className="text-left font-display text-[20px] leading-snug font-semibold text-[#231416] hover:text-[#5C111E] transition-colors line-clamp-1 mb-1 cursor-pointer"
        >
          {product.name}
        </button>

        <p className="text-sm text-[#665053] line-clamp-2 mb-4 leading-relaxed">
          {product.description}
        </p>

        <div className="mt-auto pt-3 border-t border-[#F1EAE0] flex items-center justify-between gap-3">
          <span className="text-base font-semibold text-[#5C111E] tabular-nums">
            {formatINR(product.price)}
          </span>

          <button
            type="button"
            disabled={product.stock <= 0}
            onClick={() => onAddToCart(product)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#5C111E] text-[#FAF7F2] hover:bg-[#3F0B14] disabled:bg-[#E6DDD0] disabled:text-[#665053] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.75} />
            {product.stock > 0 ? 'Add to Bag' : 'Sold Out'}
          </button>
        </div>
      </div>
    </article>
  );
}
